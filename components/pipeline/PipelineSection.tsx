'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  Cpu,
  ExternalLink,
  Layers,
  MessageSquareCode,
  Rocket,
  Terminal,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { ViscousLiquidBg } from '@/components/pipeline/ViscousLiquidBg';

interface PipelineStage {
  step: string;
  title: string;
  short: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
  trace: string[];
  latency: string;
}

const STAGES: PipelineStage[] = [
  {
    step: '01',
    title: 'Prompt & Context',
    short: 'Prompt',
    badge: 'INTENT ENGINE',
    icon: MessageSquareCode,
    description:
      'Type any web app idea in plain English. Web 4 Web loads your active Virtual File System tree, installed packages, and strict Tailwind + TypeScript design rules.',
    trace: [
      'POST /api/chat  { model: "gemini-3.5-flash-lite" }',
      '→ Attached VFS snapshot (v2 • 6 files • React 18 + Tailwind)',
      '→ System contract & component catalog injected',
    ],
    latency: '~35ms',
  },
  {
    step: '02',
    title: 'Gemini Agentic Codegen',
    short: 'AI Agent',
    badge: 'TOOL LOOP',
    icon: Cpu,
    description:
      'Google Gemini plans the component architecture and invokes batch writeFiles, targeted patchFile diffs, and installPackage tools in a live streamed SSE loop.',
    trace: [
      '✦ tool:writeFiles([/App.tsx, /components/Chart.tsx, /components/Sidebar.tsx])',
      '✦ tool:installPackage("lucide-react", "^0.468.0")',
      '→ Synced 3 files to live client VFS + Monaco editor',
    ],
    latency: '~2.8s',
  },
  {
    step: '03',
    title: 'Instant & Cloud Sandbox',
    short: 'Sandbox',
    badge: 'ESBUILD + E2B VM',
    icon: Layers,
    description:
      'Local esbuild bundles your app into a live sandboxed preview in milliseconds—or switch to an isolated E2B Firecracker Linux MicroVM with real tsc --noEmit verification and runtime auto-fix.',
    trace: [
      'POST /api/preview/bundle  → esbuild compiled 6 modules in 42ms',
      '✓ ErrorBridge attached (runtime error capture active)',
      '✓ Cloud VM ready: https://5173-e2b-microvm.e2b.dev',
    ],
    latency: '~42ms',
  },
  {
    step: '04',
    title: 'One-Click Global Ship',
    short: 'Production',
    badge: 'VERCEL + GITHUB',
    icon: Rocket,
    description:
      'Roll back any immutable version snapshot (v1, v2, v3), download a runnable Vite ZIP, push straight to a new GitHub repository, or deploy live to global Vercel HTTPS.',
    trace: [
      'POST /api/deploy/vercel  { framework: "vite", target: "production" }',
      '✓ SSL/TLS certificate provisioned automatically',
      '▲ Live Production URL: https://your-app.vercel.app',
    ],
    latency: '~24s',
  },
];

interface PipelineSectionProps {
  id?: string;
  onScrollToTop?: () => void;
  showStandaloneLink?: boolean;
}

export function PipelineSection({
  id = 'pipeline',
  onScrollToTop,
  showStandaloneLink = true,
}: PipelineSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [autoCycle, setAutoCycle] = useState(true);

  useEffect(() => {
    if (!autoCycle) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % STAGES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [autoCycle]);

  const current = STAGES[activeIndex];

  return (
    <section
      id={id}
      className="relative w-full min-h-screen bg-black text-zinc-100 border-t border-zinc-900 overflow-hidden flex items-center selection:bg-cyan-400/20 selection:text-cyan-200"
    >
      {/* Interactive Viscous Liquid Iridescent Oil Shader Backdrop */}
      <ViscousLiquidBg />

      {/* Subtle readability veil keeping liquid iridescence vibrant */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/35 to-black/80"
      />

      <div className="relative z-10 max-w-6xl w-full mx-auto px-5 py-20 sm:py-24 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 backdrop-blur-md px-3.5 py-1 text-[11px] font-mono text-zinc-200">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-pulse" />
              HOW IT WORKS • LIVE PIPELINE
            </div>

            <h2 className="font-serif text-5xl sm:text-6xl tracking-tight text-white leading-[0.96]">
              From <span className="italic text-zinc-200">Prompt</span> to Production
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Move your cursor across the liquid obsidian surface and step through the exact
              agentic architecture powering <strong className="text-white">{BRAND.name}</strong>{' '}
              ({BRAND.slug})—from natural language to globally deployed software.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setAutoCycle((prev) => !prev)}
              className="rounded-full border border-white/15 bg-black/60 hover:bg-white/10 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-mono text-zinc-300 transition-colors"
            >
              {autoCycle ? 'Live Cycle: ON' : 'Live Cycle: PAUSED'}
            </button>

            {showStandaloneLink && (
              <Link
                href="/pipeline"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 backdrop-blur-md px-3.5 py-1.5 text-[11px] font-mono text-white transition-colors"
              >
                Full Page
                <ExternalLink className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>

        {/* 4-Stage Interactive Pipeline Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {STAGES.map((stage, idx) => {
            const isActive = idx === activeIndex;
            const Icon = stage.icon;
            return (
              <button
                key={stage.step}
                type="button"
                onClick={() => {
                  setAutoCycle(false);
                  setActiveIndex(idx);
                }}
                className={`group relative text-left rounded-2xl border p-5 backdrop-blur-xl transition-all duration-300 ${
                  isActive
                    ? 'border-white/50 bg-black/75 shadow-[0_0_36px_rgba(34,211,238,0.14)] -translate-y-1'
                    : 'border-white/10 bg-black/55 hover:border-white/25 hover:bg-black/70'
                }`}
              >
                {/* Progress glow top bar */}
                <div
                  className={`absolute inset-x-4 top-0 h-[2px] rounded-full transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-400 via-fuchsia-400 to-amber-300 opacity-100'
                      : 'bg-white/10 opacity-0 group-hover:opacity-60'
                  }`}
                />

                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                      isActive
                        ? 'border-white/30 bg-white text-black'
                        : 'border-white/15 bg-white/5 text-zinc-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs text-zinc-500">{stage.step}</span>
                </div>

                <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-cyan-300/90 mb-1">
                  {stage.badge}
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{stage.title}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{stage.description}</p>

                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-500">Avg. stage</span>
                  <span className={isActive ? 'text-white font-semibold' : 'text-zinc-400'}>
                    {stage.latency}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Animated Pipeline Trace Console */}
        <div className="rounded-2xl border border-white/15 bg-black/75 backdrop-blur-xl p-5 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
            <div className="flex items-center gap-2.5">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="font-mono text-xs font-semibold text-white">
                STAGE {current.step} — {current.title.toUpperCase()}
              </span>
            </div>

            {/* Interactive Step Flow Breadcrumb */}
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              {STAGES.map((s, idx) => (
                <React.Fragment key={s.step}>
                  <button
                    type="button"
                    onClick={() => {
                      setAutoCycle(false);
                      setActiveIndex(idx);
                    }}
                    className={`px-2 py-0.5 rounded transition-colors ${
                      idx === activeIndex
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    {s.short}
                  </button>
                  {idx < STAGES.length - 1 && (
                    <ArrowRight className="w-3 h-3 text-zinc-600" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 font-mono text-xs">
            {current.trace.map((line, i) => (
              <div
                key={`${current.step}-${i}`}
                className="flex items-start gap-2.5 text-zinc-300"
              >
                <span className="text-zinc-600 select-none">0{i + 1}</span>
                <span
                  className={
                    line.startsWith('✓') || line.startsWith('▲')
                      ? 'text-emerald-300'
                      : line.startsWith('✦')
                        ? 'text-cyan-300'
                        : 'text-zinc-200'
                  }
                >
                  {line}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-mono text-zinc-500">
              Move cursor across background to ripple the viscous oil shader
            </span>

            {onScrollToTop ? (
              <button
                type="button"
                onClick={onScrollToTop}
                className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-zinc-200 text-black px-4 py-2 text-xs font-semibold transition-colors"
              >
                Start Building Now
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            ) : (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-zinc-200 text-black px-4 py-2 text-xs font-semibold transition-colors"
              >
                Launch {BRAND.name}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
