'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  geoContains,
  geoDistance,
  geoGraticule10,
  geoInterpolate,
  geoOrthographic,
  geoPath,
} from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';
import landAtlas from 'world-atlas/land-110m.json';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';

export interface GlobalHub {
  id: string;
  country: string;
  city: string;
  region: string;
  coords: [number, number]; // [lon, lat]
  isHQ?: boolean;
}

export const GLOBAL_HUBS: GlobalHub[] = [
  { id: 'in', country: 'India', city: 'Bangalore (HQ)', region: 'South Asia', coords: [77.5946, 12.9716], isHQ: true },
  { id: 'us', country: 'USA', city: 'San Francisco & NYC', region: 'North America', coords: [-98.5795, 39.8283] },
  { id: 'cn', country: 'China', city: 'Shanghai & Beijing', region: 'East Asia', coords: [116.4074, 35.8617] },
  { id: 'ru', country: 'Russia', city: 'Moscow', region: 'Eurasia', coords: [37.6173, 55.7558] },
  { id: 'uk', country: 'United Kingdom', city: 'London', region: 'Europe', coords: [-0.1276, 51.5072] },
  { id: 'de', country: 'Germany', city: 'Berlin', region: 'Central Europe', coords: [13.405, 52.52] },
  { id: 'jp', country: 'Japan', city: 'Tokyo', region: 'East Asia', coords: [139.6917, 35.6895] },
  { id: 'ae', country: 'UAE', city: 'Dubai', region: 'Middle East', coords: [55.2708, 25.2048] },
  { id: 'au', country: 'Australia', city: 'Sydney', region: 'Oceania', coords: [151.2093, -33.8688] },
  { id: 'br', country: 'Brazil', city: 'São Paulo', region: 'South America', coords: [-46.6333, -23.5505] },
];

interface WireframeGlobeProps {
  focusedHub: GlobalHub | null;
}

export function WireframeGlobe({ focusedHub }: WireframeGlobeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Start facing India/Eurasia by default
  const rotationRef = useRef<[number, number, number]>([-76, -22, 0]);
  const targetRotRef = useRef<[number, number] | null>(null);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const autoRotateRef = useRef(true);

  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Decode world-atlas TopoJSON once and generate crisp halftone dot-matrix coordinates on land
  const { landGeo, graticule, landDots, arcs } = useMemo(() => {
    const topo = landAtlas as unknown as Topology<{ land: GeometryCollection }>;
    const landFeature = feature(topo, topo.objects.land) as unknown as FeatureCollection<
      Geometry,
      GeoJsonProperties
    >;
    const grat = geoGraticule10();

    // Sample uniform lat/lon dot matrix across Earth land masses (exact dot-matrix globe look)
    const dots: Array<[number, number]> = [];
    const latStep = 2.6;
    for (let lat = -82; lat <= 84; lat += latStep) {
      const cosLat = Math.max(0.22, Math.cos((lat * Math.PI) / 180));
      const lonStep = latStep / cosLat;
      for (let lon = -180; lon < 180; lon += lonStep) {
        const pt: [number, number] = [lon, lat];
        if (geoContains(landFeature, pt)) {
          dots.push(pt);
        }
      }
    }

    // Pre-compute great-circle connection arcs from Bangalore HQ to every global hub
    const hq = GLOBAL_HUBS[0].coords;
    const computedArcs = GLOBAL_HUBS.slice(1).map((hub) => {
      const interp = geoInterpolate(hq, hub.coords);
      const samples: Array<[number, number]> = [];
      const steps = 36;
      for (let i = 0; i <= steps; i++) {
        samples.push(interp(i / steps));
      }
      return { hubId: hub.id, points: samples };
    });

    return { landGeo: landFeature, graticule: grat, landDots: dots, arcs: computedArcs };
  }, []);

  // When a hub card is clicked, smoothly rotate the globe to center that country
  useEffect(() => {
    if (!focusedHub) return;
    targetRotRef.current = [-focusedHub.coords[0], -focusedHub.coords[1] * 0.8];
  }, [focusedHub]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    zoomRef.current = zoomLevel;
  }, [zoomLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let animId = 0;
    let isVisible = false;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 520;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const sphere = { type: 'Sphere' as const };
    const startTime = performance.now();

    const render = (now: number) => {
      animId = requestAnimationFrame(render);
      if (!isVisible) return;
      const elapsed = (now - startTime) * 0.001;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;
      const baseRadius = Math.min(width, height) * 0.41 * zoomRef.current;

      // Smoothly interpolate toward selected country OR gently auto-rotate
      if (targetRotRef.current && !draggingRef.current) {
        const [tLon, tLat] = targetRotRef.current;
        const cur = rotationRef.current;
        let dLon = ((tLon - cur[0] + 540) % 360) - 180;
        if (Math.abs(dLon) < 0.25 && Math.abs(tLat - cur[1]) < 0.25) {
          rotationRef.current = [tLon, tLat, 0];
          targetRotRef.current = null;
        } else {
          if (Math.abs(dLon) > 180) dLon = dLon > 0 ? dLon - 360 : dLon + 360;
          rotationRef.current = [
            cur[0] + dLon * 0.085,
            cur[1] + (tLat - cur[1]) * 0.085,
            0,
          ];
        }
      } else if (autoRotateRef.current && !draggingRef.current) {
        rotationRef.current[0] = (rotationRef.current[0] + 0.24) % 360;
      }

      const projection = geoOrthographic()
        .translate([width / 2, height / 2])
        .scale(baseRadius)
        .clipAngle(90)
        .rotate(rotationRef.current);

      const path = geoPath(projection, ctx);
      const viewCenter: [number, number] = [
        -rotationRef.current[0],
        -rotationRef.current[1],
      ];

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // 1. Subtle outer atmospheric halo
      const halo = ctx.createRadialGradient(
        width / 2,
        height / 2,
        baseRadius * 0.85,
        width / 2,
        height / 2,
        baseRadius * 1.15
      );
      halo.addColorStop(0, 'rgba(255,255,255,0.03)');
      halo.addColorStop(0.6, 'rgba(255,255,255,0.05)');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, baseRadius * 1.15, 0, Math.PI * 2);
      ctx.fill();

      // 2. Sphere dark base
      ctx.beginPath();
      path(sphere);
      ctx.fillStyle = '#040405';
      ctx.fill();

      // 3. Wireframe latitude/longitude graticule
      ctx.beginPath();
      path(graticule);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 0.7;
      ctx.stroke();

      // 4. Dot-matrix continent fill
      const dotRadius = Math.max(0.85, Math.min(1.55, (baseRadius / 200) * 1.18));
      ctx.fillStyle = 'rgba(228, 228, 234, 0.85)';
      ctx.beginPath();
      for (let i = 0; i < landDots.length; i++) {
        const pt = landDots[i];
        if (geoDistance(viewCenter, pt) > Math.PI / 2 - 0.02) continue;
        const proj = projection(pt);
        if (!proj) continue;
        ctx.moveTo(proj[0] + dotRadius, proj[1]);
        ctx.arc(proj[0], proj[1], dotRadius, 0, Math.PI * 2);
      }
      ctx.fill();

      // 5. Crisp white continent outlines (exact wireframe dot-matrix globe signature)
      ctx.beginPath();
      path(landGeo);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 0.85;
      ctx.stroke();

      // 6. Great-circle connection arcs radiating from Bangalore HQ
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a];
        const isHighlighted = focusedHub?.id === arc.hubId;
        ctx.beginPath();
        let started = false;
        for (let i = 0; i < arc.points.length; i++) {
          const pt = arc.points[i];
          if (geoDistance(viewCenter, pt) > Math.PI / 2 - 0.01) {
            started = false;
            continue;
          }
          const proj = projection(pt);
          if (!proj) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(proj[0], proj[1]);
            started = true;
          } else {
            ctx.lineTo(proj[0], proj[1]);
          }
        }
        ctx.strokeStyle = isHighlighted
          ? 'rgba(250, 204, 21, 0.88)'
          : 'rgba(250, 204, 21, 0.28)';
        ctx.lineWidth = isHighlighted ? 1.8 : 1.0;
        ctx.stroke();
      }

      // 7. Pulsing global hub beacons + crisp mono labels
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
      for (let i = 0; i < GLOBAL_HUBS.length; i++) {
        const hub = GLOBAL_HUBS[i];
        if (geoDistance(viewCenter, hub.coords) > Math.PI / 2 - 0.04) continue;
        const proj = projection(hub.coords);
        if (!proj) continue;

        const isActive = focusedHub?.id === hub.id || hub.isHQ;

        // Outer pulse ring
        ctx.beginPath();
        ctx.arc(proj[0], proj[1], (isActive ? 5.5 : 3.8) + pulse * 3.5, 0, Math.PI * 2);
        ctx.strokeStyle = hub.isHQ
          ? `rgba(34, 211, 238, ${(0.7 - pulse * 0.5).toFixed(2)})`
          : `rgba(250, 204, 21, ${(0.75 - pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Inner glowing core dot
        ctx.beginPath();
        ctx.arc(proj[0], proj[1], isActive ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = hub.isHQ ? '#22d3ee' : '#facc15';
        ctx.fill();

        // Country label
        ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = isActive ? '#ffffff' : 'rgba(228, 228, 231, 0.82)';
        ctx.fillText(hub.country.toUpperCase(), proj[0] + 7, proj[1] + 3);
      }

      // 8. Sharp luminous outer sphere border
      ctx.beginPath();
      path(sphere);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.35;
      ctx.stroke();
    };

    animId = requestAnimationFrame(render);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [landGeo, graticule, landDots, arcs, focusedHub]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    draggingRef.current = true;
    targetRotRef.current = null;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastPointerRef.current.x;
    const dy = e.clientY - lastPointerRef.current.y;
    lastPointerRef.current = { x: e.clientX, y: e.clientY };
    const [lon, lat] = rotationRef.current;
    rotationRef.current = [
      (lon + dx * 0.35) % 360,
      Math.max(-65, Math.min(65, lat - dy * 0.35)),
      0,
    ];
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[340px] sm:h-[480px] lg:h-[560px] rounded-2xl border border-zinc-900 bg-black overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
      />

      {/* Exact v0 Wireframe Globe bottom-left subtle pill */}
      <div className="pointer-events-none absolute top-3 left-3 sm:top-auto sm:bottom-3.5 sm:left-3.5 rounded-md border border-zinc-800/90 bg-zinc-950/85 backdrop-blur px-2.5 py-1 text-[10px] sm:text-[11px] font-mono text-zinc-400">
        Drag to rotate • Tap a country
      </div>

      {/* Bottom-right Zoom & Rotation Controls */}
      <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setAutoRotate((prev) => !prev)}
          title={autoRotate ? 'Pause rotation' : 'Resume rotation'}
          className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 hover:border-zinc-600 text-zinc-300 transition-colors"
        >
          {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
          title="Zoom in"
          className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 hover:border-zinc-600 text-zinc-300 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoomLevel((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
          title="Zoom out"
          className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 hover:border-zinc-600 text-zinc-300 transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoomLevel(1);
            targetRotRef.current = [-76, -22];
            setAutoRotate(true);
          }}
          title="Reset view"
          className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 hover:bg-zinc-900 hover:border-zinc-600 text-zinc-300 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
