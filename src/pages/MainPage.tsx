import { useState } from 'react';
import type { AppRoute } from '../types.ts';

interface MainPageProps {
  onNavigate: (route: AppRoute) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_learning_consultation_1796563239188.jpg';

export function MainPage({ onNavigate }: MainPageProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="max-w-[1120px] w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
      {/* Reversed Split Hero (Image Left, Text Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <div className="lg:col-span-6">
          <div className="rounded-lg overflow-hidden border border-light-outline-variant bg-light-surface-container-low h-[380px]">
            {!imageError ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="따뜻한 책상 위 펼쳐진 노트와 학습 공간을 표현한 일러스트"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-gutter-sm p-gutter-xl bg-gradient-to-br from-light-surface-container-low via-light-surface-container to-light-surface-variant text-center">
                <span className="material-symbols-outlined text-light-primary text-[48px]" aria-hidden="true">
                  auto_stories
                </span>
                <p className="font-title text-title-md text-light-on-surface">
                  배움터 학습 상담 공간
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  차분하게 학습 목표와 고민을 정리하는 나만의 상담 노트
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
          <h1 className="hero-display-title text-display-lg-mobile sm:text-display-lg text-light-on-surface text-balance">
            배움터 학습 상담 챗봇
          </h1>

          <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
            학습 과정에서 생기는 고민이나 궁금한 점을 챗봇과 대화하며 차분히 정리해 보세요. 간단한 로그인과 회원가입 후 바로 이용할 수 있습니다.
          </p>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
            <button
              type="button"
              onClick={() => onNavigate('chatbot')}
              className="uiverse-cta-btn font-label text-label-lg whitespace-nowrap"
            >
              <svg viewBox="0 0 24 24" className="uiverse-cta-arr-2" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
              </svg>
              <span className="uiverse-cta-text">학습 상담 시작하기</span>
              <span className="uiverse-cta-circle" aria-hidden="true" />
              <svg viewBox="0 0 24 24" className="uiverse-cta-arr-1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Service Navigation Section: Full-Width Card Banner */}
      <section
        aria-label="서비스 바로가기"
        className="flex flex-col gap-gutter-md p-gutter-xl rounded-md bg-light-surface-container-low border border-light-outline-variant"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-lg">
          <div className="lg:col-span-5 flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              서비스 이용하기
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              원하는 메뉴를 선택해 해당 페이지로 바로 이동하세요.
            </p>
          </div>

          <div className="lg:col-span-7">
            <button
              type="button"
              onClick={() => onNavigate('chatbot')}
              className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md p-gutter-lg rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <div className="flex items-center gap-gutter-md">
                <div className="w-11 h-11 rounded-full bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    forum
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-title text-title-lg text-light-on-surface">
                    학습 상담 챗봇
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                    챗봇 입력 화면으로 이동해 학습 상담 메시지를 작성하고 전송합니다.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-gutter-xs text-light-primary shrink-0 self-end sm:self-center">
                <span className="font-label text-label-lg whitespace-nowrap">상담 화면 열기</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
