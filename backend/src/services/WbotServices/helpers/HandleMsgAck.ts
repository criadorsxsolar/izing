import { proto } from "@whiskeysockets/baileys";
import Message from "../../../models/Message";
import Ticket from "../../../models/Ticket";
import { logger } from "../../../utils/logger";
import CampaignContacts from "../../../models/CampaignContacts";
import ApiMessage from "../../../models/ApiMessage";
import socketEmit from "../../../helpers/socketEmit";
import Queue from "../../../libs/Queue";

/**
 * Map Baileys message status to existing ack codes
 * Requirements: 5.1, 5.2, 5.3, 5.4
 * 
 * Baileys Status -> Existing Ack Code:
 * - ERROR (0) -> 0
 * - PENDING (1) -> 1
 * - SERVER_ACK (2) -> 1
 * - DELIVERY_ACK (3) -> 2
 * - READ (4) -> 3
 * - PLAYED (5) -> 3
 */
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

/**
 * Handle message acknowledgment updates from Baileys
 * Updates message status in database and emits Socket.IO events
 * 
 * @param messageId - The message ID (just the ID part, not the full serialized ID)
 * @param status - Baileys message status
 * @param tenantId - Optional tenant ID for logging context
 */
const HandleMsgAck = async (
  messageId: string,
  status: proto.WebMessageInfo.Status | null | undefined,
  tenantId?: number
) => {
  await new Promise(r => setTimeout(r, 500));

  try {
    // Map Baileys status to existing ack code
    const ack = mapBaileysStatusToAck(status);

    // Find message by messageId (the ID part of the serialized ID)
    const messageToUpdate = await Message.findOne({
      where: { messageId },
      include: [
        "contact",
        {
          model: Ticket,
          as: "ticket",
          attributes: ["id", "tenantId", "apiConfig"]
        },
        {
          model: Message,
          as: "quotedMsg",
          include: ["contact"]
        }
      ]
    });

    if (messageToUpdate) {
      await messageToUpdate.update({ ack });
      const { ticket } = messageToUpdate;
      
      // Emit Socket.IO event for status change (Requirement 5.5)
      socketEmit({
        tenantId: ticket.tenantId,
        type: "chat:ack",
        payload: messageToUpdate
      });

      const apiConfig: any = ticket.apiConfig || {};
      if (apiConfig?.externalKey && apiConfig?.urlMessageStatus) {
        const payload = {
          ack,
          messageId,
          ticketId: ticket.id,
          externalKey: apiConfig?.externalKey,
          authToken: apiConfig?.authToken,
          type: "hookMessageStatus"
        };
        Queue.add("WebHooksAPI", {
          url: apiConfig.urlMessageStatus,
          type: payload.type,
          payload
        });
      }
    }

    const messageAPI = await ApiMessage.findOne({
      where: { messageId }
    });

    if (messageAPI) {
      await messageAPI.update({ ack });
    }

    const messageCampaign = await CampaignContacts.findOne({
      where: { messageId }
    });

    if (messageCampaign) {
      await messageCampaign.update({ ack });
    }
  } catch (err) {
    logger.error({
      message: "Error handling message acknowledgment",
      error: err,
      messageId,
      tenantId,
      context: "HandleMsgAck"
    });
  }
};

export default HandleMsgAck;
