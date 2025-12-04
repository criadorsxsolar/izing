import { proto } from "@whiskeysockets/baileys";
import AppError from "../../errors/AppError";
import GetTicketWbot from "../../helpers/GetTicketWbot";
import GetWbotMessage from "../../helpers/GetWbotMessage";
import { serializeBaileysMessageId, deserializeMessageId } from "../../helpers/BaileysSerializeWbotMsgId";
import { formatJid, ChatType } from "../../helpers/BaileysJidUtils";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import UserMessagesLog from "../../models/UserMessagesLog";
import { logger } from "../../utils/logger";
// import { StartWhatsAppSessionVerify } from "./StartWhatsAppSessionVerify";

interface Request {
  body: string;
  ticket: Ticket;
  quotedMsg?: Message;
  userId?: number | string | undefined;
}

// Return type compatible with existing code
interface SentMessage {
  id: {
    id: string;
    fromMe: boolean;
    remote: string;
    _serialized: string;
  };
  body: string;
  timestamp: number;
  from: string;
  to: string;
}

const SendWhatsAppMessage = async ({
  body,
  ticket,
  quotedMsg,
  userId
}: Request): Promise<SentMessage> => {
  const wbot = await GetTicketWbot(ticket);
  const { sock } = wbot;

  try {
    // Format JID using formatJid utility (Requirement 6.1, 6.2)
    const jid = formatJid(
      ticket.contact.number,
      ticket.isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL
    );

    // Handle quoted message if provided (Requirement 3.3)
    let quotedContext: any = undefined;
    if (quotedMsg) {
      await GetWbotMessage(ticket, quotedMsg.id);
      
      // Deserialize the quoted message ID to get the message key
      const quotedMsgId = quotedMsg.messageId;
      const deserialized = deserializeMessageId(quotedMsgId);
      
      if (deserialized) {
        quotedContext = {
          key: {
            remoteJid: deserialized.remoteJid,
            fromMe: deserialized.fromMe,
            id: deserialized.messageId
          }
        };
      }
    }

    // Prepare message content for Baileys
    const messageContent: any = {
      text: body
    };

    // Add quoted message context if available
    if (quotedContext) {
      messageContent.contextInfo = {
        stanzaId: quotedContext.key.id,
        participant: quotedContext.key.remoteJid,
        quotedMessage: {
          conversation: quotedMsg?.body || ""
        }
      };
    }

    // Send "composing" presence before sending message (Requirements 13.4, 13.5)
    // This is optional and can be controlled by configuration
    try {
      await sock.sendPresenceUpdate("composing", jid);
    } catch (presenceErr) {
      // Log but don't fail if presence update fails
      logger.warn({
        operation: 'send_presence',
        message: 'Failed to send composing presence',
        sessionId: wbot.id,
        tenantId: wbot.tenantId,
        jid,
        error: presenceErr instanceof Error ? presenceErr.message : String(presenceErr),
        stack: presenceErr instanceof Error ? presenceErr.stack : undefined
      });
    }

    // Send message using Baileys sendMessage (Requirement 3.2)
    const sentMessage = await sock.sendMessage(jid, messageContent, {
      // Disable link preview for performance
      // (fix: send a message takes 2 seconds when there's a link on message body)
    });

    // Send "paused" presence after message sent (Requirements 13.4, 13.5)
    try {
      await sock.sendPresenceUpdate("paused", jid);
    } catch (presenceErr) {
      // Log but don't fail if presence update fails
      logger.warn({
        operation: 'send_presence',
        message: 'Failed to send paused presence',
        sessionId: wbot.id,
        tenantId: wbot.tenantId,
        jid,
        error: presenceErr instanceof Error ? presenceErr.message : String(presenceErr),
        stack: presenceErr instanceof Error ? presenceErr.stack : undefined
      });
    }

    // Update ticket with last message info
    await ticket.update({
      lastMessage: body,
      lastMessageAt: new Date().getTime()
    });

    // Log user message if userId provided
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
        operation: 'create_user_message_log',
        message: 'Error creating user message log',
        sessionId: wbot.id,
        tenantId: wbot.tenantId,
        userId,
        ticketId: ticket.id,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
    }

    // Return serialized message ID for tracking (Requirement 3.4)
    const serializedId = serializeBaileysMessageId(sentMessage.key);
    
    // Create compatible return object
    const compatibleMessage: SentMessage = {
      id: {
        id: sentMessage.key.id || "",
        fromMe: sentMessage.key.fromMe || false,
        remote: sentMessage.key.remoteJid || "",
        _serialized: serializedId
      },
      body,
      timestamp: sentMessage.messageTimestamp 
        ? (typeof sentMessage.messageTimestamp === 'number' 
            ? sentMessage.messageTimestamp 
            : Number(sentMessage.messageTimestamp))
        : Date.now() / 1000,
      from: sentMessage.key.fromMe ? (sentMessage.key.participant || sentMessage.key.remoteJid || "") : jid,
      to: sentMessage.key.fromMe ? jid : (sentMessage.key.participant || sentMessage.key.remoteJid || "")
    };

    return compatibleMessage;
  } catch (err) {
    // Implement error handling with AppError (Requirement 3.5)
    logger.error({
      operation: 'SendWhatsAppMessage',
      message: 'Error sending WhatsApp message',
      sessionId: wbot.id,
      tenantId: wbot.tenantId,
      ticketId: ticket.id,
      contactNumber: ticket.contact.number,
      body: body.substring(0, 100), // Log first 100 chars of message
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined
    });
    // await StartWhatsAppSessionVerify(ticket.whatsappId, err);
    throw new AppError("ERR_SENDING_WAPP_MSG");
  }
};

export default SendWhatsAppMessage;
