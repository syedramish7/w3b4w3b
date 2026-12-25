'use client';

import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { InteractiveWavesBg, type WaveTheme } from '@/components/contact/InteractiveWavesBg';

interface ContactFooterSectionProps {
  id?: string;
  onScrollToTop?: () => void;
}

export function ContactFooterSection({
  id = 'contact',
  onScrollToTop,
}: ContactFooterSectionProps) {
  const [waveTheme, setWaveTheme] = useState<WaveTheme>('ocean');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(BRAND.contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `Enquiry for ${BRAND.name} from ${senderName.trim() || 'Website Visitor'}`
    );
    const body = encodeURIComponent(
      message.trim() || `Hi ${BRAND.author}, I saw ${BRAND.name} (${BRAND.slug}) and would love to connect!`
    );
    window.location.href = `mailto:${BRAND.contact.email}?subject=${subject}&body=${body}`;
  };

  const handleSendWhatsApp = () => {
    const text = encodeURIComponent(
      `Hi ${BRAND.author}! ${senderName.trim() ? `I'm ${senderName.trim()}. ` : ''}${
        message.trim() || `Saw your ${BRAND.name} (${BRAND.slug}) website and wanted to connect!`
      }`
    );
    window.open(`${BRAND.contact.whatsappUrl}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <footer
      id={id}
      className="relative w-full min-h-dvh bg-[#070b14] text-zinc-100 border-t border-zinc-900 overflow-hidden flex flex-col justify-between selection:bg-sky-400/25 selection:text-sky-200"
    >
      {/* Interactive Waves Background (v0 template ZRwgOSMcfCF) */}
      <InteractiveWavesBg theme={waveTheme} />

      {/* Subtle top/bottom fade into pure black */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/90"
      />

      {/* Main Contact & DM Content */}
      <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-10 space-y-8 sm:space-y-12">
        {/* Heading + Interactive Waves Preset Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 backdrop-blur-md px-3.5 py-1 text-[11px] font-mono text-sky-300">
              <MapPin className="w-3 h-3" />
              <span>{BRAND.contact.location}</span>
            </div>

            <h2 className="font-serif text-5xl sm:text-6xl md:text-7xl tracking-tight text-white leading-[0.95]">
              Let&apos;s <span className="italic text-zinc-200">Build</span> Together
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Have a project idea, collaboration, or enquiry? Move your mouse across the interactive
              wave field and reach out directly to <strong className="text-white">{BRAND.author}</strong>{' '}
              via Gmail, WhatsApp, or any social handle below.
            </p>
          </div>

          {/* Interactive Waves Template Presets */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {(
              [
                { id: 'ocean', label: 'Ocean Waves' },
                { id: 'electric', label: 'Electric Grid' },
                { id: 'sunset', label: 'Sunset Ripples' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setWaveTheme(preset.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-mono backdrop-blur-md transition-all ${
                  waveTheme === preset.id
                    ? 'border-white/50 bg-white/15 text-white'
                    : 'border-white/15 bg-black/45 text-zinc-400 hover:text-white hover:border-white/30'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Contact Details + Direct DM Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Direct Channels & All 4 Social Handles */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            {/* Direct Contact Cards (Gmail, WhatsApp, Location) */}
            <div className="space-y-3">
              {/* Gmail Card */}
              <div className="rounded-2xl border border-white/15 bg-black/60 backdrop-blur-xl p-4 flex items-center justify-between gap-3 hover:border-white/30 transition-colors">
                <a
                  href={`mailto:${BRAND.contact.email}`}
                  className="flex items-center gap-3.5 min-w-0 flex-1"
                >
                  <div className="w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-sky-300 shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      Gmail for Enquiries
                    </div>
                    <div className="text-sm font-mono text-white truncate">
                      {BRAND.contact.email}
                    </div>
                  </div>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  title="Copy email"
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 px-2.5 py-1.5 text-[11px] font-mono text-zinc-200 transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* WhatsApp Card */}
              <a
                href={BRAND.contact.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border border-white/15 bg-black/60 backdrop-blur-xl p-4 flex items-center justify-between gap-3 hover:border-emerald-400/50 transition-colors group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-center text-emerald-400 shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                      WhatsApp Direct
                    </div>
                    <div className="text-sm font-mono text-white">
                      {BRAND.contact.whatsappDisplay}
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-300 transition-colors shrink-0" />
              </a>

              {/* Location Card */}
              <div className="rounded-2xl border border-white/15 bg-black/60 backdrop-blur-xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-amber-300 shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400">
                    Location
                  </div>
                  <div className="text-sm font-medium text-white">
                    {BRAND.contact.location}
                  </div>
                </div>
              </div>
            </div>

            {/* All 4 Social Handles (Instagram, GitHub, LinkedIn, Facebook) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <a
                href={BRAND.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-black/60 hover:bg-white/10 hover:border-white/35 backdrop-blur-xl p-3 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  Instagram
                </span>
                <ArrowUpRight className="w-3 h-3 text-zinc-500" />
              </a>

              <a
                href={BRAND.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-black/60 hover:bg-white/10 hover:border-white/35 backdrop-blur-xl p-3 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                  GitHub
                </span>
                <ArrowUpRight className="w-3 h-3 text-zinc-500" />
              </a>

              <a
                href={BRAND.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-black/60 hover:bg-white/10 hover:border-white/35 backdrop-blur-xl p-3 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                  LinkedIn
                </span>
                <ArrowUpRight className="w-3 h-3 text-zinc-500" />
              </a>

              <a
                href={BRAND.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/15 bg-black/60 hover:bg-white/10 hover:border-white/35 backdrop-blur-xl p-3 flex items-center justify-between text-xs font-medium text-zinc-200 hover:text-white transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="currentColor" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  Facebook
                </span>
                <ArrowUpRight className="w-3 h-3 text-zinc-500" />
              </a>
            </div>
          </div>

          {/* Right: Direct DM / Enquiry Composer */}
          <form
            onSubmit={handleSendEmail}
            className="lg:col-span-6 rounded-2xl border border-white/15 bg-black/65 backdrop-blur-xl p-6 flex flex-col justify-between gap-4 shadow-2xl"
          >
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300 mb-1">
                  DIRECT MESSAGE
                </div>
                <h3 className="font-serif italic text-2xl sm:text-3xl text-white">
                  Send an Enquiry
                </h3>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Your Name
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-white/15 bg-black/60 focus:border-sky-400/70 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                  Message / Project Idea
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell Syed Ramish what you want to build together..."
                  className="w-full resize-none rounded-xl border border-white/15 bg-black/60 focus:border-sky-400/70 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs py-2.5 px-4 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                Send via Gmail
              </button>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-semibold text-xs py-2.5 px-4 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                DM on WhatsApp
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Oversized Cinematic Footer */}
      <div className="relative z-10 w-full border-t border-white/10 pt-8 pb-6 px-5">
        <div className="max-w-6xl mx-auto">
          <div
            aria-hidden="true"
            className="select-none text-center font-serif italic font-normal leading-[0.85] tracking-tight text-[15vw] sm:text-[13vw] lg:text-[10.5rem] bg-gradient-to-b from-white/30 via-white/12 to-transparent bg-clip-text text-transparent pb-3 overflow-hidden"
          >
            WEB 4 WEB
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10 text-[11px] font-mono text-zinc-400">
            <div>
              © 2026 {BRAND.name} ({BRAND.slug}) • Built by{' '}
              <span className="text-zinc-200">{BRAND.author}</span> • {BRAND.contact.location}
            </div>

            <div className="flex items-center gap-4">
              {onScrollToTop && (
                <button
                  type="button"
                  onClick={onScrollToTop}
                  className="inline-flex items-center gap-1.5 text-zinc-300 hover:text-white transition-colors"
                >
                  <span>Back to Top</span>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
