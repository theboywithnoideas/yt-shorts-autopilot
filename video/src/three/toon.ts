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

export type Shape = 'box' | 'cyl' | 'cone' | 'sphere' | 'torus' | 'pyr' | 'hemi';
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
    }
    const o = g.clone(); o.deleteAttribute('normal'); o.deleteAttribute('uv');
    const om = mergeVertices(o); om.computeVertexNormals();
    e = { g, o: om };
    geoCache.set(shape, e);
  }
  return e;
}
