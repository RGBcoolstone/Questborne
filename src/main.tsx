import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { migrateOldKeys } from './lib/storage';

class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Questborne screen failed to render:', error, info.componentStack);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="grid min-h-screen place-items-center bg-[#10183f] px-6 text-center text-white">
          <section className="max-w-sm">
            <p className="text-3xl text-[#e0b84a]">✦</p>
            <h1 className="mt-3 text-2xl font-bold">The academy needs a moment</h1>
            <p className="mt-2 text-sm leading-6 text-white/70">This screen did not load correctly. Your saved progress is kept on this device. Reload the academy to try again.</p>
            <button className="mt-5 rounded-xl border border-[#e0b84a]/70 bg-violet-700 px-5 py-3 font-bold text-white" onClick={() => window.location.reload()}>Reload Questborne</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

migrateOldKeys();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary><App /></AppErrorBoundary>
  </StrictMode>,
);
