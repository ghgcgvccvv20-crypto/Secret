export type ChatType = 'saved' | 'direct' | 'group' | 'channel';

export type ChatFolder = 'all' | 'personal' | 'groups' | 'channels' | 'unread';

export type PrivacyLevel = 'everyone' | 'contacts' | 'nobody';

export interface PrivacySettings {
  lastSeen: PrivacyLevel;
  avatar: PrivacyLevel;
  calls: PrivacyLevel;
  hasPasscode?: boolean;
}

export interface UserProfile {
  id: string;
  email?: string;
  name: string;
  username: string;
  phone: string;
  bio: string;
  avatarUrl?: string;
  accentColor: string;
  publicKeyJwk?: string;
  privacy?: PrivacySettings;
  lastSeen: number;
  online?: boolean;
}

export interface MessageReaction {
  emoji: string;
  userIds: string[];
}

export interface MessageAttachment {
  id: string;
  kind: 'image' | 'file';
  name: string;
  url: string;
  size: number;
  mimeType: string;
}

export interface PollOption {
  id: string;
  text: string;
  voterIds: string[];
}

export interface MessagePoll {
  question: string;
  multiple: boolean;
  options: PollOption[];
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  ciphertext?: string;
  iv?: string;
  isEncrypted?: boolean;
  createdAt: number;
  editedAt?: number;
  replyToId?: string;
  forwardedFromName?: string;
  reactions: MessageReaction[];
  attachments?: MessageAttachment[];
  poll?: MessagePoll;
  readBy: string[];
}

export interface ChatRoom {
  id: string;
  type: ChatType;
  title: string;
  username?: string;
  description: string;
  avatarUrl?: string;
  accentColor: string;
  verified?: boolean;
  isEncrypted?: boolean;
  memberIds: string[];
  subscriberCount?: number;
  pinnedBy: string[];
  mutedBy: string[];
  pinnedMessageId?: string;
  unreadBy: Record<string, number>;
}

export interface MessengerSnapshot {
  users: UserProfile[];
  chats: ChatRoom[];
  messages: Record<string, ChatMessage[]>;
  onlineUserIds: string[];
  typingByChat: Record<string, string[]>;
}

export type CallKind = 'audio' | 'video' | 'screen';

export interface CallSignalPayload {
  callId: string;
  chatId: string;
  fromUserId: string;
  toUserId: string;
  callKind: CallKind;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  muted?: boolean;
  videoEnabled?: boolean;
  screenSharing?: boolean;
}

export type ClientWsEvent =
  | { type: 'auth:identify'; userId: string; token?: string }
  | { type: 'message:send'; chatId: string; message: ChatMessage }
  | { type: 'message:edit'; chatId: string; messageId: string; text: string }
  | { type: 'message:delete'; chatId: string; messageId: string }
  | { type: 'message:react'; chatId: string; messageId: string; emoji: string }
  | { type: 'poll:vote'; chatId: string; messageId: string; optionId: string }
  | { type: 'chat:read'; chatId: string }
  | { type: 'chat:typing'; chatId: string; isTyping: boolean }
  | { type: 'chat:pin_message'; chatId: string; messageId?: string }
  | { type: 'chat:toggle_pin'; chatId: string }
  | { type: 'chat:toggle_mute'; chatId: string }
  | { type: 'chat:create'; chat: ChatRoom }
  | {
      type: 'profile:update';
      name: string;
      bio: string;
      username: string;
      avatarUrl?: string;
      publicKeyJwk?: string;
    }
  | { type: 'call:invite'; payload: CallSignalPayload }
  | { type: 'call:accept'; payload: CallSignalPayload }
  | { type: 'call:reject'; payload: CallSignalPayload }
  | { type: 'call:offer'; payload: CallSignalPayload }
  | { type: 'call:answer'; payload: CallSignalPayload }
  | { type: 'call:ice'; payload: CallSignalPayload }
  | { type: 'call:end'; payload: CallSignalPayload }
  | { type: 'call:media-state'; payload: CallSignalPayload };

export type ServerWsEvent =
  | { type: 'state:init'; snapshot: MessengerSnapshot }
  | { type: 'presence:update'; onlineUserIds: string[] }
  | { type: 'typing:update'; chatId: string; userIds: string[] }
  | { type: 'message:created'; chatId: string; message: ChatMessage }
  | { type: 'message:updated'; chatId: string; message: ChatMessage }
  | { type: 'message:deleted'; chatId: string; messageId: string }
  | { type: 'chat:updated'; chat: ChatRoom }
  | { type: 'chat:created'; chat: ChatRoom }
  | { type: 'user:updated'; user: UserProfile }
  | { type: 'user:created'; user: UserProfile }
  | { type: 'call:invite'; payload: CallSignalPayload }
  | { type: 'call:accept'; payload: CallSignalPayload }
  | { type: 'call:reject'; payload: CallSignalPayload }
  | { type: 'call:offer'; payload: CallSignalPayload }
  | { type: 'call:answer'; payload: CallSignalPayload }
  | { type: 'call:ice'; payload: CallSignalPayload }
  | { type: 'call:end'; payload: CallSignalPayload }
  | { type: 'call:media-state'; payload: CallSignalPayload }
  | { type: 'error'; message: string };
