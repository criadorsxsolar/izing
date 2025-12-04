# Message Deletion Implementation

## Overview

This document describes the implementation of message deletion functionality using Baileys for the WhatsApp integration. The implementation supports deleting messages for everyone (within WhatsApp's time limit) and handles incoming delete events from other users.

## Requirements Addressed

- **Requirement 12.1**: Use Baileys' sendMessage with delete protocol
- **Requirement 12.2**: Mark messages as deleted in database
- **Requirement 12.3**: Handle delete errors gracefully
- **Requirement 12.4**: Handle incoming delete events
- **Requirement 12.5**: Enforce delete time limit (48 hours)

## Implementation Details

### 1. DeleteWhatsAppMessage Service

**Location**: `backend/src/services/WbotServices/DeleteWhatsAppMessage.ts`

#### Key Features

1. **Message ID Deserialization**
   - Uses `createMessageKeyFromSerialized()` to convert stored message IDs back to Baileys message keys
   - Validates message ID format before attempting delete

2. **Delete Time Limit Check**
   - Calculates time difference between message timestamp and current time
   - Enforces 48-hour limit for "delete for everyone"
   - Falls back to database-only update if time limit exceeded

3. **Baileys Delete Protocol**
   ```typescript
   await sock.sendMessage(messageKey.remoteJid!, {
     delete: messageKey
   });
   ```

4. **Error Handling**
   - Catches all delete failures gracefully
   - Logs errors with full context (session ID, tenant ID, message ID)
   - Returns appropriate AppError without crashing

5. **Database Update**
   - Marks message as deleted: `isDeleted: true`
   - Emits Socket.IO event for UI update

#### Flow Diagram

```
User requests delete
       ↓
Find message in database
       ↓
Get Baileys session
       ↓
Deserialize message ID → message key
       ↓
Check time limit (48 hours)
       ↓
   ┌───────────────┐
   │ Within limit? │
   └───────────────┘
     ↓           ↓
   Yes          No
     ↓           ↓
Send delete   Update DB only
via Baileys   (delete for me)
     ↓           ↓
Update database
     ↓
Emit Socket.IO event
```

### 2. Incoming Delete Event Handler

**Location**: `backend/src/libs/wbot.ts` (messages.update listener)

#### Key Features

1. **Event Detection**
   - Listens to `messages.update` event from Baileys
   - Filters for delete events:
     - `update.message === null`
     - `update.messageStubType === REVOKE`

2. **Message Lookup**
   - Serializes message key to find message in database
   - Includes ticket and contact information

3. **Database Update**
   - Marks message as deleted
   - Emits Socket.IO event to notify UI

4. **Error Resilience**
   - Wraps all logic in try-catch
   - Logs errors without crashing session
   - Continues processing other updates

#### Event Handler Code

```typescript
sock.ev.on("messages.update", async (messageUpdates) => {
  for (const update of messageUpdates) {
    // Check if it's a delete event
    if (update.update?.message === null || 
        update.update?.messageStubType === proto.WebMessageInfo.StubType.REVOKE) {
      
      // Serialize message ID
      const serializedMessageId = serializeBaileysMessageId(update.key);
      
      // Find and update message in database
      const message = await Message.findOne({
        where: { messageId: serializedMessageId }
      });
      
      if (message) {
        await message.update({ isDeleted: true });
        
        // Emit Socket.IO event
        io.to(`tenant:${tenantId}:${message.ticket.id}`).emit(
          `tenant:${tenantId}:appMessage`,
          { action: "update", message, ... }
        );
      }
    }
  }
});
```

### 3. Message ID Serialization

**Location**: `backend/src/helpers/BaileysSerializeWbotMsgId.ts`

#### Key Functions

1. **createMessageKeyFromSerialized()**
   - Converts serialized ID to Baileys message key
   - Format: `{fromMe}_{remoteJid}_{messageId}`
   - Returns null for invalid formats

2. **deserializeMessageId()**
   - Parses serialized ID into components
   - Handles JIDs with underscores correctly

3. **isValidSerializedId()**
   - Validates message ID format
   - Checks for required components

## Delete Time Limit

WhatsApp enforces a time limit for "delete for everyone":
- **Time Limit**: 48 hours (2 days)
- **Behavior**: 
  - Within limit: Message deleted for everyone
  - After limit: Message only marked as deleted locally (delete for me)

### Implementation

```typescript
const messageTimestamp = message.timestamp;
const currentTimestamp = Date.now();
const timeDifferenceHours = (currentTimestamp - Number(messageTimestamp)) / (1000 * 60 * 60);
const deleteTimeLimit = 48;

if (timeDifferenceHours > deleteTimeLimit) {
  // Fall back to database-only update
  await message.update({ isDeleted: true });
  return;
}

// Proceed with delete for everyone
await sock.sendMessage(messageKey.remoteJid!, {
  delete: messageKey
});
```

## Error Handling

### Error Types

1. **ERR_DELETE_WAPP_MSG**: General delete failure
2. **ERROR_INVALID_MESSAGE_ID**: Invalid message ID format
3. **No message found with this ID**: Message not in database

### Error Logging

All errors include:
- Error message and stack trace
- Message ID
- Session ID
- Tenant ID
- Context (operation name)

Example:
```typescript
logger.error({
  message: "Failed to delete WhatsApp message",
  error: err.message,
  stack: err.stack,
  messageId,
  sessionId: ticket.whatsappId,
  tenantId,
  context: "DeleteWhatsAppMessage"
});
```

## Socket.IO Events

### Event Format

```typescript
{
  action: "update",
  message: {
    id: "uuid",
    messageId: "serialized_id",
    isDeleted: true,
    ...
  },
  ticket: { ... },
  contact: { ... }
}
```

### Channel Format

- **Channel**: `tenant:{tenantId}:{ticketId}`
- **Event**: `tenant:{tenantId}:appMessage`

## Testing

### Unit Tests

**Location**: `backend/src/__tests__/unit/MessageDeletion/`

1. **deleteMessage.spec.ts**
   - Message ID serialization/deserialization
   - Time limit calculations
   - Delete event detection

2. **deleteMessageIntegration.spec.ts**
   - Complete delete flow
   - Time limit validation
   - Error handling
   - Socket.IO event construction

### Test Coverage

- ✅ Message ID deserialization
- ✅ Time limit enforcement
- ✅ Delete event detection (null message)
- ✅ Delete event detection (REVOKE stub)
- ✅ Individual chat handling
- ✅ Group chat handling
- ✅ Error handling for invalid IDs
- ✅ Socket.IO event payload construction

## Usage Examples

### Deleting a Message

```typescript
import DeleteWhatsAppMessage from "./services/WbotServices/DeleteWhatsAppMessage";

// Delete a message
await DeleteWhatsAppMessage(
  messageUuid,           // Database message ID
  serializedMessageId,   // WhatsApp message ID
  tenantId              // Tenant ID
);
```

### Handling Delete Events

Delete events are handled automatically by the `messages.update` listener in `wbot.ts`. No additional code is required.

## Migration Notes

### Changes from whatsapp-web.js

1. **Delete Method**
   - Old: `messageToDelete.delete(true)`
   - New: `sock.sendMessage(jid, { delete: messageKey })`

2. **Message Retrieval**
   - Old: `GetWbotMessage()` to fetch message from chat
   - New: Direct delete using stored message key

3. **Event Handling**
   - Old: No automatic delete event handling
   - New: `messages.update` listener handles incoming deletes

### Backward Compatibility

- Database schema unchanged
- Socket.IO events maintain same format
- API signatures unchanged

## Known Limitations

1. **Time Limit**: Cannot delete messages older than 48 hours for everyone
2. **Status Messages**: Cannot delete WhatsApp system messages (join, leave, etc.)
3. **Media**: Deleted media files remain on server (only marked as deleted)

## Future Enhancements

1. **Media Cleanup**: Automatically delete media files when message is deleted
2. **Bulk Delete**: Support deleting multiple messages at once
3. **Delete Confirmation**: Add confirmation before deleting for everyone
4. **Audit Log**: Track who deleted which messages and when

## Troubleshooting

### Message Not Deleting

1. Check if message is within 48-hour time limit
2. Verify session is connected
3. Check message ID format is valid
4. Review logs for error details

### Delete Events Not Received

1. Verify `messages.update` listener is registered
2. Check if session is properly initialized
3. Review logs for event processing errors

### Database Not Updating

1. Check database connection
2. Verify message exists in database
3. Review transaction logs
4. Check for database constraints

## References

- [Baileys Documentation](https://whiskeysockets.github.io/Baileys/)
- [WhatsApp Delete Protocol](https://github.com/WhiskeySockets/Baileys/blob/master/src/Types/Message.ts)
- Design Document: `.kiro/specs/baileys-migration/design.md`
- Requirements: `.kiro/specs/baileys-migration/requirements.md`
