import { WASocket, proto } from "@whiskeysockets/baileys";
import { isStatusBroadcastJid, isGroupJid, extractPhoneNumber } from "../../helpers/BaileysJidUtils";
import { transformBaileysMessage } from "../../helpers/BaileysMessageTransformer";
import { getGroupMetadata } from "../../helpers/GetGroupMetadata";
import { logger } from "../../utils/logger";

import HandleMessage from "./helpers/HandleMessage";
import HandleMsgAck from "./helpers/HandleMsgAck";
import VerifyCall from "./VerifyCall";

interface Session {
  id: number;
  sock: WASocket;
  tenantId: number;
}

const wbotMessageListener = (wbot: Session): void => {
  const { sock, id: sessionId, tenantId } = wbot;

  // Listen to messages.upsert event for incoming messages
  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    try {
      // Only process new messages (not historical)
      if (type !== "notify") {
        return;
      }

      for (const baileysMessage of messages) {
        // Filter out status updates using isStatusBroadcastJid
        if (baileysMessage.key.remoteJid && isStatusBroadcastJid(baileysMessage.key.remoteJid)) {
          continue;
        }

        // Transform Baileys message to existing format
        const transformedMessage = transformBaileysMessage(baileysMessage);

        // Use isGroupJid to identify group messages (Requirement 6.4)
        const remoteJid = baileysMessage.key.remoteJid || "";
        const isGroup = isGroupJid(remoteJid);
        
        // Extract group ID from JID using extractPhoneNumber
        const groupId = isGroup ? extractPhoneNumber(remoteJid) : undefined;
        
        // Handle group-specific message attributes (participant info)
        // In group messages, the participant field contains the actual sender's JID
        const participantJid = baileysMessage.key.participant || baileysMessage.participant;
        const participantNumber = participantJid ? extractPhoneNumber(participantJid) : undefined;

        // Fetch group metadata if this is a group message (Requirements 6.3, 6.5)
        let groupMetadata: any = null;
        if (isGroup) {
          try {
            groupMetadata = await getGroupMetadata(sock, remoteJid);
            if (groupMetadata) {
              logger.debug({
                message: "Group metadata fetched",
                groupJid: remoteJid,
                groupName: groupMetadata.subject,
                participantCount: groupMetadata.participants.length,
                sessionId,
                tenantId
              });
            }
          } catch (error: any) {
            logger.error({
              operation: 'messages.upsert',
              message: 'Error fetching group metadata',
              sessionId,
              tenantId,
              groupJid: remoteJid,
              error: error.message,
              stack: error.stack
            });
          }
        }

        // Create a compatible message object for HandleMessage
        // HandleMessage expects a whatsapp-web.js style message
        const compatibleMessage: any = {
          ...transformedMessage,
          id: transformedMessage.id,
          from: transformedMessage.from,
          to: transformedMessage.to,
          body: transformedMessage.body,
          type: transformedMessage.type,
          timestamp: transformedMessage.timestamp,
          hasMedia: transformedMessage.hasMedia,
          fromMe: transformedMessage.fromMe,
          author: transformedMessage.author,
          // Add group-specific attributes
          isGroup,
          groupId,
          participant: participantJid,
          participantNumber,
          // Add methods that HandleMessage might call
          getChat: async () => {
            // Return a minimal chat object with group information
            return {
              isGroup,
              id: remoteJid,
              unreadCount: 0,
              groupId,
              // Include group metadata if available
              name: groupMetadata?.subject,
              groupMetadata
            };
          },
          getContact: async () => {
            // For group messages, return the participant's contact info
            // For individual messages, return the sender's contact info
            const contactJid = isGroup && participantJid ? participantJid : transformedMessage.from;
            const contactNumber = isGroup && participantNumber ? participantNumber : transformedMessage.from.split("@")[0];
            
            return {
              id: contactJid,
              number: contactNumber,
              pushname: baileysMessage.pushName || "",
              isGroup: false, // The contact itself is not a group
              isUser: true,
              isWAContact: true
            };
          },
          // Store the original Baileys message for reference
          _baileysMessage: baileysMessage
        };

        // Pass transformed message to existing HandleMessage service
        await HandleMessage(compatibleMessage, wbot);
      }
    } catch (error) {
      logger.error({
        operation: 'messages.upsert',
        message: 'Error processing messages.upsert event',
        sessionId,
        tenantId,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
    }
  });

  // Note: message_ack and call events will be handled in future tasks
  // For now, keeping the structure for compatibility
};

export { wbotMessageListener, HandleMessage };
