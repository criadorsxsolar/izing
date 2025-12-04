import Message from "../../../models/Message";

// Compatible message interface that works with both whatsapp-web.js and Baileys
interface CompatibleMessage {
  hasQuotedMsg?: boolean;
  quotedMsg?: {
    id: string;
    body: string;
    from: string;
  };
  // Legacy whatsapp-web.js method (for backward compatibility)
  getQuotedMessage?: () => Promise<any>;
}

const VerifyQuotedMessage = async (
  msg: CompatibleMessage
): Promise<Message | null> => {
  if (!msg.hasQuotedMsg) return null;

  // For Baileys messages, quotedMsg is already extracted in the transformed message
  if (msg.quotedMsg) {
    const quotedMsg = await Message.findOne({
      where: { messageId: msg.quotedMsg.id }
    });

    if (!quotedMsg) return null;

    return quotedMsg;
  }

  // Legacy support for whatsapp-web.js (if getQuotedMessage method exists)
  if (msg.getQuotedMessage) {
    const wbotQuotedMsg = await msg.getQuotedMessage();

    const quotedMsg = await Message.findOne({
      where: { messageId: wbotQuotedMsg.id.id }
    });

    if (!quotedMsg) return null;

    return quotedMsg;
  }

  return null;
};

export default VerifyQuotedMessage;
