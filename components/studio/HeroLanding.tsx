'use client';

import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Menu,
  Pencil,
  X,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { SentientVoidSphere } from '@/components/studio/SentientVoidSphere';
import { BrutalistCursor } from '@/components/studio/BrutalistCursor';
import { AboutSection } from '@/components/about/AboutSection';
import { GlobalReachSection } from '@/components/globe/GlobalReachSection';
import { PipelineSection } from '@/components/pipeline/PipelineSection';
import { ContactFooterSection } from '@/components/contact/ContactFooterSection';

const HERO_PROMPTS = [
  {
    label: 'SaaS Dashboard',
    prompt:
      'Build a sleek dark Vercel-style SaaS analytics dashboard with KPI metric cards, a traffic area chart, deployment status list, and search filter',
  },
  {
    label: 'Pricing Page',
    prompt:
      'Create a minimalist black-and-white pricing page with monthly/yearly toggle, 3 tiers, feature comparison matrix, and interactive FAQ accordion',
  },
  {
    label: 'Kanban Board',
    prompt:
      'Build a Linear-inspired Kanban board with Todo, In Progress, and Done columns, priority badges, search filter, and a working modal to create new issues',
  },
  {
    label: 'AI Chat UI',
    prompt:
      'Design a modern AI assistant web interface with a collapsible history sidebar, model switcher, markdown-style message bubbles, and prompt templates',
  },
];

interface HeroLandingProps {
  brandName: string;
  model: string;
  onChangeModel: (model: string) => void;
  onRenameBrand: (name: string) => void;
  onSubmitPrompt: (prompt: string) => void;
  onOpenWorkspace: () => void;
}

export function HeroLanding({
  brandName,
  model,
  onChangeModel,
  onRenameBrand,
  onSubmitPrompt,
  onOpenWorkspace,
}: HeroLandingProps) {
  const [prompt, setPrompt] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [showManifesto, setShowManifesto] = useState(false);
  const [editingBrand, setEditingBrand] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      setHint('Describe what you want Web 4 Web to build, or pick a template below.');
      inputRef.current?.focus();
      return;
    }
    setHint(null);
    setPrompt('');
    onSubmitPrompt(trimmed);
  };

  const scrollToAbout = () => {
    setMobileMenuOpen(false);
    document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToConnections = () => {
    setMobileMenuOpen(false);
    document.getElementById('connections')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToPipeline = () => {
    setMobileMenuOpen(false);
    document.getElementById('pipeline')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToContact = () => {
    setMobileMenuOpen(false);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => inputRef.current?.focus(), 450);
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white overflow-x-hidden selection:bg-blue-500/30 selection:text-blue-200">
      {/* Brutalist Void Custom Tracking Cursor */}
      <BrutalistCursor />

      {/* Section 1: Brutalist Void Sentient 3D Sphere Hero — All Web 4 Web Details Intact */}
      <section className="relative min-h-dvh w-full flex flex-col justify-between overflow-hidden bg-[#050505]">
        {/* Full-Viewport Sentient 3D Displaced Wireframe Sphere */}
        <SentientVoidSphere />

        {/* Expanding Top Brutalist Hairline */}
        <div
          aria-hidden="true"
          className="animate-brutalist-line absolute top-0 left-0 h-px bg-zinc-800/80 z-20"
        />

        {/* Top Brutalist Void Header (exact 01 / 02 / 03 blue indices + responsive mobile menu) */}
        <header className="relative z-30 w-full px-4 sm:px-8 lg:px-10 pt-4 sm:pt-5 pb-3 flex items-center justify-between gap-2 font-mono text-[11px] tracking-[0.16em] uppercase">
          {/* Left: Editable Brand + Blue Void Square */}
          <div className="flex items-center gap-2.5">
            {editingBrand ? (
              <input
                autoFocus
                defaultValue={brandName}
                onBlur={(e) => {
                  onRenameBrand(e.target.value);
                  setEditingBrand(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onRenameBrand(e.currentTarget.value);
                    setEditingBrand(false);
                  }
                  if (e.key === 'Escape') setEditingBrand(false);
                }}
                className="w-36 border border-zinc-700 bg-black px-2 py-0.5 text-xs text-white focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => setEditingBrand(true)}
                title="Click to rename"
                className="group inline-flex items-center gap-2 text-zinc-200 hover:text-white transition-colors"
              >
                <span>{brandName}</span>
                <span className="w-1.5 h-1.5 bg-blue-500 shadow-[0_0_8px_#3b82f6]" />
                <Pencil className="w-3 h-3 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
              </button>
            )}
          </div>

          {/* Center: Numbered Brutalist Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-zinc-400">
            <button
              type="button"
              onClick={scrollToAbout}
              className="hover:text-white transition-colors"
            >
              <span className="text-blue-500 mr-1.5">01</span>ABOUT
            </button>
            <button
              type="button"
              onClick={scrollToConnections}
              className="hover:text-white transition-colors"
            >
              <span className="text-blue-500 mr-1.5">02</span>CONNECTIONS
            </button>
            <button
              type="button"
              onClick={scrollToPipeline}
              className="hover:text-white transition-colors"
            >
              <span className="text-blue-500 mr-1.5">03</span>PIPELINE
            </button>
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="hover:text-white transition-colors"
            >
              <span className="text-blue-500 mr-1.5">04</span>STUDIO
            </button>
            <button
              type="button"
              onClick={() => setShowManifesto(true)}
              className="hover:text-white transition-colors"
            >
              <span className="text-blue-500 mr-1.5">05</span>MANIFESTO
            </button>
          </nav>

          {/* Right: Model Switcher + Social Links (Instagram, GitHub, LinkedIn) */}
          <div className="flex items-center gap-3">
            <select
              value={model}
              onChange={(e) => onChangeModel(e.target.value)}
              aria-label="Gemini model"
              className="hidden md:block border border-zinc-800/90 bg-black/75 backdrop-blur px-2.5 py-1 text-[10px] font-mono tracking-normal text-zinc-300 focus:outline-none focus:border-blue-500"
            >
              <option value="gemini-3.5-flash-lite" className="bg-zinc-950">
                gemini-3.5-flash-lite
              </option>
              <option value="gemini-3.1-flash-lite" className="bg-zinc-950">
                gemini-3.1-flash-lite
              </option>
              <option value="gemini-3-flash-preview" className="bg-zinc-950">
                gemini-3-flash-preview
              </option>
              <option value="gemini-flash-lite-latest" className="bg-zinc-950">
                gemini-flash-lite-latest
              </option>
              <option value="gemini-3.5-flash" className="bg-zinc-950">
                gemini-3.5-flash
              </option>
            </select>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <a
                href={BRAND.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram — @syed._.ramish"
                className="w-8 h-8 border border-zinc-700/90 bg-black/80 hover:border-blue-500 hover:bg-blue-500/15 hover:text-white backdrop-blur flex items-center justify-center text-zinc-100 transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>

              <a
                href={BRAND.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                title="GitHub — syedramish7"
                className="w-8 h-8 border border-zinc-700/90 bg-black/80 hover:border-blue-500 hover:bg-blue-500/15 hover:text-white backdrop-blur flex items-center justify-center text-zinc-100 transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
              </a>

              <a
                href={BRAND.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn — Syed Ramish"
                className="w-8 h-8 border border-zinc-700/90 bg-black/80 hover:border-blue-500 hover:bg-blue-500/15 hover:text-white backdrop-blur flex items-center justify-center text-zinc-100 transition-all"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 shrink-0" fill="currentColor" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="lg:hidden w-8 h-8 border border-zinc-700/90 bg-black/80 hover:border-blue-500 backdrop-blur flex items-center justify-center text-zinc-100 transition-all"
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile / Tablet Dropdown Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden relative z-30 mx-4 mb-2 border border-zinc-800 bg-black/95 backdrop-blur-xl p-4 space-y-3 font-mono text-xs uppercase tracking-[0.16em]">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={scrollToAbout}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-zinc-200 hover:border-blue-500"
              >
                <span className="text-blue-500 mr-1.5">01</span>About
              </button>
              <button
                type="button"
                onClick={scrollToConnections}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-zinc-200 hover:border-blue-500"
              >
                <span className="text-blue-500 mr-1.5">02</span>Globe
              </button>
              <button
                type="button"
                onClick={scrollToPipeline}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-zinc-200 hover:border-blue-500"
              >
                <span className="text-blue-500 mr-1.5">03</span>Pipeline
              </button>
              <button
                type="button"
                onClick={scrollToContact}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-zinc-200 hover:border-blue-500"
              >
                <span className="text-blue-500 mr-1.5">04</span>Contact
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenWorkspace();
                }}
                className="border border-blue-500/60 bg-blue-500/15 px-3 py-2 text-left text-white"
              >
                <span className="text-blue-400 mr-1.5">05</span>Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowManifesto(true);
                }}
                className="border border-zinc-800 bg-zinc-950 px-3 py-2 text-left text-zinc-200 hover:border-blue-500"
              >
                <span className="text-blue-500 mr-1.5">06</span>Manifesto
              </button>
            </div>

            <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
              <span className="text-[10px] text-zinc-500">AI Model</span>
              <select
                value={model}
                onChange={(e) => onChangeModel(e.target.value)}
                aria-label="Gemini model mobile"
                className="border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-mono tracking-normal text-zinc-200 focus:outline-none focus:border-blue-500"
              >
                <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
                <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite</option>
                <option value="gemini-3-flash-preview">gemini-3-flash-preview</option>
                <option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option>
                <option value="gemini-3.5-flash">gemini-3.5-flash</option>
              </select>
            </div>
          </div>
        )}

        {/* Main Brutalist Void Spatial Grid (Responsive across mobile, tablet, and desktop) */}
        <main className="relative z-10 flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 py-4 sm:py-6 flex flex-col justify-between gap-6">
          {/* Upper-Left Editorial Serif Block */}
          <div
            className="animate-synecdoche self-start pt-1 sm:pt-3 space-y-1.5"
            style={{ animationDelay: '60ms' }}
          >
            <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.22em] uppercase text-zinc-400">
              01 — AI WEB STUDIO
            </div>
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[5.25rem] leading-[0.88] tracking-tight text-white uppercase">
              <span className="block">{brandName}</span>
              <span className="block italic text-zinc-200">BUILDER</span>
            </h1>
          </div>

          {/* Dead-Center Floating Brutalist Prompt & INITIALIZE Action over the Sphere Core */}
          <div
            className="animate-synecdoche self-center w-full max-w-xl my-2 sm:my-4 flex flex-col items-center text-center"
            style={{ animationDelay: '180ms' }}
          >
            <form
              onSubmit={handleSubmit}
              className="w-full flex flex-col sm:flex-row items-stretch border border-zinc-700/80 bg-black/75 hover:border-zinc-500 focus-within:border-blue-500 backdrop-blur-md transition-colors shadow-[0_0_40px_rgba(0,0,0,0.7)]"
            >
              <input
                ref={inputRef}
                type="text"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (hint) setHint(null);
                }}
                placeholder="Describe the web app you want Web 4 Web to build..."
                className="flex-1 bg-transparent px-3.5 sm:px-4 py-3 font-mono text-xs sm:text-[13px] text-white placeholder:text-zinc-400 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 border-t sm:border-t-0 sm:border-l border-zinc-700/80 bg-white/10 hover:bg-blue-600 active:bg-blue-600 text-white font-mono text-[11px] font-semibold tracking-[0.22em] uppercase px-6 py-3 transition-colors"
              >
                INITIALIZE
              </button>
            </form>

            {hint && (
              <p className="mt-2 font-mono text-[11px] text-blue-400">{hint}</p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {HERO_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSubmitPrompt(item.prompt)}
                  className="border border-zinc-800/90 bg-black/70 hover:border-blue-500/70 hover:text-white backdrop-blur px-2.5 py-1.5 font-mono text-[10px] tracking-wider uppercase text-zinc-300 transition-colors"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Lower-Right Editorial Serif Block + Original Details */}
          <div
            className="animate-synecdoche self-end text-right space-y-1.5 max-w-md"
            style={{ animationDelay: '280ms' }}
          >
            <div className="font-mono text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-zinc-400">
              02 — {BRAND.slug.toUpperCase()} • {BRAND.author.toUpperCase()}
            </div>
            <div className="font-serif text-3xl sm:text-5xl lg:text-[4.5rem] leading-[0.88] tracking-tight text-white uppercase">
              <span className="block">PROMPT TO</span>
              <span className="block italic text-zinc-200">PRODUCTION</span>
            </div>
            <p className="font-mono text-[10px] sm:text-[11px] text-zinc-400 leading-relaxed pt-1">
              Turn a single prompt into a live React &amp; Tailwind web app powered by Google
              Gemini with instant preview &amp; one-click Vercel deployment.
            </p>
          </div>
        </main>

        {/* Bottom Brutalist Footer Strip: Social Handles + Scroll Cue */}
        <footer
          className="animate-synecdoche relative z-10 w-full px-6 sm:px-10 pb-5 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3"
          style={{ animationDelay: '360ms' }}
        >
          <div className="flex items-center gap-2.5">
            <a
              href={BRAND.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              title="Instagram"
              className="w-8 h-8 border border-zinc-800 bg-black/70 hover:border-blue-500 hover:text-white backdrop-blur flex items-center justify-center text-zinc-400 transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <a
              href={BRAND.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub"
              className="w-8 h-8 border border-zinc-800 bg-black/70 hover:border-blue-500 hover:text-white backdrop-blur flex items-center justify-center text-zinc-400 transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>

            <a
              href={BRAND.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
              className="w-8 h-8 border border-zinc-800 bg-black/70 hover:border-blue-500 hover:text-white backdrop-blur flex items-center justify-center text-zinc-400 transition-colors"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>
          </div>

          <button
            type="button"
            onClick={scrollToAbout}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.22em] uppercase text-zinc-400 hover:text-blue-400 transition-colors"
          >
            <span>Scroll for About Me</span>
            <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
          </button>

          <button
            type="button"
            onClick={onOpenWorkspace}
            className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] tracking-[0.2em] uppercase text-zinc-500 hover:text-white transition-colors"
          >
            Open Blank Studio →
          </button>
        </footer>
      </section>

      {/* Section 2: Continuous Scroll Interactive Particle About Me (Untouched) */}
      <AboutSection id="about" />

      {/* Section 3: Continuous Scroll Rotating Wireframe Dot-Matrix Globe (Untouched) */}
      <GlobalReachSection id="connections" />

      {/* Section 4: Continuous Scroll Viscous Liquid Shader — From Prompt to Production (Untouched) */}
      <PipelineSection id="pipeline" onScrollToTop={scrollToTop} />

      {/* Section 5: Interactive Waves — Contact / DM + Oversized Cinematic Footer */}
      <ContactFooterSection id="contact" onScrollToTop={scrollToTop} />

      {/* Manifesto Modal */}
      {showManifesto && (
        <div
          onClick={() => setShowManifesto(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-synecdoche w-full max-w-lg border border-zinc-800 bg-[#050505] p-6 sm:p-7 text-left text-white shadow-2xl space-y-4"
            style={{ animationDelay: '0ms' }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif italic text-3xl text-white">
                The {brandName} Manifesto
              </h2>
              <button
                type="button"
                onClick={() => setShowManifesto(false)}
                aria-label="Close manifesto"
                className="w-8 h-8 border border-zinc-800 bg-black hover:border-blue-500 flex items-center justify-center text-zinc-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              <strong className="text-white">{brandName}</strong> ({BRAND.slug}) is an AI-native web
              studio crafted by <strong className="text-white">{BRAND.author}</strong>—built on a
              simple conviction: great web ideas should move from imagination to live interactive
              software in seconds, not weeks.
            </p>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Describe any interface or full web experience. Google Gemini orchestrates multi-file
              React &amp; Tailwind code, compiles it locally with zero lag or inside isolated E2B
              cloud microVMs, lets you edit every line in Monaco, and ships straight to Vercel or
              GitHub.
            </p>

            <div className="pt-2 flex items-center justify-between border-t border-zinc-900">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                {brandName} • {BRAND.author}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowManifesto(false);
                  inputRef.current?.focus();
                }}
                className="bg-blue-600 hover:bg-blue-500 text-white font-mono text-[11px] font-semibold uppercase tracking-widest px-4 py-1.5 transition-colors"
              >
                INITIALIZE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
