export const STARTER_DEPENDENCIES: Record<string, string> = {
  react: '^18.3.1',
  'react-dom': '^18.3.1',
  'lucide-react': '^0.468.0',
  clsx: '^2.1.1',
  'tailwind-merge': '^2.5.4',
  recharts: '^2.13.3',
};

export const STARTER_FILES: Record<string, string> = {
  '/index.tsx': `import React, { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBridge } from './ErrorBridge';
import App from './App';
import './styles.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBridge>
        <App />
      </ErrorBridge>
    </StrictMode>
  );
}
`,
  '/ErrorBridge.tsx': `import React, { Component, ErrorInfo, ReactNode, useEffect } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

function sendErrorToStudio(message: string, stack?: string) {
  try {
    window.parent.postMessage(
      {
        type: 'V0_PREVIEW_ERROR',
        message,
        stack: stack ?? '',
      },
      '*'
    );
  } catch {
    // ignore cross-origin postMessage errors
  }
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Render error' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    sendErrorToStudio(error.message, info.componentStack || error.stack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-950 text-zinc-100 p-6">
          <div className="max-w-lg w-full rounded-xl border border-red-500/40 bg-red-950/30 p-5 space-y-2">
            <h2 className="text-sm font-semibold text-red-300">Runtime Error</h2>
            <p className="text-xs font-mono text-red-200 break-words">{this.state.message}</p>
            <p className="text-xs text-zinc-400">
              Use the &ldquo;Fix with AI&rdquo; button in the studio toolbar to repair this automatically.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ErrorBridge({ children }: Props) {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      sendErrorToStudio(event.message, event.error?.stack);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      sendErrorToStudio(String(event.reason));
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return <ErrorBoundary>{children}</ErrorBoundary>;
}
`,
  '/styles.css': `@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
  -webkit-font-smoothing: antialiased;
}
`,
  '/App.tsx': `import React from 'react';
import { Sparkles, Layers, Zap, Code2 } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-100 flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-2xl border border-zinc-800 bg-zinc-900/70 backdrop-blur p-8 shadow-2xl space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <Sparkles className="w-3.5 h-3.5" />
          Powered by Google Gemini
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Ready to build your UI
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Describe any web app, dashboard, landing page, or interactive component in the chat on
            the left. Your live React + Tailwind app will render right here.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {[
            { icon: Zap, title: 'Live Preview', desc: 'Instant in-browser bundling' },
            { icon: Code2, title: 'Editable Code', desc: 'Inspect & tweak every file' },
            { icon: Layers, title: 'Versioned', desc: 'Roll back any iteration' },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-1.5"
            >
              <item.icon className="w-4 h-4 text-indigo-400" />
              <div className="text-xs font-semibold text-zinc-100">{item.title}</div>
              <div className="text-[11px] text-zinc-400">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
`,
};
