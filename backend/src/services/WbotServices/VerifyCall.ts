import { CallEvent, WASocket } from "@whiskeysockets/baileys";
import { logger } from "../../utils/logger";
import FindOrCreateTicketService from "../TicketServices/FindOrCreateTicketService";
import Setting from "../../models/Setting";
import VerifyContact from "./helpers/VerifyContact";
import CreateMessageSystemService from "../MessageServices/CreateMessageSystemService";

interface Session {
  id: number;
  sock: WASocket;
  tenantId: number;
}

/**
 * Handles incoming call events from WhatsApp
 * Rejects calls if the tenant has call rejection enabled
 * Creates a ticket and sends a rejection message to the caller
 * 
 * @param call - Call event from Baileys
 * @param session - WhatsApp session
 */
const VerifyCall = async (call: CallEvent, session: Session): Promise<void> => {
  const messageDefault =
    "As chamadas de voz e vídeo estão desabilitas para esse WhatsApp, favor enviar uma mensagem de texto.";
  let settings;

  try {
    const query = `
      select s."key", s.value, w."tenantId" from "Whatsapps" w
      inner join "Tenants" t on w."tenantId" = t.id
      inner join "Settings" s on t.id = s."tenantId"
      where w.id = '${session.id}'
      and s."key" in ('rejectCalls', 'callRejectMessage')
    `;
    settings = await Setting.sequelize?.query(query);
    if (settings?.length) {
      // eslint-disable-next-line prefer-destructuring
      settings = settings[0];
    }

    const rejectCalls =
      settings.find((s: any) => s.key === "rejectCalls")?.value === "enabled" ||
      false;

    const callRejectMessage =
      settings.find((s: any) => s.key === "callRejectMessage")?.value ||
      messageDefault;

    const tenantId = settings.find((s: any) => s.key === "rejectCalls")?.tenantId || session.tenantId;

    if (!rejectCalls) {
      logger.info({
        message: "Call rejection disabled, ignoring call",
        sessionId: session.id,
        tenantId,
        callId: call.id,
        from: call.from
      });
      return;
    }

    // Reject the call using Baileys
    await session.sock.rejectCall(call.id, call.from);

    logger.info({
      message: "Call rejected",
      sessionId: session.id,
      tenantId,
      callId: call.id,
      from: call.from,
      isVideo: call.isVideo
    });

    if (!call.from) {
      logger.warn({
        message: "Call has no from field, cannot create ticket",
        sessionId: session.id,
        tenantId,
        callId: call.id
      });
      return;
    }

    // Create a contact object from the call
    const callContact = {
      id: call.from,
      name: call.from.split("@")[0],
      notify: undefined,
      verifiedName: undefined,
      imgUrl: undefined,
      status: undefined
    };

    const contact = await VerifyContact(callContact, tenantId);
    const ticket = await FindOrCreateTicketService({
      contact,
      whatsappId: session.id,
      unreadMessages: 1,
      tenantId,
      channel: "whatsapp"
    });

    // Create message for call rejection
    await CreateMessageSystemService({
      msg: {
        body: callRejectMessage,
        fromMe: true,
        read: true,
        sendType: "bot"
      },
      tenantId: ticket.tenantId,
      ticket,
      sendType: "call",
      status: "pending"
    });

    logger.info({
      message: "Call rejection message sent",
      sessionId: session.id,
      tenantId,
      ticketId: ticket.id,
      contactId: contact.id
    });
  } catch (err: any) {
    logger.error({
      message: "Error handling call",
      error: err.message,
      stack: err.stack,
      sessionId: session.id,
      tenantId: session.tenantId,
      callId: call.id,
      from: call.from
    });
    throw err;
  }
};

export default VerifyCall;
