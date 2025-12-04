# Group Chat Handling Implementation

## Overview

This document describes the implementation of group chat handling for the Baileys migration, covering group message identification, participant handling, and group metadata fetching.

## Requirements Addressed

- **Requirement 6.3**: Fetch group metadata using Baileys' groupMetadata function
- **Requirement 6.4**: Correctly identify group messages and handle participant information
- **Requirement 6.5**: Retrieve participant lists with roles, group name, description, and creation time

## Implementation Details

### 1. Group Message Identification (Task 10.1)

#### Updated Files

**`backend/src/services/WbotServices/wbotMessageListener.ts`**
- Added imports for `isGroupJid` and `extractPhoneNumber` from BaileysJidUtils
- Enhanced message processing to identify group messages using `isGroupJid()`
- Extract group ID from JID using `extractPhoneNumber()`
- Handle group-specific message attributes including participant information
- In group messages, the `participant` field contains the actual sender's JID

**`backend/src/services/WbotServices/helpers/VerifyContact.ts`**
- Updated to handle both whatsapp-web.js and Baileys contact formats
- Added support for Baileys WASocket parameter for profile picture fetching
- Properly handles group participants by extracting their JID and number
- Uses `isGroupJid()` to determine if a contact is a group
- Fetches profile pictures using Baileys' `profilePictureUrl()` method

**`backend/src/services/WbotServices/helpers/HandleMessage.ts`**
- Updated to pass Baileys socket to VerifyContact for profile picture fetching
- Maintains existing group contact handling logic

#### Key Features

1. **Group Detection**: Uses `isGroupJid()` to reliably identify group messages
2. **Participant Extraction**: Extracts participant JID and number from group messages
3. **Backward Compatibility**: Maintains compatibility with existing whatsapp-web.js format
4. **Profile Pictures**: Fetches profile pictures using Baileys socket when available

### 2. Group Metadata Fetching (Task 10.3)

#### New Files

**`backend/src/helpers/GetGroupMetadata.ts`**

A comprehensive helper module for fetching and caching group metadata from Baileys.

##### Core Functions

1. **`getGroupMetadata(sock, groupJid, forceRefresh?)`**
   - Fetches complete group metadata from Baileys
   - Validates that JID is a group using `isGroupJid()`
   - Implements in-memory caching with 5-minute TTL
   - Returns `GroupMetadata` object or null on error
   - Handles errors gracefully with logging

2. **`getGroupName(sock, groupJid)`**
   - Returns group subject/name from metadata
   - Convenience wrapper around `getGroupMetadata()`

3. **`getGroupDescription(sock, groupJid)`**
   - Returns group description from metadata
   - Returns null if not available

4. **`getGroupParticipants(sock, groupJid)`**
   - Returns array of participants with their roles
   - Maps admin status: `admin`, `superadmin`, or null
   - Returns empty array on error

5. **`getGroupCreationTime(sock, groupJid)`**
   - Returns group creation timestamp
   - Returns null if not available

6. **`isGroupAdmin(sock, groupJid, participantJid)`**
   - Checks if a participant is an admin or superadmin
   - Returns boolean

7. **`clearGroupMetadataCache(groupJid?)`**
   - Clears cache for specific group or all groups
   - Useful for forcing refresh after group changes

8. **`getGroupMetadataCacheStats()`**
   - Returns cache statistics (size, oldest entry age)
   - Useful for monitoring and debugging

##### Caching Strategy

- **In-memory cache**: Uses Map for fast lookups
- **TTL**: 5 minutes (300,000ms)
- **Cache key**: Group JID
- **Cache value**: `{ metadata, timestamp }`
- **Automatic expiration**: Expired entries removed on access
- **Force refresh**: Optional parameter to bypass cache

##### Error Handling

- Validates group JID before fetching
- Catches and logs all errors
- Returns null on error (graceful degradation)
- Includes context in error logs (groupJid, error message, stack trace)

#### Updated Files

**`backend/src/libs/wbot.ts`**
- Added import for `getGroupMetadata`
- Re-exported all group metadata helper functions for convenience
- Makes group metadata functions easily accessible from wbot module

**`backend/src/services/WbotServices/wbotMessageListener.ts`**
- Added import for `getGroupMetadata`
- Fetches group metadata when processing group messages
- Includes metadata in chat object returned by `getChat()`
- Logs group information (name, participant count) for debugging

### 3. Testing

#### Test Files Created

**`backend/src/__tests__/unit/GroupHandling/groupIdentification.spec.ts`**
- Tests for `isGroupJid()` function
- Tests for `extractPhoneNumber()` with group and individual JIDs
- Tests for `getChatType()` with various JID formats
- Validates group identification logic

**`backend/src/__tests__/unit/GroupHandling/groupMetadata.spec.ts`**
- Comprehensive tests for all group metadata functions
- Tests caching behavior (cache hits, TTL, force refresh)
- Tests error handling and graceful degradation
- Tests cache management functions
- Tests participant role detection
- Mocks Baileys WASocket for isolated testing

## Usage Examples

### Fetching Group Metadata

```typescript
import { getWbot, getGroupMetadata } from "../libs/wbot";

// Get session
const session = getWbot(whatsappId);

// Fetch group metadata
const metadata = await getGroupMetadata(session.sock, "120363123456789@g.us");

if (metadata) {
  console.log("Group name:", metadata.subject);
  console.log("Participants:", metadata.participants.length);
  console.log("Description:", metadata.desc);
}
```

### Checking Admin Status

```typescript
import { isGroupAdmin } from "../helpers/GetGroupMetadata";

const isAdmin = await isGroupAdmin(
  sock,
  "120363123456789@g.us",
  "5511999999999@s.whatsapp.net"
);

if (isAdmin) {
  console.log("User is an admin");
}
```

### Getting Participant List

```typescript
import { getGroupParticipants } from "../helpers/GetGroupMetadata";

const participants = await getGroupParticipants(sock, "120363123456789@g.us");

participants.forEach(p => {
  console.log(`${p.id}: ${p.isSuperAdmin ? "Super Admin" : p.isAdmin ? "Admin" : "Member"}`);
});
```

### Clearing Cache

```typescript
import { clearGroupMetadataCache } from "../helpers/GetGroupMetadata";

// Clear specific group
clearGroupMetadataCache("120363123456789@g.us");

// Clear all cache
clearGroupMetadataCache();
```

## Integration with Existing Code

### Message Listener Flow

1. Message received via `messages.upsert` event
2. Check if message is from group using `isGroupJid()`
3. If group message:
   - Extract group ID using `extractPhoneNumber()`
   - Extract participant JID from message key
   - Fetch group metadata using `getGroupMetadata()`
   - Include metadata in chat object
4. Pass to `HandleMessage` with group information

### Contact Verification Flow

1. `VerifyContact` receives contact object
2. Detects format (whatsapp-web.js or Baileys)
3. For Baileys format:
   - Extracts JID and number
   - Checks if group using `isGroupJid()`
   - Fetches profile picture using Baileys socket
4. Creates or updates contact in database

## Performance Considerations

### Caching

- **Memory usage**: Minimal (metadata objects are small)
- **Cache hits**: Significantly reduce API calls to WhatsApp
- **TTL**: 5 minutes balances freshness vs. performance
- **Automatic cleanup**: Expired entries removed on access

### API Calls

- **First access**: Fetches from WhatsApp (network call)
- **Subsequent accesses**: Served from cache (instant)
- **Force refresh**: Available when needed (e.g., after group changes)

### Logging

- **Debug level**: Cache hits and metadata details
- **Info level**: Metadata fetches and group information
- **Error level**: Failures with full context

## Error Handling

### Graceful Degradation

- Invalid JID: Returns null, logs warning
- Network error: Returns null, logs error
- Missing metadata: Returns null or empty array
- Cache errors: Falls back to fresh fetch

### Error Logging

All errors include:
- Error message and stack trace
- Group JID
- Session ID (when available)
- Tenant ID (when available)
- Operation context

## Future Enhancements

1. **Persistent Cache**: Store metadata in Redis or database
2. **Cache Invalidation**: Listen to group update events
3. **Batch Fetching**: Fetch multiple group metadata in parallel
4. **Participant Sync**: Sync participant changes to database
5. **Group Events**: Handle group join/leave/promote/demote events
6. **Group Settings**: Fetch and cache group settings (announce, restrict, etc.)

## Compatibility

- **Baileys Version**: Compatible with @whiskeysockets/baileys ^6.5.0
- **Backward Compatible**: Works with existing whatsapp-web.js code
- **Database**: No schema changes required
- **API**: No breaking changes to existing endpoints

## Testing

Run the group handling tests:

```bash
npm test -- GroupHandling
```

Run all tests:

```bash
npm test
```

## Conclusion

The group chat handling implementation provides robust support for:
- Identifying group messages and participants
- Fetching comprehensive group metadata
- Caching for performance
- Error handling and logging
- Backward compatibility

This implementation fulfills Requirements 6.3, 6.4, and 6.5 of the Baileys migration specification.
