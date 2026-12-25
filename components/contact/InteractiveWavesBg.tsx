'use client';

import React, { useEffect, useRef } from 'react';

export type WaveTheme = 'ocean' | 'electric' | 'sunset';

interface WaveConfig {
  bg: string;
  lineColor: string;
  highlightColor: string;
  xGap: number;
  yGap: number;
  waveAmpX: number;
  waveAmpY: number;
  speedX: number;
  speedY: number;
}

const WAVE_PRESETS: Record<WaveTheme, WaveConfig> = {
  ocean: {
    bg: '#070b14',
    lineColor: 'rgba(148, 163, 184, 0.28)',
    highlightColor: 'rgba(226, 232, 240, 0.65)',
    xGap: 14,
    yGap: 26,
    waveAmpX: 34,
    waveAmpY: 18,
    speedX: 0.0125,
    speedY: 0.006,
  },
  electric: {
    bg: '#050814',
    lineColor: 'rgba(56, 189, 248, 0.28)',
    highlightColor: 'rgba(125, 211, 252, 0.72)',
    xGap: 14,
    yGap: 24,
    waveAmpX: 40,
    waveAmpY: 20,
    speedX: 0.017,
    speedY: 0.009,
  },
  sunset: {
    bg: '#10080e',
    lineColor: 'rgba(251, 146, 60, 0.26)',
    highlightColor: 'rgba(244, 114, 182, 0.68)',
    xGap: 15,
    yGap: 26,
    waveAmpX: 36,
    waveAmpY: 18,
    speedX: 0.014,
    speedY: 0.007,
  },
};

interface WavePoint {
  x: number;
  y: number;
  waveX: number;
  waveY: number;
  cursorX: number;
  cursorY: number;
  vx: number;
  vy: number;
}

interface InteractiveWavesBgProps {
  theme: WaveTheme;
}

/**
 * Interactive vertical topographic wave-field canvas modeled after
 * v0's Interactive Waves template (ZRwgOSMcfCF).
 */
export function InteractiveWavesBg({ theme }: InteractiveWavesBgProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<WaveTheme>(theme);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let isVisible = false;
    let width = 0;
    let height = 0;
    let lines: WavePoint[][] = [];

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(canvas);

    const mouse = {
      x: -9999,
      y: -9999,
      lx: 0,
      ly: 0,
      sx: 0,
      sy: 0,
      v: 0,
      vs: 0,
      a: 0,
      active: false,
    };

    const buildGrid = () => {
      const cfg = WAVE_PRESETS[themeRef.current];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      lines = [];
      const oWidth = width + 180;
      const oHeight = height + 80;
      const totalLines = Math.ceil(oWidth / cfg.xGap);
      const totalPoints = Math.ceil(oHeight / cfg.yGap);
      const xStart = (width - cfg.xGap * totalLines) / 2;
      const yStart = (height - cfg.yGap * totalPoints) / 2;

      for (let i = 0; i <= totalLines; i++) {
        const pts: WavePoint[] = [];
        for (let j = 0; j <= totalPoints; j++) {
          pts.push({
            x: xStart + cfg.xGap * i,
            y: yStart + cfg.yGap * j,
            waveX: 0,
            waveY: 0,
            cursorX: 0,
            cursorY: 0,
            vx: 0,
            vy: 0,
          });
        }
        lines.push(pts);
      }
    };

    buildGrid();
    window.addEventListener('resize', buildGrid);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        mouse.active = false;
        return;
      }
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      if (!mouse.active) {
        mouse.sx = mouse.x;
        mouse.sy = mouse.y;
        mouse.lx = mouse.x;
        mouse.ly = mouse.y;
        mouse.active = true;
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });

    // Smooth pseudo-Perlin harmonic noise
    const waveNoise = (x: number, y: number) =>
      Math.sin(x * 1.15 + Math.cos(y * 0.92) * 1.4) * 0.6 +
      Math.cos(x * 0.65 - y * 1.25) * 0.4;

    const tick = (time: number) => {
      animId = requestAnimationFrame(tick);
      if (!isVisible) return;
      const cfg = WAVE_PRESETS[themeRef.current];

      // Smooth cursor inertia
      mouse.sx += (mouse.x - mouse.sx) * 0.12;
      mouse.sy += (mouse.y - mouse.sy) * 0.12;
      const dx = mouse.x - mouse.lx;
      const dy = mouse.y - mouse.ly;
      const d = Math.hypot(dx, dy);
      mouse.v = d;
      mouse.vs += (d - mouse.vs) * 0.1;
      mouse.vs = Math.min(90, mouse.vs);
      mouse.lx = mouse.x;
      mouse.ly = mouse.y;
      mouse.a = Math.atan2(dy, dx);

      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, width, height);

      const t = time * 0.001;
      const radius = Math.max(175, mouse.vs * 2.2);

      for (let i = 0; i < lines.length; i++) {
        const pts = lines[i];
        let maxStress = 0;

        for (let j = 0; j < pts.length; j++) {
          const p = pts[j];
          const move =
            waveNoise(
              (p.x + t * cfg.speedX * 140) * 0.0032,
              (p.y + t * cfg.speedY * 140) * 0.0024
            ) * 10.5;

          p.waveX = Math.cos(move) * cfg.waveAmpX;
          p.waveY = Math.sin(move) * cfg.waveAmpY;

          if (mouse.active) {
            const mdx = p.x - mouse.sx;
            const mdy = p.y - mouse.sy;
            const dist = Math.hypot(mdx, mdy);
            if (dist < radius) {
              const s = 1 - dist / radius;
              const f = Math.cos(dist * 0.0025) * s;
              p.vx += Math.cos(mouse.a) * f * radius * mouse.vs * 0.00055 + (mdx / (dist || 1)) * s * 1.4;
              p.vy += Math.sin(mouse.a) * f * radius * mouse.vs * 0.00055 + (mdy / (dist || 1)) * s * 1.4;
              maxStress = Math.max(maxStress, s);
            }
          }

          // Elastic spring tension & friction
          p.vx += (0 - p.cursorX) * 0.008;
          p.vy += (0 - p.cursorY) * 0.008;
          p.vx *= 0.91;
          p.vy *= 0.91;
          p.cursorX = Math.max(-95, Math.min(95, p.cursorX + p.vx));
          p.cursorY = Math.max(-95, Math.min(95, p.cursorY + p.vy));
        }

        // Draw smooth continuous vertical topographic wave curve
        ctx.beginPath();
        ctx.strokeStyle = maxStress > 0.25 ? cfg.highlightColor : cfg.lineColor;
        ctx.lineWidth = maxStress > 0.25 ? 1.15 : 0.85;

        const first = pts[0];
        ctx.moveTo(first.x + first.waveX + first.cursorX, first.y + first.waveY + first.cursorY);

        for (let j = 1; j < pts.length - 1; j++) {
          const p0 = pts[j];
          const p1 = pts[j + 1];
          const x0 = p0.x + p0.waveX + p0.cursorX;
          const y0 = p0.y + p0.waveY + p0.cursorY;
          const x1 = p1.x + p1.waveX + p1.cursorX;
          const y1 = p1.y + p1.waveY + p1.cursorY;
          ctx.quadraticCurveTo(x0, y0, (x0 + x1) * 0.5, (y0 + y1) * 0.5);
        }
        ctx.stroke();
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', buildGrid);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
