'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  GitBranch,
  Loader2,
  Rocket,
  X,
} from 'lucide-react';
import { downloadProjectZip } from '@/lib/export-zip';

interface DeployModalProps {
  open: boolean;
  onClose: () => void;
  files: Record<string, string>;
  dependencies: Record<string, string>;
  vercelConfigured: boolean;
  githubConfigured: boolean;
}

export function DeployModal({
  open,
  onClose,
  files,
  dependencies,
  vercelConfigured,
  githubConfigured,
}: DeployModalProps) {
  const [tab, setTab] = useState<'vercel' | 'github' | 'zip'>('vercel');
  const [projectName, setProjectName] = useState('w3b4w3b-app');
  const [token, setToken] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  if (!open) return null;

  const handleVercelDeploy = async () => {
    setLoading(true);
    setError(null);
    setResultUrl(null);
    try {
      const res = await fetch('/api/deploy/vercel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectName,
          files,
          dependencies,
          token: token || undefined,
        }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Deployment failed');
      }
      setResultUrl(data.url || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Deployment failed');
    } finally {
      setLoading(false);
    }
  };

  const handleGithubPush = async () => {
    setLoading(true);
    setError(null);
    setResultUrl(null);
    try {
      const res = await fetch('/api/deploy/github', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          repoName: projectName,
          isPrivate,
          files,
          dependencies,
          token: token || undefined,
        }),
      });
      const data = (await res.json()) as { repoUrl?: string; error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || 'GitHub push failed');
      }
      setResultUrl(data.repoUrl || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub push failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Rocket className="w-4 h-4" />
            Ship Project
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-900 p-1 border border-zinc-800">
            {(
              [
                { id: 'vercel', label: 'Vercel', icon: Rocket },
                { id: 'github', label: 'GitHub', icon: GitBranch },
                { id: 'zip', label: 'ZIP', icon: Download },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setError(null);
                  setResultUrl(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
                  tab === item.id
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <item.icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-400">
              {tab === 'github' ? 'Repository Name' : 'Project Name'}
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
              placeholder="w3b4w3b-app"
            />
          </div>

          {tab === 'vercel' && (
            <>
              {!vercelConfigured && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">
                    Vercel API Token (or set <code className="text-zinc-300">VERCEL_TOKEN</code> in .env)
                  </label>
                  <input
                    type="password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
                    placeholder="vercel_token_..."
                  />
                </div>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={handleVercelDeploy}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-50 text-black font-medium text-xs py-2.5 transition-colors"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
                {loading ? 'Deploying to Vercel...' : 'Deploy to Production'}
              </button>
            </>
          )}

          {tab === 'github' && (
            <>
              {!githubConfigured && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-400">
                    GitHub Personal Access Token (<code className="text-zinc-300">repo</code> scope)
                  </label>
                  <input
                    type="password"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white focus:outline-none focus:border-zinc-500"
                    placeholder="ghp_..."
                  />
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-900"
                />
                Make repository private
              </label>
              <button
                type="button"
                disabled={loading}
                onClick={handleGithubPush}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-white hover:bg-zinc-200 disabled:opacity-50 text-black font-medium text-xs py-2.5 transition-colors"
              >
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitBranch className="w-3.5 h-3.5" />}
                {loading ? 'Creating & Pushing Repo...' : 'Create Repo & Push Code'}
              </button>
            </>
          )}

          {tab === 'zip' && (
            <button
              type="button"
              onClick={() => downloadProjectZip(files, dependencies, projectName)}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-white hover:bg-zinc-200 text-black font-medium text-xs py-2.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download Runnable Vite Project (.zip)
            </button>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200 break-words">
              {error}
            </div>
          )}

          {resultUrl && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Live and ready!
              </div>
              <a
                href={resultUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-mono text-white underline break-all"
              >
                {resultUrl}
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
