# Media Download Implementation - Baileys Migration

## Overview

This document describes the implementation of media download functionality for the Baileys migration (Task 8). The implementation updates the `VerifyMediaMessage` service to use Baileys' `downloadMediaMessage` function instead of the whatsapp-web.js `msg.downloadMedia()` method.

## Implementation Details

### File Modified

- `backend/src/services/WbotServices/helpers/VerifyMediaMessage.ts`

### Key Changes

#### 1. Updated Imports

Replaced whatsapp-web.js imports with Baileys types:
- Added `proto`, `downloadMediaMessage` from `@whiskeysockets/baileys`
- Added `Logger` from `pino` for Baileys compatibility
- Added `getWbot` from `../../../libs/wbot` for session retrieval
- Added `AppError` for error handling

#### 2. Compatible Message Interface

Created a `CompatibleMessage` interface that works with both the transformed Baileys messages and the existing system:

```typescript
interface CompatibleMessage {
  id: { id: string; fromMe: boolean; remote: string; _serialized: string };
  from: string;
  to: string;
  body: string;
  type: string;
  timestamp: number;
  hasMedia: boolean;
  mediaType?: string;
  hasQuotedMsg: boolean;
  quotedMsg?: { id: string; body: string; from: string };
  author?: string;
  fromMe: boolean;
  ack?: number;
  _baileysMessage?: proto.IWebMessageInfo; // Original Baileys message for media download
}
```

#### 3. Helper Functions

**`getMediaType(message)`**: Determines the media type from a Baileys message
- Supports: image, video, document, audio, sticker
- Returns null if no media is present

**`getMimetype(message)`**: Extracts the mimetype from a Baileys message
- Checks all media message types
- Returns "application/octet-stream" as fallback

**`getFilename(message, mimetype)`**: Gets or generates a filename
- Uses document filename if available
- Generates filename from mimetype and timestamp otherwise

**`downloadMediaWithRetry(msg, whatsappId, tenantId, maxRetries)`**: Downloads media with retry logic
- Maximum 2 retry attempts (configurable)
- Exponential backoff between retries (1s, 2s)
- Creates a Pino-compatible logger wrapper for Baileys
- Uses `session.sock.updateMediaMessage` for reupload requests
- Returns Buffer on success, null on failure
- Logs all attempts and failures with context

#### 4. Main Function Updates

The `VerifyMediaMessage` function now:

1. **Extracts the original Baileys message** from the transformed message via `_baileysMessage` property
2. **Validates media presence** using `getMediaType()`
3. **Downloads media with retry logic** using `downloadMediaWithRetry()`
4. **Handles download failures gracefully**:
   - Creates a message record with "[Media download failed]" text
   - Continues processing without crashing
   - Logs error with full context (media type, session ID, tenant ID)
5. **Saves media to filesystem** in the `public` directory
6. **Creates message record** with proper metadata
7. **Updates ticket** with last message information

### Error Handling (Requirement 4.6)

The implementation includes comprehensive error handling:

#### Download Failures
- Retry logic with exponential backoff (max 2 attempts)
- Detailed logging of each attempt
- Graceful degradation: creates message record without media
- System continues functioning even if media download fails

#### Filesystem Errors
- Try-catch around file write operations
- Throws `AppError("ERR_SAVING_MEDIA", 500)` for critical failures
- Logs error with full context (filename, media type, session ID, tenant ID)

#### Unexpected Errors
- Top-level try-catch in main function
- Re-throws AppError instances
- Logs and returns undefined for other errors to continue processing
- Prevents crashes from unexpected failures

### Logging

All logging includes structured context:
- `message`: Description of the operation
- `error`: Error message (if applicable)
- `stack`: Error stack trace (if applicable)
- `messageId`: WhatsApp message ID
- `mediaType`: Type of media being processed
- `sessionId`: WhatsApp session ID
- `tenantId`: Tenant ID
- `filename`: Filename being saved
- `attempt`: Retry attempt number
- `maxRetries`: Maximum retry attempts

## Requirements Validation

### Requirement 4.1: Media Download
✅ Uses `downloadMediaMessage` from Baileys
✅ Handles different media types (image, video, document, audio, sticker)
✅ Returns Buffer with media content
✅ Implements retry logic (max 2 attempts)
✅ Saves media to filesystem using existing logic

### Requirement 4.6: Media Error Handling
✅ Catches download failures gracefully
✅ Logs error with media type, session ID, tenant ID, and details
✅ Continues processing without crashing
✅ Returns appropriate values (message record or throws AppError)

## Integration

The updated `VerifyMediaMessage` function integrates seamlessly with the existing system:

1. **Called by HandleMessage**: Receives transformed messages with `_baileysMessage` property
2. **Uses existing services**: `VerifyQuotedMessage`, `CreateMessageService`
3. **Maintains database schema**: No changes to message or ticket models
4. **Compatible with existing flow**: Works with the message listener pipeline

## Testing

All existing Baileys-related tests pass:
- Auth state persistence tests
- Session management tests
- QR code generation tests
- Message transformation tests
- Message acknowledgment tests

## Next Steps

The following tasks remain in the media handling workflow:
- Task 8.2: Write property test for media download (optional)
- Task 8.4: Write property test for media error resilience (optional)
- Task 9: Implement media upload and sending

## Notes

- The implementation uses a Pino logger wrapper to bridge Winston (used by the system) and Pino (required by Baileys)
- Media files are saved to the `public` directory, maintaining compatibility with existing file serving
- The retry logic uses exponential backoff to avoid overwhelming the WhatsApp servers
- Failed media downloads don't block message processing, ensuring system resilience
