import { WASocket } from "@whiskeysockets/baileys";
import Contact from "../../../models/Contact";
import CreateOrUpdateContactService from "../../ContactServices/CreateOrUpdateContactService";
import { extractPhoneNumber, isGroupJid } from "../../../helpers/BaileysJidUtils";

/**
 * Verify and create/update contact information
 * Updated to handle group participants (Requirement 6.4)
 * 
 * @param msgContact - Contact object from Baileys or legacy whatsapp-web.js format
 * @param tenantId - Tenant ID
 * @param sock - Optional Baileys socket for fetching profile pictures
 * @returns Contact model instance
 */
const VerifyContact = async (
  msgContact: any,
  tenantId: string | number,
  sock?: WASocket
): Promise<Contact> => {
  let profilePicUrl: string | undefined;
  
  // Handle both whatsapp-web.js and Baileys contact formats
  let contactId: string;
  let contactNumber: string;
  let contactName: string;
  let pushname: string | undefined;
  let isUser: boolean;
  let isWAContact: boolean;
  let isGroup: boolean;

  // Check if this is a Baileys-style contact (has 'id' as string)
  if (typeof msgContact.id === "string") {
    // Baileys format
    contactId = msgContact.id;
    contactNumber = extractPhoneNumber(contactId);
    contactName = msgContact.name || msgContact.notify || msgContact.verifiedName || contactNumber;
    pushname = msgContact.notify || msgContact.name;
    isUser = true;
    isWAContact = true;
    isGroup = isGroupJid(contactId);
    
    // Try to get profile picture using Baileys socket if provided
    if (sock && !isGroup) {
      try {
        profilePicUrl = await sock.profilePictureUrl(contactId, "image");
      } catch (error) {
        // Profile picture not available or error fetching
        profilePicUrl = undefined;
      }
    }
  } else {
    // whatsapp-web.js format (legacy)
    try {
      profilePicUrl = await msgContact.getProfilePicUrl();
    } catch (error) {
      profilePicUrl = undefined;
    }

    contactId = msgContact.id.user;
    contactNumber = msgContact.id.user;
    contactName = msgContact.name || msgContact.pushname || msgContact.shortName || contactId;
    pushname = msgContact.pushname;
    isUser = msgContact.isUser;
    isWAContact = msgContact.isWAContact;
    isGroup = msgContact.isGroup;
  }

  const contactData = {
    name: contactName,
    number: contactNumber,
    profilePicUrl,
    tenantId,
    pushname: pushname || contactName,
    isUser,
    isWAContact,
    isGroup
  };

  const contact = await CreateOrUpdateContactService(contactData);

  return contact;
};

export default VerifyContact;
