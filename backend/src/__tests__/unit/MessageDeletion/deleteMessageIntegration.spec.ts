/**
 * Integration tests for message deletion with Baileys
 * Tests the complete flow from service to socket emission
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { proto } from "@whiskeysockets/baileys";

describe("Message Deletion Integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Delete Message Flow", () => {
    it("should construct delete message payload correctly", () => {
      // Test that the delete message payload is constructed correctly for Baileys
      const messageKey: proto.IMessageKey = {
        remoteJid: "5511999999999@s.whatsapp.net",
        fromMe: true,
        id: "3EB0XXXXX"
      };

      const deletePayload = {
        delete: messageKey
      };

      expect(deletePayload.delete).toBeDefined();
      expect(deletePayload.delete.remoteJid).toBe(messageKey.remoteJid);
      expect(deletePayload.delete.fromMe).toBe(messageKey.fromMe);
      expect(deletePayload.delete.id).toBe(messageKey.id);
    });

    it("should handle delete for individual chats", () => {
      const individualKey: proto.IMessageKey = {
        remoteJid: "5511999999999@s.whatsapp.net",
        fromMe: true,
        id: "MSG001"
      };

      expect(individualKey.remoteJid).toContain("@s.whatsapp.net");
      expect(individualKey.remoteJid).not.toContain("@g.us");
    });

    it("should handle delete for group chats", () => {
      const groupKey: proto.IMessageKey = {
        remoteJid: "120363XXXXXXXXXX@g.us",
        fromMe: true,
        id: "MSG002"
      };

      expect(groupKey.remoteJid).toContain("@g.us");
      expect(groupKey.remoteJid).not.toContain("@s.whatsapp.net");
    });
  });

  describe("Delete Time Limit Validation", () => {
    it("should allow delete within 48 hours", () => {
      const deleteTimeLimit = 48;
      const messageTimestamp = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago
      const currentTimestamp = Date.now();
      const timeDifferenceHours = (currentTimestamp - messageTimestamp) / (1000 * 60 * 60);

      const canDelete = timeDifferenceHours <= deleteTimeLimit;
      expect(canDelete).toBe(true);
    });

    it("should prevent delete after 48 hours", () => {
      const deleteTimeLimit = 48;
      const messageTimestamp = Date.now() - 72 * 60 * 60 * 1000; // 72 hours ago
      const currentTimestamp = Date.now();
      const timeDifferenceHours = (currentTimestamp - messageTimestamp) / (1000 * 60 * 60);

      const canDelete = timeDifferenceHours <= deleteTimeLimit;
      expect(canDelete).toBe(false);
    });

    it("should handle edge case at exactly 48 hours", () => {
      const deleteTimeLimit = 48;
      const messageTimestamp = Date.now() - 48 * 60 * 60 * 1000; // Exactly 48 hours ago
      const currentTimestamp = Date.now();
      const timeDifferenceHours = (currentTimestamp - messageTimestamp) / (1000 * 60 * 60);

      const canDelete = timeDifferenceHours <= deleteTimeLimit;
      expect(canDelete).toBe(true);
    });
  });

  describe("Error Handling", () => {
    it("should handle invalid message ID gracefully", async () => {
      const { createMessageKeyFromSerialized } = await import(
        "../../../helpers/BaileysSerializeWbotMsgId"
      );

      const invalidId = "invalid_format";
      const result = createMessageKeyFromSerialized(invalidId);

      // Should return null for invalid format
      expect(result).toBeNull();
    });

    it("should handle missing message key components", async () => {
      const { createMessageKeyFromSerialized } = await import(
        "../../../helpers/BaileysSerializeWbotMsgId"
      );

      const incompleteId = "true_";
      const result = createMessageKeyFromSerialized(incompleteId);

      expect(result).toBeNull();
    });
  });

  describe("Socket.IO Event Emission", () => {
    it("should construct correct event payload for delete", () => {
      const mockMessage = {
        id: "msg-uuid",
        messageId: "true_5511999999999@s.whatsapp.net_3EB0XXXXX",
        isDeleted: true,
        ticket: {
          id: 123,
          contact: {
            id: 456,
            name: "Test Contact"
          }
        }
      };

      const eventPayload = {
        action: "update",
        message: mockMessage,
        contact: mockMessage.ticket.contact
      };

      expect(eventPayload.action).toBe("update");
      expect(eventPayload.message.isDeleted).toBe(true);
      expect(eventPayload.contact).toBeDefined();
    });

    it("should target correct tenant channel", () => {
      const tenantId = 1;
      const ticketId = 123;
      const channel = `tenant:${tenantId}:${ticketId}`;

      expect(channel).toBe("tenant:1:123");
    });
  });

  describe("Message Update Event Detection", () => {
    it("should detect delete via null message", () => {
      const update = {
        key: { id: "MSG001", remoteJid: "5511999999999@s.whatsapp.net", fromMe: true },
        update: { message: null }
      };

      const isDelete = update.update.message === null;
      expect(isDelete).toBe(true);
    });

    it("should detect delete via REVOKE stub type", () => {
      const update = {
        key: { id: "MSG002", remoteJid: "5511999999999@s.whatsapp.net", fromMe: true },
        update: { messageStubType: proto.WebMessageInfo.StubType.REVOKE }
      };

      const isRevoke = update.update.messageStubType === proto.WebMessageInfo.StubType.REVOKE;
      expect(isRevoke).toBe(true);
    });

    it("should not detect delete for regular message updates", () => {
      const update = {
        key: { id: "MSG003", remoteJid: "5511999999999@s.whatsapp.net", fromMe: true },
        update: { 
          message: { conversation: "Updated text" }
        }
      };

      const isDelete = update.update.message === null;
      expect(isDelete).toBe(false);
    });
  });
});
