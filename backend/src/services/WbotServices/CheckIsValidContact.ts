import AppError from "../../errors/AppError";
import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import { getWbot } from "../../libs/wbot";
import { logger } from "../../utils/logger";
import { jidNormalizedUser } from "@whiskeysockets/baileys";

/**
 * Validates if a phone number is registered on WhatsApp
 * @param number - Phone number to validate (without @ suffix)
 * @param tenantId - Tenant ID for the WhatsApp session
 * @returns Array of valid JIDs if the number is registered
 * @throws AppError if number is invalid or not registered
 */
const CheckIsValidContact = async (
  number: string,
  tenantId: string | number
): Promise<any> => {
  const defaultWhatsapp = await GetDefaultWhatsApp(tenantId);

  const wbot = getWbot(defaultWhatsapp.id);

  try {
    // Baileys uses onWhatsApp method to check if a number is registered
    // The method accepts an array of numbers and returns an array of results
    const numberToCheck = number.includes("@") ? number : `${number}@s.whatsapp.net`;
    const normalizedJid = jidNormalizedUser(numberToCheck);
    
    // onWhatsApp returns an array of objects with exists property
    const [result] = await wbot.sock.onWhatsApp(normalizedJid);
    
    if (!result || !result.exists) {
      throw new AppError("invalidNumber", 400);
    }
    
    return result;
  } catch (err: any) {
    logger.error({
      message: "CheckIsValidContact error",
      error: err.message,
      stack: err.stack,
      sessionId: defaultWhatsapp.id,
      tenantId,
      number
    });
    
    if (err.message === "invalidNumber") {
      throw new AppError("ERR_WAPP_INVALID_CONTACT");
    }
    throw new AppError("ERR_WAPP_CHECK_CONTACT");
  }
};

export default CheckIsValidContact;
