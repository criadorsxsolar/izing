import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import { getWbot } from "../../libs/wbot";
import { logger } from "../../utils/logger";
import { formatJid } from "../../helpers/BaileysJidUtils";

/**
 * Get profile picture URL for a contact using Baileys
 * Updated to use Baileys' profilePictureUrl method (Requirement 7.2)
 * 
 * @param number - Contact phone number
 * @param tenantId - Tenant ID
 * @returns Profile picture URL or empty string if not available
 */
const GetProfilePicUrl = async (
  number: string,
  tenantId: string | number
): Promise<string> => {
  try {
    const defaultWhatsapp = await GetDefaultWhatsApp(tenantId);
    const session = getWbot(defaultWhatsapp.id);
    
    // Format the JID correctly for Baileys
    const jid = formatJid(number, false);
    
    // Use Baileys' profilePictureUrl method
    const profilePicUrl = await session.sock.profilePictureUrl(jid, "image");
    
    return profilePicUrl || "";
  } catch (error) {
    // Handle missing profile pictures gracefully (return empty string)
    logger.debug({
      message: "Profile picture not available or error fetching",
      number,
      tenantId,
      error: error instanceof Error ? error.message : String(error)
    });
    return "";
  }
};

export default GetProfilePicUrl;
