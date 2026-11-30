import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const grad = (() => {
  const d = new Uint8Array([90, 90, 90, 255, 200, 200, 200, 255, 255, 255, 255, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();

const matCache = new Map<string, THREE.Material>();
export function toonMat(color: string, emissive = 0): THREE.Material {
  const k = color + '|' + emissive;
  let m = matCache.get(k);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(color), gradientMap: grad,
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
