import { Op } from "sequelize";
// import { initInstaBot } from "../../libs/InstaBot";
import Whatsapp from "../../models/Whatsapp";
import { StartInstaBotSession } from "../InstagramBotServices/StartInstaBotSession";
import { StartMessengerBot } from "../MessengerChannelServices/StartMessengerBot";
import { StartTbotSession } from "../TbotServices/StartTbotSession";
import { StartWaba360 } from "../WABA360/StartWaba360";
import { StartWhatsAppSession } from "./StartWhatsAppSession";
import { logger } from "../../utils/logger";
// import { StartTbotSession } from "../TbotServices/StartTbotSession";

export const StartAllWhatsAppsSessions = async (): Promise<void> => {
  const whatsapps = await Whatsapp.findAll({
    where: {
      [Op.or]: [
        {
          [Op.and]: {
            type: {
              [Op.in]: ["instagram", "telegram", "waba", "messenger"]
            },
            status: {
              [Op.notIn]: ["DISCONNECTED"]
            }
          }
        },
        {
          [Op.and]: {
            type: "whatsapp"
          },
          status: {
            [Op.notIn]: ["DISCONNECTED", "qrcode"]
            // "DISCONNECTED"
          }
        }
      ],
      isActive: true
    }
  });
  const whatsappSessions = whatsapps.filter(w => w.type === "whatsapp");
  const telegramSessions = whatsapps.filter(
    w => w.type === "telegram" && !!w.tokenTelegram
  );
  const instagramSessions = whatsapps.filter(w => w.type === "instagram");
  const waba360Sessions = whatsapps.filter(w => w.type === "waba");
  const messengerSessions = whatsapps.filter(w => w.type === "messenger");

  // Initialize WhatsApp sessions with Baileys via initWbot
  // Handle errors gracefully per session to prevent one failure from affecting others
  if (whatsappSessions.length > 0) {
    whatsappSessions.forEach(whatsapp => {
      StartWhatsAppSession(whatsapp).catch(err => {
        logger.error({
          message: "Failed to start WhatsApp session",
          error: err.message,
          stack: err.stack,
          sessionId: whatsapp.id,
          tenantId: whatsapp.tenantId,
          sessionName: whatsapp.name
        });
        // Continue with other sessions even if this one fails
      });
    });
  }

  if (telegramSessions.length > 0) {
    telegramSessions.forEach(whatsapp => {
      StartTbotSession(whatsapp).catch(err => {
        logger.error({
          message: "Failed to start Telegram session",
          error: err.message,
          stack: err.stack,
          sessionId: whatsapp.id,
          tenantId: whatsapp.tenantId,
          sessionName: whatsapp.name
        });
      });
    });
  }

  if (waba360Sessions.length > 0) {
    waba360Sessions.forEach(channel => {
      if (channel.tokenAPI && channel.wabaBSP === "360") {
        StartWaba360(channel).catch(err => {
          logger.error({
            message: "Failed to start WABA 360 session",
            error: err.message,
            stack: err.stack,
            sessionId: channel.id,
            tenantId: channel.tenantId,
            sessionName: channel.name
          });
        });
      }
    });
  }

  if (instagramSessions.length > 0) {
    instagramSessions.forEach(channel => {
      if (channel.instagramKey) {
        StartInstaBotSession(channel).catch(err => {
          logger.error({
            message: "Failed to start Instagram session",
            error: err.message,
            stack: err.stack,
            sessionId: channel.id,
            tenantId: channel.tenantId,
            sessionName: channel.name
          });
        });
      }
    });
  }

  if (messengerSessions.length > 0) {
    messengerSessions.forEach(channel => {
      if (channel.tokenAPI) {
        StartMessengerBot(channel).catch(err => {
          logger.error({
            message: "Failed to start Messenger session",
            error: err.message,
            stack: err.stack,
            sessionId: channel.id,
            tenantId: channel.tenantId,
            sessionName: channel.name
          });
        });
      }
    });
  }
};
