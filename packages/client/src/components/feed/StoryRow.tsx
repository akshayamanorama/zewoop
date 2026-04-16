import { Avatar } from '@/components/common/Avatar';
import { Plus } from 'lucide-react';
import type { Story } from '@/types';

interface StoryRowProps {
  stories: Story[];
  onStoryClick: (index: number) => void;
  onCreateStory: () => void;
}

export function StoryRow({ stories, onStoryClick, onCreateStory }: StoryRowProps) {
  return (
    <div
      className="flex gap-4 overflow-x-auto flex-shrink-0"
      style={{
        padding: '0 20px 16px',
        scrollSnapType: 'x mandatory',
      }}
    >
      {/* Your story */}
      <button
        onClick={onCreateStory}
        className="flex flex-col items-center gap-1.5 flex-shrink-0 border-none bg-transparent cursor-pointer font-sans pressable-sm"
        style={{ scrollSnapAlign: 'start' }}
      >
        <div
          className="w-[60px] h-[60px] rounded-[30px] flex items-center justify-center relative"
          style={{
            background: 'var(--card)',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div
            className="w-[53px] h-[53px] rounded-[27px] flex items-center justify-center"
            style={{ background: 'var(--bg3)' }}
          >
            <Plus className="w-6 h-6" style={{ color: 'var(--tx2)' }} />
          </div>
        </div>
        <span
          className="text-[11px] font-medium max-w-[60px] truncate text-center"
          style={{ color: 'var(--tx2)' }}
        >
          Your story
        </span>
      </button>

      {/* Other stories */}
      {stories.map((story, idx) => (
        <button
          key={story.id}
          onClick={() => onStoryClick(idx)}
          className="flex flex-col items-center gap-1.5 flex-shrink-0 border-none bg-transparent cursor-pointer font-sans pressable-sm"
          style={{ scrollSnapAlign: 'start' }}
        >
          <div
            className="w-[60px] h-[60px] rounded-[30px] p-[2.5px] flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #007AFF, #AF52DE)',
            }}
          >
            <div
              className="w-[53px] h-[53px] rounded-[27px] overflow-hidden"
              style={{ border: '2.5px solid var(--bg)' }}
            >
              <Avatar
                name={story.user.name}
                avatarUrl={story.user.avatarUrl}
                size="md"
              />
            </div>
          </div>
          <span
            className="text-[11px] font-medium max-w-[60px] truncate text-center"
            style={{ color: 'var(--tx2)' }}
          >
            {story.user.name}
          </span>
        </button>
      ))}
    </div>
  );
}
