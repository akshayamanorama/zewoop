import { type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'text';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

const variantStyles: Record<string, string> = {
  primary: 'text-white',
  secondary: '',
  ghost: 'bg-transparent shadow-none',
  danger: '',
  text: 'bg-transparent shadow-none font-semibold text-sm py-2',
};

const sizeStyles: Record<string, string> = {
  sm: 'py-2.5 px-4 text-sm rounded-xl',
  md: 'py-3.5 px-6 text-base rounded-2xl',
  lg: 'py-4 px-0 w-full text-base rounded-2xl',
};

export function Button({
  variant = 'primary',
  size = 'lg',
  loading = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      disabled={isDisabled}
      className={`
        font-semibold border-none cursor-pointer font-sans
        transition-all duration-150 pressable
        ${sizeStyles[size]}
        ${variantStyles[variant]}
        ${isDisabled ? 'opacity-30 cursor-not-allowed shadow-none' : ''}
        ${className}
      `}
      style={{
        background:
          variant === 'primary'
            ? 'var(--accent)'
            : variant === 'secondary'
              ? 'var(--card)'
              : variant === 'danger'
                ? 'var(--red)'
                : variant === 'text'
                  ? 'none'
                  : 'transparent',
        color:
          variant === 'primary' || variant === 'danger'
            ? '#fff'
            : variant === 'text'
              ? 'var(--blue)'
              : 'var(--tx)',
        boxShadow:
          variant === 'primary' && !isDisabled
            ? '0 4px 16px rgba(0,0,0,.15)'
            : variant === 'secondary'
              ? 'var(--shadow)'
              : 'none',
      }}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>{children}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
