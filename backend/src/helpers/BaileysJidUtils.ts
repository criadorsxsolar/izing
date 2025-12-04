/**
 * Baileys JID (Jabber ID) Utilities
 * Handles JID formatting and validation for WhatsApp identifiers
 * Requirements: 6.1, 6.2
 */

// Internal helper functions for JID checking
function isJidGroup(jid: string): boolean {
  return jid.endsWith("@g.us");
}

function isJidBroadcast(jid: string): boolean {
  return jid.endsWith("@broadcast");
}

function isJidStatusBroadcast(jid: string): boolean {
  return jid === "status@broadcast";
}

function jidNormalizedUser(jid: string): string {
  const [user] = jid.split("@");
  return `${user}@s.whatsapp.net`;
}

/**
 * Chat type enumeration
 */
export enum ChatType {
  INDIVIDUAL = "individual",
  GROUP = "group",
  BROADCAST = "broadcast",
  STATUS = "status"
}

/**
 * Format a phone number or group ID to a proper WhatsApp JID
 * 
 * @param identifier - Phone number (e.g., "5511999999999") or group ID
 * @param chatType - Type of chat (individual, group, broadcast, status)
 * @returns Formatted JID string
 * 
 * Examples:
 * - formatJid("5511999999999", ChatType.INDIVIDUAL) => "5511999999999@s.whatsapp.net"
 * - formatJid("120363XXXXXXXXXX", ChatType.GROUP) => "120363XXXXXXXXXX@g.us"
 * - formatJid("status", ChatType.STATUS) => "status@broadcast"
 */
export function formatJid(identifier: string, chatType: ChatType = ChatType.INDIVIDUAL): string {
  // Remove any existing JID suffix to normalize
  const cleanIdentifier = identifier.split("@")[0];
  
  switch (chatType) {
    case ChatType.GROUP:
      return `${cleanIdentifier}@g.us`;
    
    case ChatType.BROADCAST:
      return `${cleanIdentifier}@broadcast`;
    
    case ChatType.STATUS:
      return "status@broadcast";
    
    case ChatType.INDIVIDUAL:
    default:
      return `${cleanIdentifier}@s.whatsapp.net`;
  }
}

/**
 * Determine the chat type from a JID
 * 
 * @param jid - WhatsApp JID
 * @returns ChatType enum value
 */
export function getChatType(jid: string): ChatType {
  if (isJidStatusBroadcast(jid)) {
    return ChatType.STATUS;
  }
  
  if (isJidBroadcast(jid)) {
    return ChatType.BROADCAST;
  }
  
  if (isJidGroup(jid)) {
    return ChatType.GROUP;
  }
  
  return ChatType.INDIVIDUAL;
}

/**
 * Validate if a JID is properly formatted
 * 
 * @param jid - JID to validate
 * @returns true if valid, false otherwise
 */
export function isValidJid(jid: string): boolean {
  if (!jid || typeof jid !== "string") {
    return false;
  }
  
  // Check if JID contains @ symbol
  if (!jid.includes("@")) {
    return false;
  }
  
  const [user, server] = jid.split("@");
  
  // User part should not be empty
  if (!user || user.length === 0) {
    return false;
  }
  
  // Server part should be one of the valid WhatsApp servers
  const validServers = [
    "s.whatsapp.net",  // Individual chats
    "g.us",            // Group chats
    "broadcast",       // Broadcast lists
    "c.us"             // Legacy format (still used in some cases)
  ];
  
  return validServers.includes(server);
}

/**
 * Extract phone number from a JID
 * Removes the server suffix and returns just the number
 * 
 * @param jid - WhatsApp JID
 * @returns Phone number without suffix
 * 
 * Example:
 * - extractPhoneNumber("5511999999999@s.whatsapp.net") => "5511999999999"
 */
export function extractPhoneNumber(jid: string): string {
  return jid.split("@")[0];
}

/**
 * Normalize a JID using Baileys' built-in normalization
 * This ensures consistent formatting across the application
 * 
 * @param jid - JID to normalize
 * @returns Normalized JID
 */
export function normalizeJid(jid: string): string {
  try {
    return jidNormalizedUser(jid);
  } catch (error) {
    // If normalization fails, return the original JID
    return jid;
  }
}

/**
 * Format a contact number to a WhatsApp JID based on context
 * Automatically determines if it's a group or individual based on the number format
 * 
 * @param number - Phone number or group ID
 * @param isGroup - Optional flag to explicitly specify if it's a group
 * @returns Formatted JID
 */
export function formatContactJid(number: string, isGroup?: boolean): string {
  // Remove any non-numeric characters except @
  const cleanNumber = number.replace(/[^\d@]/g, "");
  
  // If already has @ symbol, validate and return
  if (cleanNumber.includes("@")) {
    return isValidJid(cleanNumber) ? cleanNumber : formatJid(cleanNumber.split("@")[0]);
  }
  
  // If isGroup is explicitly set, use it
  if (isGroup !== undefined) {
    return formatJid(cleanNumber, isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL);
  }
  
  // Auto-detect: Group IDs typically start with "120363" and are longer
  // Individual numbers are typically 10-15 digits
  if (cleanNumber.startsWith("120363") && cleanNumber.length > 15) {
    return formatJid(cleanNumber, ChatType.GROUP);
  }
  
  return formatJid(cleanNumber, ChatType.INDIVIDUAL);
}

/**
 * Check if a JID represents a group chat
 * 
 * @param jid - WhatsApp JID
 * @returns true if it's a group, false otherwise
 */
export function isGroupJid(jid: string): boolean {
  return isJidGroup(jid);
}

/**
 * Check if a JID represents a broadcast list
 * 
 * @param jid - WhatsApp JID
 * @returns true if it's a broadcast, false otherwise
 */
export function isBroadcastJid(jid: string): boolean {
  return isJidBroadcast(jid);
}

/**
 * Check if a JID represents a status broadcast
 * 
 * @param jid - WhatsApp JID
 * @returns true if it's a status broadcast, false otherwise
 */
export function isStatusBroadcastJid(jid: string): boolean {
  return isJidStatusBroadcast(jid);
}

/**
 * Convert legacy format JID to current format
 * Converts @c.us to @s.whatsapp.net
 * 
 * @param jid - JID in legacy format
 * @returns JID in current format
 */
export function convertLegacyJid(jid: string): string {
  if (jid.endsWith("@c.us")) {
    return jid.replace("@c.us", "@s.whatsapp.net");
  }
  return jid;
}
