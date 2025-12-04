/**
 * Baileys Message Transformer
 * Transforms Baileys message format to the existing whatsapp-web.js compatible format
 * Requirements: 14.4, 14.5
 */

import { proto } from "@whiskeysockets/baileys";

/**
 * Get the content type of a message
 * This is a helper function to determine which type of content a message contains
 */
function getContentType(message: proto.IMessage | null | undefined): string | undefined {
  if (!message) return undefined;
  
  const keys = Object.keys(message);
  return keys.find(key => key !== 'senderKeyDistributionMessage' && key !== 'messageContextInfo');
}

/**
 * Message types supported by the system
 */
export type MessageType = 
  | "chat" 
  | "image" 
  | "video" 
  | "document" 
  | "audio" 
  | "ptt"
  | "sticker"
  | "vcard"
  | "location"
  | "unknown";

/**
 * Transformed message interface compatible with existing system
 */
export interface TransformedMessage {
  id: {
    id: string;
    fromMe: boolean;
    remote: string;
    _serialized: string;
  };
  from: string;
  to: string;
  body: string;
  type: MessageType;
  timestamp: number;
  hasMedia: boolean;
  mediaType?: string;
  hasQuotedMsg: boolean;
  quotedMsg?: {
    id: string;
    body: string;
    from: string;
  };
  author?: string; // For group messages
  fromMe: boolean;
  ack?: number;
}

/**
 * Extract message body from Baileys proto.IMessage
 * Handles different message types and extracts the text content
 */
export function extractMessageBody(message: proto.IMessage | null | undefined): string {
  if (!message) return "";

  // Simple text message
  if (message.conversation) {
    return message.conversation;
  }

  // Extended text message (with links, formatting, etc.)
  if (message.extendedTextMessage?.text) {
    return message.extendedTextMessage.text;
  }

  // Image with caption
  if (message.imageMessage?.caption) {
    return message.imageMessage.caption;
  }

  // Video with caption
  if (message.videoMessage?.caption) {
    return message.videoMessage.caption;
  }

  // Document with caption/filename
  if (message.documentMessage) {
    return message.documentMessage.fileName || message.documentMessage.title || "";
  }

  // Audio message
  if (message.audioMessage) {
    return ""; // Audio messages typically don't have text
  }

  // Sticker
  if (message.stickerMessage) {
    return ""; // Stickers don't have text
  }

  // Buttons message
  if (message.buttonsMessage?.contentText) {
    return message.buttonsMessage.contentText;
  }

  // Template message
  if (message.templateMessage?.hydratedTemplate?.hydratedContentText) {
    return message.templateMessage.hydratedTemplate.hydratedContentText;
  }

  // List message
  if (message.listMessage?.description) {
    return message.listMessage.description;
  }

  return "";
}

/**
 * Map Baileys message type to existing system message type
 */
export function mapMessageType(message: proto.IMessage | null | undefined): MessageType {
  if (!message) return "unknown";

  const contentType = getContentType(message);

  if (!contentType) return "unknown";

  // Map content types to message types
  const typeMap: Record<string, MessageType> = {
    conversation: "chat",
    extendedTextMessage: "chat",
    imageMessage: "image",
    videoMessage: "video",
    documentMessage: "document",
    audioMessage: "audio",
    stickerMessage: "sticker"
  };

  // Check if it's a PTT (push-to-talk) audio message
  if (contentType === "audioMessage" && message.audioMessage?.ptt) {
    return "ptt";
  }

  return typeMap[contentType] || "unknown";
}

/**
 * Check if message has media content
 */
export function hasMediaContent(message: proto.IMessage | null | undefined): boolean {
  if (!message) return false;

  return !!(
    message.imageMessage ||
    message.videoMessage ||
    message.documentMessage ||
    message.audioMessage ||
    message.stickerMessage
  );
}

/**
 * Extract quoted message information
 */
export function extractQuotedMessage(message: proto.IMessage | null | undefined): {
  id: string;
  body: string;
  from: string;
} | undefined {
  if (!message) return undefined;

  const contextInfo = message.extendedTextMessage?.contextInfo;
  
  if (!contextInfo?.stanzaId || !contextInfo?.quotedMessage) {
    return undefined;
  }

  return {
    id: contextInfo.stanzaId,
    body: extractMessageBody(contextInfo.quotedMessage),
    from: contextInfo.participant || contextInfo.remoteJid || ""
  };
}

/**
 * Transform Baileys message to existing format
 * Main transformation function that converts proto.IWebMessageInfo to TransformedMessage
 */
export function transformBaileysMessage(
  baileysMessage: proto.IWebMessageInfo
): TransformedMessage {
  const key = baileysMessage.key;
  const message = baileysMessage.message;
  
  // Extract basic information
  const messageId = key.id || "";
  const fromMe = key.fromMe || false;
  const remoteJid = key.remoteJid || "";
  const participant = key.participant || baileysMessage.participant;
  
  // Determine from and to based on fromMe
  const from = fromMe ? (participant || remoteJid) : remoteJid;
  const to = fromMe ? remoteJid : (participant || remoteJid);
  
  // Extract message content
  const body = extractMessageBody(message);
  const type = mapMessageType(message);
  const hasMedia = hasMediaContent(message);
  const quotedMsg = extractQuotedMessage(message);
  
  // Convert timestamp (Baileys uses seconds or milliseconds)
  const timestamp = baileysMessage.messageTimestamp 
    ? (typeof baileysMessage.messageTimestamp === 'number' 
        ? baileysMessage.messageTimestamp 
        : Number(baileysMessage.messageTimestamp))
    : Date.now() / 1000;
  
  // Create serialized ID for compatibility
  const serializedId = `${fromMe}_${remoteJid}_${messageId}`;
  
  // Map Baileys status to ack number
  let ack: number | undefined;
  if (baileysMessage.status !== undefined && baileysMessage.status !== null) {
    // Baileys status: ERROR=0, PENDING=1, SERVER_ACK=2, DELIVERY_ACK=3, READ=4, PLAYED=5
    // Our system: 0=error, 1=sent, 2=delivered, 3=read
    const statusMap: Record<number, number> = {
      0: 0, // ERROR
      1: 1, // PENDING -> sent
      2: 1, // SERVER_ACK -> sent
      3: 2, // DELIVERY_ACK -> delivered
      4: 3, // READ -> read
      5: 3  // PLAYED -> read
    };
    ack = statusMap[baileysMessage.status] ?? 1;
  }
  
  return {
    id: {
      id: messageId,
      fromMe,
      remote: remoteJid,
      _serialized: serializedId
    },
    from,
    to,
    body,
    type,
    timestamp,
    hasMedia,
    mediaType: hasMedia ? type : undefined,
    hasQuotedMsg: !!quotedMsg,
    quotedMsg,
    author: participant || undefined, // For group messages
    fromMe,
    ack
  };
}
