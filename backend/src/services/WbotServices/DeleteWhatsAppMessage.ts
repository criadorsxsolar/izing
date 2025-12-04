import AppError from "../../errors/AppError";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { getIO } from "../../libs/socket";
import { getWbot } from "../../libs/wbot";
import { createMessageKeyFromSerialized } from "../../helpers/BaileysSerializeWbotMsgId";
import { logger } from "../../utils/logger";
import { proto } from "@whiskeysockets/baileys";

/**
 * Delete a WhatsApp message using Baileys
 * Requirements: 12.1, 12.2, 12.3, 12.5
 */
const DeleteWhatsAppMessage = async (
  id: string,
  messageId: string,
  tenantId: string | number
): Promise<void> => {
  // Handle messages without messageId (local messages)
  if (!messageId || messageId === "null") {
    await Message.update(
      {
        isDeleted: true,
        status: "canceled"
      },
      { where: { id } }
    );
    const message = await Message.findByPk(id, {
      include: [
        {
          model: Ticket,
          as: "ticket",
          include: ["contact"],
          where: { tenantId }
        }
      ]
    });
    if (message) {
      const io = getIO();
      io.to(`tenant:${tenantId}:${message.ticket.id}`).emit(
        `tenant:${tenantId}:appMessage`,
        {
          action: "update",
          message,
          ticket: message.ticket,
          contact: message.ticket.contact
        }
      );
    }
    return;
  }

  // Find the message in database
  const message = await Message.findOne({
    where: { messageId },
    include: [
      {
        model: Ticket,
        as: "ticket",
        include: ["contact"],
        where: { tenantId }
      }
    ]
  });

  if (!message) {
    throw new AppError("No message found with this ID.");
  }

  const { ticket } = message;

  try {
    // Get the Baileys session
    const session = getWbot(ticket.whatsappId);
    const sock = session.sock;

    // Deserialize message ID to get message key (Requirement 12.1)
    const messageKey = createMessageKeyFromSerialized(messageId);

    if (!messageKey) {
      logger.error({
        message: "Failed to deserialize message ID",
        messageId,
        sessionId: ticket.whatsappId,
        tenantId,
        context: "DeleteWhatsAppMessage"
      });
      throw new AppError("ERROR_INVALID_MESSAGE_ID");
    }

    // Check message timestamp for delete time limit (Requirement 12.5)
    const messageTimestamp = message.timestamp;
    const currentTimestamp = Date.now();
    const timeDifferenceHours = (currentTimestamp - Number(messageTimestamp)) / (1000 * 60 * 60);
    const deleteTimeLimit = 48; // WhatsApp's time limit in hours

    if (timeDifferenceHours > deleteTimeLimit) {
      logger.warn({
        message: "Message exceeds delete time limit",
        messageId,
        sessionId: ticket.whatsappId,
        tenantId,
        timeDifferenceHours,
        deleteTimeLimit,
        context: "DeleteWhatsAppMessage"
      });
      // Fall back to "delete for me" by just updating database
      await message.update({ isDeleted: true });

      const io = getIO();
      io.to(`tenant:${tenantId}:${message.ticket.id}`).emit(
        `tenant:${tenantId}:appMessage`,
        {
          action: "update",
          message,
          contact: ticket.contact
        }
      );
      return;
    }

    // Send delete message using Baileys (Requirement 12.1)
    // Use sock.sendMessage with delete protocol message
    await sock.sendMessage(messageKey.remoteJid!, {
      delete: messageKey
    });

    logger.info({
      message: "Message deleted successfully",
      messageId,
      sessionId: ticket.whatsappId,
      tenantId,
      context: "DeleteWhatsAppMessage"
    });

    // Update message status in database to "deleted" (Requirement 12.2)
    await message.update({ isDeleted: true });

    // Emit Socket.IO event for UI update
    const io = getIO();
    io.to(`tenant:${tenantId}:${message.ticket.id}`).emit(
      `tenant:${tenantId}:appMessage`,
      {
        action: "update",
        message,
        contact: ticket.contact
      }
    );
  } catch (err) {
    // Handle delete error gracefully (Requirement 12.3)
    logger.error({
      message: "Failed to delete WhatsApp message",
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined,
      messageId,
      sessionId: ticket.whatsappId,
      tenantId,
      context: "DeleteWhatsAppMessage"
    });
    
    // Return AppError with appropriate message (Requirement 12.3)
    throw new AppError("ERR_DELETE_WAPP_MSG");
  }
};

export default DeleteWhatsAppMessage;
