/**
 * Unit Tests for Baileys Message Transformation
 * Tests the transformation of Baileys messages to existing format
 * Requirements: 14.4, 14.5
 */

import { proto } from "@whiskeysockets/baileys";
import {
  extractMessageBody,
  mapMessageType,
  hasMediaContent,
  extractQuotedMessage,
  transformBaileysMessage,
  MessageType
} from "../../../helpers/BaileysMessageTransformer";

describe("BaileysMessageTransformer", () => {
  describe("extractMessageBody", () => {
    it("should extract text from conversation message", () => {
      const message: proto.IMessage = {
        conversation: "Hello, World!"
      };
      
      expect(extractMessageBody(message)).toBe("Hello, World!");
    });

    it("should extract text from extendedTextMessage", () => {
      const message: proto.IMessage = {
        extendedTextMessage: {
          text: "Extended text message"
        }
      };
      
      expect(extractMessageBody(message)).toBe("Extended text message");
    });

    it("should extract caption from imageMessage", () => {
      const message: proto.IMessage = {
        imageMessage: {
          caption: "Image caption"
        }
      };
      
      expect(extractMessageBody(message)).toBe("Image caption");
    });

    it("should extract caption from videoMessage", () => {
      const message: proto.IMessage = {
        videoMessage: {
          caption: "Video caption"
        }
      };
      
      expect(extractMessageBody(message)).toBe("Video caption");
    });

    it("should extract filename from documentMessage", () => {
      const message: proto.IMessage = {
        documentMessage: {
          fileName: "document.pdf"
        }
      };
      
      expect(extractMessageBody(message)).toBe("document.pdf");
    });

    it("should return empty string for audioMessage", () => {
      const message: proto.IMessage = {
        audioMessage: {}
      };
      
      expect(extractMessageBody(message)).toBe("");
    });

    it("should return empty string for null message", () => {
      expect(extractMessageBody(null)).toBe("");
    });

    it("should return empty string for undefined message", () => {
      expect(extractMessageBody(undefined)).toBe("");
    });
  });

  describe("mapMessageType", () => {
    it("should map conversation to chat", () => {
      const message: proto.IMessage = {
        conversation: "Hello"
      };
      
      expect(mapMessageType(message)).toBe("chat");
    });

    it("should map extendedTextMessage to chat", () => {
      const message: proto.IMessage = {
        extendedTextMessage: {
          text: "Hello"
        }
      };
      
      expect(mapMessageType(message)).toBe("chat");
    });

    it("should map imageMessage to image", () => {
      const message: proto.IMessage = {
        imageMessage: {}
      };
      
      expect(mapMessageType(message)).toBe("image");
    });

    it("should map videoMessage to video", () => {
      const message: proto.IMessage = {
        videoMessage: {}
      };
      
      expect(mapMessageType(message)).toBe("video");
    });

    it("should map documentMessage to document", () => {
      const message: proto.IMessage = {
        documentMessage: {}
      };
      
      expect(mapMessageType(message)).toBe("document");
    });

    it("should map audioMessage to audio", () => {
      const message: proto.IMessage = {
        audioMessage: {
          ptt: false
        }
      };
      
      expect(mapMessageType(message)).toBe("audio");
    });

    it("should map PTT audioMessage to ptt", () => {
      const message: proto.IMessage = {
        audioMessage: {
          ptt: true
        }
      };
      
      expect(mapMessageType(message)).toBe("ptt");
    });

    it("should map stickerMessage to sticker", () => {
      const message: proto.IMessage = {
        stickerMessage: {}
      };
      
      expect(mapMessageType(message)).toBe("sticker");
    });

    it("should return unknown for null message", () => {
      expect(mapMessageType(null)).toBe("unknown");
    });
  });

  describe("hasMediaContent", () => {
    it("should return true for imageMessage", () => {
      const message: proto.IMessage = {
        imageMessage: {}
      };
      
      expect(hasMediaContent(message)).toBe(true);
    });

    it("should return true for videoMessage", () => {
      const message: proto.IMessage = {
        videoMessage: {}
      };
      
      expect(hasMediaContent(message)).toBe(true);
    });

    it("should return true for documentMessage", () => {
      const message: proto.IMessage = {
        documentMessage: {}
      };
      
      expect(hasMediaContent(message)).toBe(true);
    });

    it("should return true for audioMessage", () => {
      const message: proto.IMessage = {
        audioMessage: {}
      };
      
      expect(hasMediaContent(message)).toBe(true);
    });

    it("should return false for text message", () => {
      const message: proto.IMessage = {
        conversation: "Hello"
      };
      
      expect(hasMediaContent(message)).toBe(false);
    });

    it("should return false for null message", () => {
      expect(hasMediaContent(null)).toBe(false);
    });
  });

  describe("extractQuotedMessage", () => {
    it("should extract quoted message from extendedTextMessage", () => {
      const message: proto.IMessage = {
        extendedTextMessage: {
          text: "Reply text",
          contextInfo: {
            stanzaId: "QUOTED_MSG_ID",
            participant: "5511999999999@s.whatsapp.net",
            quotedMessage: {
              conversation: "Original message"
            }
          }
        }
      };
      
      const quoted = extractQuotedMessage(message);
      
      expect(quoted).toBeDefined();
      expect(quoted?.id).toBe("QUOTED_MSG_ID");
      expect(quoted?.body).toBe("Original message");
      expect(quoted?.from).toBe("5511999999999@s.whatsapp.net");
    });

    it("should return undefined when no quoted message", () => {
      const message: proto.IMessage = {
        conversation: "Hello"
      };
      
      expect(extractQuotedMessage(message)).toBeUndefined();
    });

    it("should return undefined for null message", () => {
      expect(extractQuotedMessage(null)).toBeUndefined();
    });
  });

  describe("transformBaileysMessage", () => {
    it("should transform a simple text message", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: false,
          id: "3EB0XXXXX"
        },
        message: {
          conversation: "Hello, World!"
        },
        messageTimestamp: 1234567890
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.id.id).toBe("3EB0XXXXX");
      expect(transformed.id.fromMe).toBe(false);
      expect(transformed.id.remote).toBe("5511999999999@s.whatsapp.net");
      expect(transformed.from).toBe("5511999999999@s.whatsapp.net");
      expect(transformed.body).toBe("Hello, World!");
      expect(transformed.type).toBe("chat");
      expect(transformed.hasMedia).toBe(false);
      expect(transformed.hasQuotedMsg).toBe(false);
      expect(transformed.fromMe).toBe(false);
    });

    it("should transform a message from me", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: true,
          id: "3EB0XXXXX"
        },
        message: {
          conversation: "Hello from me"
        },
        messageTimestamp: 1234567890
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.fromMe).toBe(true);
      expect(transformed.id.fromMe).toBe(true);
    });

    it("should transform an image message", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: false,
          id: "3EB0XXXXX"
        },
        message: {
          imageMessage: {
            caption: "Check this out!"
          }
        },
        messageTimestamp: 1234567890
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.type).toBe("image");
      expect(transformed.body).toBe("Check this out!");
      expect(transformed.hasMedia).toBe(true);
      expect(transformed.mediaType).toBe("image");
    });

    it("should transform a group message", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "120363XXXXXXXXXX@g.us",
          fromMe: false,
          id: "3EB0XXXXX",
          participant: "5511999999999@s.whatsapp.net"
        },
        message: {
          conversation: "Group message"
        },
        messageTimestamp: 1234567890,
        participant: "5511999999999@s.whatsapp.net"
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.from).toBe("120363XXXXXXXXXX@g.us");
      expect(transformed.author).toBe("5511999999999@s.whatsapp.net");
    });

    it("should transform a message with quoted reply", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: false,
          id: "3EB0XXXXX"
        },
        message: {
          extendedTextMessage: {
            text: "Reply text",
            contextInfo: {
              stanzaId: "QUOTED_ID",
              participant: "5511888888888@s.whatsapp.net",
              quotedMessage: {
                conversation: "Original"
              }
            }
          }
        },
        messageTimestamp: 1234567890
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.hasQuotedMsg).toBe(true);
      expect(transformed.quotedMsg).toBeDefined();
      expect(transformed.quotedMsg?.id).toBe("QUOTED_ID");
      expect(transformed.quotedMsg?.body).toBe("Original");
    });

    it("should map message status to ack", () => {
      const baileysMessage: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: true,
          id: "3EB0XXXXX"
        },
        message: {
          conversation: "Hello"
        },
        messageTimestamp: 1234567890,
        status: 3 // DELIVERY_ACK = 3
      };
      
      const transformed = transformBaileysMessage(baileysMessage);
      
      expect(transformed.ack).toBe(2); // DELIVERY_ACK maps to 2 (delivered)
    });
  });
});
