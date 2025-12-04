/**
 * Type definitions for @whiskeysockets/baileys
 * This file provides TypeScript type support for Baileys library
 */

declare module "@whiskeysockets/baileys" {
  import { Readable } from "stream";
  import { Logger } from "pino";

  // Core types
  export interface WASocket {
    user?: Contact;
    ev: BaileysEventEmitter;
    authState: AuthenticationState;
    
    // Connection methods
    logout(): Promise<void>;
    end(error?: Error): void;
    
    // Messaging methods
    sendMessage(
      jid: string,
      content: AnyMessageContent,
      options?: MiscMessageGenerationOptions
    ): Promise<proto.WebMessageInfo>;
    
    sendPresenceUpdate(type: WAPresence, jid?: string): Promise<void>;
    
    // Profile methods
    profilePictureUrl(jid: string, type?: "image" | "preview"): Promise<string | undefined>;
    
    // Contact validation
    onWhatsApp(...jids: string[]): Promise<{ exists: boolean; jid: string }[]>;
    
    // Call methods
    rejectCall(callId: string, callFrom: string): Promise<void>;
    
    // Group methods
    groupMetadata(jid: string): Promise<GroupMetadata>;
    
    // Media methods
    updateMediaMessage(message: proto.IWebMessageInfo): Promise<proto.IWebMessageInfo>;
    waUploadToServer: WAMediaUploadFunction;
    
    // Browser info
    generateMessageTag(): string;
    query(node: BinaryNode, timeoutMs?: number): Promise<BinaryNode>;
  }

  export interface BaileysEventEmitter {
    on(event: "connection.update", listener: (update: Partial<ConnectionState>) => void): this;
    on(event: "creds.update", listener: (creds: AuthenticationCreds) => void): this;
    on(event: "messages.upsert", listener: (m: { messages: proto.IWebMessageInfo[]; type: MessageUpsertType }) => void): this;
    on(event: "messages.update", listener: (messages: WAMessageUpdate[]) => void): this;
    on(event: "message-receipt.update", listener: (receipts: MessageUserReceipt[]) => void): this;
    on(event: "presence.update", listener: (presence: PresenceData) => void): this;
    on(event: "call", listener: (calls: CallEvent[]) => void): this;
    on(event: "chats.upsert", listener: (chats: Chat[]) => void): this;
    on(event: "contacts.upsert", listener: (contacts: Contact[]) => void): this;
    on(event: "contacts.update", listener: (contacts: Partial<Contact>[]) => void): this;
    on(event: "groups.upsert", listener: (groups: GroupMetadata[]) => void): this;
    on(event: "groups.update", listener: (groups: Partial<GroupMetadata>[]) => void): this;
    
    off(event: string, listener: (...args: any[]) => void): this;
    removeAllListeners(event?: string): this;
  }

  export interface ConnectionState {
    connection: WAConnectionState;
    lastDisconnect?: {
      error?: Error;
      date: Date;
    };
    qr?: string;
    isNewLogin?: boolean;
    isOnline?: boolean;
    receivedPendingNotifications?: boolean;
  }

  export type WAConnectionState = "open" | "connecting" | "close";
  export type WAPresence = "unavailable" | "available" | "composing" | "recording" | "paused";
  export type MessageUpsertType = "append" | "notify";

  export interface AuthenticationState {
    creds: AuthenticationCreds;
    keys: SignalKeyStore;
  }

  export interface AuthenticationCreds {
    noiseKey: KeyPair;
    signedIdentityKey: KeyPair;
    signedPreKey: SignedKeyPair;
    registrationId: number;
    advSecretKey: string;
    me?: Contact;
    account?: proto.IADVSignedDeviceIdentity;
    processedHistoryMessages: proto.IHistorySyncNotification[];
    nextPreKeyId: number;
    firstUnuploadedPreKeyId: number;
    serverHasPreKeys: boolean;
    accountSettings: proto.IADVSignedDeviceIdentityHMAC;
    deviceId: string;
    phoneId: string;
    identityId: Buffer;
    registered: boolean;
    backupToken: Buffer;
    registration: object;
    pairingCode?: string;
  }

  export interface SignalKeyStore {
    get(type: string, ids: string[]): Promise<any>;
    set(data: any): Promise<void>;
  }

  export interface KeyPair {
    private: Uint8Array;
    public: Uint8Array;
  }

  export interface SignedKeyPair extends KeyPair {
    keyId: number;
    signature: Uint8Array;
  }

  export interface Contact {
    id: string;
    name?: string;
    notify?: string;
    verifiedName?: string;
    imgUrl?: string;
    status?: string;
  }

  export interface Chat {
    id: string;
    conversationTimestamp?: number;
    unreadCount?: number;
    name?: string;
  }

  export interface GroupMetadata {
    id: string;
    owner?: string;
    subject: string;
    subjectOwner?: string;
    subjectTime?: number;
    creation?: number;
    desc?: string;
    descOwner?: string;
    descId?: string;
    restrict?: boolean;
    announce?: boolean;
    participants: GroupParticipant[];
  }

  export interface GroupParticipant {
    id: string;
    admin?: "admin" | "superadmin" | null;
  }

  export interface PresenceData {
    id: string;
    presences: { [participant: string]: PresenceModel };
  }

  export interface PresenceModel {
    lastKnownPresence: WAPresence;
    lastSeen?: number;
  }

  export interface CallEvent {
    chatId: string;
    from: string;
    id: string;
    date: Date;
    offline: boolean;
    status: "offer" | "ringing" | "timeout" | "reject" | "accept";
    isVideo: boolean;
    isGroup: boolean;
  }

  export interface WAMessageUpdate {
    key: proto.IMessageKey;
    update: Partial<proto.IWebMessageInfo>;
  }

  export interface MessageUserReceipt {
    key: proto.IMessageKey;
    receipt: proto.IUserReceipt;
  }

  export type AnyMessageContent =
    | proto.IMessage
    | { text: string }
    | { image: WAMediaUpload; caption?: string; mimetype?: string }
    | { video: WAMediaUpload; caption?: string; mimetype?: string }
    | { audio: WAMediaUpload; mimetype?: string; ptt?: boolean }
    | { document: WAMediaUpload; mimetype?: string; fileName?: string }
    | { sticker: WAMediaUpload }
    | { delete: proto.IMessageKey };

  export type WAMediaUpload = Buffer | { url: string } | { stream: Readable };

  export interface MiscMessageGenerationOptions {
    quoted?: proto.IWebMessageInfo;
    ephemeralExpiration?: number;
    mediaUploadTimeoutMs?: number;
  }

  export type WAMediaUploadFunction = (
    readStream: Readable,
    opts: { fileEncSha256B64: string; mediaType: MediaType; timeoutMs?: number }
  ) => Promise<{ mediaUrl: string; directPath: string }>;

  export type MediaType = "image" | "video" | "document" | "audio" | "sticker";

  export interface BinaryNode {
    tag: string;
    attrs: { [key: string]: string };
    content?: BinaryNode[] | Uint8Array | string;
  }

  // Configuration interfaces
  export interface SocketConfig {
    waWebSocketUrl?: string;
    connectTimeoutMs?: number;
    defaultQueryTimeoutMs?: number;
    keepAliveIntervalMs?: number;
    logger?: Logger;
    printQRInTerminal?: boolean;
    browser?: [string, string, string];
    auth: AuthenticationState;
    getMessage?: (key: proto.IMessageKey) => Promise<proto.IMessage | undefined>;
    generateHighQualityLinkPreview?: boolean;
    syncFullHistory?: boolean;
    markOnlineOnConnect?: boolean;
    patchMessageBeforeSending?: (message: proto.IMessage) => proto.IMessage;
  }

  // Main functions
  export function makeWASocket(config: SocketConfig): WASocket;
  
  export function useMultiFileAuthState(
    folder: string
  ): Promise<{
    state: AuthenticationState;
    saveCreds: () => Promise<void>;
  }>;

  export function downloadMediaMessage(
    message: proto.IWebMessageInfo,
    type: "buffer" | "stream",
    options: any,
    ctx?: { logger?: Logger; reuploadRequest?: (msg: proto.IWebMessageInfo) => Promise<proto.IWebMessageInfo> }
  ): Promise<Buffer | Readable>;

  export function prepareWAMessageMedia(
    message: { image?: WAMediaUpload; video?: WAMediaUpload; document?: WAMediaUpload; audio?: WAMediaUpload; sticker?: WAMediaUpload },
    options: { upload: WAMediaUploadFunction }
  ): Promise<proto.IMessage>;

  export function generateWAMessageFromContent(
    jid: string,
    message: proto.IMessage,
    options: MiscMessageGenerationOptions
  ): proto.WebMessageInfo;

  export function getContentType(content: proto.IMessage): string | undefined;

  export function normalizeMessageContent(content: proto.IMessage): proto.IMessage | undefined;

  export function extractMessageContent(content: proto.IMessage | undefined | null): proto.IMessage | undefined;

  // Proto namespace
  export namespace proto {
    interface IMessage {
      conversation?: string | null;
      imageMessage?: IImageMessage | null;
      videoMessage?: IVideoMessage | null;
      audioMessage?: IAudioMessage | null;
      documentMessage?: IDocumentMessage | null;
      stickerMessage?: IStickerMessage | null;
      extendedTextMessage?: IExtendedTextMessage | null;
      buttonsMessage?: IButtonsMessage | null;
      templateMessage?: ITemplateMessage | null;
      listMessage?: IListMessage | null;
      reactionMessage?: IReactionMessage | null;
      protocolMessage?: IProtocolMessage | null;
    }

    interface IWebMessageInfo {
      key: IMessageKey;
      message?: IMessage | null;
      messageTimestamp?: number | Long | null;
      status?: WebMessageInfo.Status | null;
      participant?: string | null;
      messageStubType?: WebMessageInfo.StubType | null;
      pushName?: string | null;
      broadcast?: boolean | null;
    }

    interface IMessageKey {
      remoteJid?: string | null;
      fromMe?: boolean | null;
      id?: string | null;
      participant?: string | null;
    }

    interface IImageMessage {
      url?: string | null;
      mimetype?: string | null;
      caption?: string | null;
      fileSha256?: Uint8Array | null;
      fileLength?: number | Long | null;
      height?: number | null;
      width?: number | null;
      mediaKey?: Uint8Array | null;
      fileEncSha256?: Uint8Array | null;
      directPath?: string | null;
      jpegThumbnail?: Uint8Array | null;
    }

    interface IVideoMessage {
      url?: string | null;
      mimetype?: string | null;
      caption?: string | null;
      fileSha256?: Uint8Array | null;
      fileLength?: number | Long | null;
      seconds?: number | null;
      mediaKey?: Uint8Array | null;
      height?: number | null;
      width?: number | null;
      fileEncSha256?: Uint8Array | null;
      directPath?: string | null;
      jpegThumbnail?: Uint8Array | null;
    }

    interface IAudioMessage {
      url?: string | null;
      mimetype?: string | null;
      fileSha256?: Uint8Array | null;
      fileLength?: number | Long | null;
      seconds?: number | null;
      ptt?: boolean | null;
      mediaKey?: Uint8Array | null;
      fileEncSha256?: Uint8Array | null;
      directPath?: string | null;
    }

    interface IDocumentMessage {
      url?: string | null;
      mimetype?: string | null;
      title?: string | null;
      fileSha256?: Uint8Array | null;
      fileLength?: number | Long | null;
      pageCount?: number | null;
      mediaKey?: Uint8Array | null;
      fileName?: string | null;
      fileEncSha256?: Uint8Array | null;
      directPath?: string | null;
      jpegThumbnail?: Uint8Array | null;
    }

    interface IStickerMessage {
      url?: string | null;
      fileSha256?: Uint8Array | null;
      fileEncSha256?: Uint8Array | null;
      mediaKey?: Uint8Array | null;
      mimetype?: string | null;
      height?: number | null;
      width?: number | null;
      directPath?: string | null;
      fileLength?: number | Long | null;
    }

    interface IExtendedTextMessage {
      text?: string | null;
      matchedText?: string | null;
      canonicalUrl?: string | null;
      description?: string | null;
      title?: string | null;
      contextInfo?: IContextInfo | null;
    }

    interface IContextInfo {
      stanzaId?: string | null;
      participant?: string | null;
      quotedMessage?: IMessage | null;
      remoteJid?: string | null;
      mentionedJid?: string[] | null;
    }

    interface IButtonsMessage {
      contentText?: string | null;
      footerText?: string | null;
      contextInfo?: IContextInfo | null;
      buttons?: IButton[] | null;
      headerType?: ButtonsMessage.HeaderType | null;
    }

    interface IButton {
      buttonId?: string | null;
      buttonText?: IButtonText | null;
      type?: Button.Type | null;
    }

    interface IButtonText {
      displayText?: string | null;
    }

    interface ITemplateMessage {
      contextInfo?: IContextInfo | null;
      hydratedTemplate?: IHydratedFourRowTemplate | null;
    }

    interface IHydratedFourRowTemplate {
      hydratedContentText?: string | null;
      hydratedFooterText?: string | null;
      hydratedButtons?: IHydratedTemplateButton[] | null;
    }

    interface IHydratedTemplateButton {
      index?: number | null;
      quickReplyButton?: IHydratedQuickReplyButton | null;
      urlButton?: IHydratedURLButton | null;
      callButton?: IHydratedCallButton | null;
    }

    interface IHydratedQuickReplyButton {
      displayText?: string | null;
      id?: string | null;
    }

    interface IHydratedURLButton {
      displayText?: string | null;
      url?: string | null;
    }

    interface IHydratedCallButton {
      displayText?: string | null;
      phoneNumber?: string | null;
    }

    interface IListMessage {
      title?: string | null;
      description?: string | null;
      buttonText?: string | null;
      listType?: ListMessage.ListType | null;
      sections?: ISection[] | null;
    }

    interface ISection {
      title?: string | null;
      rows?: IRow[] | null;
    }

    interface IRow {
      title?: string | null;
      description?: string | null;
      rowId?: string | null;
    }

    interface IReactionMessage {
      key?: IMessageKey | null;
      text?: string | null;
      senderTimestampMs?: number | Long | null;
    }

    interface IProtocolMessage {
      key?: IMessageKey | null;
      type?: ProtocolMessage.Type | null;
    }

    interface IUserReceipt {
      userJid?: string | null;
      receiptTimestamp?: number | Long | null;
      readTimestamp?: number | Long | null;
      playedTimestamp?: number | Long | null;
    }

    interface IHistorySyncNotification {
      fileSha256?: Uint8Array | null;
      fileLength?: number | Long | null;
      mediaKey?: Uint8Array | null;
      fileEncSha256?: Uint8Array | null;
      directPath?: string | null;
      syncType?: HistorySyncNotification.HistorySyncType | null;
      chunkOrder?: number | null;
    }

    interface IADVSignedDeviceIdentity {
      details?: Uint8Array | null;
      accountSignatureKey?: Uint8Array | null;
      accountSignature?: Uint8Array | null;
      deviceSignature?: Uint8Array | null;
    }

    interface IADVSignedDeviceIdentityHMAC {
      details?: Uint8Array | null;
      hmac?: Uint8Array | null;
    }

    namespace WebMessageInfo {
      enum Status {
        ERROR = 0,
        PENDING = 1,
        SERVER_ACK = 2,
        DELIVERY_ACK = 3,
        READ = 4,
        PLAYED = 5
      }

      enum StubType {
        UNKNOWN = 0,
        REVOKE = 1,
        CIPHERTEXT = 2,
        GROUP_CREATE = 20,
        GROUP_CHANGE_SUBJECT = 21,
        GROUP_CHANGE_ICON = 22,
        GROUP_CHANGE_INVITE_LINK = 23,
        GROUP_CHANGE_DESCRIPTION = 24,
        GROUP_CHANGE_RESTRICT = 25,
        GROUP_CHANGE_ANNOUNCE = 26,
        GROUP_PARTICIPANT_ADD = 27,
        GROUP_PARTICIPANT_REMOVE = 28,
        GROUP_PARTICIPANT_PROMOTE = 29,
        GROUP_PARTICIPANT_DEMOTE = 30,
        GROUP_PARTICIPANT_INVITE = 31,
        GROUP_PARTICIPANT_LEAVE = 32,
        GROUP_PARTICIPANT_CHANGE_NUMBER = 33
      }
    }

    namespace ButtonsMessage {
      enum HeaderType {
        UNKNOWN = 0,
        EMPTY = 1,
        TEXT = 2,
        DOCUMENT = 3,
        IMAGE = 4,
        VIDEO = 5,
        LOCATION = 6
      }
    }

    namespace Button {
      enum Type {
        UNKNOWN = 0,
        RESPONSE = 1,
        NATIVE_FLOW = 2
      }
    }

    namespace ListMessage {
      enum ListType {
        UNKNOWN = 0,
        SINGLE_SELECT = 1,
        PRODUCT_LIST = 2
      }
    }

    namespace ProtocolMessage {
      enum Type {
        REVOKE = 0,
        EPHEMERAL_SETTING = 3,
        EPHEMERAL_SYNC_RESPONSE = 4,
        HISTORY_SYNC_NOTIFICATION = 5,
        APP_STATE_SYNC_KEY_SHARE = 6,
        APP_STATE_SYNC_KEY_REQUEST = 7,
        MSG_FANOUT_BACKFILL_REQUEST = 8,
        INITIAL_SECURITY_NOTIFICATION_SETTING_SYNC = 9,
        APP_STATE_FATAL_EXCEPTION_NOTIFICATION = 10
      }
    }

    namespace HistorySyncNotification {
      enum HistorySyncType {
        INITIAL_BOOTSTRAP = 0,
        INITIAL_STATUS_V3 = 1,
        FULL = 2,
        RECENT = 3,
        PUSH_NAME = 4
      }
    }

    type Long = number;

    class WebMessageInfo implements IWebMessageInfo {
      key: IMessageKey;
      message?: IMessage | null;
      messageTimestamp?: number | Long | null;
      status?: WebMessageInfo.Status | null;
      participant?: string | null;
      messageStubType?: WebMessageInfo.StubType | null;
      pushName?: string | null;
      broadcast?: boolean | null;
    }
  }

  // Boom error types
  export interface BoomError extends Error {
    isBoom: boolean;
    output: {
      statusCode: number;
      payload: {
        statusCode: number;
        error: string;
        message: string;
      };
    };
  }

  // Disconnect reasons
  export const DisconnectReason: {
    connectionClosed: number;
    connectionLost: number;
    connectionReplaced: number;
    timedOut: number;
    loggedOut: number;
    badSession: number;
    restartRequired: number;
    multideviceMismatch: number;
  };

  // Utility functions
  export function jidNormalizedUser(jid: string): string;
  export function areJidsSameUser(jid1: string, jid2: string): boolean;
  export function isJidGroup(jid: string): boolean;
  export function isJidBroadcast(jid: string): boolean;
  export function isJidStatusBroadcast(jid: string): boolean;
  export function jidDecode(jid: string): { user: string; server: string } | undefined;
}
