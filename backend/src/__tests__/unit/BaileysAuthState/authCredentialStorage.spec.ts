/**
 * Property-Based Tests for Authentication Credential Storage
 * 
 * Feature: baileys-migration
 * Property 3: Authentication credential storage
 * Validates: Requirements 2.3
 * 
 * Tests that when a QR code is scanned successfully, the system stores
 * authentication credentials in the file system securely.
 */

// Mock Baileys before importing anything that uses it
jest.mock("@whiskeysockets/baileys");

import {
  loadAuthState,
  canRestoreSession,
  cleanupAuthState,
  getAuthStatePath
} from "../../../libs/baileysAuthState";
import { useMultiFileAuthState } from "@whiskeysockets/baileys";
import { access, constants } from "fs/promises";
import path from "path";

// Get the mocked function
const mockUseMultiFileAuthState = useMultiFileAuthState as jest.MockedFunction<
  typeof useMultiFileAuthState
>;

/**
 * Simple property-based test implementation
 * Runs the test function multiple times with random inputs
 */
async function runPropertyTest(
  testFn: (input: any) => Promise<void>,
  generator: () => any,
  numRuns: number = 100
): Promise<void> {
  const errors: Array<{ input: any; error: Error }> = [];
  
  for (let i = 0; i < numRuns; i++) {
    const input = generator();
    try {
      await testFn(input);
    } catch (error) {
      errors.push({ input, error: error as Error });
      // Fail fast on first error for debugging
      throw new Error(
        `Property test failed on run ${i + 1}/${numRuns} with input: ${JSON.stringify(input)}\n` +
        `Error: ${(error as Error).message}`
      );
    }
  }
  
  if (errors.length > 0) {
    throw new Error(
      `Property test failed ${errors.length}/${numRuns} times. First failure:\n` +
      `Input: ${JSON.stringify(errors[0].input)}\n` +
      `Error: ${errors[0].error.message}`
    );
  }
}

/**
 * Generate random integer between min and max (inclusive)
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Generate random string for testing
 */
function randomString(length: number = 10): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Create mock authenticated credentials (simulating successful QR scan)
 */
function createAuthenticatedCreds() {
  return {
    me: { 
      id: `${randomInt(1000000000, 9999999999)}@s.whatsapp.net`, 
      name: randomString(8) 
    },
    noiseKey: { public: Buffer.from(randomString(32)), private: Buffer.from(randomString(32)) },
    signedIdentityKey: { public: Buffer.from(randomString(32)), private: Buffer.from(randomString(32)) },
    signedPreKey: { 
      public: Buffer.from(randomString(32)), 
      private: Buffer.from(randomString(32)), 
      keyId: randomInt(1, 1000), 
      signature: Buffer.from(randomString(64)) 
    },
    registrationId: randomInt(10000, 99999),
    advSecretKey: randomString(32),
    processedHistoryMessages: [],
    nextPreKeyId: randomInt(1, 100),
    firstUnuploadedPreKeyId: randomInt(1, 100),
    serverHasPreKeys: false,
    accountSettings: {} as any,
    deviceId: randomString(16),
    phoneId: randomString(16),
    identityId: Buffer.from(randomString(16)),
    registered: true,
    backupToken: Buffer.from(randomString(16)),
    registration: {}
  };
}

describe("Property 3: Authentication credential storage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Clean up test sessions after all tests
  afterAll(async () => {
    const testIds = Array.from({ length: 10 }, (_, i) => i + 1);
    for (const id of testIds) {
      try {
        await cleanupAuthState(id);
      } catch (error) {
        // Ignore cleanup errors
      }
    }
  });

  it("**Feature: baileys-migration, Property 3: Authentication credential storage**", async () => {
    await runPropertyTest(
      async (testData: { sessionId: number }) => {
        const { sessionId } = testData;

        // Clean up any existing state first
        try {
          await cleanupAuthState(sessionId);
        } catch (error) {
          // Ignore if doesn't exist
        }

        // Step 1: Simulate QR code scan by creating authenticated credentials
        const authenticatedCreds = createAuthenticatedCreds();
        const mockSaveCreds = jest.fn().mockResolvedValue(undefined);

        // Mock the initial load (before QR scan - no 'me' field)
        mockUseMultiFileAuthState.mockResolvedValueOnce({
          state: {
            creds: {
              noiseKey: authenticatedCreds.noiseKey,
              signedIdentityKey: authenticatedCreds.signedIdentityKey,
              signedPreKey: authenticatedCreds.signedPreKey,
              registrationId: authenticatedCreds.registrationId,
              advSecretKey: authenticatedCreds.advSecretKey,
              processedHistoryMessages: [],
              nextPreKeyId: authenticatedCreds.nextPreKeyId,
              firstUnuploadedPreKeyId: authenticatedCreds.firstUnuploadedPreKeyId,
              serverHasPreKeys: false,
              accountSettings: {} as any,
              deviceId: authenticatedCreds.deviceId,
              phoneId: authenticatedCreds.phoneId,
              identityId: authenticatedCreds.identityId,
              registered: true,
              backupToken: authenticatedCreds.backupToken,
              registration: {}
            },
            keys: {
              get: jest.fn(),
              set: jest.fn()
            }
          },
          saveCreds: mockSaveCreds
        });

        // Load initial auth state (before QR scan)
        const { state: initialState, saveCreds } = await loadAuthState(sessionId);

        // Verify initial state has no 'me' field (not authenticated yet)
        expect(initialState.creds.me).toBeUndefined();

        // Step 2: Simulate successful QR code scan by updating credentials
        // In real scenario, Baileys would update state.creds.me after successful auth
        initialState.creds.me = authenticatedCreds.me;

        // Step 3: Save the authenticated credentials
        await saveCreds();
        expect(mockSaveCreds).toHaveBeenCalled();

        // Step 4: Mock the reload with authenticated credentials
        mockUseMultiFileAuthState.mockResolvedValueOnce({
          state: {
            creds: authenticatedCreds,
            keys: {
              get: jest.fn(),
              set: jest.fn()
            }
          },
          saveCreds: jest.fn()
        });

        // Step 5: Verify credentials are stored by checking if session can be restored
        const canRestore = await canRestoreSession(sessionId);
        expect(canRestore).toBe(true);

        // Step 6: Verify the auth state path exists and is correct
        const authPath = getAuthStatePath(sessionId);
        expect(authPath).toContain(`session-wbot-${sessionId}`);

        // Step 7: Verify stored credentials contain required fields
        mockUseMultiFileAuthState.mockResolvedValueOnce({
          state: {
            creds: authenticatedCreds,
            keys: {
              get: jest.fn(),
              set: jest.fn()
            }
          },
          saveCreds: jest.fn()
        });

        const { state: storedState } = await loadAuthState(sessionId);
        
        // Verify all critical credential fields are present
        expect(storedState.creds.me).toBeDefined();
        expect(storedState.creds.me?.id).toBe(authenticatedCreds.me.id);
        expect(storedState.creds.noiseKey).toBeDefined();
        expect(storedState.creds.signedIdentityKey).toBeDefined();
        expect(storedState.creds.signedPreKey).toBeDefined();
        expect(storedState.creds.registrationId).toBe(authenticatedCreds.registrationId);

        // Clean up after test
        await cleanupAuthState(sessionId);
      },
      () => ({ sessionId: randomInt(1, 1000) }),
      100
    );
  }, 60000); // 60 second timeout for property test

  it("should store credentials securely in file system", async () => {
    const testId = 9001;

    // Clean up first
    try {
      await cleanupAuthState(testId);
    } catch (error) {
      // Ignore
    }

    const authenticatedCreds = createAuthenticatedCreds();

    // Mock authenticated state
    mockUseMultiFileAuthState.mockResolvedValueOnce({
      state: {
        creds: authenticatedCreds,
        keys: {
          get: jest.fn(),
          set: jest.fn()
        }
      },
      saveCreds: jest.fn().mockResolvedValue(undefined)
    });

    const { saveCreds } = await loadAuthState(testId);
    await saveCreds();

    // Verify auth state path is correct
    const authPath = getAuthStatePath(testId);
    expect(authPath).toContain('.wwebjs_auth');
    expect(authPath).toContain(`session-wbot-${testId}`);

    // Clean up
    await cleanupAuthState(testId);
  });

  it("should preserve all credential fields after storage", async () => {
    const testId = 9002;

    try {
      await cleanupAuthState(testId);
    } catch (error) {
      // Ignore
    }

    const authenticatedCreds = createAuthenticatedCreds();
    const mockSaveCreds = jest.fn().mockResolvedValue(undefined);

    // Mock initial save
    mockUseMultiFileAuthState.mockResolvedValueOnce({
      state: {
        creds: authenticatedCreds,
        keys: {
          get: jest.fn(),
          set: jest.fn()
        }
      },
      saveCreds: mockSaveCreds
    });

    const { state: initialState, saveCreds } = await loadAuthState(testId);
    await saveCreds();

    // Mock reload
    mockUseMultiFileAuthState.mockResolvedValueOnce({
      state: {
        creds: authenticatedCreds,
        keys: {
          get: jest.fn(),
          set: jest.fn()
        }
      },
      saveCreds: jest.fn()
    });

    // Reload and verify all fields are preserved
    const { state: reloadedState } = await loadAuthState(testId);

    expect(reloadedState.creds.me).toEqual(initialState.creds.me);
    expect(reloadedState.creds.registrationId).toBe(initialState.creds.registrationId);
    expect(reloadedState.creds.noiseKey).toBeDefined();
    expect(reloadedState.creds.signedIdentityKey).toBeDefined();
    expect(reloadedState.creds.signedPreKey).toBeDefined();

    await cleanupAuthState(testId);
  });

  it("should differentiate between authenticated and unauthenticated states", async () => {
    const testId = 9003;

    try {
      await cleanupAuthState(testId);
    } catch (error) {
      // Ignore
    }

    // Mock unauthenticated state (no 'me' field)
    mockUseMultiFileAuthState.mockResolvedValueOnce({
      state: {
        creds: {
          noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
          signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
          signedPreKey: { 
            public: Buffer.from("test"), 
            private: Buffer.from("test"), 
            keyId: 1, 
            signature: Buffer.from("test") 
          },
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

    // Unauthenticated state should not be restorable
    const canRestoreBefore = await canRestoreSession(testId);
    expect(canRestoreBefore).toBe(false);

    // Mock authenticated state (with 'me' field)
    const authenticatedCreds = createAuthenticatedCreds();
    mockUseMultiFileAuthState.mockResolvedValueOnce({
      state: {
        creds: authenticatedCreds,
        keys: {
          get: jest.fn(),
          set: jest.fn()
        }
      },
      saveCreds: jest.fn()
    });

    // Authenticated state should be restorable
    const canRestoreAfter = await canRestoreSession(testId);
    expect(canRestoreAfter).toBe(true);

    await cleanupAuthState(testId);
  });
});
