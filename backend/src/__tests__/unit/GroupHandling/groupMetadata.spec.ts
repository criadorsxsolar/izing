/**
 * Group Metadata Tests
 * Tests for group metadata fetching and caching
 * Requirements: 6.3, 6.5
 */

import { WASocket, GroupMetadata } from "@whiskeysockets/baileys";
import {
  getGroupMetadata,
  getGroupName,
  getGroupDescription,
  getGroupParticipants,
  getGroupCreationTime,
  isGroupAdmin,
  clearGroupMetadataCache,
  getGroupMetadataCacheStats
} from "../../../helpers/GetGroupMetadata";

// Mock Baileys
jest.mock("@whiskeysockets/baileys");

describe("Group Metadata", () => {
  let mockSock: jest.Mocked<WASocket>;
  const groupJid = "120363123456789@g.us";
  const mockMetadata: any = {
    id: groupJid,
    subject: "Test Group",
    subjectOwner: "5511999999999@s.whatsapp.net",
    subjectTime: 1234567890,
    creation: 1234567890,
    owner: "5511999999999@s.whatsapp.net",
    desc: "Test group description",
    descId: "desc123",
    descOwner: "5511999999999@s.whatsapp.net",
    descTime: 1234567890,
    restrict: false,
    announce: false,
    size: 3,
    participants: [
      {
        id: "5511999999999@s.whatsapp.net",
        admin: "superadmin"
      },
      {
        id: "5511888888888@s.whatsapp.net",
        admin: "admin"
      },
      {
        id: "5511777777777@s.whatsapp.net",
        admin: null
      }
    ],
    ephemeralDuration: 0,
    inviteCode: "testcode"
  };

  beforeEach(() => {
    // Clear cache before each test
    clearGroupMetadataCache();

    // Create mock socket
    mockSock = {
      groupMetadata: jest.fn().mockResolvedValue(mockMetadata)
    } as any;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("getGroupMetadata", () => {
    it("should fetch group metadata from Baileys", async () => {
      const metadata = await getGroupMetadata(mockSock, groupJid);

      expect(metadata).toEqual(mockMetadata);
      expect(mockSock.groupMetadata).toHaveBeenCalledWith(groupJid);
    });

    it("should cache group metadata", async () => {
      // First call
      await getGroupMetadata(mockSock, groupJid);
      
      // Second call should use cache
      await getGroupMetadata(mockSock, groupJid);

      // Should only call Baileys once
      expect(mockSock.groupMetadata).toHaveBeenCalledTimes(1);
    });

    it("should force refresh when requested", async () => {
      // First call
      await getGroupMetadata(mockSock, groupJid);
      
      // Second call with force refresh
      await getGroupMetadata(mockSock, groupJid, true);

      // Should call Baileys twice
      expect(mockSock.groupMetadata).toHaveBeenCalledTimes(2);
    });

    it("should return null for non-group JID", async () => {
      const individualJid = "5511999999999@s.whatsapp.net";
      const metadata = await getGroupMetadata(mockSock, individualJid);

      expect(metadata).toBeNull();
      expect(mockSock.groupMetadata).not.toHaveBeenCalled();
    });

    it("should handle errors gracefully", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Network error"));

      const metadata = await getGroupMetadata(mockSock, groupJid);

      expect(metadata).toBeNull();
    });
  });

  describe("getGroupName", () => {
    it("should return group name from metadata", async () => {
      const name = await getGroupName(mockSock, groupJid);

      expect(name).toBe("Test Group");
    });

    it("should return null if metadata not available", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Error"));

      const name = await getGroupName(mockSock, groupJid);

      expect(name).toBeNull();
    });
  });

  describe("getGroupDescription", () => {
    it("should return group description from metadata", async () => {
      const description = await getGroupDescription(mockSock, groupJid);

      expect(description).toBe("Test group description");
    });

    it("should return null if metadata not available", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Error"));

      const description = await getGroupDescription(mockSock, groupJid);

      expect(description).toBeNull();
    });
  });

  describe("getGroupParticipants", () => {
    it("should return participants with roles", async () => {
      const participants = await getGroupParticipants(mockSock, groupJid);

      expect(participants).toHaveLength(3);
      expect(participants[0]).toEqual({
        id: "5511999999999@s.whatsapp.net",
        isAdmin: false,
        isSuperAdmin: true
      });
      expect(participants[1]).toEqual({
        id: "5511888888888@s.whatsapp.net",
        isAdmin: true,
        isSuperAdmin: false
      });
      expect(participants[2]).toEqual({
        id: "5511777777777@s.whatsapp.net",
        isAdmin: false,
        isSuperAdmin: false
      });
    });

    it("should return empty array if metadata not available", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Error"));

      const participants = await getGroupParticipants(mockSock, groupJid);

      expect(participants).toEqual([]);
    });
  });

  describe("getGroupCreationTime", () => {
    it("should return group creation timestamp", async () => {
      const creationTime = await getGroupCreationTime(mockSock, groupJid);

      expect(creationTime).toBe(1234567890);
    });

    it("should return null if metadata not available", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Error"));

      const creationTime = await getGroupCreationTime(mockSock, groupJid);

      expect(creationTime).toBeNull();
    });
  });

  describe("isGroupAdmin", () => {
    it("should return true for superadmin", async () => {
      const isAdmin = await isGroupAdmin(mockSock, groupJid, "5511999999999@s.whatsapp.net");

      expect(isAdmin).toBe(true);
    });

    it("should return true for admin", async () => {
      const isAdmin = await isGroupAdmin(mockSock, groupJid, "5511888888888@s.whatsapp.net");

      expect(isAdmin).toBe(true);
    });

    it("should return false for regular participant", async () => {
      const isAdmin = await isGroupAdmin(mockSock, groupJid, "5511777777777@s.whatsapp.net");

      expect(isAdmin).toBe(false);
    });

    it("should return false if participant not found", async () => {
      const isAdmin = await isGroupAdmin(mockSock, groupJid, "5511666666666@s.whatsapp.net");

      expect(isAdmin).toBe(false);
    });

    it("should return false if metadata not available", async () => {
      mockSock.groupMetadata.mockRejectedValueOnce(new Error("Error"));

      const isAdmin = await isGroupAdmin(mockSock, groupJid, "5511999999999@s.whatsapp.net");

      expect(isAdmin).toBe(false);
    });
  });

  describe("Cache Management", () => {
    it("should clear cache for specific group", async () => {
      // Populate cache
      await getGroupMetadata(mockSock, groupJid);
      
      // Clear specific group
      clearGroupMetadataCache(groupJid);
      
      // Next call should fetch from Baileys again
      await getGroupMetadata(mockSock, groupJid);

      expect(mockSock.groupMetadata).toHaveBeenCalledTimes(2);
    });

    it("should clear all cache", async () => {
      const groupJid2 = "120363987654321@g.us";
      
      // Populate cache with two groups
      await getGroupMetadata(mockSock, groupJid);
      await getGroupMetadata(mockSock, groupJid2);
      
      // Clear all cache
      clearGroupMetadataCache();
      
      // Next calls should fetch from Baileys again
      await getGroupMetadata(mockSock, groupJid);
      await getGroupMetadata(mockSock, groupJid2);

      expect(mockSock.groupMetadata).toHaveBeenCalledTimes(4);
    });

    it("should provide cache statistics", async () => {
      // Empty cache
      let stats = getGroupMetadataCacheStats();
      expect(stats.size).toBe(0);
      expect(stats.oldestAge).toBeNull();

      // Populate cache
      await getGroupMetadata(mockSock, groupJid);
      
      stats = getGroupMetadataCacheStats();
      expect(stats.size).toBe(1);
      expect(stats.oldestAge).toBeGreaterThanOrEqual(0);
    });
  });
});
