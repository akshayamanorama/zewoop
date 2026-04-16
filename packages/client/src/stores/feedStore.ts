import { create } from 'zustand';
import type { Post, Story, Notification } from '@/types';

interface FeedState {
  posts: Post[];
  stories: Story[];
  notifications: Notification[];

  setPosts: (posts: Post[]) => void;
  addPost: (post: Post) => void;
  removePost: (postId: string) => void;
  toggleLike: (postId: string) => void;
  updatePostCommentCount: (postId: string, delta: number) => void;

  setStories: (stories: Story[]) => void;
  addStory: (story: Story) => void;

  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markNotificationsRead: () => void;
}

export const useFeedStore = create<FeedState>((set) => ({
  posts: [],
  stories: [],
  notifications: [],

  setPosts: (posts) => set({ posts }),

  addPost: (post) =>
    set((state) => ({ posts: [post, ...state.posts] })),

  removePost: (postId) =>
    set((state) => ({
      posts: state.posts.filter((p) => p.id !== postId),
    })),

  toggleLike: (postId) =>
    set((state) => ({
      posts: state.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              isLiked: !p.isLiked,
              likesCount: p.isLiked ? p.likesCount - 1 : p.likesCount + 1,
            }
          : p
      ),
    })),

  updatePostCommentCount: (postId, delta) =>
    set((state) => ({
      posts: state.posts.map((p) =>
        p.id === postId
          ? { ...p, commentsCount: p.commentsCount + delta }
          : p
      ),
    })),

  setStories: (stories) => set({ stories }),

  addStory: (story) =>
    set((state) => ({ stories: [story, ...state.stories] })),

  setNotifications: (notifications) => set({ notifications }),

  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
    })),

  markNotificationsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    })),
}));
