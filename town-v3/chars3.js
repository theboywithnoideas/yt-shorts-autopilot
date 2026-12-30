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

export function drawFace(g, S, spec, f) {
  g.clearRect(0, 0, S, S); g.save(); g.scale(S / 512, S / 512);
  const ink = '#231713', cx = 256, ey = 232, dx = 88; g.lineCap = g.lineJoin = 'round';
  if (spec.freckles) { g.fillStyle = 'rgba(196,104,58,.62)'; for (const s of [-1, 1]) for (const [a, b] of [[-15, 0], [2, 11], [18, -1]]) { g.beginPath(); g.arc(cx + s * 122 + a, ey + 76 + b, 5.5, 0, 7); g.fill(); } }
  if (f.blush > 0) { g.fillStyle = `rgba(255,96,84,${0.2 * f.blush})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 124, ey + 80, 36, 22, 0, 0, 7); g.fill(); } }
  for (const s of [-1, 1]) {
    const x = cx + s * dx, lx = f.lx * 12, ly = f.ly * 9;
    if (f.eye < 0.12) { g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.moveTo(x - 30, ey + 4); g.quadraticCurveTo(x, ey + 24, x + 30, ey + 4); g.stroke(); }
    else {
      g.save(); g.translate(x, ey);
      if (f.wide > 0.05) { const k = f.wide; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 30 + 16 * k, (42 + 14 * k) * f.eye, 0, 0, 7); g.fill(); }
      const r = 1 - 0.42 * f.wide; g.fillStyle = ink; g.beginPath(); g.ellipse(lx, ly, 25 * r, 37 * r * f.eye, 0, 0, 7); g.fill();
      if (f.eye > 0.35) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(lx - 7 * r, ly - 13 * r * f.eye, 8 * r, 10 * r * f.eye, 0, 0, 7); g.fill(); }
      g.restore();
    }
    const by = ey - 72 - f.browY * 20 + (1 - f.eye) * 10, t = f.browT * 13;
    g.strokeStyle = spec.brow || ink; g.lineWidth = 15; g.beginPath(); g.moveTo(x - s * 32, by + t); g.quadraticCurveTo(x, by - 9, x + s * 32, by - t); g.stroke();
  }
  const my = 372, w = 56 - 12 * Math.max(0, f.open) + 8 * Math.max(0, f.smile), c = f.smile * 17;
  g.strokeStyle = ink; g.lineWidth = 12;
  if (f.open > 0.06) {
    const h = 16 + f.open * 58; g.beginPath(); g.moveTo(cx - w, my - c); g.quadraticCurveTo(cx, my - c + f.smile * 20 - (f.smile < 0 ? 14 : 0), cx + w, my - c);
    g.bezierCurveTo(cx + w * 0.95, my + h * 0.75, cx + w * 0.5, my + h, cx, my + h); g.bezierCurveTo(cx - w * 0.5, my + h, cx - w * 0.95, my + h * 0.75, cx - w, my - c); g.closePath();
    g.fillStyle = '#5a1a1c'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff7d80'; g.beginPath(); g.ellipse(cx, my + h + 4, w * 0.62, h * 0.42, 0, 0, 7); g.fill();
    if (f.smile > 0.2) { g.fillStyle = '#fff'; g.fillRect(cx - w, my - 40, w * 2, 40 + 10 * f.open); } g.restore(); g.lineWidth = 8; g.stroke();
  } else {
    g.beginPath(); g.moveTo(cx - w, my - c); g.quadraticCurveTo(cx, my + c * 1.7, cx + w, my - c); g.stroke();
    if (spec.tooth && f.smile > 0.7) { g.fillStyle = '#fff'; g.fillRect(cx - 11, my + 13, 22, 13); }
  }
  g.restore();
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
  const body = new THREE.Group(); hips.add(body);
  const tg = rbox(TW, TH, TD, 0.1); if (st) heightUV(tg, TH / 2); body.add(M(tg, shirt, 0, TH / 2, 0));
  if (spec.apron) { body.add(M(rbox(TW * 0.72, 0.92, 0.08, 0.035), matte(spec.apron), 0, 0.42, TD / 2 + 0.01)); for (const s of [-1, 1]) body.add(M(rbox(0.09, 0.4, 0.06, 0.025), matte(spec.apron), s * TW * 0.27, 0.98, TD / 2 + 0.005)); }
  if (spec.collar) body.add(M(rbox(0.62, 0.1, TD + 0.03, 0.045), matte(spec.collar), 0, TH - 0.005, 0));
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * (TW / 2 + 0.225), TH - 0.2, 0); body.add(p);
    const ug = rbox(0.43, 0.6, 0.5, 0.1); if (st) heightUV(ug, TH - 0.2 - 0.1); p.add(M(ug, shirt, 0, -0.1, 0));
    const el = new THREE.Group(); el.position.y = -0.42; p.add(el);
    el.add(M(rbox(0.385, 0.62, 0.44, 0.11), skin, 0, -0.13, 0));
    const hand = new THREE.Group(); hand.position.y = -0.5; el.add(hand);
    hand.add(M(rbox(0.4, 0.34, 0.46, 0.13), skin, 0, -0.05, 0), M(rbox(0.15, 0.26, 0.17, 0.07), skin, -s * 0.2, 0.0, 0.15));
    return { p, el, hand, s };
  });
  const head = new THREE.Group(); head.position.y = TH - 0.01; body.add(head);
  const HW = 1.04, HH = 0.96, HD = 0.96; head.add(M(rbox(HW, HH, HD, 0.2, 8), skin, 0, HH / 2 + 0.02, 0));
  const S = 768, c = document.createElement('canvas'); c.width = c.height = S; const fg = c.getContext('2d', { willReadFrequently: false }), ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.97, 0.97), new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -4 })); face.receiveShadow = true;
  face.position.set(0, 0.465, HD / 2 + 0.004); head.add(face);
  let last; const setFace = f => { const o = { ...NEUTRAL, ...f }, k = JSON.stringify(o); if (k === last) return; last = k; drawFace(fg, S, spec, o); ft.needsUpdate = true; }; setFace({});

  const hair = new THREE.Group(); hair.position.y = 0.8; head.add(hair); const hm = matte(spec.hair || '#333', { rough: 0.72 });
  if (spec.style === 'max') {
    hair.add(M(rbox(HW + 0.1, 0.34, HD + 0.06, 0.13), hm, 0, 0.13, -0.05), M(rbox(HW + 0.1, 0.78, 0.26, 0.11), hm, 0, -0.18, -0.42));
    for (const s of [-1, 1]) hair.add(M(rbox(0.12, 0.42, 0.42, 0.055), hm, s * 0.53, -0.08, -0.14));
    // three layers of swept spikes; every tip leans the same way so it reads as one hairstyle
    const F = slab([[-0.57, -0.06], [-0.60, 0.26], [-0.72, 0.5, 0.06], [-0.40, 0.42, 0.05], [-0.38, 0.70, 0.06], [-0.08, 0.46, 0.05], [0.06, 0.74, 0.06], [0.25, 0.46, 0.05], [0.50, 0.62, 0.06], [0.57, 0.26], [0.58, -0.08], [0.40, 0.02, 0.05], [0.27, -0.13, 0.05], [0.10, 0.03, 0.05], [-0.08, -0.15, 0.05], [-0.25, 0.03, 0.05], [-0.42, -0.12, 0.05]], 0.12, hm); F.position.set(0.01, 0.075, 0.42); F.scale.set(0.93, 0.92, 1); F.rotation.x = -0.06;
    const Bm = slab([[-0.55, 0.05], [-0.60, 0.42], [-0.62, 0.68, 0.06], [-0.30, 0.55, 0.05], [-0.16, 0.92, 0.06], [0.08, 0.58, 0.05], [0.30, 0.86, 0.06], [0.42, 0.52, 0.05], [0.68, 0.60, 0.06], [0.55, 0.05]], 0.2, hm); Bm.position.z = 0.08;
    const K = slab([[-0.55, 0.0], [-0.70, 0.44, 0.06], [-0.40, 0.42, 0.05], [-0.36, 0.72, 0.06], [-0.05, 0.50, 0.05], [0.10, 0.76, 0.06], [0.30, 0.46, 0.05], [0.56, 0.56, 0.06], [0.55, 0.0]], 0.2, hm); K.position.z = -0.3; K.rotation.x = -0.12;
    hair.add(F, Bm, K); hair.userData.wob = [F, Bm, K];
  } else if (spec.style === 'pigtails') {
    hair.add(M(rbox(HW + 0.1, 0.34, HD + 0.08, 0.14), hm, 0, 0.14, -0.03), M(rbox(HW + 0.1, 0.7, 0.24, 0.1), hm, 0, -0.15, -0.42), M(rbox(HW * 0.98, 0.2, 0.16, 0.07), hm, 0, 0.06, 0.47));
    hair.userData.wob = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 0.58, 0.02, -0.12); g.add(M(rbox(0.16, 0.2, 0.2, 0.06), matte(spec.shirt), s * 0.04, 0, 0), M(rbox(0.36, 0.62, 0.38, 0.16), hm, s * 0.24, -0.2, 0)); hair.add(g); return g; });
  } else if (spec.style === 'baker') {
    for (const s of [-1, 1]) hair.add(M(rbox(0.14, 0.42, 0.56, 0.06), hm, s * 0.53, -0.12, -0.12)); hair.add(M(rbox(HW + 0.06, 0.5, 0.18, 0.08), hm, 0, -0.14, -0.42));
    const w = matte('#fbf8f1'); hair.add(M(rbox(HW + 0.08, 0.34, HD + 0.08, 0.1), w, 0, 0.2, 0)); const pf = new THREE.Group(); pf.position.y = 0.36; hair.add(pf);
    pf.add(M(rbox(HW + 0.3, 0.56, HD + 0.26, 0.26, 8), w, 0, 0.24, 0)); hair.userData.wob = [pf];
    for (const s of [-1, 1]) { const m = M(rbox(0.34, 0.14, 0.12, 0.06), hm, s * 0.155, 0.31, HD / 2 + 0.05); m.rotation.z = -s * 0.28; head.add(m); }
  }
  const ch = { root, sq, hips, body, head, hair, legs, arms, spec, setFace, HIP }; pose(ch, {}); return ch;
}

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
  max: { name: 'Max', skin: '#ffd0a4', shirt: '#e8302c', stripe: '#fff6ea', pants: '#38407a', shoes: '#fbfbfb', sole: '#c9ccd6', hair: '#ff7417', brow: '#a8430c', style: 'max', freckles: true, tooth: true },
  lulu: { name: 'Lulu', skin: '#ffdcbc', shirt: '#ffc72b', pants: '#7a4ed0', shoes: '#ff6f91', hair: '#8a3d1c', brow: '#5a2812', style: 'pigtails', collar: '#fff6ea', scale: 0.8 },
  bruno: { name: 'Bruno', skin: '#f7c598', shirt: '#63b3ee', pants: '#4a5080', shoes: '#5a3a26', sole: '#33241a', hair: '#5a3218', brow: '#5a3218', style: 'baker', apron: '#fffaf0', belly: true, scale: 1.08 },
};
