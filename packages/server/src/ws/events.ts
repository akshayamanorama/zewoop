// ─── Client → Server Events ──────────────────────────────────────────

export interface ClientMessageSend {
  type: 'message:send';
  data: {
    conversationId: string;
    text: string;
    imageUrl?: string;
  };
}

export interface ClientMessageRead {
  type: 'message:read';
  data: {
    conversationId: string;
    messageId: string;
  };
}

export interface ClientTypingStart {
  type: 'typing:start';
  data: {
    conversationId: string;
  };
}

export interface ClientTypingStop {
  type: 'typing:stop';
  data: {
    conversationId: string;
  };
}

export interface ClientPresencePing {
  type: 'presence:ping';
}

export type ClientEvent =
  | ClientMessageSend
  | ClientMessageRead
  | ClientTypingStart
  | ClientTypingStop
  | ClientPresencePing;

// ─── Server → Client Events ──────────────────────────────────────────

export interface ServerMessageNew {
  type: 'message:new';
  data: {
    id: string;
    conversationId: string;
    senderId: string;
    senderName: string;
    originalText: string;
    translatedText: string | null;
    sourceLang: string;
    targetLang: string;
    status: string;
    imageUrl: string | null;
    createdAt: Date;
  };
}

export interface ServerMessageRead {
  type: 'message:read';
  data: {
    conversationId: string;
    messageId: string;
    readBy: string;
  };
}

export interface ServerTypingIndicator {
  type: 'typing:start' | 'typing:stop';
  data: {
    conversationId: string;
    userId: string;
    userName: string;
  };
}

export interface ServerPresenceUpdate {
  type: 'presence:update';
  data: {
    userId: string;
    isOnline: boolean;
    lastSeen?: Date;
  };
}

export interface ServerError {
  type: 'error';
  data: {
    message: string;
    code?: string;
  };
}

export type ServerEvent =
  | ServerMessageNew
  | ServerMessageRead
  | ServerTypingIndicator
  | ServerPresenceUpdate
  | ServerError;
