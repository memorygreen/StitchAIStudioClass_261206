import { useState, type ReactNode } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../types.ts';

interface LayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
  mainClassName?: string;
}

export function Layout({ currentRoute, onNavigate, children, mainClassName = '' }: LayoutProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: AppRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const handleLogout = async () => {
    setMobileMenuOpen(false);
    await logout();
    onNavigate('home');
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Top Navigation Shell */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-[1120px] mx-auto px-page-margin h-[72px] flex items-center justify-between gap-gutter-lg">
          {/* Brand Zone */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-gutter-sm text-light-on-surface hover:opacity-85 transition-opacity duration-state-change cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm px-1 py-1"
          >
            <span className="material-symbols-outlined text-light-primary text-headline-md" aria-hidden="true">
              menu_book
            </span>
            <span className="font-headline text-title-lg text-light-on-surface">배움터</span>
          </button>

          {/* Desktop Navigation Links */}
          <nav aria-label="주요 메뉴" className="hidden md:flex items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => handleNav('chatbot')}
              aria-current={currentRoute === 'chatbot' ? 'page' : undefined}
              className={`font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm ${
                currentRoute === 'chatbot'
                  ? 'text-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              학습 상담 챗봇
            </button>
            <button
              type="button"
              onClick={() => handleNav('account')}
              aria-current={currentRoute === 'account' ? 'page' : undefined}
              className={`font-label text-label-lg transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-sm ${
                currentRoute === 'account'
                  ? 'text-light-primary'
                  : 'text-light-on-surface-variant hover:text-light-primary'
              }`}
            >
              회원 정보 관리
            </button>
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden md:flex items-center gap-gutter-sm shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('account')}
                  className="inline-flex items-center justify-center px-gutter-md py-gutter-sm min-h-[44px] font-label text-label-lg text-light-on-surface hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer max-w-[180px] truncate"
                >
                  {user.name}님
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('login')}
                  aria-current={currentRoute === 'login' ? 'page' : undefined}
                  className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                >
                  로그인
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('signup')}
                  aria-current={currentRoute === 'signup' ? 'page' : undefined}
                  className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
                >
                  회원가입
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileMenuOpen ? '메뉴 닫기' : '메뉴 열기'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant bg-light-surface px-page-margin py-gutter-md flex flex-col gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleNav('chatbot')}
              className={`text-left py-2.5 px-3 rounded-sm font-label text-label-lg cursor-pointer ${
                currentRoute === 'chatbot'
                  ? 'bg-light-surface-container text-light-primary'
                  : 'text-light-on-surface'
              }`}
            >
              학습 상담 챗봇
            </button>
            <button
              type="button"
              onClick={() => handleNav('account')}
              className={`text-left py-2.5 px-3 rounded-sm font-label text-label-lg cursor-pointer ${
                currentRoute === 'account'
                  ? 'bg-light-surface-container text-light-primary'
                  : 'text-light-on-surface'
              }`}
            >
              회원 정보 관리
            </button>
            <div className="pt-2 border-t border-light-outline-variant flex items-center gap-gutter-sm">
              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex-1 inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg cursor-pointer"
                >
                  로그아웃 ({user.name})
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className="flex-1 inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg cursor-pointer"
                  >
                    로그인
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav('signup')}
                    className="flex-1 inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
                  >
                    회원가입
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className={`flex-1 ${mainClassName}`}>{children}</main>

      {/* Consistent Footer */}
      <footer className="border-t border-light-outline-variant bg-light-surface">
        <div className="max-w-[1120px] mx-auto px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            © 2026 배움터 학습 상담 챗봇 웹 서비스
          </span>
          <div className="flex items-center gap-gutter-lg">
            {currentRoute !== 'home' && (
              <button
                type="button"
                onClick={() => handleNav('home')}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer whitespace-nowrap"
              >
                메인 페이지
              </button>
            )}
            {currentRoute !== 'chatbot' && (
              <button
                type="button"
                onClick={() => handleNav('chatbot')}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer whitespace-nowrap"
              >
                학습 상담 챗봇
              </button>
            )}
            {user ? (
              <button
                type="button"
                onClick={() => handleNav('account')}
                className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer whitespace-nowrap"
              >
                회원 정보 관리
              </button>
            ) : (
              <>
                {currentRoute !== 'login' && (
                  <button
                    type="button"
                    onClick={() => handleNav('login')}
                    className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer whitespace-nowrap"
                  >
                    로그인
                  </button>
                )}
                {currentRoute !== 'signup' && (
                  <button
                    type="button"
                    onClick={() => handleNav('signup')}
                    className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface cursor-pointer whitespace-nowrap"
                  >
                    회원가입
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
