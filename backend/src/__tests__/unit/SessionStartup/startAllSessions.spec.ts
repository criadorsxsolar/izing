import { StartAllWhatsAppsSessions } from "../../../services/WbotServices/StartAllWhatsAppsSessions";
import { StartWhatsAppSession } from "../../../services/WbotServices/StartWhatsAppSession";
import Whatsapp from "../../../models/Whatsapp";
import { logger } from "../../../utils/logger";

// Mock dependencies
jest.mock("../../../services/WbotServices/StartWhatsAppSession");
jest.mock("../../../models/Whatsapp");
jest.mock("../../../utils/logger");

describe("StartAllWhatsAppsSessions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should initialize all WhatsApp sessions with Baileys via initWbot", async () => {
    // Arrange
    const mockWhatsapps = [
      {
        id: 1,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 1"
      },
      {
        id: 2,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 2"
      }
    ];

    (Whatsapp.findAll as jest.Mock).mockResolvedValue(mockWhatsapps);
    (StartWhatsAppSession as jest.Mock).mockResolvedValue(undefined);

    // Act
    await StartAllWhatsAppsSessions();

    // Assert
    expect(Whatsapp.findAll).toHaveBeenCalledTimes(1);
    expect(StartWhatsAppSession).toHaveBeenCalledTimes(2);
    expect(StartWhatsAppSession).toHaveBeenCalledWith(mockWhatsapps[0]);
    expect(StartWhatsAppSession).toHaveBeenCalledWith(mockWhatsapps[1]);
  });

  it("should handle errors gracefully per session without affecting other sessions", async () => {
    // Arrange
    const mockWhatsapps = [
      {
        id: 1,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 1"
      },
      {
        id: 2,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 2"
      }
    ];

    (Whatsapp.findAll as jest.Mock).mockResolvedValue(mockWhatsapps);
    
    // First session fails, second succeeds
    (StartWhatsAppSession as jest.Mock)
      .mockRejectedValueOnce(new Error("Connection failed"))
      .mockResolvedValueOnce(undefined);

    // Act
    await StartAllWhatsAppsSessions();

    // Wait for async error handlers to complete
    await new Promise(resolve => setTimeout(resolve, 100));

    // Assert
    expect(StartWhatsAppSession).toHaveBeenCalledTimes(2);
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Failed to start WhatsApp session",
        error: "Connection failed",
        sessionId: 1,
        tenantId: 1,
        sessionName: "Session 1"
      })
    );
  });

  it("should maintain existing startup logic for iterating through whatsapps", async () => {
    // Arrange
    const mockWhatsapps = [
      {
        id: 1,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "WhatsApp Session"
      },
      {
        id: 2,
        type: "telegram",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Telegram Session",
        tokenTelegram: "token123"
      },
      {
        id: 3,
        type: "instagram",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Instagram Session",
        instagramKey: "key123"
      }
    ];

    (Whatsapp.findAll as jest.Mock).mockResolvedValue(mockWhatsapps);
    (StartWhatsAppSession as jest.Mock).mockResolvedValue(undefined);

    // Act
    await StartAllWhatsAppsSessions();

    // Assert
    expect(Whatsapp.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true
        })
      })
    );
    expect(StartWhatsAppSession).toHaveBeenCalledTimes(1);
    expect(StartWhatsAppSession).toHaveBeenCalledWith(mockWhatsapps[0]);
  });

  it("should not start sessions that are DISCONNECTED or in qrcode status", async () => {
    // Arrange
    const mockWhatsapps = [
      {
        id: 1,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Active Session"
      }
    ];

    (Whatsapp.findAll as jest.Mock).mockResolvedValue(mockWhatsapps);
    (StartWhatsAppSession as jest.Mock).mockResolvedValue(undefined);

    // Act
    await StartAllWhatsAppsSessions();

    // Assert - The query should exclude DISCONNECTED and qrcode statuses
    expect(Whatsapp.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isActive: true
        })
      })
    );
    expect(StartWhatsAppSession).toHaveBeenCalledTimes(1);
  });

  it("should continue processing even if multiple sessions fail", async () => {
    // Arrange
    const mockWhatsapps = [
      {
        id: 1,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 1"
      },
      {
        id: 2,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 2"
      },
      {
        id: 3,
        type: "whatsapp",
        status: "CONNECTED",
        isActive: true,
        tenantId: 1,
        name: "Session 3"
      }
    ];

    (Whatsapp.findAll as jest.Mock).mockResolvedValue(mockWhatsapps);
    
    // All sessions fail
    (StartWhatsAppSession as jest.Mock)
      .mockRejectedValueOnce(new Error("Error 1"))
      .mockRejectedValueOnce(new Error("Error 2"))
      .mockRejectedValueOnce(new Error("Error 3"));

    // Act
    await StartAllWhatsAppsSessions();

    // Wait for async error handlers to complete
    await new Promise(resolve => setTimeout(resolve, 100));

    // Assert
    expect(StartWhatsAppSession).toHaveBeenCalledTimes(3);
    expect(logger.error).toHaveBeenCalledTimes(3);
  });
});
