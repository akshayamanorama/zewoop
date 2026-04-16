import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { updateMe } from '@/utils/api';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/common/Toast';
import { Check } from 'lucide-react';

const LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', flag: '\u{1F1EC}\u{1F1E7}' },
  { code: 'hi', name: 'Hindi', native: '\u0939\u093F\u0928\u094D\u0926\u0940', flag: '\u{1F1EE}\u{1F1F3}' },
  { code: 'ta', name: 'Tamil', native: '\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD', flag: '\u{1F1EE}\u{1F1F3}' },
  { code: 'te', name: 'Telugu', native: '\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41', flag: '\u{1F1EE}\u{1F1F3}' },
  { code: 'kn', name: 'Kannada', native: '\u0C95\u0CA8\u0CCD\u0CA8\u0CA1', flag: '\u{1F1EE}\u{1F1F3}' },
  { code: 'mr', name: 'Marathi', native: '\u092E\u0930\u093E\u0920\u0940', flag: '\u{1F1EE}\u{1F1F3}' },
];

export function Onboarding() {
  const [step, setStep] = useState<'name' | 'language'>('name');
  const [name, setName] = useState('');
  const [lang, setLang] = useState('en');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const { toast } = useToast();

  const handleNameNext = () => {
    if (name.trim().length < 2) {
      toast('Enter your name', 'error');
      return;
    }
    setStep('language');
  };

  const handleFinish = async () => {
    setLoading(true);
    try {
      const user = await updateMe({ name: name.trim(), language: lang });
      setUser(user);
      navigate('/', { replace: true });
    } catch {
      toast('Something went wrong', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="flex flex-col px-8 py-12"
      style={{
        minHeight: '100dvh',
        background: 'var(--bg)',
      }}
    >
      {/* Progress bar */}
      <div
        className="w-full h-1 rounded-full mb-8 overflow-hidden"
        style={{ background: 'var(--bg4)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: step === 'name' ? '50%' : '100%',
            background: 'var(--accent)',
          }}
        />
      </div>

      {step === 'name' ? (
        <div className="animate-fadeIn flex-1 flex flex-col">
          <h1
            className="text-2xl font-bold mb-2"
            style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
          >
            What's your name?
          </h1>
          <p className="text-sm mb-8" style={{ color: 'var(--tx2)' }}>
            This is how others will see you
          </p>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            autoFocus
            className="w-full font-sans outline-none transition-all duration-250 mb-6"
            style={{
              padding: '14px 18px',
              background: 'var(--card)',
              border: '1.5px solid var(--sep)',
              borderRadius: '14px',
              fontSize: '15px',
              color: 'var(--tx)',
              boxShadow: 'var(--shadow)',
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleNameNext()}
          />

          <div className="mt-auto">
            <Button onClick={handleNameNext} disabled={name.trim().length < 2}>
              Continue
            </Button>
          </div>
        </div>
      ) : (
        <div className="animate-slideIn flex-1 flex flex-col">
          <h1
            className="text-2xl font-bold mb-2"
            style={{ color: 'var(--tx)', letterSpacing: '-0.02em' }}
          >
            Your language
          </h1>
          <p className="text-sm mb-6" style={{ color: 'var(--tx2)' }}>
            Messages will be translated for you
          </p>

          <div className="flex flex-col gap-3 flex-1 overflow-auto pb-4">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                className="flex items-center gap-3.5 p-4 rounded-2xl cursor-pointer transition-all duration-200 text-left font-sans w-full pressable"
                style={{
                  background: lang === l.code ? 'rgba(0,122,255,.05)' : 'var(--card)',
                  boxShadow: lang === l.code ? '0 0 0 3px rgba(0,122,255,.1)' : 'var(--shadow)',
                  border: `1.5px solid ${lang === l.code ? 'var(--blue)' : 'transparent'}`,
                  color: 'var(--tx)',
                }}
              >
                <span className="text-2xl">{l.flag}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm" style={{ color: 'var(--tx)' }}>
                    {l.name}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--tx3)' }}>
                    {l.native}
                  </div>
                </div>
                {lang === l.code && (
                  <Check className="w-5 h-5 flex-shrink-0" style={{ color: 'var(--blue)' }} />
                )}
              </button>
            ))}
          </div>

          <div className="pt-4">
            <Button onClick={handleFinish} loading={loading}>
              Get Started
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
