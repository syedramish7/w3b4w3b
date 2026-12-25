'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Cloud,
  ExternalLink,
  Laptop,
  Loader2,
  Monitor,
  Power,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  Terminal,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';

interface PreviewPaneProps {
  files: Record<string, string>;
  dependencies: Record<string, string>;
  sandboxMode: 'browser' | 'cloud';
  sandboxId: string | null;
  cloudPreviewUrl: string | null;
  cloudStatus: 'idle' | 'booting' | 'running' | 'error';
  cloudError: string | null;
  e2bConfigured: boolean;
  onSwitchMode: (mode: 'browser' | 'cloud') => void;
  onStopCloudSandbox: () => void;
  onVerifyCloudBuild: () => void;
  onFixError: (errorMessage: string, stack: string) => void;
}

type Viewport = 'desktop' | 'tablet' | 'mobile';

interface ConsoleEntry {
  id: number;
  level: 'log' | 'warn' | 'error';
  message: string;
}

const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

export function PreviewPane({
  files,
  dependencies,
  sandboxMode,
  sandboxId,
  cloudPreviewUrl,
  cloudStatus,
  cloudError,
  e2bConfigured,
  onSwitchMode,
  onStopCloudSandbox,
  onVerifyCloudBuild,
  onFixError,
}: PreviewPaneProps) {
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const [showConsole, setShowConsole] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);
  const [bundleHtml, setBundleHtml] = useState<string | null>(null);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [bundling, setBundling] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [runtimeError, setRuntimeError] = useState<{
    message: string;
    stack: string;
    forFiles: Record<string, string>;
  } | null>(null);

  // Compile VFS locally with esbuild whenever files/dependencies change in browser mode
  useEffect(() => {
    if (sandboxMode !== 'browser') return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setBundling(true);
      try {
        const res = await fetch('/api/preview/bundle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ files, dependencies }),
        });
        const data = (await res.json()) as { ok?: boolean; html?: string; error?: string };
        if (cancelled) return;
        if (!data.ok || !data.html) {
          setBundleError(data.error || 'Failed to compile preview.');
        } else {
          setBundleError(null);
          setBundleHtml(data.html);
        }
      } catch (err) {
        if (!cancelled) {
          setBundleError(err instanceof Error ? err.message : 'Preview bundler error');
        }
      } finally {
        if (!cancelled) setBundling(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [files, dependencies, sandboxMode, iframeKey]);

  // Listen for runtime errors and console output from the preview iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;
      if (event.data.type === 'V0_PREVIEW_ERROR') {
        setRuntimeError({
          message: String(event.data.message || 'Unknown runtime error'),
          stack: String(event.data.stack || ''),
          forFiles: files,
        });
      } else if (event.data.type === 'V0_PREVIEW_CONSOLE') {
        const level =
          event.data.level === 'error' || event.data.level === 'warn' ? event.data.level : 'log';
        setConsoleLogs((prev) => [
          ...prev.slice(-99),
          {
            id: Date.now() + Math.random(),
            level,
            message: String(event.data.message || ''),
          },
        ]);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [files]);

  const activeRuntimeError =
    runtimeError && runtimeError.forFiles === files ? runtimeError : null;
  const activeError = bundleError
    ? { message: bundleError, stack: '' }
    : activeRuntimeError;

  return (
    <div className="flex flex-col h-full bg-black">
      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-3 py-1.5 border-b border-zinc-800/90 bg-zinc-950">
        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-0.5 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setViewport(item.id)}
                title={item.label}
                className={`p-1.5 rounded-md transition-colors ${
                  viewport === item.id
                    ? 'bg-zinc-800 text-white'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <item.icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 rounded-lg bg-zinc-900 p-0.5 border border-zinc-800 text-[11px]">
            <button
              type="button"
              onClick={() => onSwitchMode('browser')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                sandboxMode === 'browser'
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Laptop className="w-3 h-3" />
              Instant
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('cloud')}
              title={
                e2bConfigured
                  ? 'Run inside isolated E2B Firecracker MicroVM'
                  : 'Add E2B_API_KEY in .env to enable Cloud MicroVMs'
              }
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition-colors ${
                sandboxMode === 'cloud'
                  ? 'bg-white text-black'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Cloud className="w-3 h-3" />
              Cloud VM
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {sandboxMode === 'cloud' && sandboxId && (
            <>
              <button
                type="button"
                onClick={onVerifyCloudBuild}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
              >
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                Typecheck
              </button>
              {cloudPreviewUrl && (
                <a
                  href={cloudPreviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open Cloud VM URL in new tab"
                  className="p-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
                >
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <button
                type="button"
                onClick={onStopCloudSandbox}
                title="Stop Cloud VM"
                className="p-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-red-950/60 text-zinc-400 hover:text-red-300"
              >
                <Power className="w-3 h-3" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setIframeKey((k) => k + 1)}
            title="Refresh preview"
            className="p-1.5 rounded-md border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300"
          >
            <RefreshCw className={`w-3 h-3 ${bundling ? 'animate-spin' : ''}`} />
          </button>

          {sandboxMode === 'browser' && (
            <button
              type="button"
              onClick={() => setShowConsole((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                showConsole
                  ? 'border-zinc-600 bg-zinc-800 text-white'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Terminal className="w-3 h-3" />
              Console
              {consoleLogs.length > 0 && (
                <span className="rounded bg-zinc-800 px-1 text-[10px] text-zinc-300">
                  {consoleLogs.length}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {activeError && (
        <div className="flex items-center justify-between gap-3 px-3 py-2 bg-red-950/50 border-b border-red-500/40 text-xs text-red-200">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="truncate font-mono">{activeError.message}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onFixError(activeError.message, activeError.stack);
                setRuntimeError(null);
                setBundleError(null);
              }}
              className="inline-flex items-center gap-1 rounded-md bg-white hover:bg-zinc-200 text-black px-2.5 py-1 text-[11px] font-medium transition-colors"
            >
              <Wrench className="w-3 h-3" />
              Fix with AI
            </button>
            <button
              type="button"
              onClick={() => {
                setRuntimeError(null);
                setBundleError(null);
              }}
              className="p-1 text-red-300 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {sandboxMode === 'cloud' ? (
          <div className="flex-1 min-h-0 flex justify-center bg-black overflow-auto">
            {cloudStatus === 'booting' ? (
              <div className="flex flex-col items-center justify-center gap-3 text-center p-8">
                <Loader2 className="w-6 h-6 animate-spin text-white" />
                <div className="text-sm font-medium text-zinc-100">
                  Booting E2B Firecracker MicroVM...
                </div>
                <p className="text-xs text-zinc-500 max-w-sm">
                  Spinning up an isolated Linux container, syncing your project files, and starting
                  the Vite dev server.
                </p>
              </div>
            ) : cloudError ? (
              <div className="flex flex-col items-center justify-center gap-3 text-center p-8 max-w-md">
                <AlertTriangle className="w-6 h-6 text-amber-400" />
                <div className="text-sm font-medium text-zinc-100">Cloud VM Unavailable</div>
                <p className="text-xs text-zinc-400 leading-relaxed">{cloudError}</p>
                <button
                  type="button"
                  onClick={() => onSwitchMode('browser')}
                  className="rounded-lg bg-white text-black px-3.5 py-1.5 text-xs font-medium hover:bg-zinc-200"
                >
                  Switch back to Instant Preview
                </button>
              </div>
            ) : cloudPreviewUrl ? (
              <div
                style={{ width: VIEWPORT_WIDTH[viewport], height: '100%' }}
                className="transition-all duration-200 h-full border-x border-zinc-800/60 bg-white"
              >
                <iframe
                  key={iframeKey}
                  src={cloudPreviewUrl}
                  title="Cloud Sandbox Preview"
                  className="w-full h-full border-0"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                No active Cloud VM.
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex-1 min-h-0 flex justify-center bg-black overflow-auto">
              {!bundleHtml && bundling ? (
                <div className="flex flex-col items-center justify-center gap-2 text-xs text-zinc-400">
                  <Loader2 className="w-5 h-5 animate-spin text-white" />
                  <span>Compiling preview...</span>
                </div>
              ) : bundleHtml ? (
                <div
                  style={{ width: VIEWPORT_WIDTH[viewport], height: '100%' }}
                  className="transition-all duration-200 h-full border-x border-zinc-800/60 bg-zinc-950"
                >
                  <iframe
                    key={iframeKey}
                    srcDoc={bundleHtml}
                    title="Instant App Preview"
                    className="w-full h-full border-0"
                    sandbox="allow-scripts allow-forms allow-popups allow-modals"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                  Preview unavailable — click Refresh or check errors above.
                </div>
              )}
            </div>

            {showConsole && (
              <div className="h-40 border-t border-zinc-800 bg-zinc-950 flex flex-col">
                <div className="flex items-center justify-between px-3 py-1 border-b border-zinc-900 text-[11px] text-zinc-500">
                  <span>Preview Console</span>
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="inline-flex items-center gap-1 hover:text-zinc-200"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-[11px]">
                  {consoleLogs.length === 0 ? (
                    <div className="text-zinc-600 px-1">No console output yet.</div>
                  ) : (
                    consoleLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className={
                          entry.level === 'error'
                            ? 'text-red-400'
                            : entry.level === 'warn'
                              ? 'text-amber-300'
                              : 'text-zinc-300'
                        }
                      >
                        [{entry.level}] {entry.message}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
