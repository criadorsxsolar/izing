/* eslint-disable camelcase */
import {
  makeWASocket,
  WASocket,
  DisconnectReason,
  proto
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import { getIO } from "./socket";
import Whatsapp from "../models/Whatsapp";
import { logger } from "../utils/logger";
import SyncUnreadMessagesWbot from "../services/WbotServices/SyncUnreadMessagesWbot";
import AppError from "../errors/AppError";
import { loadAuthState, cleanupAuthState } from "./baileysAuthState";
import { getGroupMetadata } from "../helpers/GetGroupMetadata";

interface Session {
  id: number;
  sock: WASocket;
  tenantId: number;
}

const sessions: Session[] = [];

/**
 * Delete session authentication state files
 * @param id - The WhatsApp session ID
 */
export const apagarPastaSessao = async (id: number | string): Promise<void> => {
  try {
    await cleanupAuthState(id);
    logger.info({
      operation: 'apagarPastaSessao',
      message: 'Session auth state deleted',
      sessionId: id
    });
  } catch (error) {
    logger.error({
      operation: 'apagarPastaSessao',
      message: 'Error deleting session auth state',
      sessionId: id,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
  }
};

/**
 * Remove a WhatsApp session
 * Closes the Baileys socket connection gracefully and cleans up resources
 * @param whatsappId - The WhatsApp session ID
 */
export const removeWbot = (whatsappId: number): void => {
  try {
    const sessionIndex = sessions.findIndex(s => s.id === whatsappId);
    if (sessionIndex !== -1) {
      const session = sessions[sessionIndex];
      
      // Close the Baileys socket connection gracefully
      session.sock.end(undefined);
      
      // Remove all event listeners
      session.sock.ev.removeAllListeners();
      
      // Remove session from sessions array
      sessions.splice(sessionIndex, 1);
      
      logger.info({
        operation: 'removeWbot',
        message: 'Session removed successfully',
        sessionId: whatsappId
      });
    }
  } catch (err) {
    logger.error({
      operation: 'removeWbot',
      message: 'Error removing session',
      sessionId: whatsappId,
      error: err instanceof Error ? err.message : String(err),
      stack: err instanceof Error ? err.stack : undefined
    });
  }
};

/**
 * Initialize a WhatsApp session using Baileys
 * Creates a new Baileys socket connection with proper configuration
 * @param whatsapp - The Whatsapp model instance
 * @returns Promise resolving to Session object with socket and metadata
 */
export const initWbot = async (whatsapp: Whatsapp): Promise<Session> => {
  return new Promise(async (resolve, reject) => {
    try {
      const io = getIO();
      const sessionName = whatsapp.name;
      const { tenantId } = whatsapp;
      
      logger.info({
        operation: 'initWbot',
        message: 'Initializing Baileys session',
        sessionName,
        sessionId: whatsapp.id,
        tenantId
      });

      // Load authentication state
      const { state, saveCreds } = await loadAuthState(whatsapp.id);
      
      // Create Baileys socket with configuration
      const sock = makeWASocket({
        printQRInTerminal: false,
        browser: ["Ubuntu", "Chrome", "20.0.04"],
        auth: state,
        generateHighQualityLinkPreview: true,
        syncFullHistory: false,
        markOnlineOnConnect: true,
        getMessage: async () => undefined
      });

      // Create session object
      const session: Session = {
        id: whatsapp.id,
        sock,
        tenantId
      };

      // Handle connection updates
      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;
        
        logger.info({
          operation: 'connection.update',
          message: 'Session connection update',
          sessionName,
          sessionId: whatsapp.id,
          tenantId,
          connection,
          hasQR: !!qr
        });

        // Handle QR code generation (Requirements 2.1, 2.2)
        if (qr) {
          if (whatsapp.status === "CONNECTED") return;
          
          logger.info({
            operation: 'qr_generation',
            message: 'QR code generated',
            sessionName,
            sessionId: whatsapp.id,
            tenantId
          });
          
          await whatsapp.update({ qrcode: qr, status: "qrcode", retries: 0 });
          
          // Add session to sessions array if not already present
          const sessionIndex = sessions.findIndex(s => s.id === whatsapp.id);
          if (sessionIndex === -1) {
            sessions.push(session);
          }
          
          // Emit Socket.IO event for QR code (Requirement 2.2)
          io.emit(`${tenantId}:whatsappSession`, {
            action: "update",
            session: whatsapp
          });
        }

        // Handle connection open (ready) - Authentication success
        if (connection === "open") {
          logger.info({
            operation: 'authentication_success',
            message: 'Session ready - Authentication successful',
            sessionName,
            sessionId: whatsapp.id,
            tenantId
          });
          
          // Get user info
          const userInfo = sock.user;
          
          await whatsapp.update({
            status: "CONNECTED",
            qrcode: "",
            retries: 0,
            number: userInfo?.id?.split(":")[0] || "",
            phone: {
              waBrowserVersion: "20.0.04",
              waVersion: "2.2409.2",
              me: userInfo
            }
          });

          // Emit Socket.IO events for status changes (Requirement 9.3)
          io.emit(`${tenantId}:whatsappSession`, {
            action: "update",
            session: whatsapp
          });

          io.emit(`${tenantId}:whatsappSession`, {
            action: "readySession",
            session: whatsapp
          });

          // Add session to sessions array if not already present
          const sessionIndex = sessions.findIndex(s => s.id === whatsapp.id);
          if (sessionIndex === -1) {
            sessions.push(session);
          }

          // Send presence available
          await sock.sendPresenceUpdate("available");
          
          // Sync unread messages (Requirement 8.1)
          // Call after session is ready (connection === "open")
          SyncUnreadMessagesWbot(sock, tenantId, whatsapp.id);
          
          resolve(session);
        }

        // Handle connection close
        if (connection === "close") {
          const shouldReconnect = (lastDisconnect?.error as Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
          const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
          
          logger.info({
            operation: 'connection_close',
            message: 'Session closed',
            sessionName,
            sessionId: whatsapp.id,
            tenantId,
            statusCode,
            shouldReconnect
          });

          // Handle authentication failure (Requirement 2.4)
          if (statusCode === DisconnectReason.badSession || 
              statusCode === DisconnectReason.restartRequired) {
            logger.error({
              operation: 'authentication_failure',
              message: 'Authentication failure',
              sessionName,
              sessionId: whatsapp.id,
              tenantId,
              statusCode,
              reason: statusCode === DisconnectReason.badSession ? 'badSession' : 'restartRequired'
            });
            
            const maxAuthRetries = 3;
            const currentRetries = whatsapp.retries || 0;
            
            // Track retry count on auth failures
            if (currentRetries >= maxAuthRetries) {
              // Update status to DISCONNECTED after max retries
              logger.error({
                operation: 'authentication_max_retries',
                message: 'Maximum authentication retries reached',
                sessionName,
                sessionId: whatsapp.id,
                tenantId,
                maxRetries: maxAuthRetries,
                currentRetries
              });
              
              await whatsapp.update({
                status: "DISCONNECTED",
                retries: 0,
                session: ""
              });

              // Emit Socket.IO event for status change (Requirement 9.3)
              io.emit(`${tenantId}:whatsappSession`, {
                action: "update",
                session: whatsapp
              });
              
              // Clean up failed session
              await cleanupAuthState(whatsapp.id);
              removeWbot(whatsapp.id);
              
              reject(new Error(`Authentication failed after ${maxAuthRetries} attempts`));
            } else {
              // Increment retry count and update status
              await whatsapp.update({
                status: "DISCONNECTED",
                retries: currentRetries + 1
              });

              // Emit Socket.IO event for status change (Requirement 9.3)
              io.emit(`${tenantId}:whatsappSession`, {
                action: "update",
                session: whatsapp
              });
              
              // Remove session from array but don't clean up auth state yet
              removeWbot(whatsapp.id);
              
              reject(new Error(`Authentication failed (attempt ${currentRetries + 1}/${maxAuthRetries})`));
            }
          } else if (statusCode === DisconnectReason.loggedOut) {
            // Handle logout event (Requirement 9.2)
            logger.info({
              operation: 'logout',
              message: 'Session logged out',
              sessionName,
              sessionId: whatsapp.id,
              tenantId
            });
            
            await whatsapp.update({
              status: "DISCONNECTED",
              qrcode: "",
              retries: 0
            });

            // Emit Socket.IO event for status change (Requirement 9.3)
            io.emit(`${tenantId}:whatsappSession`, {
              action: "update",
              session: whatsapp
            });
            
            // Clean up auth state
            await cleanupAuthState(whatsapp.id);
            
            // Remove session from array
            removeWbot(whatsapp.id);
          } else if (shouldReconnect) {
            // Handle reconnection logic (Requirement 9.1, 9.5)
            logger.info({
              operation: 'reconnection_initiated',
              message: 'Session will attempt to reconnect',
              sessionName,
              sessionId: whatsapp.id,
              tenantId
            });
            
            // Update status to indicate reconnecting
            await whatsapp.update({
              status: "OPENING"
            });

            // Emit Socket.IO event for status change (Requirement 9.3)
            io.emit(`${tenantId}:whatsappSession`, {
              action: "update",
              session: whatsapp
            });
            
            // Implement exponential backoff reconnection
            const maxRetries = 5;
            const currentRetry = whatsapp.retries || 0;
            
            if (currentRetry < maxRetries) {
              const backoffDelay = Math.min(1000 * Math.pow(2, currentRetry), 30000); // Max 30 seconds
              
              logger.info({
                operation: 'reconnection_scheduled',
                message: 'Session reconnection scheduled',
                sessionName,
                sessionId: whatsapp.id,
                tenantId,
                backoffDelay,
                attempt: currentRetry + 1,
                maxRetries
              });
              
              await whatsapp.update({
                retries: currentRetry + 1
              });
              
              setTimeout(async () => {
                try {
                  logger.info({
                    operation: 'reconnection_attempt',
                    message: 'Attempting reconnection',
                    sessionName,
                    sessionId: whatsapp.id,
                    tenantId
                  });
                  await initWbot(whatsapp);
                } catch (error) {
                  logger.error({
                    operation: 'reconnection_failed',
                    message: 'Reconnection failed',
                    sessionName,
                    sessionId: whatsapp.id,
                    tenantId,
                    error: error instanceof Error ? error.message : String(error),
                    stack: error instanceof Error ? error.stack : undefined
                  });
                }
              }, backoffDelay);
            } else {
              // Maximum retry attempts reached (Requirement 9.5)
              logger.error({
                operation: 'reconnection_max_retries',
                message: 'Maximum reconnection attempts reached',
                sessionName,
                sessionId: whatsapp.id,
                tenantId,
                maxRetries
              });
              
              await whatsapp.update({
                status: "DISCONNECTED",
                retries: 0
              });

              // Emit Socket.IO event for status change
              io.emit(`${tenantId}:whatsappSession`, {
                action: "update",
                session: whatsapp
              });
              
              // Remove session from array
              removeWbot(whatsapp.id);
            }
          }
        }
      });

      // Handle credentials update
      sock.ev.on("creds.update", saveCreds);

      // Handle message receipt updates (acknowledgments) - Requirements 5.1, 5.2, 5.3, 5.4, 5.5
      sock.ev.on("message-receipt.update", async (receipts) => {
        try {
          for (const receipt of receipts) {
            const messageId = receipt.key.id;
            
            if (!messageId) {
              continue;
            }

            // Get the status from the receipt
            // The receipt contains userJid and timestamps, but we need to determine status
            // from the presence of readTimestamp, playedTimestamp, or receiptTimestamp
            let status: proto.WebMessageInfo.Status;
            
            if (receipt.receipt?.playedTimestamp) {
              status = proto.WebMessageInfo.Status.PLAYED;
            } else if (receipt.receipt?.readTimestamp) {
              status = proto.WebMessageInfo.Status.READ;
            } else if (receipt.receipt?.receiptTimestamp) {
              status = proto.WebMessageInfo.Status.DELIVERY_ACK;
            } else {
              status = proto.WebMessageInfo.Status.SERVER_ACK;
            }

            // Import HandleMsgAck dynamically to avoid circular dependencies
            const { default: HandleMsgAck } = await import("../services/WbotServices/helpers/HandleMsgAck");
            
            // Call HandleMsgAck with the message ID and status
            await HandleMsgAck(messageId, status, tenantId);
          }
        } catch (err) {
          logger.error({
            message: "Error handling message receipt update",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "message-receipt.update"
          });
        }
      });

      // Handle contact updates (Requirements 7.1)
      sock.ev.on("contacts.upsert", async (contacts) => {
        try {
          logger.info({
            message: "Contacts upsert event received",
            sessionId: whatsapp.id,
            tenantId,
            contactCount: contacts.length
          });

          // Import ImportContactsService dynamically to avoid circular dependencies
          const { default: ImportContactsService } = await import("../services/WbotServices/ImportContactsService");
          
          // Call ImportContactsService with the contacts
          await ImportContactsService(tenantId, contacts);
        } catch (err) {
          logger.error({
            message: "Error handling contacts upsert",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "contacts.upsert"
          });
          // Don't throw - contact sync failure shouldn't crash the session (Requirement 7.5)
        }
      });

      // Handle contact updates (Requirements 7.2, 7.3)
      sock.ev.on("contacts.update", async (contactUpdates) => {
        try {
          logger.info({
            message: "Contacts update event received",
            sessionId: whatsapp.id,
            tenantId,
            contactCount: contactUpdates.length
          });

          // Import ImportContactsService dynamically to avoid circular dependencies
          const { default: ImportContactsService } = await import("../services/WbotServices/ImportContactsService");
          
          // Convert partial contacts to full contacts for processing
          // Filter out contacts without id
          const fullContacts = contactUpdates
            .filter(c => c.id)
            .map(c => ({
              id: c.id!,
              name: c.name,
              notify: c.notify,
              verifiedName: c.verifiedName,
              imgUrl: c.imgUrl,
              status: c.status
            }));
          
          // Call ImportContactsService with the updated contacts
          await ImportContactsService(tenantId, fullContacts);
        } catch (err) {
          logger.error({
            message: "Error handling contacts update",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "contacts.update"
          });
          // Don't throw - contact sync failure shouldn't crash the session (Requirement 7.5)
        }
      });

      // Handle message updates (delete events) - Requirement 12.4
      sock.ev.on("messages.update", async (messageUpdates) => {
        try {
          for (const update of messageUpdates) {
            // Filter for delete type updates
            if (update.update?.message === null || update.update?.messageStubType === proto.WebMessageInfo.StubType.REVOKE) {
              const messageKey = update.key;
              
              if (!messageKey || !messageKey.id) {
                continue;
              }

              // Import serializeBaileysMessageId dynamically to avoid circular dependencies
              const { serializeBaileysMessageId } = await import("../helpers/BaileysSerializeWbotMsgId");
              
              // Serialize message ID to find message in database
              const serializedMessageId = serializeBaileysMessageId(messageKey);
              
              logger.info({
                message: "Message delete event received",
                messageId: serializedMessageId,
                sessionId: whatsapp.id,
                tenantId,
                context: "messages.update"
              });

              // Find message in database
              const Message = (await import("../models/Message")).default;
              const Ticket = (await import("../models/Ticket")).default;
              
              const message = await Message.findOne({
                where: { messageId: serializedMessageId },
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
                // Update message status to "deleted"
                await message.update({ isDeleted: true });

                // Emit Socket.IO event for UI update to tenant channel
                io.to(`tenant:${tenantId}:${message.ticket.id}`).emit(
                  `tenant:${tenantId}:appMessage`,
                  {
                    action: "update",
                    message,
                    ticket: message.ticket,
                    contact: message.ticket.contact
                  }
                );

                logger.info({
                  message: "Message marked as deleted in database",
                  messageId: serializedMessageId,
                  sessionId: whatsapp.id,
                  tenantId,
                  context: "messages.update"
                });
              }
            }
          }
        } catch (err) {
          logger.error({
            message: "Error handling message update",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "messages.update"
          });
          // Don't throw - message update failure shouldn't crash the session
        }
      });

      // Handle presence updates - Requirement 13.3
      sock.ev.on("presence.update", async (presenceUpdate) => {
        try {
          const { id: jid, presences } = presenceUpdate;
          
          if (!jid || !presences) {
            return;
          }

          // Process each presence in the update
          for (const [participantJid, presence] of Object.entries(presences)) {
            const { lastKnownPresence, lastSeen } = presence;
            
            logger.info({
              message: "Presence update received",
              sessionId: whatsapp.id,
              tenantId,
              jid,
              participantJid,
              presence: lastKnownPresence,
              lastSeen,
              context: "presence.update"
            });

            // Emit to frontend via Socket.IO if needed
            io.emit(`${tenantId}:presenceUpdate`, {
              jid: participantJid,
              presence: lastKnownPresence,
              lastSeen,
              timestamp: Date.now()
            });
          }
        } catch (err) {
          logger.error({
            message: "Error handling presence update",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "presence.update"
          });
          // Don't throw - presence update failure shouldn't crash the session
        }
      });

      // Handle call events - Requirement 14.5
      sock.ev.on("call", async (calls) => {
        try {
          for (const call of calls) {
            logger.info({
              message: "Call event received",
              sessionId: whatsapp.id,
              tenantId,
              callId: call.id,
              from: call.from,
              status: call.status,
              isVideo: call.isVideo,
              isGroup: call.isGroup,
              context: "call"
            });

            // Import VerifyCall dynamically to avoid circular dependencies
            const { default: VerifyCall } = await import("../services/WbotServices/VerifyCall");
            
            // Call VerifyCall with the call event and session
            await VerifyCall(call, session);
          }
        } catch (err) {
          logger.error({
            message: "Error handling call event",
            error: err,
            sessionId: whatsapp.id,
            tenantId,
            context: "call"
          });
          // Don't throw - call handling failure shouldn't crash the session
        }
      });

    } catch (err) {
      logger.error({
        operation: 'initWbot',
        message: 'Error initializing Wbot session',
        sessionId: whatsapp.id,
        tenantId: whatsapp.tenantId,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined
      });
      reject(err);
    }
  });
};

/**
 * Get an existing WhatsApp session
 * Retrieves session from sessions array by whatsappId
 * @param whatsappId - The WhatsApp session ID
 * @returns Session object
 * @throws AppError with code ERR_WAPP_NOT_INITIALIZED if session not found
 */
export const getWbot = (whatsappId: number): Session => {
  const sessionIndex = sessions.findIndex(s => s.id === whatsappId);
  if (sessionIndex === -1) {
    throw new AppError("ERR_WAPP_NOT_INITIALIZED");
  }

  return sessions[sessionIndex];
};

// Re-export group metadata helpers for convenience
export {
  getGroupMetadata,
  getGroupName,
  getGroupDescription,
  getGroupParticipants,
  getGroupCreationTime,
  isGroupAdmin,
  clearGroupMetadataCache,
  getGroupMetadataCacheStats
} from "../helpers/GetGroupMetadata";
