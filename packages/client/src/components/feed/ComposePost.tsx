import { useState, useRef } from 'react';
import { X, ImageIcon } from 'lucide-react';
import { createPost, uploadImage } from '@/utils/api';
import { useFeedStore } from '@/stores/feedStore';
import { useToast } from '@/components/common/Toast';

interface ComposePostProps {
  onClose: () => void;
}

export function ComposePost({ onClose }: ComposePostProps) {
  const [caption, setCaption] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const addPost = useFeedStore((s) => s.addPost);
  const { toast } = useToast();

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handlePost = async () => {
    if (!caption.trim() && !imageFile) return;
    setPosting(true);
    try {
      let imageUrl: string | undefined;
      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }
      const type = imageFile
        ? imageFile.type.startsWith('video')
          ? 'video'
          : 'image'
        : 'text';
      const post = await createPost({
        caption: caption.trim(),
        type,
        imageUrl,
      });
      addPost(post);
      toast('Posted!', 'success');
      onClose();
    } catch {
      toast('Failed to post', 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'var(--bg)' }}>
      <div className="animate-modalUp flex flex-col h-full">
        {/* Header */}
        <header
          className="flex items-center gap-3 flex-shrink-0"
          style={{ padding: '0 16px', height: '52px' }}
        >
          <button
            onClick={onClose}
            className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl pressable-sm"
            style={{ color: 'var(--tx2)' }}
          >
            <X className="w-5 h-5" />
          </button>
          <h1
            className="font-bold flex-1"
            style={{ fontSize: '18px', color: 'var(--tx)' }}
          >
            New Post
          </h1>
          <button
            onClick={handlePost}
            disabled={posting || (!caption.trim() && !imageFile)}
            className="px-4 py-2 rounded-xl border-none cursor-pointer font-sans text-sm font-semibold transition-all duration-150"
            style={{
              background: 'var(--accent)',
              color: '#fff',
              opacity: posting || (!caption.trim() && !imageFile) ? 0.3 : 1,
            }}
          >
            {posting ? 'Posting...' : 'Post'}
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4">
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="What's on your mind?"
            autoFocus
            className="w-full h-32 font-sans outline-none resize-none"
            style={{
              padding: '14px 18px',
              background: 'var(--card)',
              border: '1.5px solid var(--sep)',
              borderRadius: '14px',
              fontSize: '15px',
              color: 'var(--tx)',
              boxShadow: 'var(--shadow)',
            }}
          />

          {/* Image preview */}
          {imagePreview && (
            <div className="relative mt-4">
              <img
                src={imagePreview}
                alt="Preview"
                className="w-full rounded-2xl object-cover"
                style={{ maxHeight: '300px' }}
              />
              <button
                onClick={() => {
                  setImageFile(null);
                  setImagePreview(null);
                }}
                className="absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center border-none cursor-pointer pressable-sm"
                style={{
                  background: 'rgba(0,0,0,.5)',
                  color: '#fff',
                }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Image button */}
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 mt-4 px-4 py-3 rounded-xl border-none bg-transparent cursor-pointer font-sans text-sm font-medium pressable"
            style={{
              color: 'var(--blue)',
              background: 'rgba(0,122,255,.06)',
            }}
          >
            <ImageIcon className="w-5 h-5" />
            <span>Add Photo</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            onChange={handleImageSelect}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
