import { getWbot } from "../../libs/wbot";
import { logger } from "../../utils/logger";
import { formatJid, ChatType } from "../../helpers/BaileysJidUtils";

/**
 * Subscribe to presence updates for a specific contact/chat
 * Requirements: 13.2
 * 
 * Note: In Baileys, presence subscription is handled automatically when you
 * interact with a contact. This service sends a presence update to the contact
 * which effectively subscribes to their presence updates.
 * 
 * @param whatsappId - The WhatsApp session ID
 * @param contactNumber - The contact phone number or group JID
 * @param isGroup - Whether this is a group chat
 */
const SubscribePresence = async (
  whatsappId: number,
  contactNumber: string,
  isGroup: boolean = false
): Promise<void> => {
  try {
    const session = getWbot(whatsappId);
    const { sock } = session;

    // Format the JID correctly
    const chatType = isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL;
    const jid = formatJid(contactNumber, chatType);

    // In Baileys, sending a presence update to a JID effectively subscribes to their presence
    // We send "available" to indicate we're interested in this contact's presence
    await sock.sendPresenceUpdate("available", jid);

    logger.info({
      message: "Subscribed to presence updates",
      whatsappId,
      jid,
      isGroup,
      context: "SubscribePresence"
    });
  } catch (error) {
    logger.error({
      message: "Error subscribing to presence updates",
      error,
      whatsappId,
      contactNumber,
      isGroup,
      context: "SubscribePresence"
    });
    // Don't throw - presence subscription failure shouldn't crash the operation
  }
};

export default SubscribePresence;
