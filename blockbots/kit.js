// Block-world kit: textured voxels, original robot cast, people, props. Reused by every BlockBots Short.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, sm = x => (x = cl(x), x * x * (3 - 2 * x));
export const back = x => { x = cl(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x * x; }, v3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
export const hash = (x, y = 0, z = 0) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), f), lerp(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
function canvasTex(w, h, fn, near = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), c); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (near) t.magFilter = THREE.NearestFilter; t.anisotropy = 4; return t; }
export { canvasTex };
// our own block face: soft speckle, light top/left edge, dark bottom/right edge
const face = (amt) => canvasTex(16, 16, g => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let k = 236 + (hash(x >> 1, y >> 1, amt) - .5) * 2 * amt + (hash(x, y, 3) - .5) * amt; if (x === 0 || y === 0) k += 16; if (x === 15 || y === 15) k -= 34; k = cl(k, 0, 255) | 0; g.fillStyle = `rgb(${k},${k},${k})`; g.fillRect(x, y, 1, 1); } });
const T1 = face(16), BOX = new THREE.BoxGeometry(1, 1, 1);
export const blockMat = (o = {}) => new THREE.MeshStandardMaterial({ map: T1, roughness: .85, ...o });
const _m = new THREE.Matrix4(), _c = new THREE.Color();
export class Vox { // static block model; hidden blocks are culled
  constructor(s = 1) { this.s = s; this.d = new Map(); }
  set(x, y, z, c) { this.d.set(x + ',' + y + ',' + z, [x, y, z, c]); return this; }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  has(x, y, z) { return this.d.has(x + ',' + y + ',' + z); }
  build(mat = blockMat(), jitter = .1) {
    const L = [...this.d.values()].filter(([x, y, z]) => !(this.has(x + 1, y, z) && this.has(x - 1, y, z) && this.has(x, y + 1, z) && this.has(x, y - 1, z) && this.has(x, y, z + 1) && this.has(x, y, z - 1)));
    const m = new THREE.InstancedMesh(BOX, mat, L.length); m.castShadow = m.receiveShadow = true;
    L.forEach(([x, y, z, c], i) => { _m.makeScale(this.s, this.s, this.s).setPosition(x * this.s, y * this.s, z * this.s); m.setMatrixAt(i, _m); _c.set(c).multiplyScalar(1 - jitter / 2 + (hash(x, y, z) - .5) * 2 * jitter); m.setColorAt(i, _c); });
    m.frustumCulled = false; return m;
  }
}
export class Cloud { // moving blocks: call put() for each, then done()
  constructor(n, mat = blockMat(), shadow = false) { this.m = new THREE.InstancedMesh(BOX, mat, n); this.m.frustumCulled = false; this.m.castShadow = shadow; this.m.receiveShadow = true; this.m.setColorAt(0, _c.set('#fff')); this.n = n; this.i = 0; }
  put(x, y, z, s, r, g, b, sy = s, sz = s) { if (this.i >= this.n) return; _m.makeScale(s, sy, sz).setPosition(x, y, z); this.m.setMatrixAt(this.i, _m); this.m.setColorAt(this.i++, _c.setRGB(r, g, b, THREE.SRGBColorSpace)); }
  done() { this.m.count = this.i; this.i = 0; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
const solid = new Map(); export const paint = (c, o = {}) => { const k = c + JSON.stringify(o); if (!solid.has(k)) solid.set(k, new THREE.MeshStandardMaterial({ color: c, map: T1, roughness: .6, ...o })); return solid.get(k); };
export const glowMat = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
export function bx(w, h, d, mat, x = 0, y = 0, z = 0, r = .05) { const m = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; }
const haloT = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, false);
export function halo(c, s) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); return m; }

export const LOGO = {}; for (const [n, f, c] of [['bolt', 'openai', '#0b7f63'], ['cash', 'deepseek-color'], ['rulo', 'claude-color'], ['fizz', 'gemini-color'], ['rusty', 'grok', '#111111']]) { const s = (await (await fetch(`logos/${f}.svg`)).text()).replace(/currentColor/g, c).replace('height="1em"', 'height="256"').replace('width="1em"', 'width="256"'), im = new Image(); im.src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })); await im.decode(); const cv = document.createElement('canvas'); cv.width = cv.height = 256; cv.getContext('2d').drawImage(im, 0, 0, 256, 256); LOGO[n] = cv; }
// ---- robots: same skeleton, very different silhouettes ----
const EYES = { // 6x7 pixel eyes
  open: ['.####.', '######', '######', '######', '######', '######', '.####.'], happy: ['......', '..##..', '.####.', '##..##', '#....#', '......', '......'], wide: ['######', '######', '##..##', '##..##', '######', '######', '######'],
  blink: ['......', '......', '......', '######', '######', '......', '......'], cash: ['..##..', '.#####', '##.#..', '.####.', '..#.##', '#####.', '..##..'], stern: ['......', '##....', '#####.', '######', '######', '.####.', '......'], x: ['#....#', '##..##', '.####.', '..##..', '.####.', '##..##', '#....#'], sad: ['......', '....##', '.#####', '######', '######', '.####.', '......'] };
export function makeBot(s) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); const A = paint(s.a, s.old ? { roughness: .95 } : { metalness: .15, roughness: .45 }), B = paint(s.b, { roughness: .6 }), D = paint('#2b2f3d'), J = paint('#7d8596', { metalness: .4, roughness: .4 });
  const [bw, bh, bd] = s.body, [hw, hh, hd] = s.head, LH = s.leg; body.position.y = LH;
  body.add(bx(bw, bh, bd, A, 0, bh / 2, 0, .07), bx(bw + .06, .12, bd + .06, D, 0, .1, 0, .03)); { const t = new THREE.CanvasTexture(LOGO[s.key]), q = Math.min(bw * .72, bh * .62), m = new THREE.Mesh(new THREE.PlaneGeometry(q * .86, q * .86), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8 })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; body.add(bx(q, q, .06, paint('#ffffff'), 0, bh * .55, bd / 2 + .02, .04)); m.position.set(0, bh * .55, bd / 2 + .056); body.add(m); }
  body.add(bx(.3, .16, .3, J, 0, bh + .06, 0, .03)); head.position.y = bh + .12; body.add(head);
  head.add(bx(hw, hh, hd, A, 0, hh / 2, 0, .09), bx(hw * .88, hh * .76, .07, D, 0, hh * .5, hd / 2 + .01, .04)); for (const k of [-1, 1]) head.add(bx(.12, .3, .3, B, k * (hw / 2 + .05), hh * .5, 0, .04));
  const cv = document.createElement('canvas'); cv.width = 32; cv.height = 22; const g = cv.getContext('2d'), ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.magFilter = ft.minFilter = THREE.NearestFilter; ft.generateMipmaps = false;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(hw * .82, hh * .7), new THREE.MeshBasicMaterial({ map: ft, toneMapped: false })); scr.position.set(0, hh * .5, hd / 2 + .052); head.add(scr);
  const arm = k => { const p = new THREE.Group(), f = new THREE.Group(); p.position.set(k * (bw / 2 + .13), bh * .84, 0); p.add(bx(.26, .26, .3, J, 0, 0, 0, .05), bx(.2, .5, .22, A, 0, -.3, 0, .05)); f.position.y = -.55; f.add(bx(.25, .42, .27, A, 0, -.2, 0, .05), bx(.29, .1, .31, B, 0, -.36, 0, .03)); for (const q of [-1, 1]) f.add(bx(.09, .2, .2, D, q * .09, -.5, 0, .03)); p.add(f); p.fore = f; body.add(p); return p; };
  const leg = k => { const p = new THREE.Group(); p.position.set(k * bw * .26, LH, 0); p.add(bx(.22, LH - .1, .24, J, 0, -(LH - .1) / 2, 0, .04), bx(.34, .2, .46, A, 0, -LH + .1, .06, .05)); root.add(p); return p; };
  const b = { s, root, body, head, aL: arm(-1), aR: arm(1), lL: leg(-1), lR: leg(1), eyes: 'open', lamps: [] };
  s.extra?.(b, { A, B, D, J, hw, hh, hd, bw, bh, bd });
  b.face = (eye, mouth, px = 0) => { g.fillStyle = '#0c0f1a'; g.fillRect(0, 0, 32, 22); g.fillStyle = s.glow; if (!s.lampEyes || eye === 'blink') { const E = EYES[eye]; for (const q of [0, 1]) E.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') g.fillRect((q ? 20 + 5 - x : 6 + x) + px, 3 + y, 1, 1); })); }
    if (mouth > .08) { const h = 1 + Math.round(mouth * 5), w = 8 + Math.round(mouth * 2); g.fillRect(16 - w / 2 + px, 14, w, h); if (h > 3) { g.fillStyle = '#0c0f1a'; g.fillRect(17 - w / 2 + px, 15, w - 2, h - 2); } } else if (eye === 'happy' || eye === 'open') { g.fillRect(12 + px, 16, 8, 1); g.fillRect(11 + px, 15, 1, 1); g.fillRect(20 + px, 15, 1, 1); } else g.fillRect(12 + px, 15, 8, 1); ft.needsUpdate = true; };
  b.face('open', 0); return b;
}
// p: rotations in radians. aL/aR = [forward, out, elbow]; walk = phase
export function poseBot(b, p = {}) { const d = { y: 0, lean: 0, tilt: 0, turn: 0, hy: 0, hx: 0, hz: 0, aL: [0, .1, -.25], aR: [0, .1, -.25], eye: 'open', mouth: 0, sq: 1, ...p };
  b.body.rotation.set(d.lean, d.turn, d.tilt); b.body.position.y = b.s.leg + d.y; b.body.scale.set(1 / Math.sqrt(d.sq), d.sq, 1 / Math.sqrt(d.sq)); b.head.rotation.set(d.hx, d.hy, d.hz); for (const [a, q, k] of [[b.aL, d.aL, -1], [b.aR, d.aR, 1]]) { a.rotation.set(-q[0], 0, k * q[1]); a.fore.rotation.x = q[2]; }
  const w = d.walk === undefined ? 0 : Math.sin(d.walk) * .75; b.lL.rotation.x = w; b.lR.rotation.x = -w; if (d.walk !== undefined) { b.body.position.y += Math.abs(Math.cos(d.walk)) * .1; if (!p.aL) b.aL.rotation.x = -w; if (!p.aR) b.aR.rotation.x = w; } b.face(d.eye, d.mouth, d.px || 0); }
export const BOTS = {
  bolt: { key: 'bolt', name: 'ChatGPT', cap: '#58efbd', a: '#14b38a', b: '#eafff7', glow: '#7dfff0', body: [.95, .85, .7], head: [1.25, .9, .85], leg: .5, extra: (b, k) => { const s = new THREE.Group(); for (let i = 0; i < 4; i++) s.add(bx(.2 - (i % 2) * .08, .07, .2 - (i % 2) * .08, k.J, 0, .05 + i * .08, 0, .02)); s.add(bx(.24, .24, .24, glowMat('#ff5a4d', 1.3), 0, .47, 0, .05)); s.position.y = k.hh; b.head.add(s); b.spring = s; } },
  cash: { key: 'cash', name: 'DeepSeek', cap: '#9db0ff', a: '#4565f5', b: '#f4d35e', glow: '#ffe066', body: [1.15, 1, .8], head: [1, .8, .8], leg: .38, extra: (b, k) => { const H = paint('#20242f'); b.head.add(bx(1.3, .1, 1.1, H, 0, k.hh + .04, 0, .03), bx(.82, .6, .74, H, 0, k.hh + .36, 0, .05), bx(.86, .14, .78, paint('#f4d35e'), 0, k.hh + .17, 0, .03)); b.body.add(bx(.16, .2, .08, paint('#d9363e'), -.13, k.bh * .95, k.bd / 2 + .05, .03), bx(.16, .2, .08, paint('#d9363e'), .13, k.bh * .95, k.bd / 2 + .05, .03), bx(.1, .1, .1, paint('#a82730'), 0, k.bh * .95, k.bd / 2 + .06, .02)); } },
  rulo: { key: 'rulo', name: 'Claude', cap: '#ffab87', a: '#ffa077', b: '#f6ead6', glow: '#ffd9b8', body: [.72, 1.15, .6], head: [.88, .78, .74], leg: .72, extra: (b, k) => { const C = paint('#f6ead6'), F = paint('#ffd36b'); for (const q of [-1, 1]) { b.head.add(bx(.36, .05, .05, F, q * .2, k.hh * .78, k.hd / 2 + .1, .01), bx(.36, .05, .05, F, q * .2, k.hh * .42, k.hd / 2 + .1, .01), bx(.05, .36, .05, F, q * .37, k.hh * .6, k.hd / 2 + .1, .01), bx(.05, .36, .05, F, q * .03, k.hh * .6, k.hd / 2 + .1, .01)); } b.head.add(bx(.3, .12, .3, C, 0, k.hh + .05, 0, .04), bx(.14, .3, .14, C, 0, k.hh + .2, 0, .04)); b.aL.fore.add(bx(.5, .62, .06, paint('#a86f3d'), 0, -.55, .22, .02), bx(.42, .5, .04, paint('#ffffff'), 0, -.57, .26, 0)); } },
  fizz: { key: 'fizz', name: 'Gemini', cap: '#c9b3ff', a: '#8f7cf2', b: '#62b8ff', glow: '#9fd0ff', body: [.85, .8, .65], head: [1.3, 1, .9], leg: .5, extra: (b, k) => { for (const q of [-1, 1]) { const a = bx(.06, .8, .06, k.J, q * .24, k.hh + .33, 0, .02); a.rotation.z = -q * .5; b.head.add(a, bx(.16, .16, .16, glowMat('#62b8ff', 1.2), q * .43, k.hh + .7, 0, .03)); } for (let i = 0; i < 3; i++) b.head.add(bx(.06, .5, .5, k.D, k.hw / 2 + .12, k.hh / 2, 0, .02)); } },
  rusty: { key: 'rusty', name: 'Grok', cap: '#ffd27a', a: '#343843', b: '#c9cfda', glow: '#ffd27a', old: true, lampEyes: true, body: [1.05, 1, .8], head: [1.15, .85, .85], leg: .55, extra: (b, k) => { for (const q of [-1, 1]) { const L = bx(.36, .36, .16, glowMat('#ffe6a3', 1.5), q * .27, k.hh * .6, k.hd / 2 + .1, .1), R = bx(.46, .46, .1, k.J, q * .27, k.hh * .6, k.hd / 2 + .06, .1), h = halo('#ffcf70', 1.1); h.position.set(q * .27, k.hh * .6, k.hd / 2 + .3); b.head.add(R, L, h); b.lamps.push([L, h]); } const S = paint('#c8323c'); b.body.add(bx(.95, .24, .95, S, 0, k.bh + .05, 0, .08), bx(.26, .6, .1, S, .3, k.bh - .25, k.bd / 2 + .08, .04)); for (const [x, y, c] of [[-.42, .14, '#8a5a3a'], [.42, .2, '#9a6844'], [-.42, .9, '#6d7482']]) b.body.add(bx(.22, .18, .04, paint(c), x, y, k.bd / 2 + .01, .01)); const w = bx(.5, .06, .06, k.J, .3, k.hh + .03, .1, .01); w.rotation.z = .5; b.head.add(w); } },
};
export function makeDad() { const g = new THREE.Group(), Y = paint('#ffcf2e'), sk = paint('#e8a77c'), W = paint('#f3f1ea'), D = paint('#27324f'), head = new THREE.Group(); g.add(bx(.3, .6, .34, D, -.19, .3, 0), bx(.3, .6, .34, D, .19, .3, 0), bx(.86, .95, .5, Y, 0, 1.05, 0, .07), bx(.06, .8, .03, W, 0, 1.05, .26, 0)); head.position.y = 1.55; g.add(head);
  head.add(bx(.66, .62, .6, sk, 0, .32, 0, .07), bx(.72, .34, .36, W, 0, .12, .18, .06), bx(.2, .16, .14, sk, 0, .32, .34, .04), bx(.26, .06, .05, paint('#7a3b2e'), 0, .12, .37, .01), bx(1.05, .1, 1, Y, 0, .62, 0, .04), bx(.72, .3, .66, Y, 0, .78, 0, .08)); for (const k of [-1, 1]) head.add(bx(.1, .13, .04, paint('#1e2233'), k * .16, .42, .3, .02), bx(.18, .05, .05, W, k * .16, .54, .31, .01));
  const sm1 = [-1, 1].map(q => { const c = bx(.06, .06, .05, paint('#7a3b2e'), q * .15, .17, .37, .01); head.add(c); return c; }); const smile = v => sm1.forEach(c => c.position.y = v ? .17 : .075);
  const arm = k => { const p = new THREE.Group(); p.position.set(k * .55, 1.42, 0); p.add(bx(.26, .7, .3, Y, 0, -.3, 0, .06), bx(.22, .2, .24, sk, 0, -.72, 0, .05)); g.add(p); return p; }; return { root: g, head, smile, aL: arm(-1), aR: arm(1) }; }
