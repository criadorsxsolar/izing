import { WASocket, proto } from "@whiskeysockets/baileys";
import Queue from "../../libs/Queue";
import { logger } from "../../utils/logger";
import VerifyStepsChatFlowTicket from "../ChatFlowServices/VerifyStepsChatFlowTicket";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import VerifyContact from "./helpers/VerifyContact";
import VerifyMediaMessage from "./helpers/VerifyMediaMessage";
import VerifyMessage from "./helpers/VerifyMessage";
import isMessageExistsService from "../MessageServices/isMessageExistsService";
import { transformBaileysMessage } from "../../helpers/BaileysMessageTransformer";
import { isGroupJid } from "../../helpers/BaileysJidUtils";
import Setting from "../../models/Setting";

/**
 * Sync unread messages from WhatsApp to the system
 * Requirements: 8.1, 8.2, 8.3, 8.5
 * 
 * @param sock - Baileys WASocket instance
 * @param tenantId - Tenant ID for multi-tenancy
 * @param whatsappId - WhatsApp connection ID
 */
const SyncUnreadMessagesWbot = async (
  sock: WASocket,
  tenantId: number | string,
  whatsappId: number
): Promise<void> => {
  try {
    logger.info({
      message: "Starting unread message synchronization",
      sessionId: whatsappId,
      tenantId,
      context: "SyncUnreadMessagesWbot"
    });

    // Check if group messages should be ignored
    const ignoreGroupSetting = await Setting.findOne({
      where: { key: "ignoreGroupMsg", tenantId }
    });
    const shouldIgnoreGroups = ignoreGroupSetting?.value === "enabled";

    // Fetch recent chats using Baileys store (Requirement 8.1)
    const chats = sock.store?.chats;
    
    if (!chats || chats.size === 0) {
      logger.info({
        message: "No chats found in store",
        sessionId: whatsappId,
        tenantId,
        context: "SyncUnreadMessagesWbot"
      });
      return;
    }

    let totalSynced = 0;
    const chatArray = Array.from(chats.values());

    // Process each chat with unread messages
    for (const chat of chatArray) {
      try {
        // Identify chats with unread count > 0 (Requirement 8.1)
        if (!chat.unreadCount || chat.unreadCount === 0) {
          continue;
        }

        const chatJid = chat.id;

        // Skip status broadcasts
        if (chatJid === "status@broadcast") {
          continue;
        }

        // Skip group chats if configured (Requirement 8.1)
        if (shouldIgnoreGroups && isGroupJid(chatJid)) {
          logger.info({
            message: "Skipping group chat (groups ignored by setting)",
            sessionId: whatsappId,
            tenantId,
            chatJid,
            context: "SyncUnreadMessagesWbot"
          });
          continue;
        }

        logger.info({
          message: "Processing chat with unread messages",
          sessionId: whatsappId,
          tenantId,
          chatJid,
          unreadCount: chat.unreadCount,
          context: "SyncUnreadMessagesWbot"
        });

        // Retrieve unread messages from the chat (Requirement 8.1)
        // Baileys stores messages in the store, we need to fetch them
        const messages = await sock.fetchMessagesFromWA(chatJid, chat.unreadCount, undefined);
        
        if (!messages || messages.length === 0) {
          logger.info({
            message: "No messages fetched for chat",
            sessionId: whatsappId,
            tenantId,
            chatJid,
            context: "SyncUnreadMessagesWbot"
          });
          continue;
        }

        let chatSyncedCount = 0;

        // Process each message
        for (let idx = 0; idx < messages.length; idx++) {
          const baileysMessage = messages[idx];
          
          try {
            // Transform Baileys message to existing format (Requirement 8.1)
            const transformedMsg = transformBaileysMessage(baileysMessage);

            // Check for existing message to avoid duplicates (Requirement 8.3)
            const messageExists = await isMessageExistsService(transformedMsg as any);
            
            if (messageExists) {
              logger.info({
                message: "Message already exists, skipping",
                sessionId: whatsappId,
                tenantId,
                messageId: transformedMsg.id.id,
                context: "SyncUnreadMessagesWbot"
              });
              continue;
            }

            // Get contact information
            let contact;
            let groupContact;

            if (isGroupJid(chatJid)) {
              // For group messages, get the participant contact
              const participantJid = baileysMessage.key.participant || baileysMessage.participant;
              if (participantJid) {
                groupContact = await VerifyContact({ id: participantJid } as any, tenantId, sock);
              }
              contact = await VerifyContact({ id: chatJid } as any, tenantId, sock);
            } else {
              // For individual messages
              contact = await VerifyContact({ id: chatJid } as any, tenantId, sock);
            }

            // Create or find ticket (Requirement 8.2)
            const ticket = await FindOrCreateTicketService({
              contact,
              whatsappId,
              unreadMessages: chat.unreadCount,
              tenantId,
              isSync: true,
              channel: "whatsapp",
              groupContact,
              msg: transformedMsg as any
            });

            // Skip campaign and farewell messages
            if (ticket?.isCampaignMessage || ticket?.isFarewellMessage) {
              continue;
            }

            // Process message through existing handlers (Requirement 8.2)
            if (transformedMsg.hasMedia) {
              await VerifyMediaMessage(transformedMsg as any, ticket, contact);
            } else {
              await VerifyMessage(transformedMsg as any, ticket, contact);
            }

            // Handle chat flow on last message
            if (idx === messages.length - 1) {
              await VerifyStepsChatFlowTicket(transformedMsg as any, ticket);

              // Handle webhook for external integrations
              const apiConfig: any = ticket.apiConfig || {};
              if (
                !transformedMsg.fromMe &&
                !ticket.isGroup &&
                !ticket.answered &&
                apiConfig?.externalKey &&
                apiConfig?.urlMessageStatus
              ) {
                const payload = {
                  timestamp: Date.now(),
                  msg: transformedMsg,
                  messageId: transformedMsg.id.id,
                  ticketId: ticket.id,
                  externalKey: apiConfig?.externalKey,
                  authToken: apiConfig?.authToken,
                  type: "hookMessage"
                };
                Queue.add("WebHooksAPI", {
                  url: apiConfig.urlMessageStatus,
                  type: payload.type,
                  payload
                });
              }
            }

            chatSyncedCount++;
            totalSynced++;

          } catch (msgError) {
            // Log error but continue processing other messages (Requirement 8.5)
            logger.error({
              message: "Error processing message during sync",
              error: msgError,
              sessionId: whatsappId,
              tenantId,
              chatJid,
              messageId: baileysMessage.key.id,
              context: "SyncUnreadMessagesWbot"
            });
          }
        }

        // Log number of messages synced per chat (Requirement 8.2)
        logger.info({
          message: "Chat sync completed",
          sessionId: whatsappId,
          tenantId,
          chatJid,
          messagesSynced: chatSyncedCount,
          context: "SyncUnreadMessagesWbot"
        });

      } catch (chatError) {
        // Log error but continue with other chats (Requirement 8.5)
        logger.error({
          message: "Error processing chat during sync",
          error: chatError,
          sessionId: whatsappId,
          tenantId,
          chatJid: chat.id,
          context: "SyncUnreadMessagesWbot"
        });
      }
    }

    logger.info({
      message: "Unread message synchronization completed",
      sessionId: whatsappId,
      tenantId,
      totalMessagesSynced: totalSynced,
      context: "SyncUnreadMessagesWbot"
    });

  } catch (error) {
    // Log error but don't throw - sync failure shouldn't crash the session (Requirement 8.5)
    logger.error({
      message: "Error during unread message synchronization",
      error,
      sessionId: whatsappId,
      tenantId,
      context: "SyncUnreadMessagesWbot"
    });
  }
};

export default SyncUnreadMessagesWbot;
