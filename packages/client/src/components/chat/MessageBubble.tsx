import { useState } from 'react';
import { formatTime } from '@/utils/time';
import { Check, CheckCheck } from 'lucide-react';
import type { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  onDelete?: () => void;
}

export function MessageBubble({ message, isMine, onDelete }: MessageBubbleProps) {
  const [showOriginal, setShowOriginal] = useState(false);
  const hasTranslation =
    message.translatedText && message.translatedText !== message.text;

  const displayText = showOriginal
    ? message.originalText || message.text
    : message.translatedText || message.text;

  return (
    <div
      className={`flex mb-1 px-4 ${isMine ? 'justify-end' : 'justify-start'}`}
      onDoubleClick={() => isMine && onDelete?.()}
    >
      <div
        className="max-w-[78%] text-[15px] leading-[1.45] break-words"
        style={{
          padding: '12px 16px',
          borderRadius: isMine
            ? '20px 20px 6px 20px'
            : '20px 20px 20px 6px',
          background: isMine ? 'var(--accent)' : 'var(--card)',
          color: isMine ? '#fff' : 'var(--tx)',
          boxShadow: isMine ? 'none' : 'var(--shadow)',
        }}
      >
        <span className={isMine ? 'msg-bubble-mine' : ''}>{displayText}</span>

        {hasTranslation && (
          <button
            onClick={() => setShowOriginal(!showOriginal)}
            className="block mt-1 border-none bg-transparent cursor-pointer font-sans text-[11px] font-medium"
            style={{
              color: isMine ? 'rgba(255,255,255,.5)' : 'var(--blue)',
              padding: 0,
            }}
          >
            {showOriginal ? 'translated' : 'original'}
          </button>
        )}

        <div
          className="flex justify-end items-center gap-[5px] mt-1"
          style={{
            fontSize: '11px',
            fontWeight: 500,
            color: isMine ? 'rgba(255,255,255,.5)' : 'var(--tx3)',
          }}
        >
          <span>{formatTime(message.createdAt)}</span>
          {isMine && (
            message.status === 'read' ? (
              <CheckCheck className="w-3.5 h-3.5" style={{ color: 'var(--blue)' }} />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )
          )}
        </div>
      </div>
    </div>
  );
}
