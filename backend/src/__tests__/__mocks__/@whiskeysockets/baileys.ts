/**
 * Mock for @whiskeysockets/baileys
 * Used in tests to avoid ES module import issues
 */

export interface AuthenticationCreds {
  noiseKey: { public: Buffer; private: Buffer };
  signedIdentityKey: { public: Buffer; private: Buffer };
  signedPreKey: { keyId: number; keyPair: { public: Buffer; private: Buffer }; signature: Buffer };
  registrationId: number;
  advSecretKey: string;
  me?: { id: string; name?: string };
  account?: any;
}

export interface SignalKeyStore {
  get: (type: string, ids: string[]) => Promise<any>;
  set: (data: any) => Promise<void>;
}

export interface AuthenticationState {
  creds: AuthenticationCreds;
  keys: SignalKeyStore;
}

// Store auth states per folder to simulate persistence
const authStateStore: Map<string, AuthenticationState> = new Map();

// Mock implementation of useMultiFileAuthState
export const useMultiFileAuthState = jest.fn().mockImplementation(async (folder: string) => {
  // Check if we already have auth state for this folder
  let state = authStateStore.get(folder);
  
  if (!state) {
    // Generate new mock credentials for this folder
    const mockCreds: AuthenticationCreds = {
      noiseKey: {
        public: Buffer.from('mock-noise-public-' + folder),
        private: Buffer.from('mock-noise-private-' + folder)
      },
      signedIdentityKey: {
        public: Buffer.from('mock-identity-public-' + folder),
        private: Buffer.from('mock-identity-private-' + folder)
      },
      signedPreKey: {
        keyId: 1,
        keyPair: {
          public: Buffer.from('mock-prekey-public-' + folder),
          private: Buffer.from('mock-prekey-private-' + folder)
        },
        signature: Buffer.from('mock-signature-' + folder)
      },
      // Use folder path hash to generate consistent registration ID
      registrationId: Math.abs(folder.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)),
      advSecretKey: 'mock-secret-key-' + folder
    };

    const mockKeys: SignalKeyStore = {
      get: jest.fn().mockResolvedValue({}),
      set: jest.fn().mockResolvedValue(undefined)
    };

    state = {
      creds: mockCreds,
      keys: mockKeys
    };
    
    // Store for future calls
    authStateStore.set(folder, state);
  }

  const saveCreds = jest.fn().mockImplementation(async () => {
    // Ensure state is persisted in the store
    if (state) {
      authStateStore.set(folder, state);
    }
  });

  return { state, saveCreds };
});

// Helper to clear auth state store (for testing)
export const clearAuthStateStore = () => {
  authStateStore.clear();
};

// Mock WASocket
const createMockSocket = () => ({
  ev: {
    on: jest.fn(),
    off: jest.fn(),
    removeAllListeners: jest.fn()
  },
  end: jest.fn(),
  logout: jest.fn(),
  sendMessage: jest.fn(),
  sendPresenceUpdate: jest.fn(),
  user: {
    id: "1234567890:1@s.whatsapp.net",
    name: "Test User"
  }
});

// Export other commonly used types/functions as needed
export const makeWASocket = jest.fn().mockImplementation(() => createMockSocket());
export const DisconnectReason = {
  badSession: 401,
  loggedOut: 403,
  restartRequired: 515
};
export const fetchLatestBaileysVersion = jest.fn();

// Mock proto namespace with WebMessageInfo.Status enum
export const proto = {
  WebMessageInfo: {
    Status: {
      ERROR: 0,
      PENDING: 1,
      SERVER_ACK: 2,
      DELIVERY_ACK: 3,
      READ: 4,
      PLAYED: 5
    },
    StubType: {
      REVOKE: 0,
      CIPHERTEXT: 1,
      FUTUREPROOF: 2,
      NON_VERIFIED_TRANSITION: 3,
      UNVERIFIED_TRANSITION: 4,
      VERIFIED_TRANSITION: 5,
      VERIFIED_LOW_UNKNOWN: 6,
      VERIFIED_HIGH: 7,
      VERIFIED_INITIAL_UNKNOWN: 8,
      VERIFIED_INITIAL_LOW: 9,
      VERIFIED_INITIAL_HIGH: 10,
      VERIFIED_TRANSITION_ANY_TO_NONE: 11,
      VERIFIED_TRANSITION_ANY_TO_HIGH: 12,
      VERIFIED_TRANSITION_HIGH_TO_LOW: 13,
      VERIFIED_TRANSITION_HIGH_TO_UNKNOWN: 14,
      VERIFIED_TRANSITION_UNKNOWN_TO_LOW: 15,
      VERIFIED_TRANSITION_LOW_TO_UNKNOWN: 16,
      VERIFIED_TRANSITION_NONE_TO_LOW: 17,
      VERIFIED_TRANSITION_NONE_TO_UNKNOWN: 18,
      GROUP_CREATE: 19,
      GROUP_CHANGE_SUBJECT: 20,
      GROUP_CHANGE_ICON: 21,
      GROUP_CHANGE_INVITE_LINK: 22,
      GROUP_CHANGE_DESCRIPTION: 23,
      GROUP_CHANGE_RESTRICT: 24,
      GROUP_CHANGE_ANNOUNCE: 25,
      GROUP_PARTICIPANT_ADD: 26,
      GROUP_PARTICIPANT_REMOVE: 27,
      GROUP_PARTICIPANT_PROMOTE: 28,
      GROUP_PARTICIPANT_DEMOTE: 29,
      GROUP_PARTICIPANT_INVITE: 30,
      GROUP_PARTICIPANT_LEAVE: 31,
      GROUP_PARTICIPANT_CHANGE_NUMBER: 32,
      BROADCAST_CREATE: 33,
      BROADCAST_ADD: 34,
      BROADCAST_REMOVE: 35,
      GENERIC_NOTIFICATION: 36,
      E2E_IDENTITY_CHANGED: 37,
      E2E_ENCRYPTED: 38,
      CALL_MISSED_VOICE: 39,
      CALL_MISSED_VIDEO: 40,
      INDIVIDUAL_CHANGE_NUMBER: 41,
      GROUP_DELETE: 42,
      GROUP_ANNOUNCE_MODE_MESSAGE_BOUNCE: 43,
      CALL_MISSED_GROUP_VOICE: 44,
      CALL_MISSED_GROUP_VIDEO: 45,
      PAYMENT_CIPHERTEXT: 46,
      PAYMENT_FUTUREPROOF: 47,
      PAYMENT_TRANSACTION_STATUS_UPDATE_FAILED: 48,
      PAYMENT_TRANSACTION_STATUS_UPDATE_REFUNDED: 49,
      PAYMENT_TRANSACTION_STATUS_UPDATE_REFUND_FAILED: 50,
      PAYMENT_TRANSACTION_STATUS_RECEIVER_PENDING_SETUP: 51,
      PAYMENT_TRANSACTION_STATUS_RECEIVER_SUCCESS_AFTER_HICCUP: 52,
      PAYMENT_ACTION_ACCOUNT_SETUP_REMINDER: 53,
      PAYMENT_ACTION_SEND_PAYMENT_REMINDER: 54,
      PAYMENT_ACTION_SEND_PAYMENT_INVITATION: 55,
      PAYMENT_ACTION_REQUEST_DECLINED: 56,
      PAYMENT_ACTION_REQUEST_EXPIRED: 57,
      PAYMENT_ACTION_REQUEST_CANCELLED: 58,
      BIZ_VERIFIED_TRANSITION_TOP_TO_BOTTOM: 59,
      BIZ_VERIFIED_TRANSITION_BOTTOM_TO_TOP: 60,
      BIZ_INTRO_TOP: 61,
      BIZ_INTRO_BOTTOM: 62,
      BIZ_NAME_CHANGE: 63,
      BIZ_MOVE_TO_CONSUMER_APP: 64,
      BIZ_TWO_TIER_MIGRATION_TOP: 65,
      BIZ_TWO_TIER_MIGRATION_BOTTOM: 66,
      OVERSIZED: 67,
      GROUP_CHANGE_NO_FREQUENTLY_FORWARDED: 68,
      GROUP_V4_ADD_INVITE_SENT: 69,
      GROUP_PARTICIPANT_ADD_REQUEST_JOIN: 70,
      CHANGE_EPHEMERAL_SETTING: 71
    }
  }
};
