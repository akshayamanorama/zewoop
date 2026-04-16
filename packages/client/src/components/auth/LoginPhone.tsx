import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { sendOTP } from '@/utils/api';
import { useToast } from '@/components/common/Toast';

export function LoginPhone() {
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleContinue = async () => {
    if (phone.length < 10) {
      toast('Enter a valid phone number', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await sendOTP(phone);
      navigate('/login/otp', {
        state: { phone, demoCode: res.demoCode },
      });
    } catch {
      toast('Failed to send code', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col items-center justify-center px-10"
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
      }}
    >
      <div className="animate-fadeIn flex flex-col items-center w-full max-w-sm">
        {/* Logo */}
        <div
          className="animate-logoFloat mb-6"
          style={{
            width: 72,
            height: 72,
            borderRadius: 22,
            background: 'var(--accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 32px rgba(0,0,0,.15)',
          }}
        >
          <span className="text-3xl font-bold text-white">W</span>
        </div>

        {/* Title */}
        <h1
          className="text-2xl font-bold mb-1"
          style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
        >
          Welcome to Weench
        </h1>
        <p
          className="text-sm font-medium mb-10"
          style={{ color: 'var(--tx3)', letterSpacing: '0.01em' }}
        >
          Speak yours. Read theirs.
        </p>

        {/* Phone Input */}
        <div className="w-full mb-4">
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            placeholder="Phone number"
            maxLength={15}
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
            onKeyDown={(e) => e.key === 'Enter' && handleContinue()}
          />
        </div>

        {/* Continue Button */}
        <Button
          onClick={handleContinue}
          loading={loading}
          disabled={phone.length < 10}
        >
          Continue
        </Button>

        <Link
          to="/forgot-password"
          className="mt-4 text-sm font-medium no-underline"
          style={{ color: 'var(--tx3)' }}
        >
          Forgot password?
        </Link>
      </div>
    </div>
  );
}
