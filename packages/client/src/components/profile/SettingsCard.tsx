import { ChevronRight } from 'lucide-react';

interface SettingsCardProps {
  items: SettingsItemProps[];
}

interface SettingsItemProps {
  label: string;
  value?: string;
  onClick?: () => void;
  toggle?: boolean;
  toggled?: boolean;
  onToggle?: (value: boolean) => void;
  danger?: boolean;
}

export function SettingsCard({ items }: SettingsCardProps) {
  return (
    <div
      className="mx-5 overflow-hidden"
      style={{
        borderRadius: '16px',
        background: 'var(--card)',
        boxShadow: 'var(--shadow)',
      }}
    >
      {items.map((item, idx) => (
        <div key={idx}>
          {idx > 0 && (
            <div
              style={{
                height: '.5px',
                background: 'var(--sep)',
                marginLeft: '16px',
              }}
            />
          )}
          <SettingsItem {...item} />
        </div>
      ))}
    </div>
  );
}

function SettingsItem({
  label,
  value,
  onClick,
  toggle,
  toggled,
  onToggle,
  danger,
}: SettingsItemProps) {
  return (
    <button
      onClick={() => {
        if (toggle && onToggle) {
          onToggle(!toggled);
        } else if (onClick) {
          onClick();
        }
      }}
      className="flex items-center justify-between w-full border-none bg-transparent cursor-pointer font-sans text-left transition-colors duration-100"
      style={{
        padding: '14px 16px',
        color: danger ? 'var(--red)' : 'var(--tx)',
      }}
    >
      <span className="text-[15px] font-medium">{label}</span>
      <div className="flex items-center gap-2">
        {value && (
          <span
            className="text-sm"
            style={{ color: 'var(--tx3)' }}
          >
            {value}
          </span>
        )}
        {toggle ? (
          <div
            className="w-[51px] h-[31px] rounded-full relative transition-colors duration-300 cursor-pointer flex-shrink-0"
            style={{
              background: toggled ? 'var(--green)' : 'var(--bg4)',
            }}
          >
            <div
              className="absolute top-[2px] w-[27px] h-[27px] rounded-full transition-transform duration-300"
              style={{
                background: '#fff',
                boxShadow: '0 1px 3px rgba(0,0,0,.2)',
                transform: toggled ? 'translateX(22px)' : 'translateX(2px)',
              }}
            />
          </div>
        ) : onClick ? (
          <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--tx3)' }} />
        ) : null}
      </div>
    </button>
  );
}
