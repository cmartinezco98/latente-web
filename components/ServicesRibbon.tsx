'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lang } from '@/lib/types';

/*
 * Featured projects ribbon (inspired by animaticss.com): one project per service.
 * The covers are sheets wrapped around an invisible horizontal axis — a spiral that
 * turns around the line of text running through the middle (sheets in front hide the
 * text, sheets behind are hidden by it). Hovering a sheet pulls it out of the spiral:
 * it flattens, stops and sits still in the centre. Plain WebGL, no extra libraries.
 */

type Slide = { service: { es: string; en: string }; project: string; title: string; img: string };

const SLIDES: Slide[] = [
  { service: { es: 'Branding', en: 'Branding' },                  project: 'jolgorio',             title: 'Jolgorio',                 img: '/assets/portfolio/galeria/20-jolgorio.webp' },
  { service: { es: 'Diseño editorial', en: 'Editorial design' },  project: 'revista-indice',       title: 'Revista Índice',           img: '/assets/portfolio/galeria/04-revista-indice.webp' },
  { service: { es: 'Diseño web', en: 'Web design' },              project: 'entre-nubes',          title: 'Entre nubes y eucaliptos', img: '/assets/portfolio/entre-nubes/website-mockup.webp' },
  { service: { es: 'Fotografía', en: 'Photography' },             project: 'tanto-y-mas',          title: 'Tanto y más',              img: '/assets/portfolio/galeria/02-tanto-y-mas.webp' },
  { service: { es: 'Contenido & Redes', en: 'Content & Social' }, project: 'mieliflora',           title: 'MieliFlora',               img: '/assets/portfolio/galeria/13-mieliflora.webp' },
  { service: { es: 'Experiencia', en: 'Experience' },             project: 'merch-cultura-caribe', title: 'Merch cultura Caribe',     img: '/assets/portfolio/galeria/19-merch-cultura-caribe.webp' },
];

// camera: perspective, eye at z = 6 looking down −z
const PROJ = `
uniform float uAspect;
vec4 project(vec3 p) {
  float w = (6.0 - p.z) * 0.5;
  return vec4(p.x * 2.2 / uAspect, p.y * 2.2, -p.z * 0.1 * w, w);
}`;

const VERT = `
attribute vec2 aPos;          // sheet coords −0.5…0.5
uniform float uX;             // sheet centre along the axis
uniform float uTime;
uniform vec2 uSize;           // sheet size (world units)
uniform float uR;             // radius of the spiral
uniform float uK;             // how fast the spiral turns along x
uniform float uFlat;          // 0 = in the spiral, 1 = flat and still in the centre
varying vec2 vUv;
${PROJ}
void main() {
  float xw = aPos.x * uSize.x + uX;
  // each sheet is wrapped around the axis; its angle also changes along x, so it twists
  float th = uK * xw + uTime + aPos.y * uSize.y / uR;
  vec3 hel = vec3(xw, uR * sin(th), uR * cos(th));
  vec3 fl = vec3(aPos.x * uSize.x * 1.15, aPos.y * uSize.y * 1.15, 1.4);
  float f = uFlat * uFlat * (3.0 - 2.0 * uFlat);
  vec3 p = mix(hel, fl, f);
  vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);
  gl_Position = project(p);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D uTex;       // project image (shown when the sheet is pulled out)
uniform sampler2D uLabel;     // service name card (shown while it spins)
uniform float uMix;           // 0 = label, 1 = project
uniform vec2 uCrop;           // object-fit: cover
uniform vec3 uBack;           // colour of the back of the sheet
uniform vec2 uSz;             // sheet size, for the rounded corners
varying vec2 vUv;
void main() {
  // rounded corners (same feel as the cards on the rest of the site)
  vec2 q = abs(vUv - 0.5) * uSz;
  float rad = 0.12;
  vec2 d = q - (uSz * 0.5 - rad);
  if (d.x > 0.0 && d.y > 0.0 && length(d) > rad) discard;
  if (gl_FrontFacing) {
    vec3 img = texture2D(uTex, (vUv - 0.5) * uCrop + 0.5).rgb;
    vec3 lab = texture2D(uLabel, vUv).rgb;
    gl_FragColor = vec4(mix(lab, img, uMix), 1.0);
  } else {
    gl_FragColor = vec4(uBack, 1.0);
  }
}`;

// line of text through the middle (a strip at z = 0, on the axis)
const TVERT = `
attribute vec2 aPos;
uniform float uHalfW;
uniform float uH;
varying vec2 vUv;
${PROJ}
void main() {
  vUv = vec2(aPos.x + 0.5, 0.5 - aPos.y);
  gl_Position = project(vec3(aPos.x * uHalfW * 2.0, aPos.y * uH, 0.0));
}`;
const TFRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform float uShift;
uniform float uRepeat;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(uTex, vec2(fract(vUv.x * uRepeat + uShift), vUv.y));
  if (c.a < 0.02) discard;
  gl_FragColor = c;
}`;

export default function ServicesRibbon({ lang, onOpenProject, items }: { lang: Lang; onOpenProject?: (id: string) => void; items?: readonly string[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [hovering, setHovering] = useState(false);
  const [ok, setOk] = useState(true);
  const activeRef = useRef(0);
  const openRef = useRef(onOpenProject);
  openRef.current = onOpenProject;
  const N = SLIDES.length;
  const itemsKey = items?.join('|') ?? '';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) { setOk(false); return; }

    const mk = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
    };
    const prog = mk(VERT, FRAG), tprog = mk(TVERT, TFRAG);
    if (!prog || !tprog) { setOk(false); return; }

    // subdivided sheet
    const SX = 56, SY = 28, verts: number[] = [];
    for (let j = 0; j < SY; j++) for (let i = 0; i < SX; i++) {
      const x0 = i / SX - 0.5, x1 = (i + 1) / SX - 0.5, y0 = j / SY - 0.5, y1 = (j + 1) / SY - 0.5;
      verts.push(x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1);
    }
    const sheetBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sheetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    const quadBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]), gl.STATIC_DRAW);

    const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const u = {
      x: U(prog, 'uX'), time: U(prog, 'uTime'), size: U(prog, 'uSize'), r: U(prog, 'uR'), k: U(prog, 'uK'),
      flat: U(prog, 'uFlat'), sz: U(prog, 'uSz'), aspect: U(prog, 'uAspect'), crop: U(prog, 'uCrop'), tex: U(prog, 'uTex'), back: U(prog, 'uBack'), label: U(prog, 'uLabel'), mix: U(prog, 'uMix'),
    };
    const tu = { aspect: U(tprog, 'uAspect'), halfW: U(tprog, 'uHalfW'), h: U(tprog, 'uH'), tex: U(tprog, 'uTex'), shift: U(tprog, 'uShift'), repeat: U(tprog, 'uRepeat') };
    gl.enable(gl.DEPTH_TEST);

    const textures: ({ tex: WebGLTexture; ar: number } | null)[] = SLIDES.map(() => null);
    SLIDES.forEach((s, i) => {
      const img = new Image();
      img.onload = () => {
        const t = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        textures[i] = { tex: t, ar: img.width / img.height };
      };
      img.src = s.img;
    });

    // service-name cards for the spinning sheets (same aspect as a sheet)
    const LABEL_COLORS = [
      { bg: '#7972FA', fg: '#FFFFFF' }, { bg: '#EDFB8C', fg: '#050504' }, { bg: '#DCD0FC', fg: '#050504' },
    ];
    const labels: WebGLTexture[] = [];
    const drawLabels = () => {
      SLIDES.forEach((sl, i) => {
        const c = document.createElement('canvas'); c.width = 1000; c.height = 800;
        const x = c.getContext('2d')!;
        const col = LABEL_COLORS[i % LABEL_COLORS.length];
        x.fillStyle = col.bg; x.fillRect(0, 0, 1000, 800);
        x.fillStyle = col.fg; x.textBaseline = 'alphabetic';
        x.font = '600 34px Poppins, sans-serif';
        x.globalAlpha = 0.75; x.fillText(String(i + 1).padStart(2, '0'), 64, 100); x.globalAlpha = 1;
        // big service name, wrapped onto lines that fit
        const words = sl.service[lang].split(' ');
        let size = 150, lines: string[] = [];
        for (; size > 60; size -= 6) {
          x.font = `600 ${size}px Poppins, sans-serif`;
          lines = []; let cur = '';
          words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 870 && cur) { lines.push(cur); cur = w; } else cur = t; });
          lines.push(cur);
          if (lines.length * size * 1.0 < 520 && lines.every((l) => x.measureText(l).width <= 870)) break;
        }
        const lh = size * 0.98;
        lines.forEach((l, k) => x.fillText(l, 64, 800 - 120 - (lines.length - 1 - k) * lh));
        x.font = '500 30px Poppins, sans-serif'; x.globalAlpha = 0.8;
        x.fillText(lang === 'es' ? 'Ver proyecto ↗' : 'See project ↗', 64, 800 - 56); x.globalAlpha = 1;
        const t = labels[i] ?? gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        labels[i] = t;
      });
    };
    drawLabels();
    document.fonts?.ready.then(drawLabels);

    // text strip texture (2048×64 so it can repeat seamlessly)
    const tcan = document.createElement('canvas'); tcan.width = 2048; tcan.height = 64;
    const tctx = tcan.getContext('2d')!;
    const textTex = gl.createTexture()!;
    let textFor = -1;
    const drawText = (i: number) => {
      const s = SLIDES[i];
      // with `items` (the home services carousel) the strip is that list, otherwise the project
      const label = items?.length
        ? items.map((x) => x.toUpperCase()).join('  ·  ') + '  ·  '
        : `${s.title.toUpperCase()}  ·  ${s.service[lang].toUpperCase()}  ·  `;
      tctx.clearRect(0, 0, 2048, 64);
      tctx.font = '600 34px Poppins, sans-serif';
      const w = tctx.measureText(label).width;
      const reps = Math.max(1, Math.round(2048 / w));
      const sx = 2048 / (reps * w);                        // stretch a hair so it tiles exactly
      tctx.save(); tctx.scale(sx, 1);
      tctx.fillStyle = '#050504'; tctx.textBaseline = 'middle';
      for (let r = 0; r < reps; r++) tctx.fillText(label, r * w, 34);
      tctx.restore();
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tcan);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textFor = i;
    };
    document.fonts?.ready.then(() => { textFor = -1; });

    const PW = 2.0, PH = 1.6, GAP = 0.7, R = 0.85, K = 0.8;
    const flat = SLIDES.map(() => 0);
    let hovered = -1, offset = 0, spin = 0, raf = 0, cand = -1, candSince = 0;
    let pointer: { x: number; y: number } | null = null;
    let dragging = false, lastX = 0, vel = 0, moved = 0, touch = false;
    const span = N * (PW + GAP);

    const pos = (i: number, scale: number) => {
      let x = (i * (PW + GAP) + offset) % span;
      if (x < -span / 2) x += span;
      if (x > span / 2) x -= span;
      return x * scale;
    };
    // project a point of sheet i exactly like the vertex shader does → [ndcX, ndcY, z]
    const projPt = (i: number, ax: number, ay: number, aspect: number, scale: number) => {
      const sx = PW * scale, sy = PH * scale, r = R * scale;
      const xw = ax * sx + pos(i, scale);
      const th = K * xw + spin + ay * sy / r;
      const y = r * Math.sin(th), z = r * Math.cos(th);
      const w = (6 - z) * 0.5;
      return [xw * 2.2 / aspect / w, y * 2.2 / w, z];
    };
    const inTri = (px: number, py: number, a: number[], b: number[], c: number[]) => {
      const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]);
      const d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]);
      const d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const GX = 16, GY = 8;
    const hitSheet = (px: number, py: number, aspect: number, scale: number) => {
      let best = -1, bz = -1e9;
      for (let i = 0; i < N; i++) {
        if (Math.abs(pos(i, scale) - px * aspect * 3 / 2.2) > PW * scale * 1.5) continue;
        for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
          const x0 = gx / GX - 0.5, x1 = (gx + 1) / GX - 0.5, y0 = gy / GY - 0.5, y1 = (gy + 1) / GY - 0.5;
          const a = projPt(i, x0, y0, aspect, scale), b = projPt(i, x1, y0, aspect, scale);
          const c = projPt(i, x1, y1, aspect, scale), d = projPt(i, x0, y1, aspect, scale);
          if (inTri(px, py, a, b, c) || inTri(px, py, a, c, d)) {
            const z = (a[2] + c[2]) / 2;
            if (z > bz) { bz = z; best = i; }
          }
        }
      }
      return best;
    };
    const ndc = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 };
    };
    const onMove = (e: PointerEvent) => {
      touch = e.pointerType === 'touch';
      pointer = ndc(e);
      if (dragging) {
        const dx = (e.clientX - lastX) / canvas.clientWidth * 7;
        lastX = e.clientX; offset += dx; vel = dx; moved += Math.abs(dx);
      }
    };
    const onLeave = () => { if (!dragging) pointer = null; };
    const onDown = (e: PointerEvent) => { touch = e.pointerType === 'touch'; dragging = true; moved = 0; lastX = e.clientX; pointer = ndc(e); };
    const onUp = () => {
      if (dragging && moved < 0.05) {
        if (hovered >= 0 && flat[hovered] > 0.6) openRef.current?.(SLIDES[hovered].project);
        else tapPick = true;                               // a click / tap pulls the sheet out right away
      }
      dragging = false;
      if (touch && !tapPick) pointer = null;
    };
    let tapPick = false;
    // trackpad / wheel sideways moves the ribbon (fast); vertical page scroll gives it a push too
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        vel += -e.deltaX / canvas.clientWidth * 1.6;
      }
    };
    let lastScroll = window.scrollY;
    const onScroll = () => {
      const d = window.scrollY - lastScroll; lastScroll = window.scrollY;
      const r = canvas.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) vel += -d / canvas.clientWidth * 0.9;
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', onScroll, { passive: true });
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);

    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(now - last, 50) / 1000; last = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const aspect = w / h;
      const scale = w < 720 ? 0.85 : 1;

      // which sheet is under the pointer
      const flatHalfW = (PW * scale * 1.15 / 2) * 2.2 / aspect / ((6 - 1.4) * 0.5);
      const flatHalfH = (PH * scale * 1.15 / 2) * 2.2 / ((6 - 1.4) * 0.5);
      if (!pointer || (dragging && moved > 0.05)) { hovered = -1; }
      else if (hovered >= 0 && flat[hovered] > 0.3) {
        // keep it out while the cursor is on the flat card OR still on the spot it came from
        // (sheets at the edges fly to the centre, away from the cursor — that made them bounce)
        const onFlat = Math.abs(pointer.x) <= flatHalfW && Math.abs(pointer.y) <= flatHalfH;
        if (!onFlat && hitSheet(pointer.x, pointer.y, aspect, scale) !== hovered) { hovered = -1; tapPick = false; cand = -1; }
      } else if (!touch || tapPick) {
        // real hit-test: only the sheet actually under the cursor (front-most wins)
        // …and only after resting on it a moment, so just passing over doesn't pull it out
        const hit = hitSheet(pointer.x, pointer.y, aspect, scale);
        if (hit !== cand) { cand = hit; candSince = now; }
        hovered = hit >= 0 && (now - candSince > 160 || tapPick) ? hit : -1;
      }
      flat.forEach((f, i) => { flat[i] = f + ((i === hovered ? 1 : 0) - f) * Math.min(1, dt * 6); });
      const anyFlat = Math.max(...flat);

      // motion: drift + spin, both pause while a sheet is pulled out
      if (!dragging) { vel = Math.max(-0.6, Math.min(0.6, vel)) * 0.94; offset += vel - dt * 0.25 * (1 - anyFlat); }
      spin += dt * 0.6 * (1 - anyFlat);

      // which project the counter and text show
      let act = hovered;
      if (act < 0) { let bd = 1e9; SLIDES.forEach((_, i) => { const d = Math.abs(pos(i, scale)); if (d < bd) { bd = d; act = i; } }); }
      if (act !== activeRef.current) { activeRef.current = act; setActive(act); }
      setHovering((v) => (v !== (hovered >= 0) ? hovered >= 0 : v));

      // text strip
      if (items?.length ? textFor < 0 : textFor !== act) drawText(act);
      const halfW = aspect * 3 / 2.2;
      const th = 0.16 * scale;
      gl.useProgram(tprog);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      const ta = gl.getAttribLocation(tprog, 'aPos'); gl.enableVertexAttribArray(ta); gl.vertexAttribPointer(ta, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(tu.aspect, aspect); gl.uniform1f(tu.halfW, halfW); gl.uniform1f(tu.h, th);
      gl.uniform1f(tu.repeat, (halfW * 2) / (th * 2048 / 64)); gl.uniform1f(tu.shift, now / 1000 * 0.03);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textTex); gl.uniform1i(tu.tex, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // sheets
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, sheetBuf);
      const a = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(u.aspect, aspect); gl.uniform1f(u.time, spin);
      gl.uniform2f(u.size, PW * scale, PH * scale); gl.uniform2f(u.sz, PW, PH); gl.uniform1f(u.r, R * scale); gl.uniform1f(u.k, K);
      gl.uniform3f(u.back, 0.9, 0.9, 0.88);                   // light grey back of the sheet (Latente --line)
      const order = SLIDES.map((_, i) => i).sort((p, q) => flat[p] - flat[q]); // the pulled-out one last, on top
      order.forEach((i) => {
        const t = textures[i]; if (!t) return;
        const planeAr = PW / PH;
        gl.uniform2f(u.crop, t.ar > planeAr ? planeAr / t.ar : 1, t.ar > planeAr ? 1 : t.ar / planeAr);
        gl.uniform1f(u.x, pos(i, scale));
        gl.uniform1f(u.flat, flat[i]);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(u.tex, 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, labels[i]); gl.uniform1i(u.label, 1);
        const mx = Math.min(1, Math.max(0, (flat[i] - 0.25) / 0.5));
        gl.uniform1f(u.mix, mx * mx * (3 - 2 * mx));
        if (flat[i] > 0.02) gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [N, lang, itemsKey]);

  const s = SLIDES[active];

  return (
    <section className="ribbon" aria-label={lang === 'es' ? 'Proyectos destacados' : 'Featured projects'}>
      <div className="ribbon__stage">
        {ok ? (
          <canvas ref={canvasRef} className={`ribbon__canvas${hovering ? ' is-hover' : ''}`} aria-label={s.title} />
        ) : (
          <div className="ribbon__fallback">
            {SLIDES.map((x) => <img key={x.project} src={x.img} alt={x.title} />)}
          </div>
        )}
      </div>
    </section>
  );
}
