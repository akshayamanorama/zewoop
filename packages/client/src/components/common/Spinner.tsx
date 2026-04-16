export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <div className="flex items-center justify-center p-8">
      <div
        className="animate-spin rounded-full border-2 border-current border-t-transparent"
        style={{ width: size, height: size, borderColor: 'var(--tx3)', borderTopColor: 'transparent' }}
      />
    </div>
  );
}
