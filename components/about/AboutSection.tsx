'use client';

import React from 'react';
import { ArrowUp, ArrowUpRight, Code2, Cpu, Layers } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { ParticlePortrait } from '@/components/about/ParticlePortrait';

const STACK = [
  'HTML',
  'CSS',
  'TypeScript',
  'JavaScript',
  'Python',
  'React',
  'Next.js',
  'Google Gemini',
];

const HIGHLIGHTS = [
  {
    icon: Cpu,
    title: 'AI-Native Systems',
    desc: 'Designing multi-step LLM agents, streaming tool pipelines, and generative UI workflows.',
  },
  {
    icon: Code2,
    title: 'Full-Stack Engineering',
    desc: 'Building fast, clean, responsive web applications from concept to production deployment.',
  },
  {
    icon: Layers,
    title: 'Web 4 Web Studio',
    desc: 'Crafting an accessible AI web builder where anyone can go from prompt to live deployed site.',
  },
];

interface AboutSectionProps {
  id?: string;
  onScrollToTop?: () => void;
}

export function AboutSection({ id = 'about', onScrollToTop }: AboutSectionProps) {
  return (
    <section
      id={id}
      className="relative w-full min-h-dvh bg-black text-zinc-100 border-t border-zinc-900 overflow-x-clip flex items-center selection:bg-cyan-400/20 selection:text-cyan-200"
    >
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Interactive Image-to-Particles Portrait */}
        <div className="lg:col-span-6 w-full">
          <ParticlePortrait defaultImageSrc="/about-portrait.svg" />
        </div>

        {/* Right: About Syed Ramish */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] font-mono text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              ABOUT ME • CREATOR OF {BRAND.name.toUpperCase()} ({BRAND.slug})
            </div>

            <h2 className="font-serif italic text-5xl sm:text-6xl tracking-tight text-white leading-[0.98]">
              {BRAND.author}
            </h2>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
              HI! this is Syed Ramish. I am aspiring Software Engineer from Bangalore. I love to
              create new projects and websites using HTML, CSS, TS, JS, PYTHON. I love to learn new
              things and i hope I will excel in it. You can check me in my social media handles and
              dm me.
            </p>

            <p className="text-xs sm:text-sm font-mono font-semibold tracking-wider text-cyan-300">
              HAVE A TECHY DAY!!
            </p>
          </div>

          {/* Focus Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {HIGHLIGHTS.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-3.5 space-y-1.5 hover:border-zinc-700 transition-colors"
              >
                <item.icon className="w-4 h-4 text-cyan-400" />
                <div className="text-xs font-semibold text-white">{item.title}</div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Tech Stack */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              Stack &amp; Tools
            </div>
            <div className="flex flex-wrap gap-1.5">
              {STACK.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] font-mono text-zinc-300"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          {/* Social Connect Buttons + Scroll to Builder */}
          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <a
              href={BRAND.socials.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 hover:border-zinc-600 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors"
            >
              Instagram
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
            </a>
            <a
              href={BRAND.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 hover:border-zinc-600 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors"
            >
              GitHub
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
            </a>
            <a
              href={BRAND.socials.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 hover:border-zinc-600 px-4 py-2 text-xs font-medium text-zinc-200 transition-colors"
            >
              LinkedIn
              <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" />
            </a>

            {onScrollToTop && (
              <button
                type="button"
                onClick={onScrollToTop}
                className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-zinc-200 text-black px-4 py-2 text-xs font-semibold transition-colors"
              >
                Start Building
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
