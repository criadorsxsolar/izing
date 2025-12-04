import { join } from "path";
import { promisify } from "util";
import { writeFile } from "fs";

import { proto, downloadMediaMessage } from "@whiskeysockets/baileys";
import { Logger } from "pino";
import Contact from "../../../models/Contact";
import Ticket from "../../../models/Ticket";

import Message from "../../../models/Message";
import VerifyQuotedMessage from "./VerifyQuotedMessage";
import CreateMessageService from "../../MessageServices/CreateMessageService";
import { logger as winstonLogger } from "../../../utils/logger";
import { getWbot } from "../../../libs/wbot";
import AppError from "../../../errors/AppError";

const writeFileAsync = promisify(writeFile);

// Compatible message interface that works with both whatsapp-web.js and Baileys
interface CompatibleMessage {
  id: {
    id: string;
    fromMe: boolean;
    remote: string;
    _serialized: string;
  };
  from: string;
  to: string;
  body: string;
  type: string;
  timestamp: number;
  hasMedia: boolean;
  mediaType?: string;
  hasQuotedMsg: boolean;
  quotedMsg?: {
    id: string;
    body: string;
    from: string;
  };
  author?: string;
  fromMe: boolean;
  ack?: number;
  // Store the original Baileys message for media download
  _baileysMessage?: proto.IWebMessageInfo;
}

/**
 * Get media type from Baileys message
 */
const getMediaType = (message: proto.IMessage | null | undefined): string | null => {
  if (!message) return null;
  
  if (message.imageMessage) return "image";
  if (message.videoMessage) return "video";
  if (message.documentMessage) return "document";
  if (message.audioMessage) return "audio";
  if (message.stickerMessage) return "sticker";
  
  return null;
};

/**
 * Get mimetype from Baileys message
 */
const getMimetype = (message: proto.IMessage | null | undefined): string => {
  if (!message) return "application/octet-stream";
  
  if (message.imageMessage?.mimetype) return message.imageMessage.mimetype;
  if (message.videoMessage?.mimetype) return message.videoMessage.mimetype;
  if (message.documentMessage?.mimetype) return message.documentMessage.mimetype;
  if (message.audioMessage?.mimetype) return message.audioMessage.mimetype;
  if (message.stickerMessage?.mimetype) return message.stickerMessage.mimetype;
  
  return "application/octet-stream";
};

/**
 * Get filename from Baileys message or generate one
 */
const getFilename = (message: proto.IMessage | null | undefined, mimetype: string): string => {
  if (!message) {
    const ext = mimetype.split("/")[1]?.split(";")[0] || "bin";
    return `${new Date().getTime()}.${ext}`;
  }
  
  // Check for document filename
  if (message.documentMessage?.fileName) {
    return message.documentMessage.fileName;
  }
  
  // Generate filename from mimetype
  const ext = mimetype.split("/")[1]?.split(";")[0] || "bin";
  return `${new Date().getTime()}.${ext}`;
};

/**
 * Download media with retry logic
 */
const downloadMediaWithRetry = async (
  msg: proto.IWebMessageInfo,
  whatsappId: number,
  tenantId: number,
  mediaType?: string,
  maxRetries: number = 2
): Promise<Buffer | null> => {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const session = getWbot(whatsappId);
      
      // Create a minimal pino logger for Baileys
      const pinoLogger: Logger = {
        level: "error",
        fatal: (msg: any) => winstonLogger.error(msg),
        error: (msg: any) => winstonLogger.error(msg),
        warn: (msg: any) => winstonLogger.warn(msg),
        info: (msg: any) => winstonLogger.info(msg),
        debug: (msg: any) => winstonLogger.debug(msg),
        trace: (msg: any) => winstonLogger.debug(msg),
        silent: () => {},
        child: () => pinoLogger
      } as any;
      
      const buffer = await downloadMediaMessage(
        msg,
        "buffer",
        {},
        {
          logger: pinoLogger,
          reuploadRequest: session.sock.updateMediaMessage
        }
      );
      
      return buffer as Buffer;
    } catch (error) {
      lastError = error as Error;
      winstonLogger.warn({
        operation: 'media_download_retry',
        message: `Media download attempt ${attempt} failed`,
        sessionId: whatsappId,
        tenantId,
        messageId: msg.key.id,
        mediaType,
        attempt,
        maxRetries,
        error: lastError.message,
        stack: lastError.stack
      });
      
      // Wait before retry (exponential backoff)
      if (attempt < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }
  
  // All retries failed
  winstonLogger.error({
    operation: 'media_download_failed',
    message: 'Failed to download media after all retries',
    sessionId: whatsappId,
    tenantId,
    messageId: msg.key.id,
    mediaType,
    maxRetries,
    error: lastError?.message,
    stack: lastError?.stack
  });
  
  return null;
};

const VerifyMediaMessage = async (
  msg: CompatibleMessage,
  ticket: Ticket,
  contact: Contact
): Promise<Message | void> => {
  try {
    const quotedMsg = await VerifyQuotedMessage(msg);
    
    // Get the original Baileys message for media download
    const baileysMessage = msg._baileysMessage;
    
    if (!baileysMessage) {
      winstonLogger.error({
        operation: 'VerifyMediaMessage',
        message: 'No Baileys message found for media download',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        messageId: msg.id.id,
        ticketId: ticket.id
      });
      return;
    }
    
    const mediaType = getMediaType(baileysMessage.message);
    
    if (!mediaType) {
      winstonLogger.warn({
        operation: 'VerifyMediaMessage',
        message: 'Message does not contain media',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        messageId: msg.id.id,
        ticketId: ticket.id
      });
      return;
    }
    
    // Download media with retry logic
    const mediaBuffer = await downloadMediaWithRetry(
      baileysMessage,
      ticket.whatsappId,
      ticket.tenantId,
      mediaType
    );
    
    if (!mediaBuffer) {
      winstonLogger.error({
        operation: 'VerifyMediaMessage',
        message: 'ERR_WAPP_DOWNLOAD_MEDIA: Failed to download media',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        messageId: msg.id.id,
        ticketId: ticket.id,
        mediaType
      });
      
      // Continue processing without media - create message record without media
      // This allows the system to continue functioning even if media download fails
      const messageData = {
        messageId: msg.id.id,
        ticketId: ticket.id,
        contactId: msg.fromMe ? undefined : contact.id,
        body: "[Media download failed]",
        fromMe: msg.fromMe,
        read: msg.fromMe,
        mediaUrl: undefined,
        mediaType: undefined,
        quotedMsgId: quotedMsg?.id,
        timestamp: msg.timestamp,
        status: msg.fromMe ? "sended" : "received"
      };
      
      await ticket.update({
        lastMessage: "[Media download failed]",
        lastMessageAt: new Date().getTime(),
        answered: msg.fromMe || false
      });
      
      const newMessage = await CreateMessageService({
        messageData,
        tenantId: ticket.tenantId
      });
      
      return newMessage;
    }
    
    // Get media metadata
    const mimetype = getMimetype(baileysMessage.message);
    const filename = getFilename(baileysMessage.message, mimetype);
    
    // Extract message body (caption for media) - already in msg.body from transformation
    const body = msg.body || filename;
    
    // Save media to filesystem
    try {
      await writeFileAsync(
        join(__dirname, "..", "..", "..", "..", "public", filename),
        mediaBuffer
      );
      
      winstonLogger.info({
        operation: 'media_save',
        message: 'Media saved successfully',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        messageId: msg.id.id,
        ticketId: ticket.id,
        filename,
        mediaType
      });
    } catch (err) {
      winstonLogger.error({
        operation: 'media_save',
        message: 'Failed to save media to filesystem',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        messageId: msg.id.id,
        ticketId: ticket.id,
        filename,
        mediaType,
        error: (err as Error).message,
        stack: (err as Error).stack
      });
      
      // Throw error as this is a critical failure
      throw new AppError("ERR_SAVING_MEDIA", 500);
    }
    
    // Create message record
    const messageData = {
      messageId: msg.id.id,
      ticketId: ticket.id,
      contactId: msg.fromMe ? undefined : contact.id,
      body,
      fromMe: msg.fromMe,
      read: msg.fromMe,
      mediaUrl: filename,
      mediaType: mimetype.split("/")[0],
      quotedMsgId: quotedMsg?.id,
      timestamp: msg.timestamp,
      status: msg.fromMe ? "sended" : "received"
    };
    
    await ticket.update({
      lastMessage: body,
      lastMessageAt: new Date().getTime(),
      answered: msg.fromMe || false
    });
    
    const newMessage = await CreateMessageService({
      messageData,
      tenantId: ticket.tenantId
    });
    
    return newMessage;
  } catch (error) {
    // Catch any unexpected errors
    winstonLogger.error({
      operation: 'VerifyMediaMessage',
      message: 'Unexpected error in VerifyMediaMessage',
      sessionId: ticket.whatsappId,
      tenantId: ticket.tenantId,
      messageId: msg.id.id,
      ticketId: ticket.id,
      error: (error as Error).message,
      stack: (error as Error).stack
    });
    
    // Re-throw if it's an AppError, otherwise continue processing
    if (error instanceof AppError) {
      throw error;
    }
    
    // For other errors, log and return undefined to continue processing
    return undefined;
  }
};

export default VerifyMediaMessage;
