import { join } from "path";
import { readFileSync } from "fs";
import { proto } from "@whiskeysockets/baileys";
import Message from "../../models/Message";
import { logger } from "../../utils/logger";
import { getWbot } from "../../libs/wbot";
import { formatJid } from "../../helpers/BaileysJidUtils";
import { serializeMessageId } from "../../helpers/BaileysSerializeWbotMsgId";
import AppError from "../../errors/AppError";

const SendMessage = async (message: Message): Promise<void> => {
  logger.info(`SendMessage: ${message.id}`);
  
  try {
    const { sock } = getWbot(message.ticket.whatsappId);
    const { ticket } = message;
    const contactNumber = message.contact.number;
    
    // Format JID using Baileys format (Requirement 14.5)
    const jid = formatJid(contactNumber, ticket.isGroup);

    // Prepare quoted message context if exists
    let quoted: proto.IMessage | undefined;
    if (message.quotedMsg) {
      // Build quoted message key for Baileys
      const quotedJid = formatJid(contactNumber, ticket.isGroup);
      quoted = {
        key: {
          remoteJid: quotedJid,
          fromMe: message.quotedMsg.fromMe,
          id: message.quotedMsg.messageId
        }
      } as proto.IMessage;
    }

    let sentMessage: proto.WebMessageInfo;

    // Handle media messages (Requirement 14.5)
    if (message.mediaType !== "chat" && message.mediaName) {
      const customPath = join(__dirname, "..", "..", "..", "public");
      const mediaPath = join(customPath, message.mediaName);
      const mediaBuffer = readFileSync(mediaPath);

      // Determine media type and prepare content
      let messageContent: any = {};
      
      if (message.mediaType === "image") {
        messageContent = {
          image: mediaBuffer,
          caption: message.body || undefined
        };
      } else if (message.mediaType === "video") {
        messageContent = {
          video: mediaBuffer,
          caption: message.body || undefined
        };
      } else if (message.mediaType === "audio" || message.mediaType === "ptt") {
        messageContent = {
          audio: mediaBuffer,
          ptt: message.mediaType === "ptt",
          mimetype: "audio/ogg; codecs=opus"
        };
      } else if (message.mediaType === "document") {
        messageContent = {
          document: mediaBuffer,
          fileName: message.mediaName,
          mimetype: "application/octet-stream"
        };
      } else {
        // Default to document for unknown types
        messageContent = {
          document: mediaBuffer,
          fileName: message.mediaName
        };
      }

      // Add quoted context if exists
      if (quoted) {
        messageContent.quoted = quoted;
      }

      sentMessage = await sock.sendMessage(jid, messageContent);
    } else {
      // Handle text messages (Requirement 14.5)
      const messageContent: any = {
        text: message.body
      };

      // Add quoted context if exists
      if (quoted) {
        messageContent.quoted = quoted;
      }

      sentMessage = await sock.sendMessage(jid, messageContent);
    }

    // Serialize message ID for database storage
    const messageId = serializeMessageId(sentMessage);

    // Update message in database
    const messageToUpdate = {
      messageId,
      status: "sended",
      ack: 1 // Sent status
    };

    await Message.update(messageToUpdate, { where: { id: message.id } });

    logger.info("rabbit::sendedMessage", messageId);
  } catch (error) {
    logger.error({
      message: "Error in SendMessage",
      error: error.message,
      stack: error.stack,
      messageId: message.id,
      tenantId: message.tenantId
    });
    throw new AppError("ERR_SENDING_MESSAGE", 500);
  }
};

export default SendMessage;
