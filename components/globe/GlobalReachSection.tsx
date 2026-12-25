'use client';

import React, { useState } from 'react';
import { ArrowUp, Globe2, MapPin, Radio, Zap } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import { GLOBAL_HUBS, WireframeGlobe, type GlobalHub } from '@/components/globe/WireframeGlobe';

interface GlobalReachSectionProps {
  id?: string;
  onScrollToTop?: () => void;
}

export function GlobalReachSection({ id = 'connections', onScrollToTop }: GlobalReachSectionProps) {
  const [focusedHub, setFocusedHub] = useState<GlobalHub | null>(GLOBAL_HUBS[0]);

  return (
    <section
      id={id}
      className="relative w-full min-h-dvh bg-black text-zinc-100 border-t border-zinc-900 overflow-x-clip flex items-center selection:bg-amber-400/20 selection:text-amber-200"
    >
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Copy + Interactive Country Hubs */}
        <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-[11px] font-mono text-amber-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
              OUR CONNECTIONS • WORLDWIDE REACH
            </div>

            <h2 className="font-serif text-5xl sm:text-6xl tracking-tight text-white leading-[0.98]">
              Connected <span className="italic text-zinc-200">across</span> the globe
            </h2>

            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              From our home base in <strong className="text-white">Bangalore, India</strong> to
              builders, developers, and innovators across the{' '}
              <strong className="text-white">USA, China, Russia, Europe, Japan, UAE</strong>, and
              beyond — <span className="font-mono text-white">{BRAND.name}</span> is built for a
              borderless web.
            </p>
          </div>

          {/* Key Global Metrics */}
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { icon: Globe2, value: '10+', label: 'Global Hubs' },
              { icon: Zap, value: 'Edge', label: 'Worldwide CDN' },
              { icon: Radio, value: '24/7', label: 'Always Live' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-3 space-y-1"
              >
                <stat.icon className="w-3.5 h-3.5 text-amber-400" />
                <div className="font-mono text-sm font-semibold text-white">{stat.value}</div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Clickable Country Nodes (rotates globe on click!) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-zinc-500">
              <span>Active Regions</span>
              <span className="text-amber-400/90">Click to rotate globe</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {GLOBAL_HUBS.slice(0, 8).map((hub) => {
                const isSelected = focusedHub?.id === hub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => setFocusedHub(hub)}
                    className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-amber-400/70 bg-amber-400/10 text-white'
                        : 'border-zinc-800/90 bg-zinc-950/70 hover:border-zinc-700 text-zinc-300'
                    }`}
                  >
                    <MapPin
                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                        hub.isHQ
                          ? 'text-cyan-400'
                          : isSelected
                            ? 'text-amber-400'
                            : 'text-zinc-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{hub.country}</div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">{hub.city}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {onScrollToTop && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onScrollToTop}
                className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-zinc-200 text-black px-4 py-2 text-xs font-semibold transition-colors"
              >
                Start Building
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right: Rotating Wireframe Dot-Matrix Globe */}
        <div className="lg:col-span-7 w-full order-1 lg:order-2">
          <WireframeGlobe focusedHub={focusedHub} />
        </div>
      </div>
    </section>
  );
}
