import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const grad = (() => {
  const d = new Uint8Array([90, 90, 90, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();

// Painterly albedo variation: soft blotches + fine brush strokes, multiplied with each part's colour.
function makePaint(size: number, seed: number, strokes: number, dark: number, grass = false) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const c = cv.getContext('2d')!;
  let s = seed; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, size, size);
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
  if (!t) { t = makePaint(512, 99, 2600, 0.32, true); t.repeat.set(repeat, repeat); groundTexs.set(repeat, t); }
  return t;
}
const matCache = new Map<string, THREE.Material>();
export function toonMat(color: string, emissive = 0): THREE.Material {
  const k = color + '|' + emissive;
  let m = matCache.get(k);
  if (!m) {
    if (!paintTex) paintTex = makePaint(512, 7, 900, 0.22);
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: grad, map: paintTex,
      emissive: new THREE.Color(color), emissiveIntensity: emissive });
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
const geoCache = new Map<string, { g: THREE.BufferGeometry; o: THREE.BufferGeometry }>();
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
    e = { g, o: om };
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
export type Outfit = 'plain' | 'stripes' | 'trim' | 'jacket' | 'twotone' | 'plaid';
// Clothing textures for block avatars. part: torso | arm | leg. c1 = main colour, c2 = accent.
export function outfitMat(kind: Outfit, part: 'torso' | 'arm' | 'leg', c1: string, c2: string): THREE.Material {
  const k = [kind, part, c1, c2].join('|'); let m = outfitCache.get(k);
  if (m) return m;
  const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!;
  const dark = (c: string, f: number) => { const q = new THREE.Color(c).multiplyScalar(f); return '#' + q.getHexString(); };
  x.fillStyle = c1; x.fillRect(0, 0, N, N);
  if (part === 'leg') {
    if (kind === 'trim') { x.fillStyle = c2; x.fillRect(0, N * 0.9, N, N * 0.1); }
    else { x.fillStyle = dark(c1, 0.35); x.fillRect(0, N * 0.88, N, N * 0.12); }  // shoes
  } else if (kind === 'stripes') {
    for (let i = 0; i < 14; i += 2) { x.fillStyle = c2; x.fillRect(0, (i * N) / 14, N, N / 14 + 1); }
  } else if (kind === 'plaid') {
    x.globalAlpha = 0.55; x.fillStyle = c2;
    for (let i = 0; i < 6; i++) { x.fillRect((i + 0.3) * N / 6, 0, 4, N); x.fillRect(0, (i + 0.3) * N / 6, N, 4); }
    x.globalAlpha = 0.25; for (let i = 0; i < 6; i++) { x.fillRect((i + 0.6) * N / 6, 0, 10, N); x.fillRect(0, (i + 0.6) * N / 6, N, 10); }
    x.globalAlpha = 1;
  } else if (kind === 'trim') {
    x.fillStyle = c2; x.fillRect(0, N * 0.9, N, N * 0.1);
    if (part === 'torso') { x.fillRect(0, 0, N, N * 0.07); for (let i = 0; i < 4; i++) { x.fillRect(N * 0.54, N * (0.2 + i * 0.18), 8, 8); } x.fillRect(N * 0.5, 0, 3, N); }
  } else if (kind === 'twotone' && part === 'arm') {
    x.fillStyle = c2; x.fillRect(0, N * 0.45, N, N * 0.55);
  } else if (kind === 'jacket') {
    if (part === 'torso') { x.fillStyle = c2; x.fillRect(N * 0.3, 0, N * 0.4, N); x.fillStyle = dark(c1, 0.7); x.fillRect(N * 0.28, 0, 4, N); x.fillRect(N * 0.7, 0, 4, N); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  m = new THREE.MeshToonMaterial({ map: t, gradientMap: grad }); outfitCache.set(k, m);
  return m;
}
