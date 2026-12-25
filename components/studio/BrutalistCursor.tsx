'use client';

import React, { useEffect, useRef, useState } from 'react';

/**
 * Brutalist Void Custom Cursor:
 * - Zero-lag electric cobalt precision dot (#3b82f6)
 * - Inertia-following expanding ring with mix-blend-difference
 * - Scales smoothly over interactive buttons, links, and inputs
 * - Automatically disabled on touch devices
 */
export function BrutalistCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    // Only activate on fine pointer (mouse/trackpad) devices
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }

    let animId = 0;
    const pos = { x: -100, y: -100, rx: -100, ry: -100 };
    let isShown = false;

    const isInteractive = (el: Element | null): boolean => {
      if (!el) return false;
      return Boolean(el.closest('a, button, input, textarea, select, [role="button"]'));
    };

    const onMove = (e: MouseEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!isShown) {
        pos.rx = e.clientX;
        pos.ry = e.clientY;
        isShown = true;
        setVisible(true);
      }
      setHovering(isInteractive(e.target as Element | null));
    };

    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => {
      isShown = false;
      setVisible(false);
    };

    document.body.classList.add('brutalist-cursor-active');
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    const tick = () => {
      pos.rx += (pos.x - pos.rx) * 0.16;
      pos.ry += (pos.y - pos.ry) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${pos.rx}px, ${pos.ry}px, 0) translate(-50%, -50%)`;
      }
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      document.body.classList.remove('brutalist-cursor-active');
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      {/* Outer Inertia Ring (mix-blend-difference) */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[9998] rounded-full border mix-blend-difference transition-[width,height,border-color,background-color] duration-200 ease-out ${
          pressed
            ? 'w-7 h-7 border-white bg-white/15'
            : hovering
              ? 'w-12 h-12 border-white bg-white/10'
              : 'w-8 h-8 border-white/55 bg-transparent'
        }`}
      />

      {/* Inner Electric-Blue Precision Dot (exact Brutalist Void cobalt dot) */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[9999] rounded-full bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.9)] transition-[width,height] duration-150 ${
          pressed ? 'w-2.5 h-2.5' : hovering ? 'w-1.5 h-1.5' : 'w-2 h-2'
        }`}
      />
    </>
  );
}
