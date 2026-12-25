'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Full-bleed 60fps WebGL (with 2D canvas fallback) 3D undulating particle wave terrain
 * modeled after the Skal Ventures v0 template — large, bright, edge-to-edge silk ridges.
 */
export function ParticleWaveBg() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animId = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    if (gl) {
      const vertexSrc = `
        attribute vec2 aGrid;
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uMouse;
        uniform float uDpr;
        varying float vAlpha;
        varying float vHighlight;

        // Bold, dramatic sweeping silk ridges (Skal Ventures style)
        float waveHeight(vec2 p, float t) {
          float diag = p.x * 0.52 + p.y * 0.68;
          float w1 = sin(diag * 1.15 + t * 0.55 + cos(p.x * 0.35 - t * 0.25) * 1.35) * 0.92;
          float w2 = cos(p.x * 0.42 - p.y * 0.82 + t * 0.38) * 0.68;
          float w3 = sin((p.x * 0.85 - p.y * 0.45) * 1.4 - t * 0.52) * 0.30;
          float w4 = cos((p.x + p.y) * 2.0 + t * 0.32) * 0.12;
          return w1 + w2 + w3 + w4;
        }

        void main() {
          // Huge edge-to-edge terrain sheet so waves span the entire screen cleanly
          vec2 p = vec2(aGrid.x * 9.8, aGrid.y * 6.4);
          float h = waveHeight(p, uTime);

          // Responsive gentle camera tilt on cursor movement
          float yaw = -0.24 + uMouse.x * 0.16;
          float pitch = 0.54 + uMouse.y * 0.08;

          vec3 pos = vec3(p.x, h, p.y);

          // Rotate Y (yaw)
          float cy = cos(yaw), sy = sin(yaw);
          pos = vec3(pos.x * cy - pos.z * sy, pos.y, pos.x * sy + pos.z * cy);

          // Rotate X (pitch)
          float cx = cos(pitch), sx = sin(pitch);
          pos = vec3(pos.x, pos.y * cx - pos.z * sx, pos.y * sx + pos.z * cx);

          // Bring camera close so the undulating particle ribbons look huge and cinematic
          pos.y += 0.72;
          pos.z -= 4.85;

          float aspect = uResolution.x / max(uResolution.y, 1.0);
          float fov = 1.62;
          float depth = max(-pos.z, 0.35);

          vec2 ndc = vec2(
            (pos.x * fov) / (depth * aspect),
            (pos.y * fov) / depth
          );

          gl_Position = vec4(ndc, 0.0, 1.0);

          // High-contrast luminous wave crests with deep dark valleys
          float crest = smoothstep(-0.75, 1.35, h);
          float ridgePeak = pow(crest, 1.45);
          float depthFade = smoothstep(13.5, 2.2, depth);
          float bottomFade = smoothstep(-1.05, -0.35, ndc.y);

          vHighlight = ridgePeak;
          vAlpha = clamp((0.20 + ridgePeak * 0.85) * depthFade * bottomFade, 0.0, 1.0);

          // Big, crisp, clearly visible dots that scale with perspective depth & ridge height
          float baseSize = (2.15 + ridgePeak * 2.1) * (5.2 / depth) * uDpr;
          gl_PointSize = clamp(baseSize, 1.8 * uDpr, 6.8 * uDpr);
        }
      `;

      const fragSrc = `
        precision mediump float;
        varying float vAlpha;
        varying float vHighlight;

        void main() {
          vec2 c = gl_PointCoord - vec2(0.5);
          float dist = length(c);
          if (dist > 0.5) discard;

          // Crisp luminous circle with subtle anti-aliased edge
          float dotMask = smoothstep(0.5, 0.16, dist);
          vec3 valleyColor = vec3(0.62, 0.64, 0.70);
          vec3 crestColor = vec3(1.0, 0.99, 0.95);
          vec3 col = mix(valleyColor, crestColor, vHighlight);

          gl_FragColor = vec4(col, dotMask * vAlpha);
        }
      `;

      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          gl.deleteShader(shader);
          return null;
        }
        return shader;
      };

      const vs = compile(gl.VERTEX_SHADER, vertexSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fragSrc);

      if (vs && fs) {
        const prog = gl.createProgram();
        if (prog) {
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          gl.useProgram(prog);

          // 190 x 125 = 23,750 sweeping dot-matrix wave particles
          const cols = 190;
          const rows = 125;
          const verts = new Float32Array(cols * rows * 2);
          let ptr = 0;
          for (let r = 0; r < rows; r++) {
            const gy = (r / (rows - 1)) * 2 - 1;
            for (let c = 0; c < cols; c++) {
              const gx = (c / (cols - 1)) * 2 - 1;
              verts[ptr++] = gx;
              verts[ptr++] = gy;
            }
          }

          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

          const aGrid = gl.getAttribLocation(prog, 'aGrid');
          gl.enableVertexAttribArray(aGrid);
          gl.vertexAttribPointer(aGrid, 2, gl.FLOAT, false, 0, 0);

          const uTime = gl.getUniformLocation(prog, 'uTime');
          const uResolution = gl.getUniformLocation(prog, 'uResolution');
          const uMouse = gl.getUniformLocation(prog, 'uMouse');
          const uDpr = gl.getUniformLocation(prog, 'uDpr');

          gl.enable(gl.BLEND);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
          gl.clearColor(0, 0, 0, 1);

          const start = performance.now();
          const render = (now: number) => {
            const elapsed = (now - start) * 0.001;
            pointer.x += (pointer.tx - pointer.x) * 0.045;
            pointer.y += (pointer.ty - pointer.y) * 0.045;

            gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(uTime, elapsed);
            gl.uniform2f(uResolution, canvas.width, canvas.height);
            gl.uniform2f(uMouse, pointer.x, pointer.y);
            gl.uniform1f(uDpr, Math.min(window.devicePixelRatio || 1, 2));
            gl.drawArrays(gl.POINTS, 0, cols * rows);

            animId = requestAnimationFrame(render);
          };

          animId = requestAnimationFrame(render);

          return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onPointerMove);
            gl.deleteBuffer(buf);
            gl.deleteProgram(prog);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        }
      }
    }

    // Crisp 2D canvas fallback if WebGL is unavailable
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointermove', onPointerMove);
      };
    }

    const start = performance.now();
    const renderFallback = (now: number) => {
      const t = (now - start) * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);

      const cols = 96;
      const rows = 56;
      for (let r = 0; r < rows; r++) {
        const v = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1);
          const wave =
            Math.sin((u * 7 + v * 4) + t * 0.75 + Math.cos(v * 4 - t * 0.4)) * 55 +
            Math.cos(u * 4.5 - v * 6.5 + t * 0.5) * 42;
          const x = u * w;
          const y = h * 0.08 + v * h * 0.74 + wave;
          const alpha = Math.max(0.14, Math.min(0.95, 0.35 + (wave / 95) * 0.65));
          const rad = 1.4 + Math.max(0, wave / 95) * 1.6;
          ctx.fillStyle = `rgba(248, 248, 252, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      animId = requestAnimationFrame(renderFallback);
    };
    animId = requestAnimationFrame(renderFallback);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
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
