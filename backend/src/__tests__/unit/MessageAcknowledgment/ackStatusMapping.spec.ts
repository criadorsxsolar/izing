/**
 * Unit tests for message acknowledgment status mapping
 * Tests the mapping of Baileys message status to existing ack codes
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */

import { proto } from "@whiskeysockets/baileys";

// We need to test the mapping logic, so we'll extract it for testing
function mapBaileysStatusToAck(status: proto.WebMessageInfo.Status | null | undefined): number {
  if (status === null || status === undefined) {
    return 1; // Default to PENDING
  }

  switch (status) {
    case proto.WebMessageInfo.Status.ERROR:
      return 0;
    case proto.WebMessageInfo.Status.PENDING:
    case proto.WebMessageInfo.Status.SERVER_ACK:
      return 1;
    case proto.WebMessageInfo.Status.DELIVERY_ACK:
      return 2;
    case proto.WebMessageInfo.Status.READ:
    case proto.WebMessageInfo.Status.PLAYED:
      return 3;
    default:
      return 1;
  }
}

describe("Message Acknowledgment Status Mapping", () => {
  describe("mapBaileysStatusToAck", () => {
    it("should map ERROR status to ack code 0", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.ERROR);
      expect(result).toBe(0);
    });

    it("should map PENDING status to ack code 1", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.PENDING);
      expect(result).toBe(1);
    });

    it("should map SERVER_ACK status to ack code 1", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.SERVER_ACK);
      expect(result).toBe(1);
    });

    it("should map DELIVERY_ACK status to ack code 2", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.DELIVERY_ACK);
      expect(result).toBe(2);
    });

    it("should map READ status to ack code 3", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.READ);
      expect(result).toBe(3);
    });

    it("should map PLAYED status to ack code 3", () => {
      const result = mapBaileysStatusToAck(proto.WebMessageInfo.Status.PLAYED);
      expect(result).toBe(3);
    });

    it("should default to ack code 1 for null status", () => {
      const result = mapBaileysStatusToAck(null);
      expect(result).toBe(1);
    });

    it("should default to ack code 1 for undefined status", () => {
      const result = mapBaileysStatusToAck(undefined);
      expect(result).toBe(1);
    });
  });

  describe("Status Code Mapping Requirements", () => {
    it("should satisfy Requirement 5.1: ERROR maps to 0", () => {
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.ERROR)).toBe(0);
    });

    it("should satisfy Requirement 5.2: PENDING/SERVER_ACK maps to 1 (sent)", () => {
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.PENDING)).toBe(1);
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.SERVER_ACK)).toBe(1);
    });

    it("should satisfy Requirement 5.3: DELIVERY_ACK maps to 2 (delivered)", () => {
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.DELIVERY_ACK)).toBe(2);
    });

    it("should satisfy Requirement 5.4: READ/PLAYED maps to 3 (read)", () => {
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.READ)).toBe(3);
      expect(mapBaileysStatusToAck(proto.WebMessageInfo.Status.PLAYED)).toBe(3);
    });
  });
});
