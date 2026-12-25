'use client';

import React, { useEffect, useRef } from 'react';

/**
 * 3D Sentient Displaced Wireframe Icosphere (Brutalist Void style)
 * Hardened for ALL mobile GPUs (Android Adreno/Mali, iOS Safari) & desktops:
 * - Uses float uniforms (universal GLSL ES 1.00 compatibility)
 * - Uses alpha: true so a lost/failed WebGL context NEVER turns white
 * - Automatically pauses via IntersectionObserver when scrolled off-screen
 * - Uses mobile-safe subdivision & DPR cap to prevent mobile GPU OOM
 * - Gracefully falls back to a crisp 2D Canvas 3D wireframe sphere if WebGL fails or is lost
 */
function createSubdividedIcosphere(subdivisions: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const vertices: number[] = [
    -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0,
    0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t,
    t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1,
  ];

  for (let i = 0; i < vertices.length; i += 3) {
    const len = Math.hypot(vertices[i], vertices[i + 1], vertices[i + 2]);
    vertices[i] /= len;
    vertices[i + 1] /= len;
    vertices[i + 2] /= len;
  }

  let faces: number[] = [
    0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11,
    1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8,
    3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9,
    4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
  ];

  const midpointCache = new Map<string, number>();
  const getMidpoint = (i1: number, i2: number): number => {
    const key = i1 < i2 ? `${i1}_${i2}` : `${i2}_${i1}`;
    const cached = midpointCache.get(key);
    if (cached !== undefined) return cached;

    const x = (vertices[i1 * 3] + vertices[i2 * 3]) * 0.5;
    const y = (vertices[i1 * 3 + 1] + vertices[i2 * 3 + 1]) * 0.5;
    const z = (vertices[i1 * 3 + 2] + vertices[i2 * 3 + 2]) * 0.5;
    const len = Math.hypot(x, y, z);
    const idx = vertices.length / 3;
    vertices.push(x / len, y / len, z / len);
    midpointCache.set(key, idx);
    return idx;
  };

  for (let s = 0; s < subdivisions; s++) {
    const nextFaces: number[] = [];
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i];
      const b = faces[i + 1];
      const c = faces[i + 2];
      const ab = getMidpoint(a, b);
      const bc = getMidpoint(b, c);
      const ca = getMidpoint(c, a);
      nextFaces.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    faces = nextFaces;
  }

  const edgeSet = new Set<string>();
  const lineIndices: number[] = [];
  const addEdge = (a: number, b: number) => {
    const key = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (edgeSet.has(key)) return;
    edgeSet.add(key);
    lineIndices.push(a, b);
  };
  for (let i = 0; i < faces.length; i += 3) {
    addEdge(faces[i], faces[i + 1]);
    addEdge(faces[i + 1], faces[i + 2]);
    addEdge(faces[i + 2], faces[i]);
  }

  return {
    positions: new Float32Array(vertices),
    triIndices: new Uint16Array(faces),
    lineIndices: new Uint16Array(lineIndices),
  };
}

function organicNoiseJs(x: number, y: number, z: number, t: number): number {
  return (
    Math.sin(x * 4.4 + t * 0.72) * Math.cos(y * 4.2 - t * 0.58) * Math.sin(z * 4.6 + t * 0.45) * 0.14 +
    Math.sin(x * 7.8 - z * 6.9 + t * 0.95) * Math.cos(y * 7.4 + t * 0.65) * 0.068 +
    Math.cos((x + y + z) * 5.2 - t * 0.62) * 0.048
  );
}

export function SentientVoidSphere() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animId = 0;
    let isVisible = true;
    let disposed = false;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, pulse: 0 };

    const isMobile =
      window.innerWidth < 768 ||
      window.matchMedia('(pointer: coarse)').matches;

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointer.ty = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    const onPointerDown = () => {
      pointer.pulse = 1.0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    observer.observe(container);

    let cleanupRenderer: (() => void) | null = null;

    // 2D Canvas fallback renderer (used automatically on mobile or if WebGL fails/loses context)
    const start2DFallback = () => {
      if (disposed) return;
      container.innerHTML = '';
      const canvas = document.createElement('canvas');
      canvas.className = 'block w-full h-full';
      container.appendChild(canvas);

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const mesh = createSubdividedIcosphere(3); // 1,280 triangles — buttery 60fps on every phone
      const vCount = mesh.positions.length / 3;
      const projX = new Float32Array(vCount);
      const projY = new Float32Array(vCount);
      const projZ = new Float32Array(vCount);
      const projDisp = new Float32Array(vCount);

      let width = 0;
      let height = 0;
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = container.clientWidth || window.innerWidth;
        height = container.clientHeight || window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      const start = performance.now();
      const render2D = (now: number) => {
        if (disposed) return;
        animId = requestAnimationFrame(render2D);
        if (!isVisible) return;

        const elapsed = (now - start) * 0.001;
        pointer.x += (pointer.tx - pointer.x) * 0.055;
        pointer.y += (pointer.ty - pointer.y) * 0.055;
        pointer.pulse *= 0.92;

        ctx.clearRect(0, 0, width, height);

        const radius = Math.min(width, height) * (width < 640 ? 0.42 : 0.44);
        const cx = width / 2;
        const cy = height / 2;

        // Soft dark core glow so sphere has real volumetric presence
        const coreGrad = ctx.createRadialGradient(
          cx - radius * 0.2,
          cy - radius * 0.2,
          radius * 0.1,
          cx,
          cy,
          radius * 1.15
        );
        coreGrad.addColorStop(0, 'rgba(38, 40, 48, 0.92)');
        coreGrad.addColorStop(0.6, 'rgba(14, 15, 20, 0.96)');
        coreGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
        ctx.fill();

        const rotY = elapsed * 0.2 + pointer.x * 0.65;
        const rotX = elapsed * 0.12 + pointer.y * 0.5;
        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);

        for (let i = 0; i < vCount; i++) {
          const ox = mesh.positions[i * 3];
          const oy = mesh.positions[i * 3 + 1];
          const oz = mesh.positions[i * 3 + 2];

          const disp = organicNoiseJs(ox, oy, oz, elapsed) * (1 + pointer.pulse * 0.45);
          const r = 1 + disp;
          let x = ox * r;
          let y = oy * r;
          let z = oz * r;

          const tx = x * cosY - z * sinY;
          const tz = x * sinY + z * cosY;
          x = tx;
          z = tz;

          const ty = y * cosX - z * sinX;
          const tz2 = y * sinX + z * cosX;
          y = ty;
          z = tz2;

          const cam = 3.1;
          const scale = (radius * 2.25) / (cam - z);
          projX[i] = cx + x * scale;
          projY[i] = cy - y * scale;
          projZ[i] = z;
          projDisp[i] = disp;
        }

        // Draw front-facing displaced wireframe edges
        ctx.lineWidth = 0.75;
        const lines = mesh.lineIndices;
        for (let i = 0; i < lines.length; i += 2) {
          const a = lines[i];
          const b = lines[i + 1];
          const avgZ = (projZ[a] + projZ[b]) * 0.5;
          if (avgZ < -0.15) continue; // back-face cull cleanly

          const avgDisp = (projDisp[a] + projDisp[b]) * 0.5;
          const alpha = Math.max(0.08, Math.min(0.68, 0.2 + avgZ * 0.32 + avgDisp * 1.4));
          ctx.strokeStyle = `rgba(215, 220, 232, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(projX[a], projY[a]);
          ctx.lineTo(projX[b], projY[b]);
          ctx.stroke();
        }
      };

      animId = requestAnimationFrame(render2D);
      cleanupRenderer = () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', resize);
      };
    };

    // On mobile touch devices, use the ultra-reliable 60fps 2D Canvas 3D wireframe renderer directly
    // so mobile Chrome NEVER hits WebGL OOM / context-loss white screen!
    if (isMobile) {
      start2DFallback();
    } else {
      const canvas = document.createElement('canvas');
      canvas.className = 'block w-full h-full bg-transparent';
      container.innerHTML = '';
      container.appendChild(canvas);

      const gl = canvas.getContext('webgl', {
        antialias: true,
        alpha: true,
        depth: true,
        powerPreference: 'high-performance',
      });

      if (!gl) {
        start2DFallback();
      } else {
        const mesh = createSubdividedIcosphere(4);

        const vertexSrc = `
          attribute vec3 aPos;
          uniform float uTime;
          uniform vec2 uResolution;
          uniform vec2 uMouse;
          uniform float uPulse;
          uniform float uOffset;
          varying float vDisp;
          varying float vRim;
          varying float vShade;

          float organicNoise(vec3 p, float t) {
            float n = 0.0;
            n += sin(p.x * 4.4 + t * 0.72) * cos(p.y * 4.2 - t * 0.58) * sin(p.z * 4.6 + t * 0.45) * 0.14;
            n += sin(p.x * 7.8 - p.z * 6.9 + t * 0.95) * cos(p.y * 7.4 + t * 0.65) * 0.068;
            n += cos((p.x + p.y + p.z) * 5.2 - t * 0.62) * 0.048;
            n += sin((p.x * 11.2 - p.y * 9.8 + p.z * 10.4) + t * 1.1) * 0.022;
            return n;
          }

          void main() {
            float rotY = uTime * 0.18 + uMouse.x * 0.72;
            float rotX = uTime * 0.11 + uMouse.y * 0.55;

            float cy = cos(rotY), sy = sin(rotY);
            float cx = cos(rotX), sx = sin(rotX);

            vec3 nPos = aPos;
            float disp = organicNoise(nPos, uTime) * (1.0 + uPulse * 0.45);
            float r = 1.0 + disp + uOffset;
            vec3 p = nPos * r;

            p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
            p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);

            vec3 rn = nPos;
            rn = vec3(rn.x * cy - rn.z * sy, rn.y, rn.x * sy + rn.z * cy);
            rn = vec3(rn.x, rn.y * cx - rn.z * sx, rn.y * sx + rn.z * cx);

            vec3 lightDir = normalize(vec3(-0.45 + uMouse.x * 0.5, 0.55 - uMouse.y * 0.4, 0.85));
            vShade = max(dot(rn, lightDir), 0.0);
            vRim = pow(1.0 - max(rn.z, 0.0), 2.1);
            vDisp = disp;

            float aspect = uResolution.x / max(uResolution.y, 1.0);
            float camDist = aspect < 0.85 ? 3.35 : 2.85;
            vec3 viewPos = vec3(p.x, p.y, p.z - camDist);
            float fov = aspect < 0.85 ? 2.15 : 2.08;
            float depth = max(-viewPos.z, 0.1);

            float scaleX = fov / max(aspect, 0.72);
            float scaleY = fov * min(aspect / 0.72, 1.0);
            if (aspect < 1.0) {
              scaleX = fov;
              scaleY = fov * aspect;
            }

            vec2 ndc = vec2(
              (viewPos.x * scaleX) / depth,
              (viewPos.y * scaleY) / depth
            );

            float zNdc = (depth - 0.5) / 5.0 * 2.0 - 1.0;
            gl_Position = vec4(ndc, zNdc, 1.0);
          }
        `;

        const fragSrc = `
          precision mediump float;
          uniform float uMode;
          varying float vDisp;
          varying float vRim;
          varying float vShade;

          void main() {
            float bump = smoothstep(-0.16, 0.16, vDisp);

            if (uMode < 0.5) {
              float core = 0.035 + vShade * 0.10 + bump * 0.065 + vRim * 0.05;
              gl_FragColor = vec4(vec3(core * 0.96, core * 0.98, core * 1.03), 1.0);
            } else {
              float wire = 0.16 + vShade * 0.34 + bump * 0.32 + vRim * 0.34;
              vec3 col = mix(vec3(0.45, 0.47, 0.52), vec3(0.95, 0.96, 1.0), clamp(bump + vRim * 0.4, 0.0, 1.0));
              gl_FragColor = vec4(col, clamp(wire, 0.12, 0.78));
            }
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
        const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
        const prog = vs && fs ? gl.createProgram() : null;

        if (!vs || !fs || !prog) {
          start2DFallback();
        } else {
          gl.attachShader(prog, vs);
          gl.attachShader(prog, fs);
          gl.linkProgram(prog);
          if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            start2DFallback();
          } else {
            gl.useProgram(prog);

            const posBuf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
            gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

            const aPos = gl.getAttribLocation(prog, 'aPos');
            gl.enableVertexAttribArray(aPos);
            gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);

            const triBuf = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.triIndices, gl.STATIC_DRAW);

            const lineBuf = gl.createBuffer();
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineBuf);
            gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.lineIndices, gl.STATIC_DRAW);

            const uTime = gl.getUniformLocation(prog, 'uTime');
            const uResolution = gl.getUniformLocation(prog, 'uResolution');
            const uMouse = gl.getUniformLocation(prog, 'uMouse');
            const uPulse = gl.getUniformLocation(prog, 'uPulse');
            const uOffset = gl.getUniformLocation(prog, 'uOffset');
            const uMode = gl.getUniformLocation(prog, 'uMode');

            const resize = () => {
              const dpr = Math.min(window.devicePixelRatio || 1, 2);
              const w = container.clientWidth || window.innerWidth;
              const h = container.clientHeight || window.innerHeight;
              canvas.width = Math.floor(w * dpr);
              canvas.height = Math.floor(h * dpr);
              gl.viewport(0, 0, canvas.width, canvas.height);
            };
            resize();
            window.addEventListener('resize', resize);

            const onContextLost = (e: Event) => {
              e.preventDefault();
              cancelAnimationFrame(animId);
              window.removeEventListener('resize', resize);
              start2DFallback();
            };
            canvas.addEventListener('webglcontextlost', onContextLost, false);

            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.BACK);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.clearColor(0.02, 0.02, 0.02, 0.0);

            const start = performance.now();
            const render = (now: number) => {
              if (disposed) return;
              animId = requestAnimationFrame(render);
              if (!isVisible) return;

              const elapsed = (now - start) * 0.001;
              pointer.x += (pointer.tx - pointer.x) * 0.055;
              pointer.y += (pointer.ty - pointer.y) * 0.055;
              pointer.pulse *= 0.92;

              gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
              gl.uniform1f(uTime, elapsed);
              gl.uniform2f(uResolution, canvas.width, canvas.height);
              gl.uniform2f(uMouse, pointer.x, pointer.y);
              gl.uniform1f(uPulse, pointer.pulse);

              gl.uniform1f(uMode, 0.0);
              gl.uniform1f(uOffset, 0.0);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
              gl.drawElements(gl.TRIANGLES, mesh.triIndices.length, gl.UNSIGNED_SHORT, 0);

              gl.uniform1f(uMode, 1.0);
              gl.uniform1f(uOffset, 0.0045);
              gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineBuf);
              gl.drawElements(gl.LINES, mesh.lineIndices.length, gl.UNSIGNED_SHORT, 0);
            };

            animId = requestAnimationFrame(render);
            cleanupRenderer = () => {
              cancelAnimationFrame(animId);
              window.removeEventListener('resize', resize);
              canvas.removeEventListener('webglcontextlost', onContextLost);
              gl.deleteBuffer(posBuf);
              gl.deleteBuffer(triBuf);
              gl.deleteBuffer(lineBuf);
              gl.deleteProgram(prog);
              gl.deleteShader(vs);
              gl.deleteShader(fs);
            };
          }
        }
      }
    }

    return () => {
      disposed = true;
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      if (cleanupRenderer) cleanupRenderer();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full bg-[#050505]"
    />
  );
}
