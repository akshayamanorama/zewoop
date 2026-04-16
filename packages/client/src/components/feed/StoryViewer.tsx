import { useState, useEffect, useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import { Avatar } from '@/components/common/Avatar';
import { timeAgo } from '@/utils/time';
import type { Story } from '@/types';

interface StoryViewerProps {
  stories: Story[];
  initialIndex: number;
  onClose: () => void;
}

export function StoryViewer({ stories, initialIndex, onClose }: StoryViewerProps) {
  const [storyIdx, setStoryIdx] = useState(initialIndex);
  const [itemIdx, setItemIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const story = stories[storyIdx];
  const item = story?.items[itemIdx];
  const DURATION = 5000; // 5 seconds per story item

  const goNext = useCallback(() => {
    if (!story) return;
    if (itemIdx < story.items.length - 1) {
      setItemIdx((i) => i + 1);
      setProgress(0);
    } else if (storyIdx < stories.length - 1) {
      setStoryIdx((i) => i + 1);
      setItemIdx(0);
      setProgress(0);
    } else {
      onClose();
    }
  }, [story, itemIdx, storyIdx, stories.length, onClose]);

  const goPrev = useCallback(() => {
    if (itemIdx > 0) {
      setItemIdx((i) => i - 1);
      setProgress(0);
    } else if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
      setItemIdx(0);
      setProgress(0);
    }
  }, [itemIdx, storyIdx]);

  useEffect(() => {
    setProgress(0);
    timerRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          goNext();
          return 0;
        }
        return p + 100 / (DURATION / 50);
      });
    }, 50);
    return () => clearInterval(timerRef.current);
  }, [storyIdx, itemIdx, goNext]);

  if (!story || !item) return null;

  const handleTap = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 3) {
      goPrev();
    } else {
      goNext();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: '#000' }}
    >
      <div
        className="w-full h-full max-w-md relative cursor-pointer"
        onClick={handleTap}
        style={{
          background: item.background || 'linear-gradient(135deg, #007AFF, #5856D6)',
        }}
      >
        {/* Image */}
        {item.type === 'image' && item.imageUrl && (
          <img
            src={item.imageUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Progress bars */}
        <div className="absolute top-3 left-3 right-3 flex gap-1 z-10">
          {story.items.map((_, i) => (
            <div
              key={i}
              className="flex-1 h-[3px] rounded-full overflow-hidden"
              style={{ background: 'rgba(255,255,255,.3)' }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  background: '#fff',
                  width:
                    i < itemIdx
                      ? '100%'
                      : i === itemIdx
                        ? `${progress}%`
                        : '0%',
                  transition: i === itemIdx ? 'none' : 'width 0.3s',
                }}
              />
            </div>
          ))}
        </div>

        {/* User info */}
        <div className="absolute top-10 left-4 right-4 flex items-center gap-3 z-10">
          <Avatar
            name={story.user.name}
            avatarUrl={story.user.avatarUrl}
            size="sm"
          />
          <div className="flex-1">
            <span className="text-sm font-semibold text-white">
              {story.user.name}
            </span>
            <span className="text-xs text-white/60 ml-2">
              {timeAgo(item.createdAt)}
            </span>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="p-2 border-none bg-transparent cursor-pointer text-white/80 pressable-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Text content */}
        {item.type === 'text' && item.text && (
          <div className="absolute inset-0 flex items-center justify-center p-8">
            <p className="text-xl font-bold text-white text-center leading-relaxed drop-shadow-lg">
              {item.text}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
