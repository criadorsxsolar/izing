import { WASocket, DisconnectReason } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";

import { getIO } from "../../libs/socket";
import Whatsapp from "../../models/Whatsapp";
import { logger } from "../../utils/logger";
import { StartWhatsAppSession } from "./StartWhatsAppSession";

interface Session {
  id: number;
  sock: WASocket;
  tenantId: number;
}

const wbotMonitor = async (
  session: Session,
  whatsapp: Whatsapp
): Promise<void> => {
  const io = getIO();
  const sessionName = whatsapp.name;
  const { sock } = session;

  try {
    // Monitor connection state changes (Requirement 9.3)
    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect } = update;
      
      logger.info({
        operation: 'wbotMonitor',
        message: 'Connection state change',
        sessionName,
        sessionId: whatsapp.id,
        tenantId: whatsapp.tenantId,
        connection
      });

      // Handle connection state changes
      if (connection === "connecting") {
        try {
          await whatsapp.update({ status: "OPENING" });
        } catch (err) {
          logger.error({
            operation: 'wbotMonitor',
            message: 'Error updating status to OPENING',
            sessionName,
            sessionId: whatsapp.id,
            tenantId: whatsapp.tenantId,
            error: err instanceof Error ? err.message : String(err)
          });
        }

        io.emit(`${whatsapp.tenantId}:whatsappSession`, {
          action: "update",
          session: whatsapp
        });
      }

      if (connection === "open") {
        try {
          await whatsapp.update({ status: "CONNECTED" });
        } catch (err) {
          logger.error({
            operation: 'wbotMonitor',
            message: 'Error updating status to CONNECTED',
            sessionName,
            sessionId: whatsapp.id,
            tenantId: whatsapp.tenantId,
            error: err instanceof Error ? err.message : String(err)
          });
        }

        io.emit(`${whatsapp.tenantId}:whatsappSession`, {
          action: "update",
          session: whatsapp
        });
      }

      // Handle disconnection
      if (connection === "close") {
        const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
        const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
        
        logger.info({
          operation: 'wbotMonitor',
          message: 'Session disconnected',
          sessionName,
          sessionId: whatsapp.id,
          tenantId: whatsapp.tenantId,
          statusCode,
          shouldReconnect
        });

        // If logged out, don't reconnect
        if (statusCode === DisconnectReason.loggedOut) {
          try {
            await whatsapp.update({
              status: "DISCONNECTED",
              session: "",
              qrcode: null
            });
          } catch (err) {
            logger.error({
              operation: 'wbotMonitor',
              message: 'Error updating status to DISCONNECTED',
              sessionName,
              sessionId: whatsapp.id,
              tenantId: whatsapp.tenantId,
              error: err instanceof Error ? err.message : String(err)
            });
          }

          io.emit(`${whatsapp.tenantId}:whatsappSession`, {
            action: "update",
            session: whatsapp
          });
        } else if (shouldReconnect) {
          // Attempt reconnection for unexpected disconnections
          logger.info({
            operation: 'wbotMonitor',
            message: 'Attempting to reconnect session',
            sessionName,
            sessionId: whatsapp.id,
            tenantId: whatsapp.tenantId
          });

          try {
            await whatsapp.update({
              status: "OPENING",
              session: "",
              qrcode: null
            });
            
            // Reconnect after a delay
            setTimeout(() => StartWhatsAppSession(whatsapp), 2000);
          } catch (err) {
            logger.error({
              operation: 'wbotMonitor',
              message: 'Error during reconnection attempt',
              sessionName,
              sessionId: whatsapp.id,
              tenantId: whatsapp.tenantId,
              error: err instanceof Error ? err.message : String(err)
            });
          }

          io.emit(`${whatsapp.tenantId}:whatsappSession`, {
            action: "update",
            session: whatsapp
          });
        }
      }
    });
  } catch (err) {
    logger.error({
      operation: 'wbotMonitor',
      message: 'Error setting up monitor',
      sessionName,
      sessionId: whatsapp.id,
      tenantId: whatsapp.tenantId,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined
    });
  }
};

export default wbotMonitor;
