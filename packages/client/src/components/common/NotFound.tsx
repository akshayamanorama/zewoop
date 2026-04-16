import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div
      className="flex flex-col items-center justify-center gap-4 px-8"
      style={{ minHeight: '100dvh', background: 'var(--bg)' }}
    >
      <h1
        className="text-6xl font-bold"
        style={{ color: 'var(--tx)', letterSpacing: '-0.04em' }}
      >
        404
      </h1>
      <p
        className="text-lg font-semibold"
        style={{ color: 'var(--tx)' }}
      >
        Page not found
      </p>
      <p
        className="text-sm text-center max-w-xs"
        style={{ color: 'var(--tx3)' }}
      >
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        to="/"
        className="mt-2 px-6 py-3 rounded-xl font-sans font-semibold text-sm no-underline"
        style={{ background: 'var(--accent)', color: '#fff' }}
      >
        Go home
      </Link>
    </div>
  );
}
