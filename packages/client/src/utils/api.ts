import axios from 'axios';
import type {
  User,
  Message,
  Conversation,
  Post,
  Comment,
  Story,
  OTPResponse,
  AuthResponse,
} from '@/types';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('weench_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      const { useAuthStore } = await import('@/stores/authStore');
      useAuthStore.getState().logout();
      window.location.replace('/login');
    }
    return Promise.reject(err);
  }
);

// Auth
export const sendOTP = (phone: string) =>
  api.post<OTPResponse>('/auth/send-otp', { phone }).then((r) => r.data);

export const verifyOTP = (phone: string, code: string) =>
  api.post<AuthResponse>('/auth/verify-otp', { phone, code }).then((r) => r.data);

export const refreshToken = () =>
  api
    .post<{ token: string }>('/auth/refresh', {
      refreshToken: localStorage.getItem('weench_refresh'),
    })
    .then((r) => r.data);

// User
export const getMe = () => api.get<User>('/users/me').then((r) => r.data);

export const updateMe = (data: Partial<User>) =>
  api.patch<User>('/users/me', data).then((r) => r.data);

export const getUsers = (search?: string) =>
  api.get<User[]>('/users', { params: { search } }).then((r) => r.data);

// Conversations
export const getConversations = () =>
  api.get<Conversation[]>('/conversations').then((r) => r.data);

export const createConversation = (userId: string) =>
  api.post<Conversation>('/conversations', { userId }).then((r) => r.data);

// Messages
export const getMessages = (conversationId: string, cursor?: string) =>
  api
    .get<{ messages: Message[]; nextCursor?: string }>(
      `/conversations/${conversationId}/messages`,
      { params: { cursor } }
    )
    .then((r) => r.data);

export const sendMessage = (conversationId: string, text: string) =>
  api
    .post<Message>(`/conversations/${conversationId}/messages`, { text })
    .then((r) => r.data);

export const deleteMessage = (id: string) =>
  api.delete(`/messages/${id}`).then((r) => r.data);

// Posts
export const getPosts = (cursor?: string) =>
  api
    .get<{ posts: Post[]; nextCursor?: string }>('/posts', {
      params: { cursor },
    })
    .then((r) => r.data);

export const createPost = (data: {
  text: string;
  type: string;
  imageUrl?: string;
}) => api.post<Post>('/posts', data).then((r) => r.data);

export const likePost = (id: string) =>
  api.post(`/posts/${id}/like`).then((r) => r.data);

export const unlikePost = (id: string) =>
  api.delete(`/posts/${id}/like`).then((r) => r.data);

export const deletePost = (id: string) =>
  api.delete(`/posts/${id}`).then((r) => r.data);

// Comments
export const getComments = (postId: string, cursor?: string) =>
  api
    .get<{ comments: Comment[]; nextCursor?: string }>(
      `/posts/${postId}/comments`,
      { params: { cursor } }
    )
    .then((r) => r.data);

export const addComment = (postId: string, text: string) =>
  api.post<Comment>(`/posts/${postId}/comments`, { text }).then((r) => r.data);

// Stories
export const getStories = () =>
  api.get<Story[]>('/stories').then((r) => r.data);

export const createStory = (data: {
  type: string;
  text?: string;
  background?: string;
  imageUrl?: string;
}) => api.post<Story>('/stories', data).then((r) => r.data);

// Upload
export const uploadImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post<{ url: string }>('/uploads/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.url;
};

// Password reset
export const requestPasswordReset = (email: string) =>
  api.post('/auth/forgot-password', { email }).then((r) => r.data);

export default api;
