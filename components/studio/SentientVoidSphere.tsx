'use client';

import React, { useEffect, useRef } from 'react';

/**
 * High-subdivision 3D WebGL Sentient Displaced Wireframe Icosphere
 * modeled after the Brutalist Void Portfolio Template (0brPGNpjNkt).
 * Renders a dark matte obsidian core occluded properly with depth testing
 * overlaid with a crisp silver-charcoal triangulated wireframe mesh that
 * breathes organically and tracks the user's cursor in real time.
 */
function createSubdividedIcosphere(subdivisions: number) {
  const t = (1 + Math.sqrt(5)) / 2;
  const vertices: number[] = [
    -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t, 0,
    0, -1, t, 0, 1, t, 0, -1, -t, 0, 1, -t,
    t, 0, -1, t, 0, 1, -t, 0, -1, -t, 0, 1,
  ];

  // Normalize initial icosahedron vertices onto unit sphere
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

  // Deduplicate unique triangle edges for clean WebGL LINES wireframe pass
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

export function SentientVoidSphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    let animId = 0;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, pulse: 0 };

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onPointerDown = () => {
      pointer.pulse = 1.0;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener('resize', resize);

    // 4 subdivisions = 5,120 crisp organic triangles & 7,680 unique wireframe edges (fits Uint16!)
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

      // Smooth 3D organic undulating displacement (coral / sentient void aesthetic)
      float organicNoise(vec3 p, float t) {
        float n = 0.0;
        n += sin(p.x * 4.4 + t * 0.72) * cos(p.y * 4.2 - t * 0.58) * sin(p.z * 4.6 + t * 0.45) * 0.14;
        n += sin(p.x * 7.8 - p.z * 6.9 + t * 0.95) * cos(p.y * 7.4 + t * 0.65) * 0.068;
        n += cos((p.x + p.y + p.z) * 5.2 - t * 0.62) * 0.048;
        n += sin((p.x * 11.2 - p.y * 9.8 + p.z * 10.4) + t * 1.1) * 0.022;
        return n;
      }

      void main() {
        // Rotate sphere continuously + sentiently lean toward cursor
        float rotY = uTime * 0.18 + uMouse.x * 0.72;
        float rotX = uTime * 0.11 + uMouse.y * 0.55;

        float cy = cos(rotY), sy = sin(rotY);
        float cx = cos(rotX), sx = sin(rotX);

        vec3 nPos = aPos;
        float disp = organicNoise(nPos, uTime) * (1.0 + uPulse * 0.45);
        float r = 1.0 + disp + uOffset;
        vec3 p = nPos * r;

        // Apply Y rotation
        p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
        // Apply X rotation
        p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);

        // Estimate lighting normal after rotation
        vec3 rn = nPos;
        rn = vec3(rn.x * cy - rn.z * sy, rn.y, rn.x * sy + rn.z * cy);
        rn = vec3(rn.x, rn.y * cx - rn.z * sx, rn.y * sx + rn.z * cx);

        vec3 lightDir = normalize(vec3(-0.45 + uMouse.x * 0.5, 0.55 - uMouse.y * 0.4, 0.85));
        vShade = max(dot(rn, lightDir), 0.0);
        vRim = pow(1.0 - max(rn.z, 0.0), 2.1);
        vDisp = disp;

        // Perspective projection that adapts cleanly to portrait mobile, tablet, and widescreen desktop
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        float camDist = aspect < 0.85 ? 3.35 : 2.85;
        vec3 viewPos = vec3(p.x, p.y, p.z - camDist);
        float fov = aspect < 0.85 ? 2.15 : 2.08;
        float depth = max(-viewPos.z, 0.1);

        float scaleX = fov / max(aspect, 0.72);
        float scaleY = fov * min(aspect / 0.72, 1.0);
        if (aspect < 1.0) {
          // Keep sphere circular and nicely framed inside narrow phone screens
          scaleX = fov;
          scaleY = fov * aspect;
        }

        vec2 ndc = vec2(
          (viewPos.x * scaleX) / depth,
          (viewPos.y * scaleY) / depth
        );

        // Map view depth to [-1, 1] for WebGL depth buffer occlusion
        float zNdc = (depth - 0.5) / 5.0 * 2.0 - 1.0;
        gl_Position = vec4(ndc, zNdc, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      uniform int uMode;
      varying float vDisp;
      varying float vRim;
      varying float vShade;

      void main() {
        float bump = smoothstep(-0.16, 0.16, vDisp);

        if (uMode == 0) {
          // Solid dark obsidian inner surface (blocks back-side wireframe cleanly!)
          float core = 0.035 + vShade * 0.10 + bump * 0.065 + vRim * 0.05;
          gl_FragColor = vec4(vec3(core * 0.96, core * 0.98, core * 1.03), 1.0);
        } else {
          // Crisp triangulated wireframe mesh glowing along raised organic ridges & rim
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
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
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

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0.02, 0.02, 0.02, 1.0); // #050505 void

    const start = performance.now();

    const render = (now: number) => {
      const elapsed = (now - start) * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;
      pointer.pulse *= 0.92;

      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform2f(uMouse, pointer.x, pointer.y);
      gl.uniform1f(uPulse, pointer.pulse);

      // Pass 1: Solid dark displaced core (populates depth buffer for crisp occlusion)
      gl.uniform1i(uMode, 0);
      gl.uniform1f(uOffset, 0.0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triBuf);
      gl.drawElements(gl.TRIANGLES, mesh.triIndices.length, gl.UNSIGNED_SHORT, 0);

      // Pass 2: Slightly expanded crisp triangulated wireframe overlay
      gl.uniform1i(uMode, 1);
      gl.uniform1f(uOffset, 0.0045);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineBuf);
      gl.drawElements(gl.LINES, mesh.lineIndices.length, gl.UNSIGNED_SHORT, 0);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(triBuf);
      gl.deleteBuffer(lineBuf);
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
