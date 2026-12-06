import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../types.ts';

interface SignUpPageProps {
  onNavigate: (route: AppRoute) => void;
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.91 12c0-.8.14-1.57.38-2.29V6.61H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
      />
    </svg>
  );
}

export function SignUpPage({ onNavigate }: SignUpPageProps) {
  const { user, authReady, signup, loginWithGoogle } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = submitting || googleLoading;

  useEffect(() => {
    if (authReady && user && !busy) {
      onNavigate('chatbot');
    }
  }, [authReady, user, busy, onNavigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (!email.trim()) {
      setError('이메일을 입력해 주세요.');
      return;
    }
    if (password.length < 6) {
      setError('비밀번호는 6자 이상으로 입력해 주세요.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setSubmitting(true);
    try {
      await signup(name.trim(), email.trim(), password, passwordConfirm);
      onNavigate('chatbot');
    } catch (err) {
      setError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      onNavigate('chatbot');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google 회원가입에 실패했습니다.');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center px-page-margin py-section">
      <section
        aria-labelledby="signup-heading"
        className="w-full max-w-md flex flex-col gap-gutter-lg p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant"
      >
        <header className="flex flex-col gap-gutter-xs">
          <h1 id="signup-heading" className="font-headline text-headline-lg text-light-on-surface">
            회원가입
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            배움터 학습 상담 서비스 계정을 새로 만듭니다.
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-sm bg-light-error-container text-light-on-error-container font-body text-body-md"
          >
            <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
              error
            </span>
            <span>{error}</span>
          </div>
        )}

        {/* Google Sign-Up */}
        <button
          type="button"
          onClick={handleGoogleSignUp}
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          <GoogleIcon />
          <span>{googleLoading ? 'Google 계정 연결 중...' : 'Google 계정으로 회원가입'}</span>
        </button>

        {/* Divider */}
        <div className="flex items-center gap-gutter-md" aria-hidden="true">
          <span className="flex-1 h-px bg-light-outline-variant" />
          <span className="font-label text-label-sm text-light-on-surface-variant">또는 이메일로 가입</span>
          <span className="flex-1 h-px bg-light-outline-variant" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          {/* Name Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-light-on-surface">이름</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="이름을 입력해 주세요"
              autoComplete="name"
              maxLength={50}
              disabled={busy}
              required
              className="w-full px-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change disabled:opacity-60"
            />
          </label>

          {/* Email Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-light-on-surface">이메일</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="material-symbols-outlined absolute left-gutter-md text-light-on-surface-variant text-title-lg pointer-events-none"
              >
                mail
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                inputMode="email"
                autoComplete="email"
                maxLength={120}
                disabled={busy}
                required
                className="w-full pl-11 pr-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change disabled:opacity-60"
              />
            </div>
          </label>

          {/* Password Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-light-on-surface">비밀번호</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력해 주세요 (6자 이상)"
              autoComplete="new-password"
              disabled={busy}
              required
              className="w-full px-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change disabled:opacity-60"
            />
          </label>

          {/* Password Confirm Field */}
          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-light-on-surface">비밀번호 확인</span>
            <input
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              placeholder="비밀번호를 한 번 더 입력해 주세요"
              autoComplete="new-password"
              disabled={busy}
              required
              className="w-full px-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change disabled:opacity-60"
            />
          </label>

          {/* Registration Submission Button */}
          <div className="pt-gutter-sm">
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <span>{submitting ? '가입 처리 중...' : '회원가입'}</span>
            </button>
          </div>
        </form>

        <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-center gap-gutter-sm">
          <span className="font-body text-body-md text-light-on-surface-variant">
            이미 계정이 있으신가요?
          </span>
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="font-label text-label-lg text-light-primary hover:underline whitespace-nowrap cursor-pointer"
          >
            로그인
          </button>
        </footer>
      </section>
    </div>
  );
}
