/* eslint-disable no-restricted-syntax */
/* eslint-disable no-await-in-loop */
import { Op } from "sequelize";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { logger } from "../../utils/logger";
import Contact from "../../models/Contact";
import SendMessage from "./SendMessage";
import SendMessageSystemProxy from "../../helpers/SendMessageSystemProxy";
// import SetTicketMessagesAsRead from "../../helpers/SetTicketMessagesAsRead";

/**
 * SendMessagesSchenduleWbot - Processes scheduled messages
 * 
 * This service fetches pending scheduled messages and sends them through
 * the appropriate channel (WhatsApp via Baileys, Instagram, or Telegram).
 * 
 * Requirements: 14.5 - Maintain backward compatibility with existing services
 */

const SendMessagesSchenduleWbot = async (): Promise<void> => {
  const currentDate = new Date(
    new Date().toLocaleString("en-US", {
      timeZone: process.env.TIMEZONE || "America/Sao_Paulo"
    })
  );
  const twentyFourHoursAgo = new Date(
    currentDate.getTime() - 24 * 60 * 60 * 1000
  );

  const where = {
    fromMe: true,
    messageId: { [Op.is]: null },
    status: "pending",
    scheduleDate: {
      [Op.lte]: currentDate, // Menor ou igual à data atual
      [Op.gte]: twentyFourHoursAgo
    }
  };
  const messages = await Message.findAll({
    where,
    include: [
      {
        model: Contact,
        as: "contact"
      },
      {
        model: Ticket,
        as: "ticket",
        where: {
          status: ["open", "pending"]
        },
        include: ["contact"]
      },
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      }
    ],
    order: [["createdAt", "ASC"]]
  });

  for (const message of messages) {
    logger.info({
      message: "Processing scheduled message",
      messageId: message.id,
      tenantId: message.tenantId,
      channel: message.ticket.channel,
      scheduleDate: message.scheduleDate
    });

    if (message.ticket.channel !== "whatsapp") {
      // Handle non-WhatsApp channels (Instagram, Telegram)
      try {
        const sent = await SendMessageSystemProxy({
          ticket: message.ticket,
          messageData: message.toJSON(),
          media: null,
          userId: message.userId
        });

        await message.update({
          messageId: sent.id?.id || sent.messageId,
          status: "sended",
          ack: 2,
          userId: message.userId
        });

        logger.info({
          message: "Scheduled message sent successfully",
          messageId: message.id,
          tenantId: message.tenantId,
          channel: message.ticket.channel,
          sentMessageId: sent.id?.id || sent.messageId
        });
      } catch (error) {
        logger.error({
          message: "Error sending scheduled message via non-WhatsApp channel",
          error: error.message,
          stack: error.stack,
          messageId: message.id,
          tenantId: message.tenantId,
          channel: message.ticket.channel,
          ticketId: message.ticket.id
        });
      }
    } else {
      // Handle WhatsApp channel via Baileys (Requirement 14.5)
      try {
        await SendMessage(message);
        
        logger.info({
          message: "Scheduled WhatsApp message sent successfully",
          messageId: message.id,
          tenantId: message.tenantId,
          ticketId: message.ticket.id,
          whatsappId: message.ticket.whatsappId
        });
      } catch (error) {
        logger.error({
          message: "Error sending scheduled WhatsApp message",
          error: error.message,
          stack: error.stack,
          messageId: message.id,
          tenantId: message.tenantId,
          ticketId: message.ticket.id,
          whatsappId: message.ticket.whatsappId
        });
      }
    }
  }
};

export default SendMessagesSchenduleWbot;
