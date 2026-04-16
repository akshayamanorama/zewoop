import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = 'Search...',
}: SearchBarProps) {
  return (
    <div className="relative px-5 pb-2">
      <Search
        className="absolute left-8 top-1/2 -translate-y-1/2 w-4 h-4"
        style={{ color: 'var(--tx3)' }}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full font-sans outline-none"
        style={{
          background: 'var(--card)',
          border: 'none',
          borderRadius: '12px',
          padding: '12px 36px 12px 40px',
          fontSize: '14px',
          color: 'var(--tx)',
          boxShadow: 'var(--shadow)',
        }}
      />
      {value && (
        <button
          onClick={() => onChange('')}
          className="absolute right-8 top-1/2 -translate-y-1/2 p-1 border-none bg-transparent cursor-pointer"
          style={{ color: 'var(--tx3)' }}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
