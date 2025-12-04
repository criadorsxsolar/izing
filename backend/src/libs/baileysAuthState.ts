/* eslint-disable camelcase */
import { useMultiFileAuthState, AuthenticationState } from "@whiskeysockets/baileys";
import path from "path";
import { rm } from "fs/promises";
import { logger } from "../utils/logger";

/**
 * Baileys Authentication State Management
 * 
 * This module provides utilities for managing Baileys authentication state,
 * including loading, saving, and cleaning up auth state files.
 */

interface AuthStateResult {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
}

/**
 * Get the auth state directory path for a given session ID
 * @param id - The WhatsApp session ID
 * @returns The full path to the auth state directory
 */
export const getAuthStatePath = (id: number | string): string => {
  const pathRoot = path.resolve(__dirname, "..", "..", ".wwebjs_auth");
  return `${pathRoot}/session-wbot-${id}`;
};

/**
 * Load or initialize authentication state for a session
 * Uses Baileys' useMultiFileAuthState to manage auth credentials
 * 
 * @param id - The WhatsApp session ID
 * @returns Promise resolving to auth state and save function
 */
export const loadAuthState = async (id: number | string): Promise<AuthStateResult> => {
  try {
    const authPath = getAuthStatePath(id);
    logger.info(`Loading auth state from: ${authPath}`);
    
    const { state, saveCreds } = await useMultiFileAuthState(authPath);
    
    logger.info(`Auth state loaded successfully for session ${id}`);
    return { state, saveCreds };
  } catch (error) {
    logger.error(`Error loading auth state for session ${id}: ${error}`);
    throw error;
  }
};

/**
 * Check if authentication state exists for a session
 * @param id - The WhatsApp session ID
 * @returns Promise resolving to boolean indicating if auth state exists
 */
export const hasAuthState = async (id: number | string): Promise<boolean> => {
  try {
    const authPath = getAuthStatePath(id);
    const { state } = await useMultiFileAuthState(authPath);
    
    // Check if credentials exist (indicates authenticated session)
    return !!(state.creds && state.creds.me);
  } catch (error) {
    logger.debug(`No existing auth state for session ${id}`);
    return false;
  }
};

/**
 * Clean up authentication state files for a session
 * Removes all auth state files from the session directory
 * 
 * @param id - The WhatsApp session ID
 * @returns Promise that resolves when cleanup is complete
 */
export const cleanupAuthState = async (id: number | string): Promise<void> => {
  const authPath = getAuthStatePath(id);
  try {
    await rm(authPath, { recursive: true, force: true });
    logger.info(`Auth state cleaned up for session ${id}`);
  } catch (error) {
    logger.error(`Error cleaning up auth state for session ${id}: ${error}`);
    throw error;
  }
};

/**
 * Save authentication state for a session
 * This is typically called automatically by Baileys when credentials change
 * 
 * @param id - The WhatsApp session ID
 * @param saveCreds - The save credentials function from useMultiFileAuthState
 * @returns Promise that resolves when save is complete
 */
export const saveAuthState = async (
  id: number | string,
  saveCreds: () => Promise<void>
): Promise<void> => {
  try {
    await saveCreds();
    logger.debug(`Auth state saved for session ${id}`);
  } catch (error) {
    logger.error(`Error saving auth state for session ${id}: ${error}`);
    throw error;
  }
};

/**
 * Check if a session can be restored without QR code
 * A session can be restored if:
 * 1. Auth state files exist
 * 2. The auth state contains valid credentials with 'me' field (indicating successful authentication)
 * 
 * @param id - The WhatsApp session ID
 * @returns Promise resolving to boolean indicating if session can be restored
 */
export const canRestoreSession = async (id: number | string): Promise<boolean> => {
  try {
    const authPath = getAuthStatePath(id);
    logger.debug(`Checking if session ${id} can be restored from ${authPath}`);
    
    const { state } = await useMultiFileAuthState(authPath);
    
    // Check if credentials exist and contain 'me' field (indicates authenticated session)
    const hasValidCreds = !!(state.creds && state.creds.me);
    
    if (hasValidCreds) {
      logger.info(`Session ${id} can be restored - valid credentials found`);
    } else {
      logger.debug(`Session ${id} cannot be restored - no valid credentials`);
    }
    
    return hasValidCreds;
  } catch (error) {
    logger.debug(`Session ${id} cannot be restored - error loading auth state: ${error}`);
    return false;
  }
};

/**
 * Restore an authenticated session
 * Loads existing auth state and returns it for session initialization
 * Should only be called after canRestoreSession returns true
 * 
 * @param id - The WhatsApp session ID
 * @returns Promise resolving to auth state result
 * @throws Error if session cannot be restored
 */
export const restoreSession = async (id: number | string): Promise<AuthStateResult> => {
  try {
    logger.info(`Restoring session ${id} from saved auth state`);
    
    const canRestore = await canRestoreSession(id);
    if (!canRestore) {
      throw new Error(`Session ${id} cannot be restored - no valid auth state found`);
    }
    
    const authStateResult = await loadAuthState(id);
    logger.info(`Session ${id} restored successfully - QR code not required`);
    
    return authStateResult;
  } catch (error) {
    logger.error(`Error restoring session ${id}: ${error}`);
    throw error;
  }
};
