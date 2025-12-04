/**
 * Unit Tests for Baileys JID Utilities
 * Tests JID formatting and validation functions
 * Requirements: 6.1, 6.2
 */

import {
  formatJid,
  getChatType,
  isValidJid,
  extractPhoneNumber,
  normalizeJid,
  formatContactJid,
  isGroupJid,
  isBroadcastJid,
  isStatusBroadcastJid,
  convertLegacyJid,
  ChatType
} from "../../../helpers/BaileysJidUtils";

describe("BaileysJidUtils", () => {
  describe("formatJid", () => {
    it("should format individual JID correctly", () => {
      const jid = formatJid("5511999999999", ChatType.INDIVIDUAL);
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should format group JID correctly", () => {
      const jid = formatJid("120363XXXXXXXXXX", ChatType.GROUP);
      expect(jid).toBe("120363XXXXXXXXXX@g.us");
    });

    it("should format broadcast JID correctly", () => {
      const jid = formatJid("123456", ChatType.BROADCAST);
      expect(jid).toBe("123456@broadcast");
    });

    it("should format status JID correctly", () => {
      const jid = formatJid("anything", ChatType.STATUS);
      expect(jid).toBe("status@broadcast");
    });

    it("should default to individual type", () => {
      const jid = formatJid("5511999999999");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should remove existing JID suffix", () => {
      const jid = formatJid("5511999999999@s.whatsapp.net", ChatType.INDIVIDUAL);
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });
  });

  describe("getChatType", () => {
    it("should identify individual chat", () => {
      const type = getChatType("5511999999999@s.whatsapp.net");
      expect(type).toBe(ChatType.INDIVIDUAL);
    });

    it("should identify group chat", () => {
      const type = getChatType("120363XXXXXXXXXX@g.us");
      expect(type).toBe(ChatType.GROUP);
    });

    it("should identify broadcast", () => {
      const type = getChatType("123456@broadcast");
      expect(type).toBe(ChatType.BROADCAST);
    });

    it("should identify status broadcast", () => {
      const type = getChatType("status@broadcast");
      expect(type).toBe(ChatType.STATUS);
    });
  });

  describe("isValidJid", () => {
    it("should validate correct individual JID", () => {
      expect(isValidJid("5511999999999@s.whatsapp.net")).toBe(true);
    });

    it("should validate correct group JID", () => {
      expect(isValidJid("120363XXXXXXXXXX@g.us")).toBe(true);
    });

    it("should validate correct broadcast JID", () => {
      expect(isValidJid("123456@broadcast")).toBe(true);
    });

    it("should validate legacy format", () => {
      expect(isValidJid("5511999999999@c.us")).toBe(true);
    });

    it("should reject JID without @", () => {
      expect(isValidJid("5511999999999")).toBe(false);
    });

    it("should reject empty JID", () => {
      expect(isValidJid("")).toBe(false);
    });

    it("should reject null JID", () => {
      expect(isValidJid(null as any)).toBe(false);
    });

    it("should reject JID with empty user part", () => {
      expect(isValidJid("@s.whatsapp.net")).toBe(false);
    });

    it("should reject JID with invalid server", () => {
      expect(isValidJid("5511999999999@invalid.server")).toBe(false);
    });
  });

  describe("extractPhoneNumber", () => {
    it("should extract phone number from individual JID", () => {
      const number = extractPhoneNumber("5511999999999@s.whatsapp.net");
      expect(number).toBe("5511999999999");
    });

    it("should extract group ID from group JID", () => {
      const groupId = extractPhoneNumber("120363XXXXXXXXXX@g.us");
      expect(groupId).toBe("120363XXXXXXXXXX");
    });

    it("should handle JID without @", () => {
      const number = extractPhoneNumber("5511999999999");
      expect(number).toBe("5511999999999");
    });
  });

  describe("formatContactJid", () => {
    it("should format regular phone number as individual", () => {
      const jid = formatContactJid("5511999999999");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should format group ID as group", () => {
      const jid = formatContactJid("1203631234567890123456");
      expect(jid).toBe("1203631234567890123456@g.us");
    });

    it("should respect explicit isGroup flag", () => {
      const jid = formatContactJid("5511999999999", true);
      expect(jid).toBe("5511999999999@g.us");
    });

    it("should respect explicit isGroup=false flag", () => {
      const jid = formatContactJid("1203631234567890123456", false);
      expect(jid).toBe("1203631234567890123456@s.whatsapp.net");
    });

    it("should validate and return existing valid JID", () => {
      const jid = formatContactJid("5511999999999@s.whatsapp.net");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should clean non-numeric characters", () => {
      const jid = formatContactJid("+55 (11) 99999-9999");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });
  });

  describe("isGroupJid", () => {
    it("should return true for group JID", () => {
      expect(isGroupJid("120363XXXXXXXXXX@g.us")).toBe(true);
    });

    it("should return false for individual JID", () => {
      expect(isGroupJid("5511999999999@s.whatsapp.net")).toBe(false);
    });
  });

  describe("isBroadcastJid", () => {
    it("should return true for broadcast JID", () => {
      expect(isBroadcastJid("123456@broadcast")).toBe(true);
    });

    it("should return false for individual JID", () => {
      expect(isBroadcastJid("5511999999999@s.whatsapp.net")).toBe(false);
    });
  });

  describe("isStatusBroadcastJid", () => {
    it("should return true for status broadcast", () => {
      expect(isStatusBroadcastJid("status@broadcast")).toBe(true);
    });

    it("should return false for regular broadcast", () => {
      expect(isStatusBroadcastJid("123456@broadcast")).toBe(false);
    });

    it("should return false for individual JID", () => {
      expect(isStatusBroadcastJid("5511999999999@s.whatsapp.net")).toBe(false);
    });
  });

  describe("convertLegacyJid", () => {
    it("should convert legacy @c.us to @s.whatsapp.net", () => {
      const jid = convertLegacyJid("5511999999999@c.us");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should not modify current format JID", () => {
      const jid = convertLegacyJid("5511999999999@s.whatsapp.net");
      expect(jid).toBe("5511999999999@s.whatsapp.net");
    });

    it("should not modify group JID", () => {
      const jid = convertLegacyJid("120363XXXXXXXXXX@g.us");
      expect(jid).toBe("120363XXXXXXXXXX@g.us");
    });
  });
});
