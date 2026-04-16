export interface User {
  id: string;
  name: string;
  phone: string;
  language: string;
  avatarUrl?: string;
  bio?: string;
  online?: boolean;
  lastSeen?: string;
  createdAt?: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  translatedText?: string;
  originalText?: string;
  senderLanguage?: string;
  status: 'sent' | 'delivered' | 'read';
  createdAt: string;
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage?: Message;
  unreadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  userId: string;
  user: User;
  type: 'text' | 'image' | 'video';
  caption: string;
  imageUrl?: string;
  videoUrl?: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  user: User;
  text: string;
  createdAt: string;
}

export interface Story {
  id: string;
  userId: string;
  user: User;
  items: StoryItem[];
}

export interface StoryItem {
  id: string;
  type: 'text' | 'image';
  text?: string;
  imageUrl?: string;
  background?: string;
  createdAt: string;
}

export interface OTPResponse {
  success: boolean;
  message: string;
  demoCode?: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow';
  userId: string;
  user: User;
  postId?: string;
  text?: string;
  createdAt: string;
  read: boolean;
}
