'use client';

import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Upload } from 'lucide-react';

interface Particle {
  ox: number; // origin x
  oy: number; // origin y
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

interface ParticlePortraitProps {
  defaultImageSrc?: string;
}

export function ParticlePortrait({
  defaultImageSrc = '/about-portrait.svg',
}: ParticlePortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false, radius: 115 });
  const scatterTriggerRef = useRef(0);

  const [imageSrc, setImageSrc] = useState(defaultImageSrc);
  const [particleCount, setParticleCount] = useState(0);
  const [customUploaded, setCustomUploaded] = useState(false);

  // Sample image pixels into halftone luminance dot-matrix particles
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let cancelled = false;
    let animId = 0;
    let isVisible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    const buildParticles = (img: HTMLImageElement) => {
      if (cancelled) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = container.clientWidth || 540;
      const height = container.clientHeight || 540;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // Offscreen canvas to read image pixels
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const offCtx = off.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.fillStyle = '#000000';
      offCtx.fillRect(0, 0, width, height);

      // Fit portrait cleanly inside container with subtle margin
      const scale = Math.min((width * 0.92) / img.width, (height * 0.94) / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (height - drawH) / 2;
      offCtx.drawImage(img, offsetX, offsetY, drawW, drawH);

      const imgData = offCtx.getImageData(0, 0, width, height).data;
      const gap = width < 440 ? 6 : 7;
      const particles: Particle[] = [];

      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const idx = (y * width + x) * 4;
          const r = imgData[idx];
          const g = imgData[idx + 1];
          const b = imgData[idx + 2];
          const a = imgData[idx + 3];
          if (a < 30) continue;

          const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          if (luminance < 0.14) continue;

          // Match the v0 image-to-particles look: crisp white dots + rare electric-cyan accents
          const isCyanAccent = Math.random() < 0.045;
          const color = isCyanAccent ? '#22d3ee' : '#ffffff';
          const size = Math.max(1.05, luminance * (gap * 0.44));

          // Start slightly dispersed so the portrait smoothly assembles on entry
          const startAngle = Math.random() * Math.PI * 2;
          const startDist = 24 + Math.random() * 140;

          particles.push({
            ox: x,
            oy: y,
            x: x + Math.cos(startAngle) * startDist,
            y: y + Math.sin(startAngle) * startDist,
            vx: 0,
            vy: 0,
            size,
            color,
            alpha: Math.min(1, 0.35 + luminance * 0.7),
          });
        }
      }

      particlesRef.current = particles;
      setParticleCount(particles.length);
    };

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => buildParticles(img);
    img.src = imageSrc;

    const handleResize = () => {
      if (img.complete && img.naturalWidth > 0) buildParticles(img);
    };
    window.addEventListener('resize', handleResize);

    const ctx = canvas.getContext('2d');
    const render = () => {
      if (cancelled || !ctx) return;
      animId = requestAnimationFrame(render);
      if (!isVisible) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      const mouse = mouseRef.current;
      const particles = particlesRef.current;
      const radiusSq = mouse.radius * mouse.radius;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < radiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = (mouse.radius - dist) / mouse.radius;
            const push = force * force * 18;
            p.vx += (dx / dist) * push;
            p.vy += (dy / dist) * push;
          }
        }

        // Smooth elastic spring back to origin
        p.vx += (p.ox - p.x) * 0.065;
        p.vy += (p.oy - p.y) * 0.065;

        // Damping
        p.vx *= 0.82;
        p.vy *= 0.82;

        p.x += p.vx;
        p.y += p.vy;

        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      observer.disconnect();
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [imageSrc]);

  const scatterParticles = (originX?: number, originY?: number) => {
    scatterTriggerRef.current += 1;
    const particles = particlesRef.current;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (originX !== undefined && originY !== undefined) {
        const dx = p.x - originX;
        const dy = p.y - originY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const strength = Math.max(4, 34 - dist * 0.08);
        p.vx += (dx / dist) * strength + (Math.random() - 0.5) * 4;
        p.vy += (dy / dist) * strength + (Math.random() - 0.5) * 4;
      } else {
        const angle = Math.random() * Math.PI * 2;
        const power = 12 + Math.random() * 22;
        p.vx += Math.cos(angle) * power;
        p.vy += Math.sin(angle) * power;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    mouseRef.current.x = e.clientX - rect.left;
    mouseRef.current.y = e.clientY - rect.top;
    mouseRef.current.active = true;
  };

  const handlePointerLeave = () => {
    mouseRef.current.active = false;
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    scatterParticles(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result);
        setCustomUploaded(true);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full">
      <div
        ref={containerRef}
        className="relative w-full h-[330px] sm:h-[480px] lg:h-[600px] flex items-center justify-center overflow-hidden rounded-2xl border border-zinc-900 bg-black"
      >
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
          className="block w-full h-full cursor-crosshair touch-pan-y"
        />

        {/* Subtle interactive badge */}
        <div className="pointer-events-none absolute top-3 left-3 rounded-full border border-zinc-800/90 bg-black/75 backdrop-blur px-2.5 py-1 text-[10px] sm:text-[11px] font-mono text-zinc-400">
          Tap or hover • {particleCount.toLocaleString()} dots
        </div>

        {/* Interactive Controls */}
        <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => scatterParticles()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/85 hover:bg-zinc-900 hover:border-zinc-600 backdrop-blur px-3 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors"
          >
            <Sparkles className="w-3 h-3 text-cyan-400" />
            Scatter
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-950/85 hover:bg-zinc-900 hover:border-zinc-600 backdrop-blur px-3 py-1.5 text-[11px] font-medium text-zinc-200 transition-colors"
          >
            <Upload className="w-3 h-3" />
            Try Your Photo
          </button>
          {customUploaded && (
            <button
              type="button"
              onClick={() => {
                setImageSrc(defaultImageSrc);
                setCustomUploaded(false);
              }}
              title="Reset portrait"
              className="p-1.5 rounded-full border border-zinc-800 bg-zinc-950/85 hover:bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
