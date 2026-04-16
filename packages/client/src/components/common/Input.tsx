import { type InputHTMLAttributes, type ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode;
}

export function Input({ icon, className = '', ...props }: InputProps) {
  return (
    <div className="relative w-full">
      {icon && (
        <span
          className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5"
          style={{ color: 'var(--tx3)' }}
        >
          {icon}
        </span>
      )}
      <input
        className={`
          w-full font-sans outline-none transition-all duration-250
          ${className}
        `}
        style={{
          padding: icon ? '14px 18px 14px 44px' : '14px 18px',
          background: 'var(--card)',
          border: '1.5px solid var(--sep)',
          borderRadius: '14px',
          fontSize: '15px',
          color: 'var(--tx)',
          boxShadow: 'var(--shadow)',
        }}
        {...props}
      />
    </div>
  );
}
