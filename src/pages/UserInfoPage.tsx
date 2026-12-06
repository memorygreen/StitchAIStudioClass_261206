import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../types.ts';

interface UserInfoPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function UserInfoPage({ onNavigate }: UserInfoPageProps) {
  const {
    user,
    authReady,
    updateProfile,
    deleteAccount,
    resendVerificationEmail,
    refreshVerificationStatus,
  } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaveMessage(null);

    if (!name.trim()) {
      setError('이름을 입력해 주세요.');
      return;
    }
    if (!email.trim()) {
      setError('이메일을 입력해 주세요.');
      return;
    }

    setSaving(true);
    try {
      await updateProfile(name.trim(), email.trim());
      setSaveMessage('회원 정보가 저장되었습니다.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '정보 저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setError(null);
    setVerifyNotice(null);
    setVerifying(true);
    try {
      await resendVerificationEmail();
      setVerifyNotice('인증 메일을 다시 보냈습니다. 메일함을 확인해 주세요.');
    } catch (err) {
      setError(err instanceof Error ? err.message : '인증 메일 발송에 실패했습니다.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCheckVerification = async () => {
    setError(null);
    setVerifyNotice(null);
    setVerifying(true);
    try {
      const verified = await refreshVerificationStatus();
      if (verified) {
        setSaveMessage('이메일 인증이 완료되어 Firestore 클라우드 동기화가 활성화되었습니다.');
      } else {
        setVerifyNotice('아직 이메일 인증이 완료되지 않았습니다. 받은 메일의 링크를 클릭해 주세요.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '인증 상태 확인에 실패했습니다.');
    } finally {
      setVerifying(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteAccount();
      setConfirmDeleteOpen(false);
      onNavigate('home');
    } catch (err) {
      setError(err instanceof Error ? err.message : '회원 탈퇴에 실패했습니다.');
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-[680px] w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          계정 정보를 불러오는 중입니다...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[680px] w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            회원 정보 관리
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            등록된 계정 정보를 확인하고 관리할 수 있습니다.
          </p>
        </div>

        <article className="flex flex-col gap-gutter-lg p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-lg text-light-on-surface">로그인이 필요합니다</h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              회원 정보를 조회하거나 수정하려면 먼저 로그인해 주세요. 이메일 또는 Google 계정으로 간편하게 시작할 수 있습니다.
            </p>
          </header>

          <footer className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap"
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => onNavigate('signup')}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-light-surface-container-low cursor-pointer whitespace-nowrap"
            >
              회원가입
            </button>
          </footer>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-[680px] w-full mx-auto px-page-margin py-section flex flex-col gap-gutter-xl">
      <div className="flex flex-col gap-gutter-xs">
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          회원 정보 관리
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
          등록된 계정 정보를 확인하고 관리할 수 있습니다.
        </p>
        <div className="flex flex-wrap items-center gap-gutter-sm font-label text-label-sm text-light-on-surface-variant pt-gutter-xs">
          <span>{user.provider === 'google.com' ? 'Google 계정 로그인' : '이메일 계정 로그인'}</span>
          <span aria-hidden="true">·</span>
          <span>{user.emailVerified ? '이메일 인증 완료' : '이메일 인증 대기 중'}</span>
        </div>
      </div>

      {/* Optional Email Verification Notice */}
      {!user.emailVerified && (
        <article className="flex flex-col gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-low border border-light-outline-variant">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-title text-title-md text-light-on-surface">이메일 인증 안내</h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              계정과 상담 기록은 이미 Firestore에 저장되고 있습니다. 계정 보안을 강화하려면 받은 인증 메일의 링크를 클릭해 이메일 인증을 완료해 주세요.
            </p>
          </header>
          {verifyNotice && (
            <p className="font-body text-body-md text-light-secondary">{verifyNotice}</p>
          )}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleCheckVerification}
              disabled={verifying}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              인증 완료 확인
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={verifying}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              인증 메일 다시 보내기
            </button>
          </div>
        </article>
      )}

      {/* User Info Card */}
      <article className="flex flex-col gap-gutter-lg p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-lg text-light-on-surface">기본 회원 정보</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            현재 계정에 저장된 이름과 이메일 정보입니다.
          </p>
        </header>

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-md" noValidate>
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

          {saveMessage && (
            <div
              role="status"
              className="flex items-start gap-gutter-sm px-gutter-md py-gutter-sm rounded-sm bg-light-secondary-container text-light-on-secondary-container font-body text-body-md"
            >
              <span className="material-symbols-outlined text-title-md shrink-0 mt-0.5" aria-hidden="true">
                check_circle
              </span>
              <span>{saveMessage}</span>
            </div>
          )}

          <label className="flex flex-col gap-gutter-xs w-full">
            <span className="font-label text-label-lg text-light-on-surface">이름</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              className="w-full px-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change"
            />
          </label>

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
                inputMode="email"
                maxLength={120}
                className="w-full pl-11 pr-gutter-md py-gutter-sm min-h-[44px] rounded-input bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary transition-colors duration-state-change"
              />
            </div>
          </label>

          <footer className="pt-gutter-sm flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <span>{saving ? '저장 중...' : '정보 저장'}</span>
            </button>
          </footer>
        </form>
      </article>

      {/* Account Deletion Section (Isolated at Bottom) */}
      <article className="flex flex-col gap-gutter-md p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
        <header className="flex flex-col gap-gutter-xs">
          <h2 className="font-title text-title-lg text-light-on-surface">계정 삭제</h2>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            회원 탈퇴를 진행하면 계정 정보가 영구적으로 삭제되며 복구할 수 없습니다.
          </p>
        </header>

        <footer className="pt-gutter-xs flex items-center justify-end">
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-error text-light-on-error font-label text-label-lg transition-colors duration-state-change ease-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error focus-visible:ring-offset-2 whitespace-nowrap cursor-pointer"
          >
            <span>회원 탈퇴</span>
          </button>
        </footer>
      </article>

      {/* In-Page Confirmation Dialog */}
      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-page-margin"
        >
          <div className="w-full max-w-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
            <header className="flex flex-col gap-gutter-xs">
              <h3 id="delete-dialog-title" className="font-title text-title-lg text-light-on-surface">
                정말 탈퇴하시겠습니까?
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Firebase 계정과 저장된 학습 상담 대화 기록이 영구적으로 삭제되며 다시 복구할 수 없습니다.
              </p>
            </header>

            <div className="flex items-center justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                disabled={deleting}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer whitespace-nowrap"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-error text-light-on-error font-label text-label-lg hover:opacity-90 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {deleting ? '삭제 중...' : '회원 탈퇴 확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
