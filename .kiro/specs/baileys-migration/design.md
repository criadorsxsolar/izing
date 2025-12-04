# Design Document - Baileys Migration

## Overview

This document outlines the technical design for migrating the izing.io backend WhatsApp integration from whatsapp-web.js (Puppeteer-based) to Baileys (@whiskeysockets/baileys). The migration will replace the browser-based WhatsApp Web client with a lightweight, pure TypeScript implementation that connects directly to WhatsApp's WebSocket interface.

### Key Benefits

- **Resource Efficiency**: Eliminates Chromium/Puppeteer overhead, reducing memory usage by approximately 200-300MB per session
- **Improved Stability**: Direct WebSocket connection is more reliable than browser automation
- **Better Performance**: Faster message processing and connection establishment
- **Native TypeScript**: Better type safety and developer experience
- **Multi-device Support**: Built-in support for WhatsApp's multi-device architecture
- **Active Maintenance**: Baileys is actively maintained with regular updates for WhatsApp protocol changes

### Migration Scope

The migration will replace the following core components:
- Session initialization and management (`backend/src/libs/wbot.ts`)
- Message listeners and handlers (`backend/src/services/WbotServices/wbotMessageListener.ts`)
- Media upload/download functionality
- Authentication and QR code generation
- Contact synchronization
- Message acknowledgment handling

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend"
        UI[User Interface]
    end
    
    subgraph "Backend"
        API[Express API]
        Socket[Socket.IO Server]
        WbotLib[Wbot Library - Baileys Wrapper]
        Services[Wbot Services]
    end
    
    subgraph "Baileys Layer"
        BaileysCore[Baileys Core]
        AuthState[Auth State Manager]
        MessageHandler[Message Handler]
        MediaHandler[Media Handler]
    end
    
    subgraph "External"
        WhatsApp[WhatsApp Servers]
        DB[(PostgreSQL)]
        FileSystem[File System]
    end
    
    UI -->|HTTP/WebSocket| API
    API --> Socket
    API --> Services
    Services --> WbotLib
    WbotLib --> BaileysCore
    BaileysCore --> AuthState
    BaileysCore --> MessageHandler
    BaileysCore --> MediaHandler
    BaileysCore <-->|WebSocket| WhatsApp
    AuthState --> FileSystem
    Services --> DB
    MessageHandler --> Services
```

### Component Interaction Flow


```mermaid
sequenceDiagram
    participant UI as Frontend
    participant API as Express API
    participant Wbot as Wbot Library
    participant Baileys as Baileys
    participant WA as WhatsApp

    UI->>API: Initialize WhatsApp Connection
    API->>Wbot: initWbot(whatsapp)
    Wbot->>Baileys: makeWASocket(config)
    Baileys->>WA: Connect WebSocket
    
    alt Not Authenticated
        Baileys->>Wbot: connection.update (qr)
        Wbot->>API: Emit QR Code
        API->>UI: Socket.IO QR Event
        UI->>User: Display QR Code
        User->>WA: Scan QR Code
        WA->>Baileys: Auth Success
        Baileys->>Wbot: connection.update (open)
    else Already Authenticated
        Baileys->>Wbot: connection.update (open)
    end
    
    Wbot->>API: Session Ready
    API->>UI: Socket.IO Ready Event
    
    loop Message Flow
        WA->>Baileys: Incoming Message
        Baileys->>Wbot: messages.upsert
        Wbot->>Services: HandleMessage
        Services->>DB: Store Message
        Services->>UI: Socket.IO Message Event
    end
```

## Components and Interfaces

### 1. Wbot Library (`backend/src/libs/wbot.ts`)

The core library that wraps Baileys functionality and maintains session management.

#### Key Interfaces

```typescript
interface Session {
  id: number;
  sock: WASocket;
  store: Store;
  tenantId: number;
}

interface WASocket {
  // Baileys socket interface
  sendMessage: (jid: string, content: AnyMessageContent) => Promise<proto.WebMessageInfo>;
  logout: () => Promise<void>;
  end: (error?: Error) => void;
  ev: BaileysEventEmitter;
  // ... other Baileys methods
}
```

#### Core Functions


**`initWbot(whatsapp: Whatsapp): Promise<Session>`**
- Creates and initializes a new Baileys socket connection
- Sets up authentication state management
- Configures event listeners for connection, messages, and updates
- Returns a Session object containing the socket and store

**`getWbot(whatsappId: number): Session`**
- Retrieves an existing session by WhatsApp ID
- Throws ERR_WAPP_NOT_INITIALIZED if session doesn't exist
- Returns the Session object for use in services

**`removeWbot(whatsappId: number): void`**
- Gracefully closes a WhatsApp session
- Cleans up event listeners and resources
- Removes session from the sessions array

**`apagarPastaSessao(id: number | string): Promise<void>`**
- Deletes authentication state files for a session
- Used when resetting or removing a connection

### 2. Authentication State Manager

Baileys uses a file-based authentication state system that stores credentials and keys.

#### Auth State Structure

```typescript
interface AuthenticationState {
  creds: AuthenticationCreds;
  keys: SignalKeyStore;
}

interface AuthenticationCreds {
  noiseKey: KeyPair;
  signedIdentityKey: KeyPair;
  signedPreKey: SignedKeyPair;
  registrationId: number;
  advSecretKey: string;
  me?: Contact;
  account?: proto.IADVSignedDeviceIdentity;
  // ... other credentials
}
```

#### Implementation Strategy

- Use `useMultiFileAuthState` for file-based storage in `.wwebjs_auth/session-wbot-{id}/`
- Maintain compatibility with existing session directory structure
- Store auth state separately for each WhatsApp connection
- Implement proper cleanup when sessions are deleted

### 3. Message Handler

Processes incoming and outgoing messages with proper type handling.

#### Message Types

```typescript
type MessageContent = 
  | { text: string }
  | { image: Buffer; caption?: string }
  | { video: Buffer; caption?: string }
  | { document: Buffer; fileName: string; mimetype: string }
  | { audio: Buffer; ptt?: boolean }
  | { sticker: Buffer };

interface MessageContext {
  key: MessageKey;
  message: proto.IMessage;
  messageTimestamp: number;
  pushName?: string;
  broadcast?: boolean;
}
```

#### Event Handlers


**`messages.upsert`**: Handles incoming messages
- Filters out status updates
- Processes text, media, and quoted messages
- Calls existing HandleMessage service

**`messages.update`**: Handles message updates (edits, deletes)
- Processes message deletions
- Updates message status in database

**`message-receipt.update`**: Handles message acknowledgments
- Maps Baileys ack status to existing status codes (1=sent, 2=delivered, 3=read)
- Calls existing HandleMsgAck service

### 4. Media Handler

Manages media upload and download operations.

#### Media Operations

```typescript
interface MediaMessage {
  message: proto.IMessage;
  type: 'image' | 'video' | 'audio' | 'document' | 'sticker';
}

async function downloadMedia(message: proto.IWebMessageInfo): Promise<Buffer> {
  const buffer = await downloadMediaMessage(
    message,
    'buffer',
    {},
    { logger, reuploadRequest: sock.updateMediaMessage }
  );
  return buffer as Buffer;
}

async function sendMedia(
  jid: string,
  media: Buffer,
  type: MediaType,
  options: MediaOptions
): Promise<proto.WebMessageInfo> {
  const content = await prepareWAMessageMedia(
    { [type]: media },
    { upload: sock.waUploadToServer }
  );
  return await sock.sendMessage(jid, content);
}
```

### 5. Contact Synchronization

Manages contact list synchronization and profile information.

#### Contact Store

Baileys provides a built-in store for contacts:

```typescript
interface ContactStore {
  contacts: { [jid: string]: Contact };
}

interface Contact {
  id: string;
  name?: string;
  notify?: string;
  verifiedName?: string;
  imgUrl?: string;
  status?: string;
}
```

#### Sync Strategy

- Use Baileys' store to access contact information
- Sync contacts on session ready event
- Update profile pictures using `getProfilePicUrl`
- Maintain existing contact sync service structure

## Data Models

### Session Storage

The existing Whatsapp model will be maintained with minimal changes:

```typescript
// Existing model structure (no changes required)
interface Whatsapp {
  id: number;
  name: string;
  status: string;
  qrcode: string;
  retries: number;
  number: string;
  session: string; // Will store Baileys session metadata
  phone: object;
  tenantId: number;
}
```

### Message Format Transformation

Baileys messages need to be transformed to match existing message structure:


```typescript
// Baileys message format
interface BaileysMessage {
  key: {
    remoteJid: string;
    fromMe: boolean;
    id: string;
  };
  message: proto.IMessage;
  messageTimestamp: number;
  pushName?: string;
}

// Transform to existing format
interface TransformedMessage {
  id: { id: string; fromMe: boolean; remote: string };
  from: string;
  to: string;
  body: string;
  type: string;
  timestamp: number;
  hasMedia: boolean;
  // ... other existing fields
}
```

### JID (Jabber ID) Format

WhatsApp uses JID format for identifying chats:
- Individual: `5511999999999@s.whatsapp.net`
- Group: `120363XXXXXXXXXX@g.us`
- Broadcast: `status@broadcast`

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property Reflection

After analyzing all acceptance criteria, the following redundancies were identified and resolved:

1. **Status Code Properties (5.2, 5.3, 5.4)**: These three properties testing specific status codes (sent=1, delivered=2, read=3) can be combined into a single comprehensive property that validates the status code mapping for all acknowledgment types.

2. **JID Format Properties (6.1, 6.2)**: These two properties about group and individual JID formats can be combined into a single property that validates correct JID format based on chat type.

3. **Contact Sync Properties (7.2, 7.3)**: Profile picture and display name sync can be combined into a single property about contact data synchronization.

4. **Logging Properties (10.1, 10.2, 10.3, 10.4)**: These four properties about error logging can be consolidated into two properties: one for general error logging with context, and one for specific error type logging.

The consolidated properties below eliminate these redundancies while maintaining complete test coverage.

### Core Properties

Property 1: Auth state persistence
*For any* WhatsApp session that is successfully authenticated, storing and then loading the authentication state should allow session restoration without requiring QR code scanning
**Validates: Requirements 1.2, 2.5**

Property 2: QR code generation and emission
*For any* new WhatsApp connection initialization, the system should generate a QR code using Baileys and emit it via Socket.IO to the correct tenant channel
**Validates: Requirements 2.1, 2.2**

Property 3: Authentication credential storage
*For any* successful QR code scan, the system should store authentication credentials in the file system and update the database status to CONNECTED
**Validates: Requirements 2.3**

Property 4: Authentication failure handling
*For any* authentication process that fails after maximum retries, the system should update the connection status to DISCONNECTED and stop retry attempts
**Validates: Requirements 2.4, 9.5**

Property 5: Text message round trip
*For any* valid text message content, sending the message should return a message ID, and the message should be deliverable to the recipient
**Validates: Requirements 3.2, 3.4**

Property 6: Message reception and storage
*For any* incoming text message, the system should process it through the message listener and create a corresponding database record with correct attributes
**Validates: Requirements 3.1**

Property 7: Quoted message preservation
*For any* message with a quoted reply reference, both sending and receiving should preserve the quoted message ID and content
**Validates: Requirements 3.3**

Property 8: Message send error handling
*For any* message send operation that fails, the system should throw an AppError with details about the failure reason
**Validates: Requirements 3.5**

Property 9: Media download functionality
*For any* received media message (image, video, document, audio), the system should successfully download the media content using Baileys' downloadMediaMessage
**Validates: Requirements 4.1**

Property 10: Media upload with metadata
*For any* media file sent (image, video, document, audio), the system should include appropriate metadata (filename, mimetype, caption) in the Baileys message format
**Validates: Requirements 4.2, 4.3, 4.4, 4.5**

Property 11: Media error resilience
*For any* media download operation that fails, the system should handle the error gracefully, log the failure, and continue processing without crashing
**Validates: Requirements 4.6**

Property 12: Message acknowledgment status mapping
*For any* message acknowledgment event received, the system should correctly map Baileys ack status to the existing status codes (1=sent, 2=delivered, 3=read) and update the database
**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

Property 13: Acknowledgment event emission
*For any* message status change, the system should emit a Socket.IO event to the tenant channel with the updated message status
**Validates: Requirements 5.5**

Property 14: JID format correctness
*For any* message sent, the system should use the correct JID format based on chat type (groups end with @g.us, individuals end with @s.whatsapp.net)
**Validates: Requirements 6.1, 6.2**

Property 15: Group metadata retrieval
*For any* group chat, when metadata is needed, the system should fetch it using Baileys' groupMetadata function and return participant information
**Validates: Requirements 6.3, 6.5**

Property 16: Group message identification
*For any* incoming message, the system should correctly identify whether it's a group message based on the JID format
**Validates: Requirements 6.4**

Property 17: Contact synchronization
*For any* established session, the system should fetch contacts from Baileys' store and sync profile pictures and display names to the database
**Validates: Requirements 7.1, 7.2, 7.3**

Property 18: Contact upsert logic
*For any* contact sync operation, the system should update existing contacts and create new ones without creating duplicates
**Validates: Requirements 7.4**

Property 19: Contact sync error resilience
*For any* contact sync operation that fails, the system should log the error and continue with session initialization without crashing
**Validates: Requirements 7.5**

Property 20: Unread message synchronization
*For any* session that becomes ready, the system should fetch unread messages from recent chats and process them through the message handler
**Validates: Requirements 8.1, 8.2**

Property 21: Message deduplication
*For any* message processed during unread sync, the system should check for existing records and avoid creating duplicates based on message ID
**Validates: Requirements 8.3**

Property 22: Unread sync error resilience
*For any* unread message sync that fails, the system should log the error and continue with session initialization
**Validates: Requirements 8.5**

Property 23: Automatic reconnection
*For any* connection that closes unexpectedly (not due to logout), the system should attempt to reconnect automatically up to the maximum retry limit
**Validates: Requirements 9.1**

Property 24: Logout cleanup
*For any* logout event received, the system should clean up the session resources, remove event listeners, and update the database status to DISCONNECTED
**Validates: Requirements 9.2**

Property 25: Connection state event emission
*For any* connection state change (connecting, open, close), the system should emit a Socket.IO event to the tenant channel with the updated status
**Validates: Requirements 9.3**

Property 26: Session destruction cleanup
*For any* session that is destroyed, the system should properly clean up all resources, remove all event listeners, and remove the session from the sessions array
**Validates: Requirements 9.4**

Property 27: Error logging with context
*For any* Baileys operation that fails, the system should log the error using Pino with context information including session ID, tenant ID, and operation details
**Validates: Requirements 10.1, 10.2, 10.5**

Property 28: Specific error logging
*For any* authentication or media operation failure, the system should log the specific failure reason and relevant details (auth reason, media type)
**Validates: Requirements 10.3, 10.4**

Property 29: Multi-session isolation
*For any* set of multiple initialized sessions, each session should maintain separate auth states, and operations on one session should not affect others
**Validates: Requirements 11.1, 11.4**

Property 30: Session identification
*For any* session operation, the system should use whatsapp.id as the unique identifier for session lookup and storage
**Validates: Requirements 11.2, 11.3**

Property 31: Session retrieval error
*For any* attempt to retrieve a non-existent session, the getWbot function should throw an AppError with code ERR_WAPP_NOT_INITIALIZED
**Validates: Requirements 11.5**

Property 32: Message deletion
*For any* message delete request, the system should use Baileys' sendMessage with delete protocol and mark the message as deleted in the database
**Validates: Requirements 12.1, 12.2**

Property 33: Delete operation error handling
*For any* message delete operation that fails, the system should return an appropriate error message without crashing
**Validates: Requirements 12.3**

Property 34: Delete event handling
*For any* incoming message delete event, the system should update the corresponding message status in the database
**Validates: Requirements 12.4**

Property 35: Delete time limit enforcement
*For any* message delete request, the system should support deleting for everyone only if within WhatsApp's time limit
**Validates: Requirements 12.5**

Property 36: Presence management
*For any* ready session, the system should send presence available using Baileys' sendPresenceUpdate
**Validates: Requirements 13.1**

Property 37: Presence subscription
*For any* contact where presence information is needed, the system should subscribe to presence updates for that specific contact
**Validates: Requirements 13.2**

Property 38: Presence update handling
*For any* received presence update, the system should process and store the status information
**Validates: Requirements 13.3**

Property 39: Composing presence
*For any* message being sent, the system should optionally send "composing" presence before sending and "paused" presence after completion
**Validates: Requirements 13.4, 13.5**

Property 40: API compatibility
*For any* existing service that calls getWbot, initWbot, or removeWbot, the functions should maintain the same signatures and return compatible objects
**Validates: Requirements 14.1, 14.2, 14.3**

Property 41: Message format transformation
*For any* message processed by the system, Baileys message format should be transformed to match existing message interface expectations
**Validates: Requirements 14.4, 14.5**

## Error Handling

### Error Categories


1. **Connection Errors**
   - `ERR_WAPP_NOT_INITIALIZED`: Session not found in sessions array
   - `ERR_CONNECTION_CLOSED`: Connection closed unexpectedly
   - `ERR_AUTH_FAILURE`: Authentication failed after retries
   - `ERR_QR_TIMEOUT`: QR code not scanned within timeout period

2. **Message Errors**
   - `ERR_SENDING_MESSAGE`: Failed to send message
   - `ERR_DOWNLOADING_MEDIA`: Failed to download media
   - `ERR_INVALID_MESSAGE`: Invalid message format or content
   - `ERR_MESSAGE_NOT_FOUND`: Message not found for operation

3. **Session Errors**
   - `ERR_SESSION_CONFLICT`: Session already exists
   - `ERR_SESSION_CLEANUP`: Failed to clean up session resources
   - `ERR_AUTH_STATE_CORRUPT`: Authentication state file corrupted

### Error Handling Strategy

```typescript
try {
  // Baileys operation
  await sock.sendMessage(jid, content);
} catch (error) {
  logger.error({
    message: 'Failed to send message',
    error: error.message,
    stack: error.stack,
    sessionId: whatsapp.id,
    tenantId: whatsapp.tenantId,
    jid
  });
  throw new AppError('ERR_SENDING_MESSAGE', 500);
}
```

### Retry Logic

- **Connection retries**: Maximum 5 attempts with exponential backoff
- **Message send retries**: Maximum 3 attempts with 1-second delay
- **Media download retries**: Maximum 2 attempts
- **QR code generation**: Maximum 5 QR codes before marking as failed

### Graceful Degradation

- If contact sync fails, continue with session initialization
- If unread message sync fails, log error and continue
- If media download fails, store message without media
- If presence update fails, continue without affecting message flow

## Testing Strategy

### Unit Testing

The migration will include comprehensive unit tests using Jest:

1. **Session Management Tests**
   - Test session initialization with valid configuration
   - Test session retrieval by ID
   - Test session removal and cleanup
   - Test multiple concurrent sessions
   - Test session not found error

2. **Authentication Tests**
   - Test QR code generation
   - Test successful authentication flow
   - Test authentication failure handling
   - Test session restoration from saved auth state
   - Test auth state file cleanup

3. **Message Handling Tests**
   - Test text message sending
   - Test text message receiving
   - Test quoted message handling
   - Test message acknowledgment updates
   - Test message deletion

4. **Media Handling Tests**
   - Test image upload and download
   - Test video upload and download
   - Test document upload with metadata
   - Test audio upload (regular and PTT)
   - Test media error handling

5. **Contact Sync Tests**
   - Test contact list fetching
   - Test profile picture sync
   - Test contact upsert logic
   - Test contact sync error handling

6. **Error Handling Tests**
   - Test all error types are thrown correctly
   - Test error logging includes required context
   - Test graceful degradation scenarios

### Property-Based Testing

Property-based testing will be implemented using **fast-check** library for JavaScript/TypeScript. Each property-based test will:
- Run a minimum of 100 iterations
- Use smart generators that create realistic test data
- Be tagged with comments referencing the design document properties

#### Property Test Examples

```typescript
import fc from 'fast-check';

// Property 1: Auth state persistence
describe('Property 1: Auth state persistence', () => {
  it('**Feature: baileys-migration, Property 1: Auth state persistence**', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          id: fc.integer({ min: 1, max: 1000 }),
          name: fc.string({ minLength: 1 }),
          tenantId: fc.integer({ min: 1, max: 100 })
        }),
        async (whatsappData) => {
          // Create session and authenticate
          const session = await initWbot(whatsappData);
          // Simulate successful auth
          await saveAuthState(session);
          
          // Destroy and recreate
          await removeWbot(whatsappData.id);
          const restoredSession = await initWbot(whatsappData);
          
          // Should not require QR code
          expect(restoredSession.needsQR).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Property 14: JID format correctness
describe('Property 14: JID format correctness', () => {
  it('**Feature: baileys-migration, Property 14: JID format correctness**', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          number: fc.string({ minLength: 10, maxLength: 15 }),
          isGroup: fc.boolean(),
          message: fc.string({ minLength: 1 })
        }),
        async (testData) => {
          const jid = formatJid(testData.number, testData.isGroup);
          
          if (testData.isGroup) {
            expect(jid).toMatch(/@g\.us$/);
          } else {
            expect(jid).toMatch(/@s\.whatsapp\.net$/);
          }
          
          // Should be able to send with correct format
          const result = await sendMessage(jid, { text: testData.message });
          expect(result.key.remoteJid).toBe(jid);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

Integration tests will verify:
- End-to-end message flow from reception to database storage
- Socket.IO event emission to frontend
- Multi-session management with database persistence
- Media upload/download with file system storage
- Contact sync with database updates

### Migration Testing

Specific tests for migration compatibility:
- Verify existing database records work with new implementation
- Test backward compatibility of API responses
- Verify Socket.IO events match existing format
- Test that existing services can call new wbot functions

### Test Coverage Goals

- Unit test coverage: Minimum 80%
- Property-based test coverage: All 41 correctness properties
- Integration test coverage: All critical user flows
- Error path coverage: All error types and recovery scenarios

## Implementation Plan

### Phase 1: Core Infrastructure (Week 1)

1. Install Baileys dependency and remove Puppeteer
2. Create new wbot.ts with Baileys socket initialization
3. Implement auth state management with file storage
4. Set up basic event listeners (connection, messages)
5. Implement session management (init, get, remove)

### Phase 2: Message Handling (Week 1-2)

1. Implement message listener for incoming messages
2. Create message format transformation utilities
3. Implement text message sending
4. Implement quoted message handling
5. Implement message acknowledgment handling
6. Implement message deletion

### Phase 3: Media Handling (Week 2)

1. Implement media download functionality
2. Implement image upload and sending
3. Implement video upload and sending
4. Implement document upload with metadata
5. Implement audio upload (regular and PTT)
6. Add media error handling and retries

### Phase 4: Advanced Features (Week 2-3)

1. Implement contact synchronization
2. Implement unread message sync
3. Implement group chat handling
4. Implement presence management
5. Add connection state management and reconnection
6. Implement proper cleanup and resource management

### Phase 5: Testing & Migration (Week 3-4)

1. Write comprehensive unit tests
2. Implement property-based tests for all properties
3. Write integration tests
4. Test with existing database and sessions
5. Perform load testing with multiple sessions
6. Document migration guide and breaking changes

### Phase 6: Deployment (Week 4)

1. Create migration script for existing installations
2. Update documentation
3. Deploy to staging environment
4. Monitor and fix issues
5. Deploy to production with rollback plan

## Migration Considerations

### Breaking Changes

1. **Session Format**: Auth state format changes from Puppeteer LocalAuth to Baileys multi-device auth
   - **Migration**: Existing sessions will need to re-authenticate with QR code
   - **Mitigation**: Provide clear user notification and re-authentication flow

2. **Message Object Structure**: Baileys message format differs from whatsapp-web.js
   - **Migration**: Implement transformation layer to maintain compatibility
   - **Mitigation**: Existing services should not require changes

3. **Dependencies**: Removal of Puppeteer and Chromium
   - **Migration**: Update package.json and remove unused dependencies
   - **Mitigation**: Significantly reduced resource usage

### Backward Compatibility

The following will be maintained for backward compatibility:
- Database schema (no changes required)
- API endpoints and responses
- Socket.IO event names and payloads
- Service function signatures (getWbot, initWbot, removeWbot)
- Message status codes (1=sent, 2=delivered, 3=read)

### Rollback Plan

If critical issues are discovered:
1. Revert to previous version via Git
2. Restore Puppeteer dependencies
3. Existing sessions will reconnect automatically
4. No data loss (database schema unchanged)

### Performance Improvements

Expected improvements after migration:
- **Memory usage**: 200-300MB reduction per session
- **CPU usage**: 30-50% reduction (no browser rendering)
- **Connection time**: 50% faster initial connection
- **Message latency**: 20-30% faster message processing
- **Stability**: Fewer disconnections and crashes

## Security Considerations

1. **Auth State Storage**: Auth state files contain sensitive credentials
   - Store in secure directory with restricted permissions
   - Encrypt auth state files at rest (future enhancement)
   - Never expose auth state in logs or API responses

2. **Media Handling**: Media files may contain sensitive content
   - Validate file types and sizes before processing
   - Scan for malware (future enhancement)
   - Implement proper access controls

3. **Session Management**: Multiple sessions per tenant
   - Validate tenant ownership before session operations
   - Implement rate limiting for session creation
   - Monitor for suspicious activity

4. **Error Messages**: Avoid exposing sensitive information
   - Sanitize error messages sent to frontend
   - Log detailed errors server-side only
   - Use generic error codes for client responses

## Monitoring and Logging

### Metrics to Track

1. **Session Metrics**
   - Active sessions count
   - Session initialization time
   - Session failure rate
   - Reconnection attempts

2. **Message Metrics**
   - Messages sent per minute
   - Messages received per minute
   - Message send failure rate
   - Media download success rate

3. **Performance Metrics**
   - Memory usage per session
   - CPU usage
   - Message processing latency
   - API response times

### Logging Strategy

Use existing Pino logger with structured logging:

```typescript
logger.info({
  event: 'session_initialized',
  sessionId: whatsapp.id,
  tenantId: whatsapp.tenantId,
  duration: initTime
});

logger.error({
  event: 'message_send_failed',
  sessionId: whatsapp.id,
  tenantId: whatsapp.tenantId,
  error: error.message,
  jid: recipientJid
});
```

### Alerting

Set up alerts for:
- Session failure rate > 10%
- Message send failure rate > 5%
- Memory usage > 80% of available
- Reconnection attempts > 3 in 5 minutes

## Dependencies

### New Dependencies

```json
{
  "@whiskeysockets/baileys": "^6.5.0",
  "@hapi/boom": "^10.0.1",
  "qrcode-terminal": "^0.12.0" (already exists)
}
```

### Removed Dependencies

```json
{
  "whatsapp-web.js": "github:ldurans/whatsapp-web.js#webpack-exodus",
  "puppeteer": "indirect dependency, removed"
}
```

### Peer Dependencies

- Node.js >= 18 (already required)
- TypeScript >= 4.8 (already installed)
- Pino logger (already installed)
- Socket.IO (already installed)

## Documentation Updates

1. **README.md**: Update installation instructions and requirements
2. **API Documentation**: Update WhatsApp integration endpoints
3. **Developer Guide**: Add Baileys-specific development notes
4. **Migration Guide**: Create guide for existing installations
5. **Troubleshooting**: Add common Baileys issues and solutions

## Future Enhancements

1. **Multi-device Management**: Support for multiple linked devices
2. **Message Reactions**: Support for WhatsApp message reactions
3. **Polls**: Support for WhatsApp polls
4. **Communities**: Support for WhatsApp communities
5. **Business API**: Integration with WhatsApp Business API features
6. **End-to-End Encryption**: Enhanced security features
7. **Message Search**: Improved message search capabilities
8. **Backup/Restore**: Session backup and restore functionality
