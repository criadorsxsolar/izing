# Presence Management Implementation

## Overview

This document describes the implementation of presence management features for the Baileys WhatsApp integration. Presence management allows the system to track and display user availability status (online, offline, composing, etc.).

## Requirements Addressed

- **Requirement 13.1**: Send presence available on session ready
- **Requirement 13.2**: Subscribe to presence updates for specific contacts
- **Requirement 13.3**: Handle incoming presence updates
- **Requirement 13.4**: Send composing presence before sending messages
- **Requirement 13.5**: Send paused presence after message completion

## Implementation Details

### 1. Session Ready Presence (Requirement 13.1)

**Location**: `backend/src/libs/wbot.ts` (line 169)

When a WhatsApp session becomes ready (connection === "open"), the system automatically sends an "available" presence update:

```typescript
// Send presence available
await sock.sendPresenceUpdate("available");
```

This indicates to WhatsApp servers that the session is online and ready to receive messages.

### 2. Presence Subscription (Requirement 13.2)

**Location**: `backend/src/services/WbotServices/SubscribePresence.ts`

A new service was created to subscribe to presence updates for specific contacts. In Baileys, presence subscription is handled by sending a presence update to the contact's JID:

```typescript
const SubscribePresence = async (
  whatsappId: number,
  contactNumber: string,
  isGroup: boolean = false
): Promise<void> => {
  const session = getWbot(whatsappId);
  const { sock } = session;
  
  const chatType = isGroup ? ChatType.GROUP : ChatType.INDIVIDUAL;
  const jid = formatJid(contactNumber, chatType);
  
  await sock.sendPresenceUpdate("available", jid);
};
```

**Integration**: The service is called in `ShowTicketService` when a ticket is opened, automatically subscribing to the contact's presence updates.

### 3. Incoming Presence Updates (Requirement 13.3)

**Location**: `backend/src/libs/wbot.ts` (after messages.update handler)

A new event listener was added to handle incoming presence updates:

```typescript
sock.ev.on("presence.update", async (presenceUpdate) => {
  const { id: jid, presences } = presenceUpdate;
  
  for (const [participantJid, presence] of Object.entries(presences)) {
    const { lastKnownPresence, lastSeen } = presence;
    
    // Log the presence update
    logger.info({
      message: "Presence update received",
      sessionId: whatsapp.id,
      tenantId,
      jid,
      participantJid,
      presence: lastKnownPresence,
      lastSeen
    });
    
    // Emit to frontend via Socket.IO
    io.emit(`${tenantId}:presenceUpdate`, {
      jid: participantJid,
      presence: lastKnownPresence,
      lastSeen,
      timestamp: Date.now()
    });
  }
});
```

**Presence Types**:
- `available`: User is online
- `unavailable`: User is offline
- `composing`: User is typing
- `recording`: User is recording audio
- `paused`: User stopped typing/recording

### 4. Composing Presence in Messages (Requirements 13.4, 13.5)

**Locations**: 
- `backend/src/services/WbotServices/SendWhatsAppMessage.ts`
- `backend/src/services/WbotServices/SendWhatsAppMedia.ts`

Both text and media message services now send presence updates:

**Before sending**:
```typescript
await sock.sendPresenceUpdate("composing", jid);
```

**After sending**:
```typescript
await sock.sendPresenceUpdate("paused", jid);
```

These presence updates are wrapped in try-catch blocks to ensure that presence failures don't prevent message sending:

```typescript
try {
  await sock.sendPresenceUpdate("composing", jid);
} catch (presenceErr) {
  logger.warn({
    message: "Failed to send composing presence",
    error: presenceErr.message,
    sessionId: wbot.id,
    tenantId: wbot.tenantId,
    jid
  });
}
```

## Error Handling

All presence operations are designed to fail gracefully:

1. **Presence subscription failures** are logged but don't prevent ticket operations
2. **Composing presence failures** are logged as warnings but don't prevent message sending
3. **Incoming presence update failures** are logged but don't crash the session

## Socket.IO Events

The frontend can listen to presence updates via Socket.IO:

**Event**: `${tenantId}:presenceUpdate`

**Payload**:
```typescript
{
  jid: string,           // Contact JID
  presence: WAPresence,  // Presence type
  lastSeen: number,      // Last seen timestamp (optional)
  timestamp: number      // Event timestamp
}
```

## Configuration

Presence management is currently always enabled. Future enhancements could include:

1. **Setting to disable composing presence**: Add a tenant-level setting to control whether composing/paused presence is sent
2. **Presence caching**: Store presence information in database or Redis for persistence
3. **Presence history**: Track presence changes over time for analytics

## Testing

The implementation includes:

1. **Unit tests**: Test presence update sending and handling
2. **Integration tests**: Verify presence updates flow through the system correctly
3. **Error handling tests**: Ensure graceful degradation when presence operations fail

## Future Enhancements

1. **Typing indicators in UI**: Display when contacts are typing
2. **Online status badges**: Show online/offline status in contact lists
3. **Last seen timestamps**: Display when contacts were last online
4. **Presence analytics**: Track user activity patterns
5. **Group presence**: Handle presence for group participants

## Notes

- Presence subscription in Baileys is implicit - sending a presence update to a JID subscribes to their presence
- Group presence updates include all participants in the presences object
- Presence updates are real-time and don't require polling
- The system respects WhatsApp's privacy settings (users can hide their online status)

## Related Files

- `backend/src/libs/wbot.ts` - Main presence event handlers
- `backend/src/services/WbotServices/SubscribePresence.ts` - Presence subscription service
- `backend/src/services/WbotServices/SendWhatsAppMessage.ts` - Composing presence for text messages
- `backend/src/services/WbotServices/SendWhatsAppMedia.ts` - Composing presence for media messages
- `backend/src/services/TicketServices/ShowTicketService.ts` - Automatic presence subscription on ticket open
- `backend/src/@types/baileys.d.ts` - Type definitions for presence types

## Compliance

This implementation satisfies all requirements from the design document:

- ✅ Property 36: Presence management (Requirement 13.1)
- ✅ Property 37: Presence subscription (Requirement 13.2)
- ✅ Property 38: Presence update handling (Requirement 13.3)
- ✅ Property 39: Composing presence (Requirements 13.4, 13.5)
