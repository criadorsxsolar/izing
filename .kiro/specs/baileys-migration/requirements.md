# Requirements Document

## Introduction

This document outlines the requirements for migrating the izing.io backend WhatsApp integration from whatsapp-web.js (Puppeteer-based) to Baileys (@whiskeysockets/baileys). Baileys is a lightweight, pure TypeScript WhatsApp Web API client that doesn't require Chromium/Puppeteer, offering better performance, lower resource usage, and more reliable connections. This migration will modernize the WhatsApp integration layer while maintaining all existing functionality.

## Glossary

- **Baileys**: A TypeScript/JavaScript WhatsApp Web API library (@whiskeysockets/baileys) that connects directly to WhatsApp Web's WebSocket interface without requiring a browser
- **whatsapp-web.js**: The current Puppeteer-based WhatsApp Web API library used in the project
- **Session**: An authenticated WhatsApp connection instance associated with a phone number
- **Wbot**: The internal naming convention for WhatsApp bot instances in the codebase
- **Multi-device**: WhatsApp's architecture that allows multiple devices to connect to the same account
- **Auth State**: The authentication credentials and keys required to maintain a WhatsApp session
- **Message Listener**: Event handlers that process incoming WhatsApp messages and events
- **Media Handler**: Components responsible for uploading and downloading media files (images, videos, documents, audio)
- **QR Code**: The authentication mechanism for linking a new device to a WhatsApp account
- **Tenant**: A multi-tenant organization/company instance in the system
- **Contact Sync**: The process of synchronizing WhatsApp contacts with the local database
- **Message Acknowledgment**: Status updates for sent messages (sent, delivered, read)

## Requirements

### Requirement 1

**User Story:** As a system administrator, I want the WhatsApp integration to use Baileys instead of whatsapp-web.js, so that the system consumes fewer resources and maintains more stable connections.

#### Acceptance Criteria

1. WHEN the system initializes a WhatsApp session THEN the system SHALL use @whiskeysockets/baileys library instead of whatsapp-web.js
2. WHEN a WhatsApp session is created THEN the system SHALL store authentication state using Baileys' multi-device auth format
3. WHEN the system starts THEN the system SHALL remove all Puppeteer and Chromium dependencies from the backend
4. WHEN a session is initialized THEN the system SHALL use significantly less memory compared to the Puppeteer-based implementation
5. THE system SHALL maintain backward compatibility with existing database schemas for WhatsApp connections

### Requirement 2

**User Story:** As a user, I want to authenticate my WhatsApp account via QR code, so that I can connect my WhatsApp to the system.

#### Acceptance Criteria

1. WHEN a new WhatsApp connection is initiated THEN the system SHALL generate a QR code using Baileys' authentication flow
2. WHEN a QR code is generated THEN the system SHALL emit the QR code data to the frontend via Socket.IO
3. WHEN the QR code is scanned successfully THEN the system SHALL store the authentication credentials securely
4. WHEN authentication fails after maximum retries THEN the system SHALL update the connection status to DISCONNECTED
5. WHEN a session is already authenticated THEN the system SHALL restore the session without requiring QR code scanning

### Requirement 3

**User Story:** As a user, I want to send and receive text messages through WhatsApp, so that I can communicate with contacts.

#### Acceptance Criteria

1. WHEN a text message is received THEN the system SHALL process it through the message listener and store it in the database
2. WHEN a user sends a text message THEN the system SHALL deliver it via Baileys' sendMessage API
3. WHEN a message includes a quoted reply THEN the system SHALL preserve the quoted message reference
4. WHEN a message is sent THEN the system SHALL return the message ID for tracking
5. WHEN a message fails to send THEN the system SHALL throw an appropriate error with details

### Requirement 4

**User Story:** As a user, I want to send and receive media files (images, videos, documents, audio), so that I can share rich content through WhatsApp.

#### Acceptance Criteria

1. WHEN a media message is received THEN the system SHALL download the media using Baileys' downloadMediaMessage function
2. WHEN a user sends an image THEN the system SHALL upload and send it using Baileys' media message format
3. WHEN a user sends a document THEN the system SHALL include the filename and mimetype in the message
4. WHEN a user sends audio THEN the system SHALL support both regular audio and PTT (push-to-talk) formats
5. WHEN a user sends video THEN the system SHALL handle video uploads with appropriate metadata
6. WHEN media download fails THEN the system SHALL handle the error gracefully and log the failure

### Requirement 5

**User Story:** As a user, I want to see message delivery status (sent, delivered, read), so that I can track message acknowledgments.

#### Acceptance Criteria

1. WHEN a message acknowledgment event is received THEN the system SHALL update the message status in the database
2. WHEN a message is sent THEN the system SHALL mark it with status code 1 (sent)
3. WHEN a message is delivered THEN the system SHALL mark it with status code 2 (delivered)
4. WHEN a message is read THEN the system SHALL mark it with status code 3 (read)
5. WHEN acknowledgment status changes THEN the system SHALL emit the update via Socket.IO to connected clients

### Requirement 6

**User Story:** As a user, I want the system to handle group chats, so that I can manage group conversations.

#### Acceptance Criteria

1. WHEN a message is sent to a group THEN the system SHALL use the correct group JID format (ending with @g.us)
2. WHEN a message is sent to an individual THEN the system SHALL use the correct individual JID format (ending with @s.whatsapp.net)
3. WHEN group metadata is needed THEN the system SHALL fetch it using Baileys' groupMetadata function
4. WHEN a group message is received THEN the system SHALL correctly identify it as a group message
5. WHEN processing group participants THEN the system SHALL handle participant lists correctly

### Requirement 7

**User Story:** As a user, I want to sync my WhatsApp contacts, so that the system has up-to-date contact information.

#### Acceptance Criteria

1. WHEN a session is established THEN the system SHALL fetch the contact list using Baileys' contact store
2. WHEN a contact is updated THEN the system SHALL sync the profile picture URL
3. WHEN a contact is updated THEN the system SHALL sync the display name (pushname)
4. WHEN syncing contacts THEN the system SHALL update existing contacts and create new ones
5. WHEN contact sync fails THEN the system SHALL log the error without crashing the session

### Requirement 8

**User Story:** As a user, I want unread messages to be synced when a session starts, so that I don't miss any messages.

#### Acceptance Criteria

1. WHEN a WhatsApp session becomes ready THEN the system SHALL fetch unread messages from recent chats
2. WHEN unread messages are fetched THEN the system SHALL process them through the message handler
3. WHEN processing unread messages THEN the system SHALL avoid creating duplicate message records
4. WHEN unread message sync completes THEN the system SHALL log the number of messages synced
5. WHEN unread message sync fails THEN the system SHALL log the error and continue with session initialization

### Requirement 9

**User Story:** As a system administrator, I want the system to handle connection events (disconnect, reconnect), so that sessions remain stable.

#### Acceptance Criteria

1. WHEN a connection is closed unexpectedly THEN the system SHALL attempt to reconnect automatically
2. WHEN a logout event is received THEN the system SHALL clean up the session and update the status to DISCONNECTED
3. WHEN connection state changes THEN the system SHALL emit status updates via Socket.IO
4. WHEN a session needs to be destroyed THEN the system SHALL properly clean up all resources and event listeners
5. WHEN maximum reconnection attempts are reached THEN the system SHALL mark the session as failed and stop retrying

### Requirement 10

**User Story:** As a developer, I want comprehensive error handling and logging, so that I can debug issues effectively.

#### Acceptance Criteria

1. WHEN any Baileys operation fails THEN the system SHALL log the error with context information
2. WHEN a session encounters an error THEN the system SHALL include the session ID and tenant ID in logs
3. WHEN authentication fails THEN the system SHALL log the specific failure reason
4. WHEN media operations fail THEN the system SHALL log the media type and error details
5. THE system SHALL use the existing Pino logger for all Baileys-related logging

### Requirement 11

**User Story:** As a system administrator, I want to manage multiple WhatsApp sessions per tenant, so that organizations can handle multiple WhatsApp numbers.

#### Acceptance Criteria

1. WHEN multiple sessions are initialized THEN the system SHALL maintain separate auth states for each session
2. WHEN a session is identified THEN the system SHALL use the whatsapp.id as the unique identifier
3. WHEN sessions are stored THEN the system SHALL maintain them in the sessions array with proper indexing
4. WHEN a session is removed THEN the system SHALL clean up only that specific session without affecting others
5. WHEN retrieving a session THEN the system SHALL throw ERR_WAPP_NOT_INITIALIZED if the session doesn't exist

### Requirement 12

**User Story:** As a user, I want to delete messages, so that I can remove sent messages from conversations.

#### Acceptance Criteria

1. WHEN a user deletes a message THEN the system SHALL use Baileys' sendMessage with delete protocol
2. WHEN a message is deleted THEN the system SHALL mark it as deleted in the database
3. WHEN a delete operation fails THEN the system SHALL return an appropriate error message
4. WHEN a message delete event is received THEN the system SHALL update the message status accordingly
5. THE system SHALL support deleting messages for everyone (if within time limit)

### Requirement 13

**User Story:** As a user, I want presence updates (online/offline status), so that I can see contact availability.

#### Acceptance Criteria

1. WHEN a session is ready THEN the system SHALL send presence available using Baileys' sendPresenceUpdate
2. WHEN presence information is needed THEN the system SHALL subscribe to presence updates for specific contacts
3. WHEN a presence update is received THEN the system SHALL process and store the status
4. WHEN sending messages THEN the system SHALL optionally send "composing" presence
5. WHEN message sending completes THEN the system SHALL send "paused" presence

### Requirement 14

**User Story:** As a developer, I want the migration to preserve existing API interfaces, so that minimal changes are required in dependent services.

#### Acceptance Criteria

1. WHEN the migration is complete THEN the getWbot function SHALL return a compatible session object
2. WHEN the migration is complete THEN the initWbot function SHALL maintain the same signature
3. WHEN the migration is complete THEN the removeWbot function SHALL work identically
4. WHEN message objects are returned THEN the system SHALL transform Baileys message format to match existing interfaces
5. WHEN existing services call WhatsApp functions THEN the system SHALL provide backward-compatible responses
