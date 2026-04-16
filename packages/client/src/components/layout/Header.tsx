import { type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  showBack?: boolean;
  right?: ReactNode;
  subtitle?: ReactNode;
}

export function Header({ title, onBack, showBack = false, right, subtitle }: HeaderProps) {
  const navigate = useNavigate();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <header
      className="flex items-center gap-3 flex-shrink-0 z-10"
      style={{ padding: '0 20px', height: '52px' }}
    >
      {showBack && (
        <button
          onClick={handleBack}
          className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl transition-all duration-150 flex-shrink-0 pressable-sm"
          style={{ color: 'var(--tx2)' }}
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1
          className="font-bold whitespace-nowrap overflow-hidden text-ellipsis"
          style={{ fontSize: '18px', color: 'var(--tx)' }}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            className="text-xs font-medium truncate"
            style={{ color: 'var(--tx3)' }}
          >
            {subtitle}
          </p>
        )}
      </div>
      {right && <div className="flex items-center gap-1 flex-shrink-0">{right}</div>}
    </header>
  );
}

export function HeaderButton({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="p-2 flex border-none bg-transparent cursor-pointer rounded-xl transition-all duration-150 pressable-sm"
      style={{ color: 'var(--tx2)' }}
    >
      {children}
    </button>
  );
}
