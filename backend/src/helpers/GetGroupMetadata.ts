/**
 * Group Metadata Helper
 * Fetches and caches group metadata from Baileys
 * Requirements: 6.3, 6.5
 */

import { WASocket, GroupMetadata } from "@whiskeysockets/baileys";
import { logger } from "../utils/logger";
import { isGroupJid } from "./BaileysJidUtils";

// In-memory cache for group metadata
// Key: groupJid, Value: { metadata, timestamp }
interface CachedMetadata {
  metadata: GroupMetadata;
  timestamp: number;
}

const metadataCache = new Map<string, CachedMetadata>();

// Cache TTL: 5 minutes
const CACHE_TTL = 5 * 60 * 1000;

/**
 * Get group metadata with caching
 * Uses sock.groupMetadata(groupJid) from Baileys
 * Retrieves participant list with roles, group name, description, and creation time
 * Caches metadata in memory for performance (Requirement 6.3, 6.5)
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID (must end with @g.us)
 * @param forceRefresh - Force refresh from server, bypassing cache
 * @returns GroupMetadata object or null if not a group or error occurs
 */
export async function getGroupMetadata(
  sock: WASocket,
  groupJid: string,
  forceRefresh: boolean = false
): Promise<GroupMetadata | null> {
  try {
    // Validate that this is a group JID
    if (!isGroupJid(groupJid)) {
      logger.warn(`getGroupMetadata called with non-group JID: ${groupJid}`);
      return null;
    }

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = metadataCache.get(groupJid);
      if (cached) {
        const age = Date.now() - cached.timestamp;
        if (age < CACHE_TTL) {
          logger.debug(`Using cached group metadata for ${groupJid} (age: ${age}ms)`);
          return cached.metadata;
        } else {
          // Cache expired, remove it
          metadataCache.delete(groupJid);
        }
      }
    }

    // Fetch from Baileys
    logger.info(`Fetching group metadata for ${groupJid}`);
    const metadata = await sock.groupMetadata(groupJid);

    // Cache the result
    metadataCache.set(groupJid, {
      metadata,
      timestamp: Date.now()
    });

    logger.info(`Group metadata fetched for ${groupJid}: ${metadata.subject} (${metadata.participants.length} participants)`);

    return metadata;
  } catch (error) {
    logger.error({
      message: "Error fetching group metadata",
      error: error.message,
      stack: error.stack,
      groupJid
    });
    return null;
  }
}

/**
 * Get group name from metadata
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID
 * @returns Group name or null
 */
export async function getGroupName(
  sock: WASocket,
  groupJid: string
): Promise<string | null> {
  const metadata = await getGroupMetadata(sock, groupJid);
  return metadata?.subject || null;
}

/**
 * Get group description from metadata
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID
 * @returns Group description or null
 */
export async function getGroupDescription(
  sock: WASocket,
  groupJid: string
): Promise<string | null> {
  const metadata = await getGroupMetadata(sock, groupJid);
  return metadata?.desc || null;
}

/**
 * Get group participants with roles
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID
 * @returns Array of participants with their roles, or empty array
 */
export async function getGroupParticipants(
  sock: WASocket,
  groupJid: string
): Promise<Array<{ id: string; isAdmin: boolean; isSuperAdmin: boolean }>> {
  const metadata = await getGroupMetadata(sock, groupJid);
  
  if (!metadata) {
    return [];
  }

  return metadata.participants.map(participant => ({
    id: participant.id,
    isAdmin: participant.admin === "admin",
    isSuperAdmin: participant.admin === "superadmin"
  }));
}

/**
 * Get group creation timestamp
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID
 * @returns Creation timestamp or null
 */
export async function getGroupCreationTime(
  sock: WASocket,
  groupJid: string
): Promise<number | null> {
  const metadata = await getGroupMetadata(sock, groupJid);
  return metadata?.creation || null;
}

/**
 * Check if a participant is an admin in a group
 * 
 * @param sock - Baileys WASocket instance
 * @param groupJid - Group JID
 * @param participantJid - Participant JID to check
 * @returns true if admin or superadmin, false otherwise
 */
export async function isGroupAdmin(
  sock: WASocket,
  groupJid: string,
  participantJid: string
): Promise<boolean> {
  const metadata = await getGroupMetadata(sock, groupJid);
  
  if (!metadata) {
    return false;
  }

  const participant = metadata.participants.find(p => p.id === participantJid);
  return participant?.admin === "admin" || participant?.admin === "superadmin";
}

/**
 * Clear cached metadata for a specific group or all groups
 * 
 * @param groupJid - Optional group JID to clear. If not provided, clears all cache
 */
export function clearGroupMetadataCache(groupJid?: string): void {
  if (groupJid) {
    metadataCache.delete(groupJid);
    logger.debug(`Cleared group metadata cache for ${groupJid}`);
  } else {
    metadataCache.clear();
    logger.debug("Cleared all group metadata cache");
  }
}

/**
 * Get cache statistics
 * 
 * @returns Object with cache size and oldest entry age
 */
export function getGroupMetadataCacheStats(): { size: number; oldestAge: number | null } {
  const now = Date.now();
  let oldestAge: number | null = null;

  for (const cached of metadataCache.values()) {
    const age = now - cached.timestamp;
    if (oldestAge === null || age > oldestAge) {
      oldestAge = age;
    }
  }

  return {
    size: metadataCache.size,
    oldestAge
  };
}
