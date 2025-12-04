/**
 * Unit Tests for Session Restoration Logic
 * 
 * Feature: baileys-migration
 * Task 2.3: Implement session restoration logic
 * Validates: Requirements 2.5
 */

// Mock Baileys before importing anything that uses it
jest.mock("@whiskeysockets/baileys");

import {
  loadAuthState,
  canRestoreSession,
  restoreSession,
  cleanupAuthState
} from "../../../libs/baileysAuthState";
import { useMultiFileAuthState } from "@whiskeysockets/baileys";

// Get the mocked function
const mockUseMultiFileAuthState = useMultiFileAuthState as jest.MockedFunction<
  typeof useMultiFileAuthState
>;

describe("Session Restoration Logic", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    // Clean up test sessions
    const testIds = [100, 200, 300];
    for (const id of testIds) {
      try {
        await cleanupAuthState(id);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  describe("canRestoreSession", () => {
    it("should return true when valid auth state with 'me' field exists", async () => {
      const testId = 100;

      // Mock auth state with valid credentials (has 'me' field)
      mockUseMultiFileAuthState.mockResolvedValueOnce({
        state: {
          creds: {
            me: { id: "123456789@s.whatsapp.net", name: "Test User" },
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      });

      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(true);
    });

    it("should return false when auth state exists but has no 'me' field", async () => {
      const testId = 200;

      // Mock auth state without 'me' field (not authenticated yet)
      mockUseMultiFileAuthState.mockResolvedValueOnce({
        state: {
          creds: {
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      });

      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(false);
    });

    it("should return false when auth state does not exist", async () => {
      const testId = 300;

      // Mock error when loading auth state (doesn't exist)
      mockUseMultiFileAuthState.mockRejectedValueOnce(new Error("Auth state not found"));

      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(false);
    });

    it("should return false when creds is undefined", async () => {
      const testId = 400;

      // Mock auth state with undefined creds
      mockUseMultiFileAuthState.mockResolvedValueOnce({
        state: {
          creds: undefined as any,
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      });

      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(false);
    });
  });

  describe("restoreSession", () => {
    it("should successfully restore session when valid auth state exists", async () => {
      const testId = 500;

      const mockAuthState = {
        state: {
          creds: {
            me: { id: "123456789@s.whatsapp.net", name: "Test User" },
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      };

      // Mock for canRestoreSession check
      mockUseMultiFileAuthState.mockResolvedValueOnce(mockAuthState);
      // Mock for loadAuthState call
      mockUseMultiFileAuthState.mockResolvedValueOnce(mockAuthState);

      const result = await restoreSession(testId);

      expect(result).toBeDefined();
      expect(result.state).toBeDefined();
      expect(result.state.creds.me).toBeDefined();
      expect(result.saveCreds).toBeDefined();
    });

    it("should throw error when session cannot be restored", async () => {
      const testId = 600;

      // Mock auth state without 'me' field
      mockUseMultiFileAuthState.mockResolvedValueOnce({
        state: {
          creds: {
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      });

      await expect(restoreSession(testId)).rejects.toThrow(
        `Session ${testId} cannot be restored - no valid auth state found`
      );
    });

    it("should throw error when auth state does not exist", async () => {
      const testId = 700;

      // Mock error when loading auth state
      mockUseMultiFileAuthState.mockRejectedValueOnce(new Error("Auth state not found"));

      await expect(restoreSession(testId)).rejects.toThrow();
    });
  });

  describe("Session restoration workflow", () => {
    it("should follow correct workflow: check -> restore -> use", async () => {
      const testId = 800;

      const mockAuthState = {
        state: {
          creds: {
            me: { id: "123456789@s.whatsapp.net", name: "Test User" },
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      };

      // Step 1: Check if session can be restored
      mockUseMultiFileAuthState.mockResolvedValueOnce(mockAuthState);
      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(true);

      // Step 2: If can restore, restore the session
      if (canRestore) {
        mockUseMultiFileAuthState.mockResolvedValueOnce(mockAuthState);
        mockUseMultiFileAuthState.mockResolvedValueOnce(mockAuthState);
        const restored = await restoreSession(testId);
        
        // Step 3: Use the restored session
        expect(restored.state.creds.me).toBeDefined();
        if (restored.state.creds.me) {
          expect(restored.state.creds.me.id).toBe("123456789@s.whatsapp.net");
        }
      }
    });

    it("should require QR code when session cannot be restored", async () => {
      const testId = 900;

      // Mock new session (no 'me' field)
      mockUseMultiFileAuthState.mockResolvedValueOnce({
        state: {
          creds: {
            noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
            signedPreKey: { public: Buffer.from("test"), private: Buffer.from("test"), keyId: 1, signature: Buffer.from("test") },
            registrationId: 12345,
            advSecretKey: "test-secret",
            processedHistoryMessages: [],
            nextPreKeyId: 1,
            firstUnuploadedPreKeyId: 1,
            serverHasPreKeys: false,
            accountSettings: {} as any,
            deviceId: "test-device",
            phoneId: "test-phone",
            identityId: Buffer.from("test"),
            registered: true,
            backupToken: Buffer.from("test"),
            registration: {}
          },
          keys: {
            get: jest.fn(),
            set: jest.fn()
          }
        },
        saveCreds: jest.fn()
      });

      const canRestore = await canRestoreSession(testId);
      expect(canRestore).toBe(false);

      // When cannot restore, QR code flow should be used
      // This would be handled by the session initialization logic
    });
  });
});
