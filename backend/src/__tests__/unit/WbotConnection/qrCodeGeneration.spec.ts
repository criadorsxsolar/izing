/**
 * Property-Based Tests for QR Code Generation
 * 
 * Feature: baileys-migration
 * Property 2: QR code generation and emission
 * Validates: Requirements 2.1, 2.2
 */

// Mock dependencies before importing
jest.mock("@whiskeysockets/baileys");
jest.mock("../../../libs/socket");
jest.mock("../../../utils/logger");
jest.mock("../../../libs/baileysAuthState");

// Mock Whatsapp model completely to avoid loading dependencies
class MockWhatsapp {
  id: number;
  name: string;
  status: string;
  qrcode: string;
  retries: number;
  number: string;
  session: string;
  phone: any;
  tenantId: number;
  type: string;

  constructor(data: any) {
    Object.assign(this, data);
  }

  async update(data: any): Promise<void> {
    Object.assign(this, data);
  }
}

jest.mock("../../../models/Whatsapp", () => {
  return {
    __esModule: true,
    default: MockWhatsapp
  };
});

import { makeWASocket } from "@whiskeysockets/baileys";
import { getIO } from "../../../libs/socket";
import { loadAuthState } from "../../../libs/baileysAuthState";
import { EventEmitter } from "events";

// Import after mocks are set up
const { initWbot } = require("../../../libs/wbot");
const Whatsapp = require("../../../models/Whatsapp").default;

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
 * Generate random string
 */
function randomString(length: number = 10): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

describe("Property 2: QR code generation and emission", () => {
  let mockIO: any;
  let mockEventEmitter: EventEmitter;
  let mockSocket: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Create mock event emitter for Baileys socket
    mockEventEmitter = new EventEmitter();

    // Create mock socket with event emitter
    mockSocket = {
      ev: mockEventEmitter,
      end: jest.fn(),
      logout: jest.fn(),
      sendMessage: jest.fn(),
      sendPresenceUpdate: jest.fn().mockResolvedValue(undefined),
      user: {
        id: "1234567890:1@s.whatsapp.net",
        name: "Test User"
      }
    };

    // Mock makeWASocket to return our mock socket
    (makeWASocket as jest.Mock).mockReturnValue(mockSocket);

    // Mock Socket.IO
    mockIO = {
      emit: jest.fn()
    };
    (getIO as jest.Mock).mockReturnValue(mockIO);

    // Mock baileysAuthState
    (loadAuthState as jest.Mock).mockResolvedValue({
      state: {
        creds: {
          noiseKey: { public: Buffer.from("test"), private: Buffer.from("test") },
          signedIdentityKey: { public: Buffer.from("test"), private: Buffer.from("test") },
          signedPreKey: { keyId: 1, keyPair: { public: Buffer.from("test"), private: Buffer.from("test") }, signature: Buffer.from("test") },
          registrationId: 12345,
          advSecretKey: "test"
        },
        keys: {
          get: jest.fn(),
          set: jest.fn()
        }
      },
      saveCreds: jest.fn()
    });
  });

  it("**Feature: baileys-migration, Property 2: QR code generation and emission**", async () => {
    await runPropertyTest(
      async (testData: { id: number; name: string; tenantId: number; qrCode: string }) => {
        // Create mock Whatsapp instance
        const whatsapp = new Whatsapp({
          id: testData.id,
          name: testData.name,
          status: "OPENING",
          qrcode: "",
          retries: 0,
          number: "",
          session: "",
          phone: {},
          tenantId: testData.tenantId,
          type: "whatsapp"
        });

        // Start initialization (don't await, we'll trigger events manually)
        const initPromise = initWbot(whatsapp);

        // Wait a bit for initialization to set up event listeners
        await new Promise(resolve => setTimeout(resolve, 10));

        // Simulate QR code generation by emitting connection.update with qr
        mockEventEmitter.emit("connection.update", {
          qr: testData.qrCode,
          connection: undefined
        });

        // Wait for event processing
        await new Promise(resolve => setTimeout(resolve, 50));

        // Verify QR code was stored in the Whatsapp instance
        expect(whatsapp.qrcode).toBe(testData.qrCode);
        expect(whatsapp.status).toBe("qrcode");
        expect(whatsapp.retries).toBe(0);

        // Verify Socket.IO event was emitted to the correct tenant channel
        expect(mockIO.emit).toHaveBeenCalledWith(
          `${testData.tenantId}:whatsappSession`,
          expect.objectContaining({
            action: "update",
            session: expect.objectContaining({
              id: testData.id,
              qrcode: testData.qrCode,
              status: "qrcode"
            })
          })
        );

        // Verify the event was emitted at least once
        expect(mockIO.emit).toHaveBeenCalled();

        // Clean up: emit connection open to resolve the promise
        mockEventEmitter.emit("connection.update", {
          connection: "open"
        });

        // Wait for the promise to resolve
        await initPromise;
      },
      () => ({
        id: randomInt(1, 1000),
        name: `Session-${randomString(8)}`,
        tenantId: randomInt(1, 100),
        qrCode: `QR-${randomString(32)}`
      }),
      100
    );
  }, 60000); // 60 second timeout

  it("should not emit QR code if session is already CONNECTED", async () => {
    const testData = {
      id: 999,
      name: "Test-Session",
      tenantId: 1,
      qrCode: "test-qr-code"
    };

    // Create mock Whatsapp instance with CONNECTED status
    const whatsapp = new Whatsapp({
      id: testData.id,
      name: testData.name,
      status: "CONNECTED",
      qrcode: "",
      retries: 0,
      number: "1234567890",
      session: "",
      phone: {},
      tenantId: testData.tenantId,
      type: "whatsapp"
    });

    // Start initialization
    const initPromise = initWbot(whatsapp);

    // Wait for initialization
    await new Promise(resolve => setTimeout(resolve, 10));

    // Simulate QR code generation
    mockEventEmitter.emit("connection.update", {
      qr: testData.qrCode,
      connection: undefined
    });

    // Wait for event processing
    await new Promise(resolve => setTimeout(resolve, 50));

    // Verify QR code was NOT stored (status should remain CONNECTED)
    expect(whatsapp.status).toBe("CONNECTED");
    expect(whatsapp.qrcode).toBe("");

    // Clean up
    mockEventEmitter.emit("connection.update", {
      connection: "open"
    });

    await initPromise;
  });

  it("should emit QR code to the correct tenant channel", async () => {
    const tenant1 = 1;
    const tenant2 = 2;

    // Test with tenant 1
    const whatsapp1 = new Whatsapp({
      id: 1,
      name: "Session-1",
      status: "OPENING",
      qrcode: "",
      retries: 0,
      number: "",
      session: "",
      phone: {},
      tenantId: tenant1,
      type: "whatsapp"
    });

    const initPromise1 = initWbot(whatsapp1);
    await new Promise(resolve => setTimeout(resolve, 10));

    mockEventEmitter.emit("connection.update", {
      qr: "qr-code-1",
      connection: undefined
    });

    await new Promise(resolve => setTimeout(resolve, 50));

    // Verify emission to tenant 1 channel
    expect(mockIO.emit).toHaveBeenCalledWith(
      `${tenant1}:whatsappSession`,
      expect.any(Object)
    );

    // Clean up
    mockEventEmitter.emit("connection.update", { connection: "open" });
    await initPromise1;

    // Reset mocks
    jest.clearAllMocks();

    // Test with tenant 2
    const whatsapp2 = new Whatsapp({
      id: 2,
      name: "Session-2",
      status: "OPENING",
      qrcode: "",
      retries: 0,
      number: "",
      session: "",
      phone: {},
      tenantId: tenant2,
      type: "whatsapp"
    });

    const initPromise2 = initWbot(whatsapp2);
    await new Promise(resolve => setTimeout(resolve, 10));

    mockEventEmitter.emit("connection.update", {
      qr: "qr-code-2",
      connection: undefined
    });

    await new Promise(resolve => setTimeout(resolve, 50));

    // Verify emission to tenant 2 channel
    expect(mockIO.emit).toHaveBeenCalledWith(
      `${tenant2}:whatsappSession`,
      expect.any(Object)
    );

    // Clean up
    mockEventEmitter.emit("connection.update", { connection: "open" });
    await initPromise2;
  });
});
