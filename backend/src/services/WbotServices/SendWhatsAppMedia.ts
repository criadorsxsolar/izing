import fs from "fs";
import { proto } from "@whiskeysockets/baileys";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import Ticket from "../../models/Ticket";
import UserMessagesLog from "../../models/UserMessagesLog";
import { logger } from "../../utils/logger";
import { formatContactJid } from "../../helpers/BaileysJidUtils";
import { serializeBaileysMessage } from "../../helpers/BaileysSerializeWbotMsgId";

interface Request {
  media: Express.Multer.File;
  ticket: Ticket;
  userId: number | string | undefined;
}

/**
 * Send media message via WhatsApp using Baileys
 * Supports: images, videos, documents, audio (regular and PTT)
 * Requirements: 4.2, 4.3, 4.4, 4.5
 */
const SendWhatsAppMedia = async ({
  media,
  ticket,
  userId
}: Request): Promise<proto.IWebMessageInfo> => {
  try {
    const session = await GetTicketWbot(ticket);
    const { sock } = session;

    // Format the JID based on whether it's a group or individual
    const jid = formatContactJid(ticket.contact.number, ticket.isGroup);

    // Read media file as Buffer
    const mediaBuffer = fs.readFileSync(media.path);

    // Determine media type and prepare content
    let messageContent: any;
    const mimetype = media.mimetype || "application/octet-stream";

    // Task 9.2: Implement image sending
    if (mimetype.startsWith("image/")) {
      messageContent = {
        image: mediaBuffer,
        caption: media.filename,
        mimetype
      };
    }
    // Task 9.5: Implement video sending
    else if (mimetype.startsWith("video/")) {
      messageContent = {
        video: mediaBuffer,
        caption: media.filename,
        mimetype
      };
    }
    // Task 9.4: Implement audio sending (with PTT support)
    else if (mimetype.startsWith("audio/")) {
      // Check if it's a voice message (PTT - push-to-talk)
      const isPTT = mimetype.includes("ogg") || mimetype.includes("opus");
      messageContent = {
        audio: mediaBuffer,
        mimetype,
        ptt: isPTT
      };
    }
    // Task 9.3: Implement document sending
    else {
      messageContent = {
        document: mediaBuffer,
        mimetype,
        fileName: media.filename
      };
    }

    // Send "composing" presence before sending media (Requirements 13.4, 13.5)
    try {
      await sock.sendPresenceUpdate("composing", jid);
    } catch (presenceErr) {
      // Log but don't fail if presence update fails
      logger.warn({
        operation: 'send_presence',
        message: 'Failed to send composing presence',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        jid,
        mediaType: media.mimetype,
        error: presenceErr instanceof Error ? presenceErr.message : String(presenceErr),
        stack: presenceErr instanceof Error ? presenceErr.stack : undefined
      });
    }

    // Send the message using Baileys
    const sentMessage = await sock.sendMessage(jid, messageContent);

    // Send "paused" presence after media sent (Requirements 13.4, 13.5)
    try {
      await sock.sendPresenceUpdate("paused", jid);
    } catch (presenceErr) {
      // Log but don't fail if presence update fails
      logger.warn({
        operation: 'send_presence',
        message: 'Failed to send paused presence',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        jid,
        mediaType: media.mimetype,
        error: presenceErr instanceof Error ? presenceErr.message : String(presenceErr),
        stack: presenceErr instanceof Error ? presenceErr.stack : undefined
      });
    }

    // Update ticket with last message info
    await ticket.update({
      lastMessage: media.filename,
      lastMessageAt: new Date().getTime()
    });

    // Log the message for user tracking
    try {
      if (userId && sentMessage.key.id) {
        await UserMessagesLog.create({
          messageId: sentMessage.key.id,
          userId,
          ticketId: ticket.id
        });
      }
    } catch (error) {
      logger.error({
        operation: 'create_message_log',
        message: 'Error creating message log',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        userId,
        ticketId: ticket.id,
        mediaType: media.mimetype,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
    }

    // Clean up the temporary file
    try {
      fs.unlinkSync(media.path);
    } catch (unlinkError) {
      logger.warn({
        operation: 'cleanup_temp_file',
        message: 'Failed to delete temporary media file',
        sessionId: ticket.whatsappId,
        tenantId: ticket.tenantId,
        path: media.path,
        mediaType: media.mimetype,
        error: unlinkError instanceof Error ? unlinkError.message : String(unlinkError),
        stack: unlinkError instanceof Error ? unlinkError.stack : undefined
      });
    }

    return sentMessage;
  } catch (err) {
    logger.error({
      operation: 'SendWhatsAppMedia',
      message: 'Failed to send WhatsApp media',
      sessionId: ticket.whatsappId,
      tenantId: ticket.tenantId,
      ticketId: ticket.id,
      contactNumber: ticket.contact.number,
      isGroup: ticket.isGroup,
      mediaType: media.mimetype,
      mediaFilename: media.filename,
      mediaPath: media.path,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined
    });
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};

export default SendWhatsAppMedia;
