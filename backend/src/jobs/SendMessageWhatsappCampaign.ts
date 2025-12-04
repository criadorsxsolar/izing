/* eslint-disable @typescript-eslint/no-explicit-any */
import { join } from "path";
import { readFileSync } from "fs";
import { proto } from "@whiskeysockets/baileys";
import { logger } from "../utils/logger";
import { getWbot } from "../libs/wbot";
import { formatJid, ChatType } from "../helpers/BaileysJidUtils";
import CampaignContacts from "../models/CampaignContacts";

/**
 * Job for sending WhatsApp campaign messages using Baileys
 * Supports text and media messages (images, videos, audio, documents)
 */
export default {
  key: "SendMessageWhatsappCampaign",
  options: {
    delay: 15000,
    attempts: 10,
    removeOnComplete: true,
    // removeOnFail: true,
    backoff: {
      type: "fixed",
      delay: 60000 * 5 // 5 min
    }
  },
  // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
  async handle({ data }: any) {
    try {
      const { sock } = getWbot(data.whatsappId);
      let message: proto.WebMessageInfo;
      
      // Format JID using Baileys utility
      const jid = formatJid(data.number, ChatType.INDIVIDUAL);
      
      if (data.mediaUrl && data.mediaName) {
        const customPath = join(__dirname, "..", "..", "public");
        const mediaPath = join(customPath, data.mediaName);
        
        try {
          const mediaBuffer = readFileSync(mediaPath);
          
          // Determine media type from file extension
          const ext = data.mediaName.split('.').pop()?.toLowerCase() || '';
          let mediaContent: any;
          
          if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
            mediaContent = { 
              image: mediaBuffer, 
              caption: data.message || undefined 
            };
          } else if (['mp4', 'avi', 'mov', '3gp'].includes(ext)) {
            mediaContent = { 
              video: mediaBuffer, 
              caption: data.message || undefined 
            };
          } else if (['mp3', 'ogg', 'wav', 'aac', 'opus'].includes(ext)) {
            mediaContent = { 
              audio: mediaBuffer, 
              ptt: ext === 'ogg' || ext === 'opus' // PTT for voice messages
            };
          } else {
            // Default to document for other file types
            mediaContent = { 
              document: mediaBuffer, 
              fileName: data.mediaName,
              mimetype: getMimeType(ext)
            };
            
            // Add caption if provided (only for documents)
            if (data.message) {
              mediaContent.caption = data.message;
            }
          }
          
          logger.info({
            operation: 'send_campaign_media',
            whatsappId: data.whatsappId,
            number: data.number,
            mediaType: ext,
            mediaName: data.mediaName
          });
          
          message = await sock.sendMessage(jid, mediaContent);
        } catch (mediaError) {
          logger.error({
            operation: 'send_campaign_media',
            message: 'Error reading or sending media file',
            whatsappId: data.whatsappId,
            number: data.number,
            mediaPath,
            error: mediaError instanceof Error ? mediaError.message : String(mediaError),
            stack: mediaError instanceof Error ? mediaError.stack : undefined
          });
          throw mediaError;
        }
      } else {
        // Send text message
        logger.info({
          operation: 'send_campaign_text',
          whatsappId: data.whatsappId,
          number: data.number
        });
        
        message = await sock.sendMessage(jid, {
          text: data.message || ''
        });
      }

      // Update campaign contact with message details
      await CampaignContacts.update(
        {
          messageId: message.key.id || '',
          messageRandom: data.messageRandom,
          body: data.message,
          mediaName: data.mediaName,
          timestamp: message.messageTimestamp ? Number(message.messageTimestamp) : Date.now(),
          jobId: data.jobId
        },
        { where: { id: data.campaignContact.id } }
      );

      logger.info({
        operation: 'send_campaign_success',
        whatsappId: data.whatsappId,
        number: data.number,
        messageId: message.key.id
      });

      return message;
    } catch (error) {
      logger.error({
        operation: 'send_campaign_error',
        message: 'Error sending campaign message',
        whatsappId: data.whatsappId,
        number: data.number,
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      });
      
      // Re-throw with proper error message
      throw new Error(
        error instanceof Error 
          ? error.message 
          : 'Unknown error sending campaign message'
      );
    }
  }
};

/**
 * Get MIME type based on file extension
 */
function getMimeType(ext: string): string {
  const mimeTypes: Record<string, string> = {
    // Images
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'gif': 'image/gif',
    'webp': 'image/webp',
    // Videos
    'mp4': 'video/mp4',
    'avi': 'video/x-msvideo',
    'mov': 'video/quicktime',
    '3gp': 'video/3gpp',
    // Audio
    'mp3': 'audio/mpeg',
    'ogg': 'audio/ogg',
    'wav': 'audio/wav',
    'aac': 'audio/aac',
    'opus': 'audio/opus',
    // Documents
    'pdf': 'application/pdf',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'xls': 'application/vnd.ms-excel',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'txt': 'text/plain',
    'zip': 'application/zip',
    'rar': 'application/x-rar-compressed'
  };
  
  return mimeTypes[ext] || 'application/octet-stream';
}
