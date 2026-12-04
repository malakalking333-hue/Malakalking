import type { ReactNode } from 'react';
import { Component } from 'react';
import { reportError } from '../lib/errors';

interface Props {
  children: ReactNode;
  label?: string;
}

interface State {
  error: Error | null;
}

/**
 * Catches errors while drawing a part of the page so one broken panel shows a
 * message and "try again" instead of a blank screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error): void {
    reportError(error.message, this.props.label ?? 'render');
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-lg font-extrabold">حصل خطأ غير متوقع</p>
        <p className="max-w-sm text-sm leading-relaxed text-muted">تم تسجيل الخطأ. جرّب تاني، ولو تكرر أعد تحميل الصفحة.</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => this.setState({ error: null })} className="bg-brand rounded-2xl px-5 py-2.5 text-sm font-extrabold text-white">
            إعادة المحاولة
          </button>
          <button type="button" onClick={() => window.location.reload()} className="rounded-2xl border border-white/10 bg-surface px-5 py-2.5 text-sm font-bold text-muted">
            إعادة تحميل الصفحة
          </button>
        </div>
      </div>
    );
  }
}
