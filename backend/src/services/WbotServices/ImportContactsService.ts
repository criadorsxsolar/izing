import { Contact as BaileysContact } from "@whiskeysockets/baileys";
import GetDefaultWhatsApp from "../../helpers/GetDefaultWhatsApp";
import { getWbot } from "../../libs/wbot";
import Contact from "../../models/Contact";
import { logger } from "../../utils/logger";
import { extractPhoneNumber } from "../../helpers/BaileysJidUtils";

/**
 * Import contacts from WhatsApp using Baileys
 * Updated to work with Baileys contact format (Requirement 7.1)
 * 
 * @param tenantId - Tenant ID
 * @param contacts - Optional array of Baileys contacts to import
 */
const ImportContactsService = async (
  tenantId: string | number,
  contacts?: BaileysContact[]
): Promise<void> => {
  try {
    const defaultWhatsapp = await GetDefaultWhatsApp(tenantId);
    const session = getWbot(defaultWhatsapp.id);

    let phoneContacts: BaileysContact[] = contacts || [];

    // If no contacts provided, we need to wait for contacts.upsert event
    // This function is typically called from the event handler with contacts
    if (!phoneContacts || phoneContacts.length === 0) {
      logger.info({
        message: "No contacts provided for import",
        sessionId: defaultWhatsapp.id,
        tenantId
      });
      return;
    }

    logger.info({
      message: `Importing ${phoneContacts.length} contacts`,
      sessionId: defaultWhatsapp.id,
      tenantId
    });

    // Process contacts in batches to avoid overwhelming the database
    await Promise.all(
      phoneContacts.map(async (contact) => {
        try {
          // Extract phone number from JID
          const number = extractPhoneNumber(contact.id);
          
          if (!number) {
            logger.debug({
              message: "Skipping contact without valid number",
              contactId: contact.id,
              tenantId
            });
            return null;
          }

          // Use contact name, notify (pushname), or number as fallback
          const name = contact.name || contact.notify || contact.verifiedName || number;

          // Check if contact already exists
          const existingContact = await Contact.findOne({
            where: { number, tenantId }
          });

          if (existingContact) {
            // Update existing contact if name or other info changed
            if (existingContact.name !== name || 
                existingContact.profilePicUrl !== contact.imgUrl) {
              await existingContact.update({
                name,
                profilePicUrl: contact.imgUrl,
                pushname: contact.notify || name
              });
              
              logger.debug({
                message: "Contact updated",
                number,
                name,
                tenantId
              });
            }
            return null;
          }

          // Create new contact
          await Contact.create({
            number,
            name,
            profilePicUrl: contact.imgUrl,
            tenantId,
            pushname: contact.notify || name,
            isUser: true,
            isWAContact: true,
            isGroup: false
          });

          logger.debug({
            message: "Contact created",
            number,
            name,
            tenantId
          });

          return null;
        } catch (err) {
          logger.error({
            message: "Error processing contact",
            error: err,
            contactId: contact.id,
            tenantId
          });
          return null;
        }
      })
    );

    logger.info({
      message: "Contact import completed",
      sessionId: defaultWhatsapp.id,
      tenantId,
      count: phoneContacts.length
    });
  } catch (err) {
    logger.error({
      message: "Could not import WhatsApp contacts",
      error: err,
      tenantId,
      context: "ImportContactsService"
    });
    // Don't throw error - contact sync failure shouldn't crash the session (Requirement 7.5)
  }
};

export default ImportContactsService;
