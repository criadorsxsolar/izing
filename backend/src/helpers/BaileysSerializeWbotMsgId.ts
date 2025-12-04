/**
 * Baileys Message ID Serialization
 * Creates serialized message IDs compatible with existing message tracking system
 * Requirements: 3.4, 14.5
 */

import { proto } from "@whiskeysockets/baileys";
import { isGroupJid } from "./BaileysJidUtils";

/**
 * Serialize a Baileys message ID to the existing format
 * Format: {fromMe}_{remoteJid}_{messageId}
 * 
 * This maintains compatibility with the existing SerializeWbotMsgId function
 * which creates IDs in the format: {fromMe}_{contactNumber}@{g|c}.us_{messageId}
 * 
 * @param messageKey - Baileys message key containing remoteJid, fromMe, and id
 * @returns Serialized message ID string
 * 
 * Examples:
 * - Individual: "true_5511999999999@s.whatsapp.net_3EB0XXXXX"
 * - Group: "false_120363XXXXXXXXXX@g.us_3EB0XXXXX"
 */
export function serializeBaileysMessageId(messageKey: proto.IMessageKey): string {
  const fromMe = messageKey.fromMe || false;
  const remoteJid = messageKey.remoteJid || "";
  const messageId = messageKey.id || "";
  
  return `${fromMe}_${remoteJid}_${messageId}`;
}

/**
 * Serialize a Baileys message to a message ID
 * Convenience function that extracts the key from a full message
 * 
 * @param message - Baileys WebMessageInfo
 * @returns Serialized message ID string
 */
export function serializeBaileysMessage(message: proto.IWebMessageInfo): string {
  return serializeBaileysMessageId(message.key);
}

/**
 * Deserialize a message ID back to its components
 * Useful for parsing stored message IDs
 * 
 * @param serializedId - Serialized message ID
 * @returns Object containing fromMe, remoteJid, and messageId
 */
export function deserializeMessageId(serializedId: string): {
  fromMe: boolean;
  remoteJid: string;
  messageId: string;
} | null {
  try {
    const parts = serializedId.split("_");
    
    if (parts.length < 3) {
      return null;
    }
    
    const fromMe = parts[0] === "true";
    const messageId = parts[parts.length - 1];
    // Join middle parts in case remoteJid contains underscores
    const remoteJid = parts.slice(1, -1).join("_");
    
    return {
      fromMe,
      remoteJid,
      messageId
    };
  } catch (error) {
    return null;
  }
}

/**
 * Create a message key from a serialized ID
 * Useful for operations that require a proto.IMessageKey
 * 
 * @param serializedId - Serialized message ID
 * @returns Baileys message key object
 */
export function createMessageKeyFromSerialized(serializedId: string): proto.IMessageKey | null {
  const deserialized = deserializeMessageId(serializedId);
  
  if (!deserialized) {
    return null;
  }
  
  return {
    remoteJid: deserialized.remoteJid,
    fromMe: deserialized.fromMe,
    id: deserialized.messageId
  };
}

/**
 * Check if a serialized ID is for a group message
 * 
 * @param serializedId - Serialized message ID
 * @returns true if it's a group message, false otherwise
 */
export function isGroupMessageId(serializedId: string): boolean {
  const deserialized = deserializeMessageId(serializedId);
  
  if (!deserialized) {
    return false;
  }
  
  return isGroupJid(deserialized.remoteJid);
}

/**
 * Extract the remote JID from a serialized message ID
 * 
 * @param serializedId - Serialized message ID
 * @returns Remote JID or empty string if invalid
 */
export function extractRemoteJidFromSerialized(serializedId: string): string {
  const deserialized = deserializeMessageId(serializedId);
  return deserialized?.remoteJid || "";
}

/**
 * Extract the message ID from a serialized message ID
 * 
 * @param serializedId - Serialized message ID
 * @returns Message ID or empty string if invalid
 */
export function extractMessageIdFromSerialized(serializedId: string): string {
  const deserialized = deserializeMessageId(serializedId);
  return deserialized?.messageId || "";
}

/**
 * Compatibility function: Create serialized ID from ticket and message data
 * This maintains compatibility with the existing SerializeWbotMsgId helper
 * 
 * @param fromMe - Whether the message is from the user
 * @param contactNumber - Contact phone number
 * @param isGroup - Whether it's a group chat
 * @param messageId - The message ID
 * @returns Serialized message ID
 */
export function serializeFromTicketData(
  fromMe: boolean,
  contactNumber: string,
  isGroup: boolean,
  messageId: string
): string {
  const suffix = isGroup ? "g.us" : "s.whatsapp.net";
  const remoteJid = `${contactNumber}@${suffix}`;
  
  return `${fromMe}_${remoteJid}_${messageId}`;
}

/**
 * Validate a serialized message ID format
 * 
 * @param serializedId - Serialized message ID to validate
 * @returns true if valid format, false otherwise
 */
export function isValidSerializedId(serializedId: string): boolean {
  if (!serializedId || typeof serializedId !== "string") {
    return false;
  }
  
  const parts = serializedId.split("_");
  
  // Must have at least 3 parts: fromMe, remoteJid, messageId
  if (parts.length < 3) {
    return false;
  }
  
  // First part must be "true" or "false"
  if (parts[0] !== "true" && parts[0] !== "false") {
    return false;
  }
  
  // Last part (messageId) should not be empty
  if (!parts[parts.length - 1]) {
    return false;
  }
  
  // Middle part (remoteJid) should contain @
  const remoteJid = parts.slice(1, -1).join("_");
  if (!remoteJid.includes("@")) {
    return false;
  }
  
  return true;
}
