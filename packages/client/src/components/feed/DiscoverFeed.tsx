import { useState, useEffect } from 'react';
import { Bell, Edit } from 'lucide-react';
import { Header, HeaderButton } from '@/components/layout/Header';
import { Spinner } from '@/components/common/Spinner';
import { StoryRow } from './StoryRow';
import { StoryViewer } from './StoryViewer';
import { PostCard } from './PostCard';
import { ComposePost } from './ComposePost';
import { Comments } from './Comments';
import { Notifications } from './Notifications';
import { useFeedStore } from '@/stores/feedStore';
import { getPosts, getStories } from '@/utils/api';

export function DiscoverFeed() {
  const posts = useFeedStore((s) => s.posts);
  const stories = useFeedStore((s) => s.stories);
  const notifications = useFeedStore((s) => s.notifications);
  const setPosts = useFeedStore((s) => s.setPosts);
  const setStories = useFeedStore((s) => s.setStories);

  const [showCompose, setShowCompose] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [storyViewIndex, setStoryViewIndex] = useState<number | null>(null);
  const [commentPostId, setCommentPostId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      getPosts().then((res) => setPosts(res.posts)),
      getStories().then(setStories),
    ])
      .catch(() => setError('Failed to load feed'))
      .finally(() => setLoading(false));
  }, [setPosts, setStories]);

  return (
    <div className="flex flex-col h-full animate-fadeIn" style={{ background: 'var(--bg)' }}>
      <Header
        title="Discover"
        right={
          <>
            <HeaderButton onClick={() => setShowNotifications(true)}>
              <div className="relative">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full flex items-center justify-center text-[10px] font-bold text-white px-1"
                    style={{ background: 'var(--red)' }}
                  >
                    {unreadCount}
                  </span>
                )}
              </div>
            </HeaderButton>
            <HeaderButton onClick={() => setShowCompose(true)}>
              <Edit className="w-5 h-5" />
            </HeaderButton>
          </>
        }
      />

      <div className="flex-1 overflow-auto">
        {loading ? (
          <Spinner />
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <p className="text-sm" style={{ color: 'var(--red)' }}>{error}</p>
          </div>
        ) : <>
        {/* Stories */}
        <StoryRow
          stories={stories}
          onStoryClick={setStoryViewIndex}
          onCreateStory={() => {
            // Could open a story composer
          }}
        />

        {/* Divider */}
        <div
          className="mx-5 mb-3"
          style={{ height: '.5px', background: 'var(--sep)' }}
        />

        {/* Posts */}
        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <p className="text-sm" style={{ color: 'var(--tx3)' }}>
              No posts yet. Be the first!
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onCommentClick={() => setCommentPostId(post.id)}
            />
          ))
        )}

        {/* Bottom spacer */}
        <div className="h-4" />
        </>}
      </div>

      {/* Modals */}
      {showCompose && <ComposePost onClose={() => setShowCompose(false)} />}
      {showNotifications && (
        <Notifications onClose={() => setShowNotifications(false)} />
      )}
      {storyViewIndex !== null && (
        <StoryViewer
          stories={stories}
          initialIndex={storyViewIndex}
          onClose={() => setStoryViewIndex(null)}
        />
      )}
      {commentPostId && (
        <Comments
          postId={commentPostId}
          onClose={() => setCommentPostId(null)}
        />
      )}
    </div>
  );
}
