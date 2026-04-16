import { useState } from 'react';
import { Heart, MessageCircle, Share, MoreVertical, Play } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { timeAgo } from '@/utils/time';
import { likePost, unlikePost } from '@/utils/api';
import { useFeedStore } from '@/stores/feedStore';
import type { Post } from '@/types';

interface PostCardProps {
  post: Post;
  onCommentClick: () => void;
}

export function PostCard({ post, onCommentClick }: PostCardProps) {
  const [likeAnimating, setLikeAnimating] = useState(false);
  const toggleLike = useFeedStore((s) => s.toggleLike);

  const handleLike = async () => {
    toggleLike(post.id);
    setLikeAnimating(true);
    setTimeout(() => setLikeAnimating(false), 400);
    try {
      if (post.isLiked) {
        await unlikePost(post.id);
      } else {
        await likePost(post.id);
      }
    } catch {
      // Revert on error
      toggleLike(post.id);
    }
  };

  return (
    <div
      className="overflow-hidden animate-fadeIn"
      style={{
        background: 'var(--card)',
        borderRadius: '16px',
        boxShadow: 'var(--shadow)',
        margin: '0 16px 12px',
      }}
    >
      {/* Header */}
      <div className="flex items-center gap-2.5" style={{ padding: '12px 14px 8px' }}>
        <Avatar name={post.user.name} avatarUrl={post.user.avatarUrl} size="sm" />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[13px]" style={{ color: 'var(--tx)' }}>
            {post.user.name}
          </div>
          <div className="text-[11px] font-medium" style={{ color: 'var(--tx3)' }}>
            {timeAgo(post.createdAt)}
          </div>
        </div>
        <button
          className="p-1 border-none bg-transparent cursor-pointer pressable-sm"
          style={{ color: 'var(--tx3)' }}
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </div>

      {/* Image/Video */}
      {(post.type === 'image' || post.type === 'video') && post.imageUrl && (
        <div className="relative w-full">
          <img
            src={post.imageUrl}
            alt=""
            className="w-full object-cover"
            style={{ maxHeight: '400px' }}
          />
          {post.type === 'video' && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center"
                style={{
                  background: 'rgba(0,0,0,.5)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <Play className="w-6 h-6 text-white ml-1" fill="white" />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Caption */}
      {post.caption && (
        <p
          className="text-sm leading-relaxed"
          style={{
            padding: '0 14px',
            color: 'var(--tx)',
            marginBottom: '10px',
            marginTop: post.type === 'text' ? '0' : '8px',
          }}
        >
          {post.caption}
        </p>
      )}

      {/* Actions */}
      <div
        className="flex items-center gap-1"
        style={{
          padding: '6px 10px 12px',
          borderTop: '.5px solid var(--sep)',
        }}
      >
        <button
          onClick={handleLike}
          className="flex items-center gap-[5px] py-[5px] px-2 rounded-[20px] border-none bg-transparent font-sans text-xs font-medium cursor-pointer transition-all duration-150 pressable-sm"
          style={{
            color: post.isLiked ? 'var(--red)' : 'var(--tx2)',
          }}
        >
          <Heart
            className="w-4 h-4"
            fill={post.isLiked ? 'currentColor' : 'none'}
            style={{
              animation: likeAnimating ? 'likeHeart .4s ease' : 'none',
            }}
          />
          <span>{post.likesCount}</span>
        </button>

        <button
          onClick={onCommentClick}
          className="flex items-center gap-[5px] py-[5px] px-2 rounded-[20px] border-none bg-transparent font-sans text-xs font-medium cursor-pointer transition-all duration-150 pressable-sm"
          style={{ color: 'var(--tx2)' }}
        >
          <MessageCircle className="w-4 h-4" />
          <span>{post.commentsCount}</span>
        </button>

        <button
          className="flex items-center gap-[5px] py-[5px] px-2 rounded-[20px] border-none bg-transparent font-sans text-xs font-medium cursor-pointer transition-all duration-150 pressable-sm ml-auto"
          style={{ color: 'var(--tx2)' }}
        >
          <Share className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
