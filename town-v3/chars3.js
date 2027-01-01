// Town characters v3: matte toy look, no ink outline, elbows + knees, mitten hands, chunky hair.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const rbox = (w, h, d, r = 0.08, seg = 5) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005));
export const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.78, metalness: 0, map: o.map || null, emissive: o.emissive || 0, emissiveIntensity: o.ei ?? 1 });
export function M(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); return o; }
export function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
// stripes follow height, so tops of shoulders stay one colour and bands line up across parts
function heightUV(g, y0) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5, (p.getY(i) + y0) / 0.36); return g; }

export const NEUTRAL = { eye: 1, wide: 0, browY: 0, browT: 0, smile: 1, open: 0, lx: 0, ly: 0, blush: 1 };
export const EX = {
  smile: {}, joy: { smile: 1.25, open: 0.75, browY: 0.5 }, shock: { wide: 1, smile: 0, open: 0.6, browY: 1, blush: 0 },
  fear: { wide: 1, smile: -0.7, open: 0.75, browY: 0.7, browT: -1, blush: 0 }, worry: { smile: -0.6, browT: -0.9, browY: 0.2, blush: 0 },
  smug: { eye: 0.7, smile: 0.9, browT: 0.1 }, sleepy: { eye: 0.4, smile: 0.2 }, asleep: { eye: 0, smile: 0.6 },
};
export function mix(a, b, k) { const A = { ...NEUTRAL, ...EX[a] }, B = { ...NEUTRAL, ...EX[b] }, o = {}; for (const i in NEUTRAL) o[i] = A[i] + (B[i] - A[i]) * k; return o; }

export function drawFace(g, S, spec, f) { // bold and simple: solid oval eyes, thick-lined mouth with a pale inside
  g.clearRect(0, 0, S, S); g.save(); g.scale(S / 512, S / 512);
  const ink = '#120d0e', cx = 256 + f.lx * 13, ey = 236, dx = 96; g.lineCap = g.lineJoin = 'round';
  if (spec.freckles) { g.fillStyle = 'rgba(186,92,48,.6)'; for (const s of [-1, 1]) for (const [a, b] of [[-15, 0], [3, 12], [19, -1]]) { g.beginPath(); g.arc(256 + s * 146 + a, ey + 74 + b, 6, 0, 7); g.fill(); } }
  for (const s of [-1, 1]) {
    const x = cx + s * dx + f.lx * 7, y = ey + f.ly * 14, w = 34 + 5 * f.wide, h = 50 + 12 * f.wide;
    if (f.eye < 0.14) { g.strokeStyle = ink; g.lineWidth = 15; g.beginPath(); g.moveTo(x - 32, y + 2); g.quadraticCurveTo(x, y + 25, x + 32, y + 2); g.stroke(); }
    else { g.save(); g.beginPath(); g.rect(x - 70, y + h - 2 * h * f.eye, 140, 200); g.clip(); g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); g.restore(); if (f.eye < 0.85) { const yy = y + h - 2 * h * f.eye; g.strokeStyle = ink; g.lineWidth = 13; g.beginPath(); g.moveTo(x - 35, yy); g.lineTo(x + 35, yy); g.stroke(); } }
    const by = ey - 84 - f.browY * 17 + (1 - f.eye) * 14 + f.ly * 6, t = f.browT * 15;
    g.strokeStyle = spec.brow || ink; g.lineWidth = 19; g.beginPath(); g.moveTo(x - s * 33, by + t); g.quadraticCurveTo(x, by - 7, x + s * 33, by - t); g.stroke();
  }
  if (f.choc) { g.fillStyle = '#6a3316'; for (const [x, y, rx, ry, a] of [[350, 372, 52, 30, .35], [392, 330, 20, 15, .2], [330, 424, 34, 20, -.3], [172, 402, 26, 20, -.4], [140, 372, 11, 9, 0], [262, 300, 21, 13, .1], [420, 378, 11, 9, 0]]) { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); } }
  const my = 366 + f.ly * 10; g.strokeStyle = ink; g.lineWidth = 19; g.fillStyle = '#e4e0fb';
  if (f.open > 0.06) {
    const o = f.open; g.beginPath();
    if (f.smile > 0.45) { const w = 64 + 10 * f.smile, h = 24 + o * 78; g.moveTo(cx - w, my - 22); g.quadraticCurveTo(cx, my - 8, cx + w, my - 22); g.bezierCurveTo(cx + w * 0.98, my - 22 + h * 0.8, cx + w * 0.5, my - 22 + h, cx, my - 22 + h); g.bezierCurveTo(cx - w * 0.5, my - 22 + h, cx - w * 0.98, my - 22 + h * 0.8, cx - w, my - 22); }
    else { const w = 38 + o * 34, h = 18 + o * 74, y = my + 14; g.moveTo(cx - w * 1.08, y + h * 0.8); g.bezierCurveTo(cx - w * 1.1, y - h * 0.7, cx - w * 0.7, y - h, cx, y - h); g.bezierCurveTo(cx + w * 0.7, y - h, cx + w * 1.1, y - h * 0.7, cx + w * 1.08, y + h * 0.8); g.quadraticCurveTo(cx, y + h * 1.25, cx - w * 1.08, y + h * 0.8); }
    g.closePath(); g.fill(); g.stroke();
  } else { const w = 50 + 14 * Math.max(0, f.smile), c = f.smile * 19; g.beginPath(); g.moveTo(cx - w, my - c); g.quadraticCurveTo(cx, my + c * 1.8, cx + w, my - c); g.stroke(); }
  g.restore();
}

// One chunky lock of hair swept along a curve: flat lens section with a soft ridge, tapering to a point.
function lock(pts, W, T, mat, c = [0, -0.35, 0]) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), N = 18, K = 12, P = [], C = [], I = [], cen = new THREE.Vector3(...c), t = new THREE.Vector3(), o = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const u = i / N, p = cv.getPoint(u); cv.getTangent(u, t); o.copy(p).sub(cen); o.addScaledVector(t, -o.dot(t)).normalize(); b.crossVectors(t, o); const w = W * (0.62 + 0.38 * Math.sin(Math.min(1, u * 1.7) * Math.PI / 2)) * Math.pow(1 - Math.pow(u, 2.6), 0.8), th = T * Math.pow(1 - Math.pow(u, 3), 0.7);
    for (let k = 0; k < K; k++) { const a = k / K * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), yy = y > 0 ? Math.pow(y, 1.35) : y * 0.6; P.push(p.x + b.x * x * w + o.x * yy * th, p.y + b.y * x * w + o.y * yy * th, p.z + b.z * x * w + o.z * yy * th); const s = 0.86 + 0.2 * Math.sin(u * Math.PI * 0.9) + 0.06 * yy; C.push(s, s * 0.98, s * 0.95); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, d = i * K + (k + 1) % K; I.push(a, a + K, d, d, a + K, d + K); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return M(g, mat);
}

// Hair lock slab: a soft zig-zag silhouette pushed out into a chunky toy piece.
function slab(pts, depth, mat) {
  const s = new THREE.Shape(), n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = (p, q, r) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.min(r / L, 0.5); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
  for (let i = 0; i < n; i++) { const p = pts[i], a = R(p, pts[(i + n - 1) % n], p[2] ?? 0.07), b = R(p, pts[(i + 1) % n], p[2] ?? 0.07); i ? s.lineTo(...a) : s.moveTo(...a); s.quadraticCurveTo(p[0], p[1], ...b); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.055, bevelThickness: 0.07, bevelSegments: 5, curveSegments: 6 }); g.translate(0, 0, -depth / 2);
  return M(g, mat);
}

export function makeChar(spec) {
  const root = new THREE.Group(), sq = new THREE.Group(); root.add(sq); root.scale.setScalar(spec.scale || 1);
  const skin = matte(spec.skin, { rough: 0.7 });
  const st = spec.stripe && tex(8, 64, (g) => { g.fillStyle = spec.stripe; g.fillRect(0, 0, 8, 64); g.fillStyle = spec.shirt; g.fillRect(0, 0, 8, 33); }, [1, 1]);
  const shirt = st ? matte('#fff', { map: st }) : matte(spec.shirt), pants = matte(spec.pants), shoe = matte(spec.shoes), sole = matte(spec.sole || '#d9d4cc');
  const TW = spec.belly ? 1.46 : 1.2, TD = spec.belly ? 0.86 : 0.62, TH = 1.16, HIP = 1.2;
  const hips = new THREE.Group(); hips.position.y = HIP; sq.add(hips);
  const legs = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * (TW / 4 + 0.005), 0.02, 0); hips.add(p); const lw = TW / 2 - 0.03;
    p.add(M(rbox(lw, 0.68, 0.56, 0.09), pants, 0, -0.28, 0));
    const knee = new THREE.Group(); knee.position.y = -0.56; p.add(knee);
    knee.add(M(rbox(lw - 0.015, 0.56, 0.545, 0.09), pants, 0, -0.2, 0));
    const foot = new THREE.Group(); foot.position.y = -0.5; knee.add(foot);
    foot.add(M(rbox(lw + 0.03, 0.22, 0.74, 0.1), shoe, 0, -0.005, 0.08), M(rbox(lw + 0.045, 0.08, 0.76, 0.035), sole, 0, -0.12, 0.08));
    return { p, knee, foot };
  });
  const body = new THREE.Group(); hips.add(body); const holes = [], holeM = matte('#3a2230');
  const tg = rbox(TW, TH, TD, 0.1); if (st) heightUV(tg, TH / 2); body.add(M(tg, shirt, 0, TH / 2, 0));
  if (spec.apron) { body.add(M(rbox(TW * 0.72, 0.92, 0.08, 0.035), matte(spec.apron), 0, 0.42, TD / 2 + 0.01)); for (const s of [-1, 1]) body.add(M(rbox(0.09, 0.4, 0.06, 0.025), matte(spec.apron), s * TW * 0.27, 0.98, TD / 2 + 0.005)); }
  if (spec.collar) body.add(M(rbox(0.62, 0.1, TD + 0.03, 0.045), matte(spec.collar), 0, TH - 0.005, 0));
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * (TW / 2 + 0.225), TH - 0.2, 0); body.add(p);
    const ug = rbox(0.43, 0.6, 0.5, 0.1); if (st) heightUV(ug, TH - 0.2 - 0.1); p.add(M(ug, shirt, 0, -0.1, 0));
    const el = new THREE.Group(); el.position.y = -0.42; p.add(el);
    el.add(M(rbox(spec.long ? 0.42 : 0.385, spec.long ? 0.6 : 0.62, spec.long ? 0.48 : 0.44, 0.11), spec.long ? shirt : skin, 0, -0.13, 0));
    if (spec.cuff) el.add(M(rbox(0.47, 0.13, 0.53, 0.05), matte(spec.cuff), 0, -0.38, 0));
    const hl = M(rbox(0.3, 0.03, 0.34, 0.012), holeM, 0, spec.long ? -0.43 : -0.405, 0); hl.visible = false; holes.push(hl); (spec.long ? el : p).add(hl);
    const hand = new THREE.Group(); hand.position.y = -0.5; el.add(hand);
    hand.add(M(rbox(0.4, 0.34, 0.46, 0.13), skin, 0, -0.05, 0), M(rbox(0.15, 0.26, 0.17, 0.07), skin, -s * 0.2, 0.0, 0.15));
    return { p, el, hand, s };
  });
  const head = new THREE.Group(); head.position.y = TH - 0.01; body.add(head);
  { const h = M(rbox(0.6, 0.03, 0.4, 0.012), holeM, 0, TH + 0.005, 0); h.visible = false; holes.push(h); body.add(h); }
  if (spec.hood) { const dk = matte(spec.hood); body.add(M(rbox(0.94, 0.42, 0.34, 0.14), shirt, 0, TH - 0.04, -0.34), M(rbox(0.78, 0.36, 0.07, 0.03), dk, 0, 0.3, TD / 2 + 0.012)); for (const s of [-1, 1]) body.add(M(rbox(0.05, 0.3, 0.05, 0.02), matte('#fffaf0'), s * 0.15, TH - 0.24, TD / 2 + 0.02)); }
  if (spec.robe) { const g = rbox(TW + 0.1, HIP + 0.02, TD + 0.12, 0.09, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / (HIP + 0.02); p.setX(i, p.getX(i) * (0.94 + 0.42 * k)); p.setZ(i, p.getZ(i) * (0.94 + 0.7 * k)); } g.computeVertexNormals(); const gold = matte(spec.robe, { rough: 0.45 });
    hips.add(M(g, shirt, 0, -HIP / 2 + 0.04, 0), M(rbox(TW + 0.1, 0.17, TD + 0.1, 0.05), gold, 0, 0.09, 0)); hips.add(M(rbox((TW + 0.1) * 1.36, 0.13, (TD + 0.12) * 1.62, 0.05), gold, 0, -HIP + 0.1, 0));
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.05 : 0.11, a = i * Math.PI / 5 + Math.PI / 2; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ExtrudeGeometry(st, { depth: 0.02, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    for (const [x, y] of [[-0.42, 0.75], [0.43, 0.62], [-0.38, 0.33], [0.36, 0.95]]) body.add(M(sg, gold, x, y, TD / 2)); }
  const HW = 1.04, HH = 0.96, HD = 0.96; head.add(M(rbox(HW, HH, HD, spec.style === 'max' ? 0.3 : 0.25, 10), skin, 0, HH / 2 + 0.02, 0));
  const S = 768, c = document.createElement('canvas'); c.width = c.height = S; const fg = c.getContext('2d', { willReadFrequently: false }), ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.94), new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -4 })); face.receiveShadow = true;
  face.position.set(0, 0.465, HD / 2 + 0.004); head.add(face);
  let last; const setFace = f => { const o = { ...NEUTRAL, ...f }, k = JSON.stringify(o); if (k === last) return; last = k; drawFace(fg, S, spec, o); ft.needsUpdate = true; }; setFace({});

  const hair = new THREE.Group(); hair.position.y = 0.8; head.add(hair); const hm = matte(spec.hair || '#333', { rough: 0.72 });
  if (spec.style === 'max') { // shaggy side-swept mop, y relative to 0.8 on the head
    const lm = new THREE.MeshStandardMaterial({ color: spec.hair, roughness: 0.62, vertexColors: true, side: THREE.DoubleSide });
    hair.add(M(rbox(HW + 0.13, 0.5, HD + 0.1, 0.24, 8), hm, 0, 0.1, -0.05), M(rbox(HW + 0.08, 0.7, 0.4, 0.18, 8), hm, 0, -0.14, -0.35));
    const R = (a, k, y) => { const s = Math.sin(a), c = Math.cos(a), q = 1 / Math.pow(Math.max(Math.abs(s), Math.abs(c)), 0.55); return [s * q * (HW / 2 + k), y, c * q * (HD / 2 + k) - 0.02]; };
    const crown = [0.1, 0.38, -0.08], low = new THREE.Group(), up = new THREE.Group(), fr = new THREE.Group(), D = Math.PI / 180;
    // under layer: sides and back, tufts by the ears flick out
    [[72, -0.42, .1], [98, -0.5, .13], [125, -0.52, .1], [152, -0.56, .12], [180, -0.54, .1], [208, -0.56, .12], [235, -0.52, .1], [262, -0.5, .13], [288, -0.42, .1]].forEach(([a, y, f]) => { a *= D; low.add(lock([[crown[0], .3, crown[2]], R(a, .03, .2), R(a, .075, -.12), R(a + .05, .06 + f, y)], .2, .1, lm)); });
    // upper layer: fuller locks that end higher and kick outwards
    [[58, -.12, .13], [88, -.2, .17], [118, -.24, .14], [148, -.26, .16], [178, -.28, .14], [208, -.26, .16], [238, -.24, .14], [268, -.2, .18], [300, -.14, .15]].forEach(([a, y, f], i) => { a *= D; up.add(lock([crown, R(a, -.02, .34), R(a, .12, .1), R(a - .08, .09 + f, y)], .235, .12, lm)); });
    // fringe: parted on one side, big locks swept across the forehead
    const pz = HD / 2; [[[.28, .33, .1], [.12, .33, .42], [-.16, .16, pz + .12], [-.5, -.17, pz + .06]], [[.28, .35, .12], [.2, .3, .45], [.0, .12, pz + .15], [-.24, -.1, pz + .13]], [[.28, .35, .12], [.27, .27, .48], [.16, .1, pz + .14], [.0, -.07, pz + .14]], [[.2, .37, 0], [-.12, .37, .36], [-.42, .2, pz + .02], [-.68, -.12, pz - .1]], [[.28, .35, .1], [.4, .27, .46], [.46, .08, pz + .08], [.6, -.2, pz - .02]], [[.3, .35, .1], [.36, .28, .48], [.34, .1, pz + .13], [.27, -.03, pz + .13]]].forEach((p, i) => fr.add(lock(p, [.21, .19, .16, .22, .19, .13][i], .11, lm)));
    // little points standing up at the crown
    [[[-.06, .3, -.05], [-.1, .46, -.08], [-.24, .57, -.12]], [[.14, .3, -.1], [.18, .48, -.14], [.1, .64, -.2]], [[.26, .28, -.1], [.38, .42, -.12], [.55, .46, -.16]]].forEach(p => up.add(lock(p, .13, .1, lm)));
    hair.add(low, up, fr); hair.userData.wob = [low, up, fr];
  } else if (spec.style === 'pigtails') {
    hair.add(M(rbox(HW + 0.1, 0.34, HD + 0.08, 0.14), hm, 0, 0.14, -0.03), M(rbox(HW + 0.1, 0.7, 0.24, 0.1), hm, 0, -0.15, -0.42), M(rbox(HW * 0.98, 0.2, 0.16, 0.07), hm, 0, 0.06, 0.47));
    hair.userData.wob = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.58, 0.02, -0.12); g.add(M(rbox(0.16, 0.2, 0.2, 0.06), matte(spec.shirt), s * 0.04, 0, 0), M(rbox(0.36, 0.62, 0.38, 0.16), hm, s * 0.24, -0.2, 0)); hair.add(g); return g; });
  } else if (spec.style === 'baker') {
    for (const s of [-1, 1]) hair.add(M(rbox(0.14, 0.42, 0.56, 0.06), hm, s * 0.53, -0.12, -0.12)); hair.add(M(rbox(HW + 0.06, 0.5, 0.18, 0.08), hm, 0, -0.14, -0.42));
    const w = matte('#fbf8f1'); hair.add(M(rbox(HW + 0.08, 0.34, HD + 0.08, 0.1), w, 0, 0.2, 0)); const pf = new THREE.Group(); pf.position.y = 0.36; hair.add(pf);
    pf.add(M(rbox(HW + 0.3, 0.56, HD + 0.26, 0.26, 8), w, 0, 0.24, 0)); hair.userData.wob = [pf];
    for (const s of [-1, 1]) { const m = M(rbox(0.34, 0.14, 0.12, 0.06), hm, s * 0.155, 0.31, HD / 2 + 0.05); m.rotation.z = -s * 0.28; head.add(m); }
  }
  if (spec.style === 'swoop') {
    hair.add(M(rbox(HW + 0.1, 0.36, HD + 0.08, 0.15), hm, 0, 0.14, -0.03), M(rbox(HW + 0.1, 0.62, 0.24, 0.1), hm, 0, -0.1, -0.42)); const w = [];
    [[-0.3, 0.33, 0.2, 0.62, 0.28, -0.1], [0.12, 0.42, 0.18, 0.86, 0.34, -0.2], [0.05, 0.36, -0.2, 0.8, 0.3, 0.1], [0.3, 0.16, 0.42, 0.5, 0.24, -0.3], [-0.24, 0.12, 0.43, 0.58, 0.2, 0.12]].forEach(([x, y, z, W, H, r]) => { const m = M(rbox(W, H, 0.4, 0.13), hm, x, y, z); m.rotation.z = r; hair.add(m); }); hair.userData.wob = w;
  }
  if (spec.glasses) { const gm = matte(spec.glasses, { rough: 0.4 }); for (const s of [-1, 1]) { const f = new THREE.Shape(); f.absellipse ? 0 : 0; const o = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.026, 10, 32), gm); o.position.set(s * 0.17, 0.52, HD / 2 + 0.04); o.castShadow = true; head.add(o); head.add(M(rbox(0.04, 0.04, 0.5, 0.015), gm, s * 0.53, 0.54, 0.25), M(rbox(0.22, 0.04, 0.04, 0.015), gm, s * 0.43, 0.54, HD / 2 + 0.03)); } head.add(M(rbox(0.09, 0.035, 0.04, 0.015), gm, 0, 0.54, HD / 2 + 0.04)); }
  if (spec.style === 'mayor') { // top hat, grey sides, curled moustache, sash and medal
    for (const s of [-1, 1]) { hair.add(M(rbox(0.16, 0.44, 0.6, 0.07), hm, s * 0.54, -0.1, -0.08)); const m = M(rbox(0.36, 0.13, 0.13, 0.06), hm, s * 0.165, 0.335, HD / 2 + 0.05); m.rotation.z = s * 0.2; head.add(m, M(new THREE.SphereGeometry(0.075, 14, 10), hm, s * 0.345, 0.385, HD / 2 + 0.05)); }
    hair.add(M(rbox(HW + 0.06, 0.5, 0.18, 0.08), hm, 0, -0.1, -0.42)); const hat = new THREE.Group(), hk = matte(spec.hat, { rough: 0.6 }); hat.position.y = 0.17; hat.add(M(new THREE.CylinderGeometry(0.82, 0.82, 0.09, 40), hk), M(new THREE.CylinderGeometry(0.6, 0.55, 0.82, 40), hk, 0, 0.44, 0), M(new THREE.CylinderGeometry(0.568, 0.562, 0.18, 40), matte(spec.sash), 0, 0.14, 0)); hair.add(hat); hair.userData.wob = [hat];
    const gold = matte('#ffc42e', { rough: 0.35 }), sh = M(rbox(0.24, 1.5, 0.05, 0.02), matte(spec.sash), 0, 0.6, TD / 2 + 0.015); sh.rotation.z = 0.72; body.add(sh); const md = M(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 24), gold, 0.46, 0.2, TD / 2 + 0.06); md.rotation.x = Math.PI / 2; body.add(md, M(rbox(0.3, 0.16, 0.08, 0.03), matte('#fffaf0'), 0, TH - 0.1, TD / 2 + 0.02));
  }
  let crown, beard; if (spec.style === 'king') {
    for (const s of [-1, 1]) hair.add(M(rbox(0.2, 0.52, 0.5, 0.09), hm, s * 0.55, -0.2, -0.1)); hair.add(M(rbox(HW + 0.1, 0.6, 0.2, 0.09), hm, 0, -0.18, -0.43));
    const b = beard = slab([[-0.52, 0.12], [0.52, 0.12], [0.44, -0.3], [0.2, -0.58, 0.1], [0, -0.86, 0.12], [-0.2, -0.58, 0.1], [-0.44, -0.3]], 0.1, hm); b.position.set(0, 0.13, HD / 2 + 0.03); head.add(b);
    for (const s of [-1, 1]) { const m = M(rbox(0.36, 0.13, 0.13, 0.06), hm, s * 0.17, 0.285, HD / 2 + 0.1); m.rotation.z = -s * 0.22; head.add(m); }
    crown = makeCrown(HW, HD); crown.position.y = 0.96; head.add(crown);
  }
  const skinM = []; root.traverse(o => { if (o.material === skin) skinM.push(o); }); skinM.push(face);
  const invisible = on => { skinM.forEach(m => m.visible = !on); hair.visible = !on; holes.forEach(h => h.visible = on); };
  const ch = { crown, beard, invisible, root, sq, hips, body, head, hair, legs, arms, spec, setFace, HIP }; pose(ch, {}); return ch;
}

export function makeCrown(w = 1.04, d = 0.96) { const g = new THREE.Group(), gold = matte('#ffc42e', { rough: 0.32 }), red = matte('#ee3a5a', { rough: 0.25 }); g.add(M(rbox(w + 0.12, 0.26, d + 0.12, 0.06), gold, 0, 0.1, 0));
  for (const [x, z] of [[-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0]]) { const X = x * (w / 2 - 0.06), Z = z * (d / 2 - 0.02); g.add(M(new THREE.CylinderGeometry(0.03, 0.15, 0.32, 4), gold, X, 0.34, Z), M(new THREE.SphereGeometry(0.065, 14, 10), gold, X, 0.52, Z)); } g.add(M(new THREE.SphereGeometry(0.09, 16, 12), red, 0, 0.1, d / 2 + 0.06)); return g; }

// angles: arm forward/up = +, out = +; elbow/knee bend = +
export function pose(c, p) {
  const st = p.squash || 0; c.sq.scale.set(1 + st * 0.5, 1 - st, 1 + st * 0.5);
  c.hips.position.set(0, c.HIP + (p.y || 0), 0); c.hips.rotation.set(p.pitch || 0, p.hipYaw || 0, p.roll || 0);
  c.body.rotation.set(p.lean || 0, p.twist || 0, p.sway || 0); c.head.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
  ['L', 'R'].forEach((k, i) => { const a = c.arms[i], l = c.legs[i];
    a.p.rotation.set(-(p['arm' + k] || 0), 0, a.s * (p['out' + k] ?? 0.05)); a.el.rotation.x = -(p['el' + k] ?? 0.12); a.hand.rotation.x = -(p['wr' + k] || 0);
    l.p.rotation.x = -(p['leg' + k] || 0); l.knee.rotation.x = p['kn' + k] || 0; l.foot.rotation.x = p['ft' + k] || 0; });
  const w = p.wob || 0; (c.hair.userData.wob || []).forEach((o, i) => { o.rotation.z = w * (c.spec.style === 'pigtails' ? (i ? 1 : -1) * 2 : 0.5 + i * 0.25); });
}
export function runCycle(ph, k = 1) { const s = Math.sin(ph), c = Math.cos(ph); return { legL: s * 0.95 * k, legR: -s * 0.95 * k, knL: (0.35 + 0.85 * Math.max(0, -c)) * k, knR: (0.35 + 0.85 * Math.max(0, c)) * k, armL: -s * 1.0 * k, armR: s * 1.0 * k, elL: 1.5 * k, elR: 1.5 * k, y: Math.abs(c) * 0.2 * k, lean: 0.16 * k, twist: s * 0.14 * k, turn: -s * 0.1 * k }; }

export const CAST = {
  max: { name: 'Max', skin: '#ffd0a4', shirt: '#e8302c', stripe: '#fff6ea', pants: '#38407a', shoes: '#fbfbfb', sole: '#c9ccd6', hair: '#e55f14', brow: '#120d0e', style: 'max', freckles: true },
  lulu: { name: 'Lulu', skin: '#ffdcbc', shirt: '#ffc72b', pants: '#7a4ed0', shoes: '#ff6f91', hair: '#8a3d1c', style: 'pigtails', collar: '#fff6ea', scale: 0.8 },
  leo: { name: 'Leo', skin: '#b77a4e', shirt: '#8b57f0', hood: '#7443d6', long: true, pants: '#3f5a94', shoes: '#ff6a5a', hair: '#2a1b18', style: 'swoop', glasses: '#241a2e', scale: 0.96 },
  lucid: { name: 'Lucid', skin: '#f4cdb0', shirt: '#5637b8', robe: '#ffc42e', cuff: '#ffc42e', long: true, pants: '#5637b8', shoes: '#2a1c58', hair: '#f3f0fa', brow: '#a9a2c4', style: 'king', scale: 1.12 },
  mayor: { name: 'Mayor', skin: '#f6c7a2', shirt: '#2f3a66', long: true, cuff: '#fffaf0', pants: '#232a4c', shoes: '#1d1a24', sole: '#121018', hair: '#b9bcc9', brow: '#6d7080', style: 'mayor', hat: '#232a4c', sash: '#e23b3b', belly: true, scale: 1.06 },
  bruno: { name: 'Bruno', skin: '#f7c598', shirt: '#63b3ee', pants: '#4a5080', shoes: '#5a3a26', sole: '#33241a', hair: '#5a3218', style: 'baker', apron: '#fffaf0', belly: true, scale: 1.08 },
};
