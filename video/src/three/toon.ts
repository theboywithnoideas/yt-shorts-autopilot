import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const grad = (() => {
  const d = new Uint8Array([168, 168, 168, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 2, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();

// Painterly albedo variation: soft blotches + fine brush strokes, multiplied with each part's colour.
function makePaint(size: number, seed: number, strokes: number, dark: number, grass = false) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d')!;
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, size, size);
  if (!grass) {
    for (let i = 0; i < strokes; i++) {
      const y = r() * size, x = r() * size, l = size * (0.15 + r() * 0.45), amp = size * 0.004 * (r() - 0.5);
      const v = Math.round(255 * (1 - dark * r())); c.strokeStyle = `rgba(${v},${v - 5},${v - 12},${0.18 + r() * 0.3})`;
      c.lineWidth = size * (0.002 + r() * 0.004);
      for (const ox of [-size, 0, size]) { c.beginPath(); c.moveTo(x + ox, y); c.bezierCurveTo(x + ox + l / 3, y + amp, x + ox + l * 2 / 3, y - amp, x + ox + l, y + amp * 0.5); c.stroke(); }
    }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  for (let i = 0; i < 70; i++) {
    const x = r() * size, y = r() * size, rad = size * (0.05 + r() * 0.2); const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const v = Math.round(255 * (1 - dark * r())); g.addColorStop(0, `rgba(${v},${v - 6},${v - 14},0.5)`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { c.save(); c.translate(ox, oy); c.fillRect(x - rad, y - rad, rad * 2, rad * 2); c.restore(); }
  }
  for (let i = 0; i < strokes; i++) {
    const x = r() * size, y = r() * size, l = size * (grass ? 0.02 + r() * 0.03 : 0.03 + r() * 0.08), a = grass ? -Math.PI / 2 + (r() - 0.5) * 0.8 : (r() - 0.5) * 0.5;
    const v = Math.round(255 * (1 - dark * 0.8 * r())); c.strokeStyle = `rgba(${v},${v - 4},${v - 12},${0.25 + r() * 0.35})`;
    c.lineWidth = size * (grass ? 0.004 : 0.006); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
let paintTex: THREE.Texture | null = null;
let groundTexs = new Map<number, THREE.Texture>();
export function groundTex(repeat: number) {
  let t = groundTexs.get(repeat);
  if (!t) { t = makePaint(512, 99, 1400, 0.2, true); t.repeat.set(repeat, repeat); groundTexs.set(repeat, t); }
  return t;
}
const matCache = new Map<string, THREE.Material>();
export function toonMat(color: string, emissive = 0): THREE.Material {
  const k = color + '|' + emissive;
  let m = matCache.get(k);
  if (!m) {
    if (!paintTex) paintTex = makePaint(1024, 7, 700, 0.2);
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: grad, map: paintTex,
      emissive: new THREE.Color(color), emissiveIntensity: emissive, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    matCache.set(k, m);
  }
  return m;
}

export const INK = '#120d14';
const outlineCache = new Map<number, THREE.ShaderMaterial>();
// Screen-space constant-width inverted-hull outline.
export function outlineMat(px: number, resY: number): THREE.ShaderMaterial {
  const k = Math.round(px * 100) + resY * 1000;
  let m = outlineCache.get(k);
  if (!m) {
    m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { uPx: { value: px }, uRes: { value: resY }, uColor: { value: new THREE.Color(INK) } },
      vertexShader: `uniform float uPx; uniform float uRes;
        void main(){
          vec4 clip = projectionMatrix * modelViewMatrix * vec4(position,1.0);
          vec3 n = normalize(normalMatrix * normal);
          vec4 cn = projectionMatrix * vec4(n, 0.0);
          vec2 dir = normalize(cn.xy + 1e-6);
          clip.xy += dir * (uPx * 2.0 / uRes) * clip.w;
          gl_Position = clip;
        }`,
      fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor,1.0); }`,
    });
    outlineCache.set(k, m);
  }
  return m;
}

export type Shape = 'box' | 'cyl' | 'cone' | 'sphere' | 'torus' | 'pyr' | 'hemi' | 'head';
const geoCache = new Map<string, { g: THREE.BufferGeometry; o: THREE.BufferGeometry; e: THREE.BufferGeometry }>();
export function geo(shape: Shape) {
  let e = geoCache.get(shape);
  if (!e) {
    let g: THREE.BufferGeometry;
    switch (shape) {
      case 'box': g = new THREE.BoxGeometry(1, 1, 1); break;
      case 'cyl': g = new THREE.CylinderGeometry(0.5, 0.5, 1, 20); break;
      case 'cone': g = new THREE.ConeGeometry(0.5, 1, 20); break;
      case 'pyr': g = new THREE.ConeGeometry(0.7071, 1, 4); g.rotateY(Math.PI / 4); break;
      case 'sphere': g = new THREE.SphereGeometry(0.5, 24, 16); break;
      case 'hemi': g = new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); break;
      case 'torus': g = new THREE.TorusGeometry(0.4, 0.1, 10, 28); break;
      case 'head': { // block-avatar head: a cylinder with well-rounded top and bottom edges
        const pts: THREE.Vector2[] = [], r = 0.5, c = 0.2;
        pts.push(new THREE.Vector2(0, -0.5));
        for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - c + Math.cos(a) * c, -0.5 + c + Math.sin(a) * c)); }
        for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(r - c + Math.cos(a) * c, 0.5 - c + Math.sin(a) * c)); }
        pts.push(new THREE.Vector2(0, 0.5));
        g = new THREE.LatheGeometry(pts, 28); break;
      }
    }
    const o = g.clone(); o.deleteAttribute('normal'); o.deleteAttribute('uv');
    const om = mergeVertices(o); om.computeVertexNormals();
    e = { g, o: om, e: new THREE.EdgesGeometry(g, 35) };
    geoCache.set(shape, e);
  }
  return e;
}

const stripeCache = new Map<string, THREE.Material>();
// Horizontal stripe shirt material (n stripe pairs per face), toon-shaded.
export function stripeMat(c1: string, c2: string, n = 7): THREE.Material {
  const k = c1 + c2 + n; let m = stripeCache.get(k);
  if (!m) {
    const cv = document.createElement('canvas'); cv.width = 16; cv.height = 256; const x = cv.getContext('2d')!;
    for (let i = 0; i < n * 2; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(0, (i * 256) / (n * 2), 16, 256 / (n * 2) + 1); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); stripeCache.set(k, m);
  }
  return m;
}

const outfitCache = new Map<string, THREE.Material>();
export type Outfit = 'plain' | 'stripes' | 'trim' | 'jacket' | 'twotone' | 'plaid' | 'floral' | 'robe' | 'hoodie' | 'overalls' | 'roman' | 'marpat';
export interface OutfitOpts { kind: Outfit; c1: string; c2: string; skin: string; sleeves?: 'long' | 'short'; shoes?: string; pants?: string }
// Clothing textures for block avatars. Canvas top = top of the limb/torso.
export function outfitMat(part: 'torso' | 'arm' | 'leg', o: OutfitOpts): THREE.Material {
  const k = [part, o.kind, o.c1, o.c2, o.skin, o.sleeves, o.shoes, o.pants].join('|'); let m = outfitCache.get(k);
  if (m) return m;
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!;
  const dark = (c: string, f: number) => '#' + new THREE.Color(c).multiplyScalar(f).getHexString();
  let sd = 0; for (const ch of k) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const base = part === 'leg' ? (o.pants ?? o.c1) : o.c1;
  x.fillStyle = base; x.fillRect(0, 0, N, N);
  const camo = () => { const cols = ['#5b6b3a', '#7a7550', '#3f4a2a', '#8f8460', '#2f3522'];
    for (let i = 0; i < 700; i++) { x.fillStyle = cols[Math.floor(rnd() * cols.length)]; const w = 4 + Math.floor(rnd() * 3) * 4; x.fillRect(Math.floor(rnd() * 32) * 4, Math.floor(rnd() * 32) * 4, w, 4 + Math.floor(rnd() * 2) * 4); } };
  if (o.kind === 'marpat') {
    camo();
    if (part === 'arm') { x.fillStyle = '#2a2620'; x.fillRect(0, N * 0.82, N, N * 0.18); }          // gloves
    if (part === 'leg') { x.fillStyle = '#8a7350'; x.fillRect(0, N * 0.84, N, N * 0.16); x.fillStyle = '#5e4c33'; x.fillRect(0, N * 0.84, N, 3); } // boots
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); outfitCache.set(k, m); return m;
  }
  if (o.kind === 'roman') {
    const steel = '#b9bec7', steelD = '#7d838e', red = o.c1, leather = '#6b4a2b';
    if (part === 'torso') {  // lorica segmentata over a red tunic
      x.fillStyle = red; x.fillRect(0, 0, N, N);
      for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? steel : '#c9ced6'; x.fillRect(0, i * N * 0.11, N, N * 0.11); x.fillStyle = steelD; x.fillRect(0, (i + 1) * N * 0.11 - 3, N, 3); }
      x.fillStyle = leather; x.fillRect(0, N * 0.66, N, N * 0.08); x.fillStyle = '#d9b44a'; x.fillRect(N * 0.46, N * 0.67, N * 0.08, N * 0.06);
      x.fillStyle = leather; for (let i = 0; i < 8; i++) x.fillRect(i * N / 8 + 3, N * 0.74, N / 8 - 6, N * 0.26);  // pteruges strips
    } else if (part === 'arm') {
      x.fillStyle = steel; x.fillRect(0, 0, N, N * 0.34);
      for (let i = 0; i < 3; i++) { x.fillStyle = steelD; x.fillRect(0, (i + 1) * N * 0.11 - 3, N, 3); }
      x.fillStyle = red; x.fillRect(0, N * 0.34, N, N * 0.14); x.fillStyle = o.skin; x.fillRect(0, N * 0.48, N, N * 0.52);
      x.fillStyle = leather; x.fillRect(0, N * 0.68, N, N * 0.08);  // leather wrist guard
    } else {
      x.fillStyle = red; x.fillRect(0, 0, N, N * 0.22); x.fillStyle = o.skin; x.fillRect(0, N * 0.22, N, N * 0.78);
      x.fillStyle = leather; for (let i = 0; i < 5; i++) x.fillRect(0, N * (0.66 + i * 0.065), N, 4);  // caligae straps
      x.fillRect(0, N * 0.92, N, N * 0.08);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); outfitCache.set(k, m); return m;
  }
  const flower = (cx: number, cy: number, r: number) => { x.fillStyle = o.c2;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, r * 0.55, r * 0.32, a, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = dark(o.c1, 0.75); x.beginPath(); x.arc(cx, cy, r * 0.2, 0, Math.PI * 2); x.fill(); };
  if (part === 'leg') {
    if (o.kind === 'robe') { x.fillStyle = o.c1; x.fillRect(0, 0, N, N); x.fillStyle = '#f6f2ee'; x.fillRect(0, N * 0.78, N, N * 0.1); }
    if (o.kind === 'overalls') { x.fillStyle = o.c2; x.fillRect(0, 0, N, N); }
    if (o.kind === 'trim') { x.fillStyle = o.c2; x.fillRect(0, N * 0.86, N, N * 0.06); }
    x.fillStyle = o.shoes ?? dark(base, 0.35); x.fillRect(0, N * 0.88, N, N * 0.12);
    if (o.shoes && o.shoes.toLowerCase() > '#c') { x.fillStyle = '#222'; x.fillRect(0, N * 0.88, N, 3); }
  } else {
    switch (o.kind) {
      case 'stripes': for (let i = 0; i < 14; i += 2) { x.fillStyle = o.c2; x.fillRect(0, (i * N) / 14, N, N / 14 + 1); } break;
      case 'plaid':
        x.globalAlpha = 0.55; x.fillStyle = o.c2;
        for (let i = 0; i < 6; i++) { x.fillRect((i + 0.3) * N / 6, 0, 4, N); x.fillRect(0, (i + 0.3) * N / 6, N, 4); }
        x.globalAlpha = 0.25; for (let i = 0; i < 6; i++) { x.fillRect((i + 0.6) * N / 6, 0, 10, N); x.fillRect(0, (i + 0.6) * N / 6, N, 10); }
        x.globalAlpha = 1; break;
      case 'floral': for (let i = 0; i < 9; i++) flower(rnd() * N, rnd() * N, 10 + rnd() * 8); break;
      case 'trim': x.fillStyle = o.c2; x.fillRect(0, N * 0.9, N, N * 0.1);
        if (part === 'torso') { x.fillRect(0, 0, N, N * 0.07); for (let i = 0; i < 4; i++) x.fillRect(N * 0.54, N * (0.2 + i * 0.18), 8, 8); x.fillRect(N * 0.5, 0, 3, N); } break;
      case 'robe': x.fillStyle = '#f6f2ee'; if (part === 'torso') { x.fillRect(N * 0.4, 0, N * 0.2, N); for (let i = 0; i < 4; i++) { x.fillStyle = '#e9d7a8'; x.fillRect(N * 0.47, N * (0.15 + i * 0.2), 7, 7); x.fillStyle = '#f6f2ee'; } }
        else x.fillRect(0, N * 0.55, N, N * 0.14); break;
      case 'hoodie': if (part === 'torso') { x.fillStyle = dark(o.c1, 0.8); x.fillRect(N * 0.25, N * 0.55, N * 0.5, N * 0.25); x.fillStyle = o.c2; x.fillRect(N * 0.38, N * 0.05, 4, N * 0.3); x.fillRect(N * 0.6, N * 0.05, 4, N * 0.3); } break;
      case 'overalls': if (part === 'torso') { x.fillStyle = o.c2; x.fillRect(N * 0.2, N * 0.45, N * 0.6, N * 0.55); x.fillRect(N * 0.2, 0, N * 0.12, N * 0.5); x.fillRect(N * 0.68, 0, N * 0.12, N * 0.5); x.fillStyle = '#f3c623'; x.fillRect(N * 0.22, N * 0.45, 8, 8); x.fillRect(N * 0.7, N * 0.45, 8, 8); } break;
      case 'twotone': if (part === 'arm') { x.fillStyle = o.c2; x.fillRect(0, N * 0.45, N, N * 0.55); } break;
      case 'jacket': if (part === 'torso') { x.fillStyle = o.c2; x.fillRect(N * 0.3, 0, N * 0.4, N); x.fillStyle = dark(o.c1, 0.7); x.fillRect(N * 0.28, 0, 4, N); x.fillRect(N * 0.7, 0, 4, N); } break;
    }
    if (part === 'arm') {  // skin below the sleeve: hands always, forearms too for short sleeves
      const cut = o.sleeves === 'short' ? 0.48 : 0.8;
      x.fillStyle = o.skin; x.fillRect(0, N * cut, N, N * (1 - cut));
      x.fillStyle = dark(o.kind === 'floral' ? o.c1 : base, 0.8); x.fillRect(0, N * cut - 3, N, 3);
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); outfitCache.set(k, m);
  return m;
}

const scutumCache = new Map<string, THREE.Material>();
// Roman scutum face: red with gold rim, central boss and wings/lightning motif.
export function scutumMat(red = '#a8231f', gold = '#e0b23c'): THREE.Material {
  let m = scutumCache.get(red); if (m) return m;
  const N = 128, cv = document.createElement('canvas'); cv.width = N; cv.height = N * 2; const x = cv.getContext('2d')!;
  x.fillStyle = red; x.fillRect(0, 0, N, N * 2); x.strokeStyle = gold; x.lineWidth = 8; x.strokeRect(6, 6, N - 12, N * 2 - 12);
  x.fillStyle = gold; x.beginPath(); x.arc(N / 2, N, 18, 0, Math.PI * 2); x.fill();
  x.lineWidth = 6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(N / 2 + s * 20, N); x.quadraticCurveTo(N / 2 + s * 50, N - 50, N / 2 + s * 30, N - 90); x.stroke();
    x.beginPath(); x.moveTo(N / 2 + s * 20, N); x.quadraticCurveTo(N / 2 + s * 50, N + 50, N / 2 + s * 30, N + 90); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); scutumCache.set(red, m); return m;
}

const lineCache = new Map<number, THREE.LineBasicMaterial>();
export function edgeMat(opacity = 0.85) {
  const k = Math.round(opacity * 100); let m = lineCache.get(k);
  if (!m) { m = new THREE.LineBasicMaterial({ color: INK, transparent: opacity < 1, opacity }); lineCache.set(k, m); }
  return m;
}
