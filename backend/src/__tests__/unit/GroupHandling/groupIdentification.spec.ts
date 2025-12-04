/**
 * Group Identification Tests
 * Tests for group message identification and handling
 * Requirements: 6.4
 */

import { isGroupJid, extractPhoneNumber, getChatType, ChatType } from "../../../helpers/BaileysJidUtils";

describe("Group Identification", () => {
  describe("isGroupJid", () => {
    it("should identify group JIDs correctly", () => {
      expect(isGroupJid("120363XXXXXXXXXX@g.us")).toBe(true);
      expect(isGroupJid("5511999999999@s.whatsapp.net")).toBe(false);
      expect(isGroupJid("status@broadcast")).toBe(false);
    });
  });

  describe("extractPhoneNumber", () => {
    it("should extract phone number from individual JID", () => {
      const jid = "5511999999999@s.whatsapp.net";
      expect(extractPhoneNumber(jid)).toBe("5511999999999");
    });

    it("should extract group ID from group JID", () => {
      const jid = "120363XXXXXXXXXX@g.us";
      expect(extractPhoneNumber(jid)).toBe("120363XXXXXXXXXX");
    });

    it("should handle participant JID in group messages", () => {
      const participantJid = "5511888888888@s.whatsapp.net";
      expect(extractPhoneNumber(participantJid)).toBe("5511888888888");
    });
  });

  describe("getChatType", () => {
    it("should identify group chat type", () => {
      expect(getChatType("120363XXXXXXXXXX@g.us")).toBe(ChatType.GROUP);
    });

    it("should identify individual chat type", () => {
      expect(getChatType("5511999999999@s.whatsapp.net")).toBe(ChatType.INDIVIDUAL);
    });

    it("should identify status broadcast", () => {
      expect(getChatType("status@broadcast")).toBe(ChatType.STATUS);
    });

    it("should identify regular broadcast", () => {
      expect(getChatType("12345@broadcast")).toBe(ChatType.BROADCAST);
    });
  });
});
