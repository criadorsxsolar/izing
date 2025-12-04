/* eslint-disable no-restricted-syntax */
/* eslint-disable no-await-in-loop */
import { join } from "path";
import { readFileSync } from "fs";
import { proto, WASocket } from "@whiskeysockets/baileys";
import { Op } from "sequelize";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import { logger } from "../../utils/logger";
import { sleepRandomTime } from "../../utils/sleepRandomTime";
import Contact from "../../models/Contact";
import { formatJid, ChatType } from "../../helpers/BaileysJidUtils";
import { serializeBaileysMessage } from "../../helpers/BaileysSerializeWbotMsgId";
// import SetTicketMessagesAsRead from "../../helpers/SetTicketMessagesAsRead";

interface Session {
  id: number;
  sock: WASocket;
}

const SendMessagesSystemWbot = async (
  wbot: Session,
  tenantId: number | string
): Promise<void> => {
  const where = {
    fromMe: true,
    messageId: { [Op.is]: null },
    status: "pending",
    [Op.or]: [
      {
        scheduleDate: {
          [Op.lte]: new Date()
        }
      },
      {
        scheduleDate: { [Op.is]: null }
      }
    ]
  };
  const messages = await Message.findAll({
    where,
    include: [
      {
        model: Contact,
        as: "contact",
        where: {
          tenantId,
          number: {
            [Op.notIn]: ["", "null"]
          }
        }
      },
      {
        model: Ticket,
        as: "ticket",
        where: {
          tenantId,
          [Op.or]: {
            status: { [Op.ne]: "closed" },
            isFarewellMessage: true
          },
          channel: "whatsapp",
          whatsappId: wbot.id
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
  let sendedMessage: proto.WebMessageInfo | undefined;

  // logger.info(
  //   `SystemWbot SendMessages | Count: ${messages.length} | Tenant: ${tenantId} `
  // );

  for (const message of messages) {
    const { ticket } = message;
    const contactNumber = ticket.contact.number;
    
    // Format JID using Baileys format (Requirement 14.5)
    const jid = formatJid(
      contactNumber, 
      ticket.isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL
    );

    // Prepare quoted message context if exists
    let quoted: proto.IMessage | undefined;
    if (message.quotedMsg) {
      const quotedJid = formatJid(
        contactNumber, 
        ticket.isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL
      );
      quoted = {
        key: {
          remoteJid: quotedJid,
          fromMe: message.quotedMsg.fromMe,
          id: message.quotedMsg.messageId
        }
      } as proto.IMessage;
    }

    try {
      if (message.mediaType !== "chat" && message.mediaName) {
        const customPath = join(__dirname, "..", "..", "..", "public");
        const mediaPath = join(customPath, message.mediaName);
        const mediaBuffer = readFileSync(mediaPath);

        // Determine media type and prepare content (Requirement 14.5)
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

        sendedMessage = await wbot.sock.sendMessage(jid, messageContent);
        logger.info("sendMessage media");
      } else {
        // Handle text messages (Requirement 14.5)
        const messageContent: any = {
          text: message.body
        };

        // Add quoted context if exists
        if (quoted) {
          messageContent.quoted = quoted;
        }

        sendedMessage = await wbot.sock.sendMessage(jid, messageContent);
        logger.info("sendMessage text");
      }

      // Serialize message ID for database storage
      const messageId = sendedMessage ? serializeBaileysMessage(sendedMessage) : '';

      // Update message in database
      const messageToUpdate = {
        messageId,
        status: "sended",
        ack: 1 // Sent status
      };

      await Message.update(
        messageToUpdate,
        { where: { id: message.id } }
      );

      logger.info("Message Update");
      // await SetTicketMessagesAsRead(ticket);

      // delay para processamento da mensagem
      await sleepRandomTime({
        minMilliseconds: Number(process.env.MIN_SLEEP_INTERVAL || 500),
        maxMilliseconds: Number(process.env.MAX_SLEEP_INTERVAL || 2000)
      });

      logger.info("sendMessage", messageId);
    } catch (error) {
      const idMessage = message.id;
      const ticketId = message.ticket.id;

      if (error.code === "ENOENT") {
        await Message.destroy({
          where: { id: message.id }
        });
      }

      logger.error(
        `Error message is (tenant: ${tenantId} | Ticket: ${ticketId})`
      );
      logger.error(`Error send message (id: ${idMessage})::${error}`);
    }
  }
};

export default SendMessagesSystemWbot;
