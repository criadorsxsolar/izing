/**
 * Unit Tests for Baileys Message ID Serialization
 * Tests message ID serialization and deserialization functions
 * Requirements: 3.4, 14.5
 */

import { proto } from "@whiskeysockets/baileys";
import {
  serializeBaileysMessageId,
  serializeBaileysMessage,
  deserializeMessageId,
  createMessageKeyFromSerialized,
  isGroupMessageId,
  extractRemoteJidFromSerialized,
  extractMessageIdFromSerialized,
  serializeFromTicketData,
  isValidSerializedId
} from "../../../helpers/BaileysSerializeWbotMsgId";

describe("BaileysSerializeWbotMsgId", () => {
  describe("serializeBaileysMessageId", () => {
    it("should serialize individual message key", () => {
      const key: proto.IMessageKey = {
        remoteJid: "5511999999999@s.whatsapp.net",
        fromMe: true,
        id: "3EB0XXXXX"
      };
      
      const serialized = serializeBaileysMessageId(key);
      expect(serialized).toBe("true_5511999999999@s.whatsapp.net_3EB0XXXXX");
    });

    it("should serialize group message key", () => {
      const key: proto.IMessageKey = {
        remoteJid: "120363XXXXXXXXXX@g.us",
        fromMe: false,
        id: "3EB0YYYYY"
      };
      
      const serialized = serializeBaileysMessageId(key);
      expect(serialized).toBe("false_120363XXXXXXXXXX@g.us_3EB0YYYYY");
    });

    it("should handle missing fromMe as false", () => {
      const key: proto.IMessageKey = {
        remoteJid: "5511999999999@s.whatsapp.net",
        id: "3EB0XXXXX"
      };
      
      const serialized = serializeBaileysMessageId(key);
      expect(serialized).toBe("false_5511999999999@s.whatsapp.net_3EB0XXXXX");
    });

    it("should handle empty values", () => {
      const key: proto.IMessageKey = {};
      
      const serialized = serializeBaileysMessageId(key);
      expect(serialized).toBe("false__");
    });
  });

  describe("serializeBaileysMessage", () => {
    it("should serialize full message", () => {
      const message: proto.IWebMessageInfo = {
        key: {
          remoteJid: "5511999999999@s.whatsapp.net",
          fromMe: true,
          id: "3EB0XXXXX"
        },
        message: {
          conversation: "Hello"
        }
      };
      
      const serialized = serializeBaileysMessage(message);
      expect(serialized).toBe("true_5511999999999@s.whatsapp.net_3EB0XXXXX");
    });
  });

  describe("deserializeMessageId", () => {
    it("should deserialize individual message ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      const deserialized = deserializeMessageId(serialized);
      
      expect(deserialized).not.toBeNull();
      expect(deserialized?.fromMe).toBe(true);
      expect(deserialized?.remoteJid).toBe("5511999999999@s.whatsapp.net");
      expect(deserialized?.messageId).toBe("3EB0XXXXX");
    });

    it("should deserialize group message ID", () => {
      const serialized = "false_120363XXXXXXXXXX@g.us_3EB0YYYYY";
      const deserialized = deserializeMessageId(serialized);
      
      expect(deserialized).not.toBeNull();
      expect(deserialized?.fromMe).toBe(false);
      expect(deserialized?.remoteJid).toBe("120363XXXXXXXXXX@g.us");
      expect(deserialized?.messageId).toBe("3EB0YYYYY");
    });

    it("should handle remoteJid with underscores", () => {
      const serialized = "true_some_jid_with_underscores@s.whatsapp.net_MSG123";
      const deserialized = deserializeMessageId(serialized);
      
      expect(deserialized).not.toBeNull();
      expect(deserialized?.remoteJid).toBe("some_jid_with_underscores@s.whatsapp.net");
      expect(deserialized?.messageId).toBe("MSG123");
    });

    it("should return null for invalid format", () => {
      const serialized = "invalid_format";
      const deserialized = deserializeMessageId(serialized);
      
      expect(deserialized).toBeNull();
    });

    it("should return null for empty string", () => {
      const deserialized = deserializeMessageId("");
      expect(deserialized).toBeNull();
    });
  });

  describe("createMessageKeyFromSerialized", () => {
    it("should create message key from serialized ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      const key = createMessageKeyFromSerialized(serialized);
      
      expect(key).not.toBeNull();
      expect(key?.remoteJid).toBe("5511999999999@s.whatsapp.net");
      expect(key?.fromMe).toBe(true);
      expect(key?.id).toBe("3EB0XXXXX");
    });

    it("should return null for invalid serialized ID", () => {
      const key = createMessageKeyFromSerialized("invalid");
      expect(key).toBeNull();
    });
  });

  describe("isGroupMessageId", () => {
    it("should return true for group message ID", () => {
      const serialized = "false_120363XXXXXXXXXX@g.us_3EB0XXXXX";
      expect(isGroupMessageId(serialized)).toBe(true);
    });

    it("should return false for individual message ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      expect(isGroupMessageId(serialized)).toBe(false);
    });

    it("should return false for invalid ID", () => {
      expect(isGroupMessageId("invalid")).toBe(false);
    });
  });

  describe("extractRemoteJidFromSerialized", () => {
    it("should extract remoteJid from serialized ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      const jid = extractRemoteJidFromSerialized(serialized);
      
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should return empty string for invalid ID", () => {
      const jid = extractRemoteJidFromSerialized("invalid");
      expect(jid).toBe("");
    });
  });

  describe("extractMessageIdFromSerialized", () => {
    it("should extract message ID from serialized ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      const msgId = extractMessageIdFromSerialized(serialized);
      
      expect(msgId).toBe("3EB0XXXXX");
    });

    it("should return empty string for invalid ID", () => {
      const msgId = extractMessageIdFromSerialized("invalid");
      expect(msgId).toBe("");
    });
  });

  describe("serializeFromTicketData", () => {
    it("should serialize from ticket data for individual", () => {
      const serialized = serializeFromTicketData(
        true,
        "5511999999999",
        false,
        "3EB0XXXXX"
      );
      
      expect(serialized).toBe("true_5511999999999@s.whatsapp.net_3EB0XXXXX");
    });

    it("should serialize from ticket data for group", () => {
      const serialized = serializeFromTicketData(
        false,
        "120363XXXXXXXXXX",
        true,
        "3EB0YYYYY"
      );
      
      expect(serialized).toBe("false_120363XXXXXXXXXX@g.us_3EB0YYYYY");
    });
  });

  describe("isValidSerializedId", () => {
    it("should validate correct individual message ID", () => {
      const serialized = "true_5511999999999@s.whatsapp.net_3EB0XXXXX";
      expect(isValidSerializedId(serialized)).toBe(true);
    });

    it("should validate correct group message ID", () => {
      const serialized = "false_120363XXXXXXXXXX@g.us_3EB0YYYYY";
      expect(isValidSerializedId(serialized)).toBe(true);
    });

    it("should reject ID without enough parts", () => {
      expect(isValidSerializedId("true_5511999999999")).toBe(false);
    });

    it("should reject ID with invalid fromMe value", () => {
      expect(isValidSerializedId("invalid_5511999999999@s.whatsapp.net_MSG")).toBe(false);
    });

    it("should reject ID without @ in remoteJid", () => {
      expect(isValidSerializedId("true_5511999999999_MSG")).toBe(false);
    });

    it("should reject empty string", () => {
      expect(isValidSerializedId("")).toBe(false);
    });

    it("should reject null", () => {
      expect(isValidSerializedId(null as any)).toBe(false);
    });

    it("should reject ID with empty message ID", () => {
      expect(isValidSerializedId("true_5511999999999@s.whatsapp.net_")).toBe(false);
    });
  });
});
