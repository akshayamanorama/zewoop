import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { requestPasswordReset } from '@/utils/api';
import { useToast } from '@/components/common/Toast';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@')) {
      toast('Enter a valid email address', 'error');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch {
      toast('Failed to send reset link', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-center px-10"
      style={{ minHeight: '100dvh', background: 'var(--bg)' }}
    >
      <div className="animate-fadeIn flex flex-col items-center w-full max-w-sm">
        <h1
          className="text-2xl font-bold mb-1"
          style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
        >
          Reset password
        </h1>
        <p
          className="text-sm font-medium mb-8 text-center"
          style={{ color: 'var(--tx3)' }}
        >
          {sent
            ? 'Check your email for a reset link.'
            : 'Enter your email and we\'ll send you a reset link.'}
        </p>

        {sent ? (
          <Link
            to="/login"
            className="px-6 py-3 rounded-xl font-sans font-semibold text-sm no-underline"
            style={{ background: 'var(--accent)', color: '#fff' }}
          >
            Back to login
          </Link>
        ) : (
          <>
            <div className="w-full mb-4">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full font-sans outline-none transition-all duration-250"
                style={{
                  padding: '14px 18px',
                  background: 'var(--card)',
                  border: '1.5px solid var(--sep)',
                  borderRadius: '14px',
                  fontSize: '15px',
                  color: 'var(--tx)',
                  boxShadow: 'var(--shadow)',
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
              />
            </div>

            <Button
              onClick={handleSubmit}
              loading={loading}
              disabled={!email.trim()}
            >
              Send reset link
            </Button>

            <Link
              to="/login"
              className="mt-4 text-sm font-medium no-underline"
              style={{ color: 'var(--tx3)' }}
            >
              Back to login
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
