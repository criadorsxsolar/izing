import { join } from "path";
import { readFileSync } from "fs";
import { WASocket } from "@whiskeysockets/baileys";
import Message from "../../models/Message";
import MessagesOffLine from "../../models/MessageOffLine";
import Ticket from "../../models/Ticket";
import { logger } from "../../utils/logger";
import SendWhatsAppMessage from "./SendWhatsAppMessage";
import { getIO } from "../../libs/socket";
import UserMessagesLog from "../../models/UserMessagesLog";
import { formatJid, ChatType } from "../../helpers/BaileysJidUtils";

interface Session {
  id: number;
  sock: WASocket;
  tenantId: number;
}

/**
 * Send offline messages using Baileys
 * Requirements: 14.5
 * 
 * @param session - Baileys session object
 * @param tenantId - Tenant ID for multi-tenancy
 */
const SendOffLineMessagesWbot = async (
  session: Session,
  tenantId: number | string
): Promise<void> => {
  try {
    logger.info({
      message: "Starting offline message sending",
      sessionId: session.id,
      tenantId,
      context: "SendOffLineMessagesWbot"
    });

    const messages = await MessagesOffLine.findAll({
      include: [
        "contact",
        {
          model: Ticket,
          as: "ticket",
          where: { tenantId },
          include: ["contact"]
        },
        {
          model: Message,
          as: "quotedMsg",
          include: ["contact"]
        }
      ],
      order: [["updatedAt", "ASC"]]
    });

    const io = getIO();
    const sock = session.sock;

    await Promise.all(
      messages.map(async message => {
        try {
          logger.info({
            message: "Sending offline message",
            sessionId: session.id,
            tenantId,
            messageId: message.id,
            mediaType: message.mediaType,
            context: "SendOffLineMessagesWbot"
          });

          if (message.mediaType !== "chat" && message.mediaName) {
            // Handle media messages with Baileys
            const customPath = join(__dirname, "..", "..", "..", "public");
            const mediaPath = join(
              process.env.PATH_OFFLINE_MEDIA || customPath,
              message.mediaName
            );

            // Read media file as buffer
            const mediaBuffer = readFileSync(mediaPath);
            const { number } = message.ticket.contact;
            
            // Format JID correctly for Baileys
            const jid = formatJid(
              number, 
              message.ticket.isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL
            );

            // Determine media type and send accordingly
            let messageContent: any;
            
            if (message.mediaType === "image") {
              messageContent = {
                image: mediaBuffer,
                caption: message.body || ""
              };
            } else if (message.mediaType === "video") {
              messageContent = {
                video: mediaBuffer,
                caption: message.body || ""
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
                fileName: message.mediaName,
                mimetype: "application/octet-stream"
              };
            }

            // Send message using Baileys
            const sentMessage = await sock.sendMessage(jid, messageContent);

            // Log user message if userId exists
            if (message.userId && sentMessage.key.id) {
              try {
                await UserMessagesLog.create({
                  messageId: sentMessage.key.id,
                  userId: message.userId,
                  ticketId: message.ticketId
                });
              } catch (logError) {
                logger.error({
                  message: "Error creating user message log",
                  error: logError,
                  sessionId: session.id,
                  tenantId,
                  messageId: sentMessage.key.id,
                  context: "SendOffLineMessagesWbot"
                });
              }
            }
          } else {
            // Handle text messages using existing service
            await SendWhatsAppMessage({
              body: message.body,
              ticket: message.ticket,
              quotedMsg: message.quotedMsg,
              userId: message.userId
            });
          }

          // Delete offline message after successful send
          await MessagesOffLine.destroy({ where: { id: message.id } });

          // Emit Socket.IO event to notify frontend
          io.to(`${tenantId}-${message.ticketId.toString()}`).emit(
            `${tenantId}-appMessage`,
            {
              action: "delete",
              message
            }
          );

          logger.info({
            message: "Offline message sent successfully",
            sessionId: session.id,
            tenantId,
            messageId: message.id,
            context: "SendOffLineMessagesWbot"
          });

        } catch (messageError) {
          logger.error({
            message: "Error sending offline message",
            error: messageError,
            sessionId: session.id,
            tenantId,
            messageId: message.id,
            context: "SendOffLineMessagesWbot"
          });
        }
      })
    );

    logger.info({
      message: "Offline message sending completed",
      sessionId: session.id,
      tenantId,
      totalMessages: messages.length,
      context: "SendOffLineMessagesWbot"
    });

  } catch (error) {
    logger.error({
      message: "Error in offline message sending process",
      error,
      sessionId: session.id,
      tenantId,
      context: "SendOffLineMessagesWbot"
    });
  }
};

export default SendOffLineMessagesWbot;
