import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '예기치 않은 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-light-surface px-page-margin py-section">
          <section className="w-full max-w-md flex flex-col gap-gutter-lg p-gutter-xl rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
            <header className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-headline-md text-light-on-surface">
                일시적인 오류가 발생했습니다
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                서비스 화면을 불러오는 중 문제가 발생했습니다. 아래 버튼을 눌러 다시 시도해 주세요.
              </p>
            </header>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center px-gutter-lg py-gutter-sm min-h-[44px] rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer"
              >
                다시 시도
              </button>
            </div>
          </section>
        </div>
      );
    }

    return this.props.children;
  }
}
