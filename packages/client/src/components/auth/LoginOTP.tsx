import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { verifyOTP, sendOTP } from '@/utils/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/Toast';

export function LoginOTP() {
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { phone, demoCode } = (location.state as { phone: string; demoCode?: string }) || {};

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [currentDemoCode, setCurrentDemoCode] = useState(demoCode);

  const setToken = useAuthStore((s) => s.setToken);
  const setRefreshToken = useAuthStore((s) => s.setRefreshToken);
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    if (!phone) {
      navigate('/login', { replace: true });
    }
  }, [phone, navigate]);

  if (!phone) {
    return null;
  }

  const handleVerify = async () => {
    if (otp.length < 4) return;
    setLoading(true);
    try {
      const res = await verifyOTP(phone, otp);
      setToken(res.token);
      setRefreshToken(res.refreshToken);
      setUser(res.user);

      if (!res.user.name) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch {
      toast('Invalid code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await sendOTP(phone);
      setCurrentDemoCode(res.demoCode);
      toast('Code resent', 'success');
    } catch {
      toast('Failed to resend', 'error');
    } finally {
      setResending(false);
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
        <h1
          className="text-2xl font-bold mb-2"
          style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
        >
          Enter code
        </h1>

        <p className="text-sm mb-1" style={{ color: 'var(--tx2)' }}>
          Code sent to <span className="font-semibold">+{phone}</span>
        </p>

        <button
          onClick={() => navigate('/login', { replace: true })}
          className="border-none bg-transparent cursor-pointer font-sans text-sm font-semibold mb-6"
          style={{ color: 'var(--blue)' }}
        >
          Change
        </button>

        {/* Demo code display */}
        {currentDemoCode && (
          <div
            className="px-4 py-2 rounded-xl text-sm font-semibold mb-4"
            style={{
              background: 'rgba(0,122,255,.06)',
              color: 'var(--blue)',
            }}
          >
            Demo code: {currentDemoCode}
          </div>
        )}

        {/* OTP Input */}
        <div className="w-full mb-4">
          <input
            type="text"
            inputMode="numeric"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="0000"
            maxLength={4}
            autoFocus
            className="w-full font-sans outline-none transition-all duration-250 text-center"
            style={{
              padding: '16px 18px',
              background: 'var(--card)',
              border: '1.5px solid var(--sep)',
              borderRadius: '14px',
              fontSize: '28px',
              fontWeight: 700,
              letterSpacing: '12px',
              color: 'var(--tx)',
              boxShadow: 'var(--shadow)',
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
          />
        </div>

        {/* Resend */}
        <button
          onClick={handleResend}
          disabled={resending}
          className="border-none bg-transparent cursor-pointer font-sans text-sm font-semibold mb-6"
          style={{ color: 'var(--blue)', opacity: resending ? 0.5 : 1 }}
        >
          {resending ? 'Resending...' : 'Resend code'}
        </button>

        {/* Verify Button */}
        <Button
          onClick={handleVerify}
          loading={loading}
          disabled={otp.length < 4}
        >
          Log in
        </Button>
      </div>
    </div>
  );
}
