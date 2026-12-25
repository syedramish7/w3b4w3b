'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Interactive WebGL Viscous Liquid Shader (Oddity.004-inspired):
 * Glossy black liquid oil surface with real-time thin-film iridescence
 * and interactive mouse/pointer wake trails.
 */
export function ViscousLiquidBg() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    let animId = 0;

    // Ring buffer of recent mouse trail points (x, y, energy, age)
    const TRAIL_COUNT = 12;
    const trail = new Float32Array(TRAIL_COUNT * 4);
    let trailHead = 0;
    let lastPos: { x: number; y: number } | null = null;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
      const ny = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
      const speed = lastPos
        ? Math.hypot(nx - lastPos.x, ny - lastPos.y)
        : 0.015;
      lastPos = { x: nx, y: ny };

      const energy = Math.min(1.8, 0.35 + speed * 14.0);
      const idx = trailHead * 4;
      trail[idx] = nx;
      trail[idx + 1] = ny;
      trail[idx + 2] = energy;
      trail[idx + 3] = 0.0; // age
      trailHead = (trailHead + 1) % TRAIL_COUNT;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const vertexSrc = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragmentSrc = `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec4 uTrail[12];

      // Smooth 2D value noise & FBM for thick viscous oil ripples
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float val = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          val += amp * noise(p);
          p = rot * p * 2.04;
          amp *= 0.5;
        }
        return val;
      }

      // Compute heightfield of viscous black oil + cursor furrows
      float heightField(vec2 uv, float aspect, float t) {
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5) * 2.4;

        // Domain-warped slow viscous oil currents
        vec2 q = vec2(
          fbm(p + vec2(t * 0.08, -t * 0.05)),
          fbm(p + vec2(5.2 - t * 0.06, 1.3 + t * 0.07))
        );
        vec2 r = vec2(
          fbm(p + 2.6 * q + vec2(1.7, 9.2) + 0.10 * t),
          fbm(p + 2.6 * q + vec2(8.3, 2.8) - 0.08 * t)
        );
        float h = fbm(p + 2.2 * r) * 1.15;

        // Interactive cursor viscous furrow wakes
        for (int i = 0; i < 12; i++) {
          vec4 tr = uTrail[i];
          if (tr.z > 0.01) {
            vec2 d = vec2((uv.x - tr.x) * aspect, uv.y - tr.y);
            float dist = length(d);
            float spread = 0.055 + tr.w * 0.14;
            float ring = sin(dist * 32.0 - tr.w * 9.0) * 0.5 + 0.5;
            float wake = exp(-dist * dist / (spread * spread)) * tr.z;
            h += wake * (0.48 + 0.32 * ring);
          }
        }
        return h;
      }

      // Thin-film interference iridescence palette (oil slick over obsidian)
      vec3 thinFilmColor(float opd) {
        return 0.5 + 0.5 * cos(6.28318 * (opd + vec3(0.00, 0.33, 0.67)));
      }

      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        float t = uTime;
        float eps = 0.0045;

        float hC = heightField(vUv, aspect, t);
        float hX = heightField(vUv + vec2(eps, 0.0), aspect, t);
        float hY = heightField(vUv + vec2(0.0, eps), aspect, t);

        // Surface normal from height gradient
        vec3 normal = normalize(vec3((hC - hX) * 5.2, (hC - hY) * 5.2, 0.18));
        vec3 viewDir = vec3(0.0, 0.0, 1.0);

        // Dual key & rim lights for wet specular highlights
        vec3 light1 = normalize(vec3(-0.45, 0.65, 0.72));
        vec3 light2 = normalize(vec3(0.60, -0.35, 0.68));

        float spec1 = pow(max(dot(reflect(-light1, normal), viewDir), 0.0), 42.0);
        float spec2 = pow(max(dot(reflect(-light2, normal), viewDir), 0.0), 26.0);

        // Fresnel grazing factor drives iridescent oil sheen
        float ndotv = clamp(dot(normal, viewDir), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, 2.4);

        // Optical path difference varies with thickness & view angle
        float filmPhase = hC * 1.65 + fresnel * 1.15 + t * 0.04;
        vec3 irid = thinFilmColor(filmPhase);

        // Deep glossy obsidian base + thin-film iridescent highlights on ridges & ripples
        vec3 baseOil = vec3(0.012, 0.013, 0.018);
        float sheenMask = smoothstep(0.08, 0.85, fresnel + spec1 * 0.75 + spec2 * 0.45);
        vec3 color = baseOil;
        color += irid * sheenMask * (0.28 + 0.55 * fresnel);
        color += mix(vec3(1.0), irid, 0.45) * spec1 * 0.95;
        color += mix(vec3(0.65, 0.88, 1.0), irid, 0.6) * spec2 * 0.55;

        // Soft edge vignette so top/bottom section transitions melt into #000000
        float edgeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        color *= mix(0.25, 1.0, edgeY);

        gl_FragColor = vec4(color, 1.0);
      }
    `;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertexSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSrc);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uResolution = gl.getUniformLocation(prog, 'uResolution');
    const uTrail = gl.getUniformLocation(prog, 'uTrail');

    const start = performance.now();
    let prev = start;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - prev) * 0.001);
      prev = now;
      const elapsed = (now - start) * 0.001;

      // Decay cursor oil wakes smoothly over time
      for (let i = 0; i < TRAIL_COUNT; i++) {
        const idx = i * 4;
        if (trail[idx + 2] > 0.001) {
          trail[idx + 2] *= Math.pow(0.28, dt);
          trail[idx + 3] += dt;
        } else {
          trail[idx + 2] = 0;
        }
      }

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform4fv(uTrail, trail);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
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
