import { getAvatarGradient, getInitial } from '@/utils/avatar';

interface AvatarProps {
  name: string;
  avatarUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  online?: boolean;
  className?: string;
}

const sizeStyles = {
  xs: 'w-8 h-8 text-[13px] rounded-2xl',
  sm: 'w-9 h-9 text-sm rounded-[18px]',
  md: 'w-11 h-11 text-[17px] rounded-[22px]',
  lg: 'w-20 h-20 text-[32px] rounded-[40px]',
};

const dotSizes = {
  xs: 'w-2.5 h-2.5 -bottom-0.5 -right-0.5 border-2',
  sm: 'w-3 h-3 -bottom-0.5 -right-0.5 border-2',
  md: 'w-3 h-3 -bottom-px -right-px border-[2.5px]',
  lg: 'w-4 h-4 bottom-0 right-0 border-[3px]',
};

export function Avatar({ name, avatarUrl, size = 'md', online, className = '' }: AvatarProps) {
  return (
    <div className={`relative flex-shrink-0 ${className}`}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`${sizeStyles[size]} object-cover`}
        />
      ) : (
        <div
          className={`${sizeStyles[size]} flex items-center justify-center font-bold text-white`}
          style={{
            background: getAvatarGradient(name),
            textShadow: '0 1px 2px rgba(0,0,0,.15)',
          }}
        >
          {getInitial(name)}
        </div>
      )}
      {online && (
        <div
          className={`absolute rounded-full ${dotSizes[size]}`}
          style={{
            background: 'var(--green)',
            borderColor: 'var(--bg)',
          }}
        />
      )}
    </div>
  );
}
