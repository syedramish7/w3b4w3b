'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, isToolUIPart } from 'ai';
import {
  Code2,
  Eye,
  History,
  MessageSquare,
  Pencil,
  Plus,
  Rocket,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { STARTER_DEPENDENCIES, STARTER_FILES } from '@/lib/template/starter-files';
import { HeroLanding } from '@/components/studio/HeroLanding';
import { ChatPanel } from '@/components/studio/ChatPanel';
import { PreviewPane } from '@/components/studio/PreviewPane';
import { CodeWorkspace } from '@/components/studio/CodeWorkspace';
import { DeployModal } from '@/components/studio/DeployModal';

interface VersionSnapshot {
  id: number;
  label: string;
  files: Record<string, string>;
  dependencies: Record<string, string>;
  createdAt: string;
}

const STORAGE_KEY = 'w3b4w3b-versions-v1';
const BRAND_STORAGE_KEY = 'w3b4w3b-brand-name-v2';

const INITIAL_VERSION: VersionSnapshot = {
  id: 1,
  label: 'v1',
  files: STARTER_FILES,
  dependencies: STARTER_DEPENDENCIES,
  createdAt: '',
};

export function StudioApp() {
  const [brandName, setBrandName] = useState<string>(BRAND.name);
  const [editingBrand, setEditingBrand] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  const [files, setFiles] = useState<Record<string, string>>(STARTER_FILES);
  const [dependencies, setDependencies] = useState<Record<string, string>>(STARTER_DEPENDENCIES);
  const [versions, setVersions] = useState<VersionSnapshot[]>([INITIAL_VERSION]);
  const [activeVersionId, setActiveVersionId] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const [mobilePane, setMobilePane] = useState<'chat' | 'preview' | 'code'>('chat');
  const [activeFile, setActiveFile] = useState<string>('/App.tsx');
  const [model, setModel] = useState<string>('gemini-3.5-flash-lite');
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // Cloud Sandbox & Deploy state
  const [sandboxMode, setSandboxMode] = useState<'browser' | 'cloud'>('browser');
  const [sandboxId, setSandboxId] = useState<string | null>(null);
  const [cloudPreviewUrl, setCloudPreviewUrl] = useState<string | null>(null);
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'booting' | 'running' | 'error'>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [envStatus, setEnvStatus] = useState({
    e2bConfigured: false,
    vercelConfigured: false,
    githubConfigured: false,
  });
  const [deployOpen, setDeployOpen] = useState(false);

  const appliedToolCallsRef = useRef<Set<string>>(new Set());
  const prevStatusRef = useRef<string>('ready');
  const filesRef = useRef(files);
  const depsRef = useRef(dependencies);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/sandbox')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setEnvStatus(data);
      })
      .catch(() => {});

    queueMicrotask(() => {
      if (cancelled) return;
      try {
        const savedBrand = localStorage.getItem(BRAND_STORAGE_KEY);
        if (savedBrand) setBrandName(savedBrand);

        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as VersionSnapshot[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const latest = parsed[parsed.length - 1];
          setVersions(parsed);
          setActiveVersionId(latest.id);
          setFiles(latest.files);
          setDependencies(latest.dependencies);
        }
      } catch {
        // ignore storage issues
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    filesRef.current = files;
    depsRef.current = dependencies;
  }, [files, dependencies]);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
      }),
    []
  );

  const { messages, sendMessage, status, stop, error, setMessages } = useChat({
    transport,
  });

  // Apply completed AI tool mutations to live VFS
  useEffect(() => {
    let filesChanged = false;
    let depsChanged = false;
    const nextFiles = { ...filesRef.current };
    const nextDeps = { ...depsRef.current };
    let lastTouchedFile: string | null = null;

    for (const message of messages) {
      for (const part of message.parts) {
        if (!isToolUIPart(part) || part.state !== 'output-available') continue;
        if (appliedToolCallsRef.current.has(part.toolCallId)) continue;

        appliedToolCallsRef.current.add(part.toolCallId);
        const output = part.output as Record<string, unknown> | undefined;
        if (!output || output.ok !== true) continue;

        if (output.action === 'writeBatch' && Array.isArray(output.files)) {
          for (const item of output.files as Array<{ path?: unknown; content?: unknown }>) {
            if (typeof item.path === 'string' && typeof item.content === 'string') {
              nextFiles[item.path] = item.content;
              lastTouchedFile = item.path;
              filesChanged = true;
            }
          }
        } else if (
          output.action === 'write' &&
          typeof output.path === 'string' &&
          typeof output.content === 'string'
        ) {
          nextFiles[output.path] = output.content;
          lastTouchedFile = output.path;
          filesChanged = true;
        } else if (output.action === 'delete' && typeof output.path === 'string') {
          delete nextFiles[output.path];
          filesChanged = true;
        } else if (
          output.action === 'install' &&
          typeof output.name === 'string' &&
          typeof output.version === 'string'
        ) {
          nextDeps[output.name] = output.version;
          depsChanged = true;
        }
      }
    }

    if (filesChanged) {
      filesRef.current = nextFiles;
      setFiles(nextFiles);
      if (lastTouchedFile) setActiveFile(lastTouchedFile);
    }
    if (depsChanged) {
      depsRef.current = nextDeps;
      setDependencies(nextDeps);
    }
  }, [messages]);

  // Save immutable version snapshot when an AI turn completes
  useEffect(() => {
    const wasActive =
      prevStatusRef.current === 'streaming' || prevStatusRef.current === 'submitted';
    prevStatusRef.current = status;

    if (wasActive && status === 'ready') {
      setVersions((prev) => {
        const nextId = (prev[prev.length - 1]?.id ?? 0) + 1;
        const snapshot: VersionSnapshot = {
          id: nextId,
          label: `v${nextId}`,
          files: { ...filesRef.current },
          dependencies: { ...depsRef.current },
          createdAt: new Date().toISOString(),
        };
        const updated = [...prev, snapshot];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {
          // ignore quota errors
        }
        setActiveVersionId(nextId);
        return updated;
      });
    }
  }, [status]);

  const handleSend = (text: string) => {
    setWorkspaceOpen(true);
    sendMessage(
      { text },
      {
        body: {
          files: filesRef.current,
          dependencies: depsRef.current,
          model,
          sandboxId: sandboxMode === 'cloud' ? sandboxId : null,
        },
      }
    );
  };

  const handleFixError = (errorMessage: string, stack: string) => {
    handleSend(
      `The live preview threw a runtime error. Please inspect the relevant files and fix it:\n\nError: ${errorMessage}\n${stack ? `Stack:\n${stack}` : ''}`
    );
  };

  const handleSwitchMode = async (mode: 'browser' | 'cloud') => {
    setSandboxMode(mode);
    if (mode === 'browser' || sandboxId) return;

    setCloudStatus('booting');
    setCloudError(null);
    try {
      const res = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          files: filesRef.current,
          dependencies: depsRef.current,
        }),
      });
      const data = (await res.json()) as {
        sandboxId?: string;
        previewUrl?: string;
        error?: string;
      };
      if (!res.ok || data.error || !data.sandboxId) {
        throw new Error(data.error || 'Failed to boot Cloud VM');
      }
      setSandboxId(data.sandboxId);
      setCloudPreviewUrl(data.previewUrl || null);
      setCloudStatus('running');
    } catch (err) {
      setCloudStatus('error');
      setCloudError(err instanceof Error ? err.message : 'Failed to boot Cloud VM');
    }
  };

  const handleStopCloudSandbox = async () => {
    const id = sandboxId;
    setSandboxId(null);
    setCloudPreviewUrl(null);
    setCloudStatus('idle');
    setSandboxMode('browser');
    if (id) {
      await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'kill', sandboxId: id }),
      }).catch(() => {});
    }
  };

  const handleVerifyCloudBuild = async () => {
    if (!sandboxId) return;
    const res = await fetch('/api/sandbox', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', sandboxId }),
    });
    const data = (await res.json()) as { ok?: boolean; output?: string; error?: string };
    if (!data.ok) {
      handleSend(
        `TypeScript check failed in the Cloud Sandbox. Please fix these errors:\n\n${data.output || data.error}`
      );
    }
  };

  const handleSelectVersion = (id: number) => {
    const found = versions.find((v) => v.id === id);
    if (!found) return;
    setActiveVersionId(found.id);
    setFiles(found.files);
    setDependencies(found.dependencies);
    if (sandboxMode === 'cloud' && sandboxId) {
      fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sync',
          sandboxId,
          files: found.files,
          dependencies: found.dependencies,
        }),
      }).catch(() => {});
    }
  };

  const handleNewChat = () => {
    appliedToolCallsRef.current.clear();
    setMessages([]);
    setFiles(STARTER_FILES);
    setDependencies(STARTER_DEPENDENCIES);
    setVersions([INITIAL_VERSION]);
    setActiveVersionId(1);
    setActiveFile('/App.tsx');
    setWorkspaceOpen(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const saveBrandName = (next: string) => {
    const clean = next.trim() || BRAND.name;
    setBrandName(clean);
    setEditingBrand(false);
    try {
      localStorage.setItem(BRAND_STORAGE_KEY, clean);
    } catch {
      // ignore
    }
  };

  const brandMark =
    brandName === BRAND.name ? BRAND.shortMark : brandName.slice(0, 2).toLowerCase();

  if (!workspaceOpen) {
    return (
      <HeroLanding
        brandName={brandName}
        model={model}
        onChangeModel={setModel}
        onRenameBrand={saveBrandName}
        onSubmitPrompt={handleSend}
        onOpenWorkspace={() => setWorkspaceOpen(true)}
      />
    );
  }

  return (
    <div className="h-dvh w-full flex flex-col bg-black text-zinc-100 overflow-hidden">
      {/* Top Navbar (Responsive across Mobile, Tablet, Desktop) */}
      <header className="min-h-12 shrink-0 flex items-center justify-between gap-2 px-2.5 sm:px-4 py-1.5 border-b border-zinc-800/90 bg-black">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setWorkspaceOpen(false)}
              title="Back to Web 4 Web home"
              className="w-7 h-7 sm:w-6 sm:h-6 rounded-md bg-white hover:bg-zinc-200 text-black font-bold text-xs flex items-center justify-center tracking-tighter transition-colors shrink-0"
            >
              {brandMark}
            </button>

            {editingBrand ? (
              <input
                autoFocus
                defaultValue={brandName}
                onBlur={(e) => saveBrandName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveBrandName(e.currentTarget.value);
                  if (e.key === 'Escape') setEditingBrand(false);
                }}
                className="w-28 sm:w-36 rounded border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-xs font-semibold text-white focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingBrand(true)}
                title="Click to rename your app"
                className="group inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold tracking-tight text-white hover:text-zinc-300 truncate max-w-[110px] sm:max-w-none"
              >
                <span className="truncate">{brandName}</span>
                <Pencil className="hidden sm:inline w-3 h-3 text-zinc-600 group-hover:text-zinc-400 shrink-0" />
              </button>
            )}
          </div>

          <span className="hidden md:inline text-zinc-700">/</span>

          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label="Gemini model"
            className="hidden sm:block max-w-[155px] md:max-w-none rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-zinc-600"
          >
            <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Free Best)</option>
            <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
            <option value="gemini-3-flash-preview">gemini-3-flash-preview</option>
            <option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option>
            <option value="gemini-3.5-flash">gemini-3.5-flash (20/day free)</option>
          </select>
        </div>

        {/* Desktop Preview | Code Switcher */}
        {workspaceOpen && (
          <div className="hidden lg:flex items-center gap-0.5 rounded-lg bg-zinc-950 p-0.5 border border-zinc-800">
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'preview'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'code'
                  ? 'bg-zinc-800 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Code
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {workspaceOpen && (
            <>
              <div className="flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 px-1.5 sm:px-2 py-1">
                <History className="hidden sm:inline w-3.5 h-3.5 text-zinc-500" />
                <select
                  value={activeVersionId}
                  onChange={(e) => handleSelectVersion(Number(e.target.value))}
                  aria-label="Version history"
                  className="bg-transparent text-xs font-mono text-zinc-200 focus:outline-none"
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id} className="bg-zinc-950">
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleNewChat}
                title="New project"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-2 sm:px-2.5 py-1.5 text-xs text-zinc-300 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>

              <button
                type="button"
                onClick={() => setDeployOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-white hover:bg-zinc-200 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-black transition-colors"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Deploy</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Mobile & Tablet Pane Switcher Bar (Chat | Preview | Code) */}
      <div className="lg:hidden shrink-0 grid grid-cols-3 gap-1 px-2.5 py-1.5 border-b border-zinc-800/90 bg-zinc-950">
        {(
          [
            { id: 'chat', label: 'Chat', icon: MessageSquare },
            { id: 'preview', label: 'Preview', icon: Eye },
            { id: 'code', label: 'Code', icon: Code2 },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setMobilePane(tab.id);
              if (tab.id === 'preview' || tab.id === 'code') {
                setActiveTab(tab.id);
              }
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium transition-colors ${
              mobilePane === tab.id
                ? 'bg-white text-black'
                : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900/60'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Responsive Split-Pane Studio Workspace (Tabs on mobile/tablet, Split on Desktop) */}
      <main className="flex-1 min-h-0 flex">
        <section
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[400px] xl:w-[420px] shrink-0 h-full`}
        >
          <ChatPanel
            messages={messages}
            status={status}
            error={error}
            onSend={handleSend}
            onStop={stop}
          />
        </section>

        <section
          className={`${
            mobilePane !== 'chat' ? 'flex' : 'hidden'
          } lg:flex flex-col flex-1 min-w-0 h-full`}
        >
          {!mounted ? (
            <div className="h-full flex items-center justify-center bg-black text-xs text-zinc-500">
              Loading workspace...
            </div>
          ) : (mobilePane === 'code' || activeTab === 'code') && mobilePane !== 'preview' ? (
            <CodeWorkspace
              files={files}
              activeFile={activeFile}
              onSelectFile={setActiveFile}
              onChangeFile={(path, content) => {
                setFiles((prev) => ({ ...prev, [path]: content }));
              }}
            />
          ) : (
            <PreviewPane
              files={files}
              dependencies={dependencies}
              sandboxMode={sandboxMode}
              sandboxId={sandboxId}
              cloudPreviewUrl={cloudPreviewUrl}
              cloudStatus={cloudStatus}
              cloudError={cloudError}
              e2bConfigured={envStatus.e2bConfigured}
              onSwitchMode={handleSwitchMode}
              onStopCloudSandbox={handleStopCloudSandbox}
              onVerifyCloudBuild={handleVerifyCloudBuild}
              onFixError={handleFixError}
            />
          )}
        </section>
      </main>

      <DeployModal
        open={deployOpen}
        onClose={() => setDeployOpen(false)}
        files={files}
        dependencies={dependencies}
        vercelConfigured={envStatus.vercelConfigured}
        githubConfigured={envStatus.githubConfigured}
      />
    </div>
  );
}
