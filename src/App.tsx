/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Layout } from './components/Layout.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ChatbotPage } from './pages/ChatbotPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MainPage } from './pages/MainPage.tsx';
import { SignUpPage } from './pages/SignUpPage.tsx';
import { UserInfoPage } from './pages/UserInfoPage.tsx';
import type { AppRoute } from './types.ts';

function pathToRoute(pathname: string): AppRoute {
  switch (pathname) {
    case '/chatbot':
      return 'chatbot';
    case '/login':
      return 'login';
    case '/signup':
      return 'signup';
    case '/account':
      return 'account';
    default:
      return 'home';
  }
}

function routeToPath(route: AppRoute): string {
  switch (route) {
    case 'chatbot':
      return '/chatbot';
    case 'login':
      return '/login';
    case 'signup':
      return '/signup';
    case 'account':
      return '/account';
    default:
      return '/';
  }
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: '배움터 — 학습 상담 챗봇 웹 서비스',
  chatbot: '챗봇 상담 페이지 — 배움터',
  login: '로그인 페이지 — 배움터',
  signup: '회원가입 페이지 — 배움터',
  account: '회원 정보 관리 페이지 — 배움터',
};

function AppRouter() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? pathToRoute(window.location.pathname) : 'home',
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const nextPath = routeToPath(nextRoute);
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({ route: nextRoute }, '', nextPath);
    }
    if (typeof document !== 'undefined') {
      document.title = ROUTE_TITLES[nextRoute];
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      setRoute(pathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isAuthCentered = route === 'login' || route === 'signup';

  return (
    <Layout
      currentRoute={route}
      onNavigate={navigate}
      mainClassName={isAuthCentered ? 'flex flex-col' : ''}
    >
      {route === 'home' && <MainPage onNavigate={navigate} />}
      {route === 'chatbot' && <ChatbotPage />}
      {route === 'login' && <LoginPage onNavigate={navigate} />}
      {route === 'signup' && <SignUpPage onNavigate={navigate} />}
      {route === 'account' && <UserInfoPage onNavigate={navigate} />}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
