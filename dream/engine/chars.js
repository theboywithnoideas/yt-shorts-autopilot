// Original blocky avatars (plastic toy look). No third-party assets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const geoCache = {};
export function rbox(w, h, d, r = 0.08) {
  const k = [w, h, d, r].join();
  return geoCache[k] || (geoCache[k] = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)));
}
export function plastic(color, o = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.42, metalness: 0, clearcoat: o.cc ?? 0.35, clearcoatRoughness: 0.35, map: o.map || null, emissive: o.emissive || 0x000000, emissiveIntensity: o.ei ?? 1 });
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1a1210, side: THREE.BackSide });
function mesh(g, m, outline = true, ow = 0.035) {
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true;
  if (outline) {
    const h = new THREE.Mesh(g, OUTLINE); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3());
    h.scale.set(1 + ow * 2 / s.x, 1 + ow * 2 / s.y, 1 + ow * 2 / s.z); o.add(h);
  }
  return o;
}
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function shirtTex(spec) {
  if (spec.outfit === 'stripes') return canvasTex(64, 64, (g, w, h) => { g.fillStyle = spec.shirt2; g.fillRect(0, 0, w, h); g.fillStyle = spec.shirt; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 9); }, [1, 1.6]);
  return null;
}

// ---------- face ----------
export function drawFace(g, S, spec, st) {
  g.clearRect(0, 0, S, S);
  const ex = st.expr || 'smile', m = st.mouth || 0, bl = st.blink || 0, lx = (st.look || 0) * 14;
  const ink = '#16100e';
  const eyeY = 228, eyeDX = 92, cx = S / 2;
  // brows
  const brow = { smile: [0, 0], happy: [-6, 6], shock: [-26, 0], blank: [0, 0], sad: [14, -22], smug: [-4, 14], confused: [-20, 18], hungry: [10, -16], worried: [12, -20], angry: [10, 24] }[ex] || [0, 0];
  g.strokeStyle = ink; g.lineCap = 'round'; g.lineWidth = 17;
  if (ex !== 'blank') for (const s of [-1, 1]) {
    const x = cx + s * eyeDX, y = eyeY - 78 + brow[0] * (ex === 'confused' && s > 0 ? -0.6 : 1), a = (brow[1] * Math.PI / 180) * s;
    g.beginPath(); g.moveTo(x - Math.cos(a) * 34, y - Math.sin(a) * 34 * -1); g.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34 * -1); g.stroke();
  }
  // eyes
  for (const s of [-1, 1]) {
    const x = cx + s * eyeDX + lx, y = eyeY;
    if (ex === 'blank') { g.fillStyle = ink; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); continue; }
    if (bl > 0.5 || ex === 'happy') { g.lineWidth = 14; g.beginPath(); if (ex === 'happy') g.arc(x, y + 14, 30, Math.PI * 1.15, Math.PI * 1.85); else { g.moveTo(x - 30, y + 6); g.lineTo(x + 30, y + 6); } g.stroke(); continue; }
    if (ex === 'shock') {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y, 42, 50, 0, 0, 7); g.fill(); g.lineWidth = 9; g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(x + lx * 0.3, y + 4, 13, 0, 7); g.fill(); continue;
    }
    const half = ex === 'smug' ? 0.55 : 1;
    g.save(); g.beginPath(); g.rect(x - 50, y - 50 + (1 - half) * 90, 100, 120); g.clip();
    g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, 33, 48, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 10, y - 17, 11, 15, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 11, y + 18, 5.5, 0, 7); g.fill();
    g.restore();
    if (half < 1) { g.lineWidth = 12; g.beginPath(); g.moveTo(x - 32, y - 50 + (1 - half) * 90); g.lineTo(x + 32, y - 50 + (1 - half) * 90); g.stroke(); }
  }
  // cheeks / freckles
  if (spec.freckles) { g.fillStyle = 'rgba(190,90,50,0.55)'; for (const s of [-1, 1]) for (const [dx, dy] of [[0, 0], [16, 8], [-14, 10]]) { g.beginPath(); g.arc(cx + s * (eyeDX + 18) + dx, eyeY + 70 + dy, 5, 0, 7); g.fill(); } }
  if (['happy', 'smile', 'smug'].includes(ex)) { g.fillStyle = 'rgba(255,110,110,0.28)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 128, eyeY + 74, 30, 18, 0, 0, 7); g.fill(); } }
  // mouth
  const my = 370; g.lineWidth = 13; g.strokeStyle = ink; g.fillStyle = '#3a1210';
  const open = Math.max(m, ex === 'shock' ? 0.8 : 0);
  if (open > 0.08) {
    const w = ex === 'shock' ? 34 : 58 - open * 12, h = 14 + open * 50;
    g.beginPath(); if (ex === 'sad' || ex === 'worried' || ex === 'hungry') g.ellipse(cx, my + 6, w * 0.8, h * 0.6, 0, 0, 7); else { g.moveTo(cx - w, my - 6); g.quadraticCurveTo(cx, my - 6 + h * 0.25, cx + w, my - 6); g.quadraticCurveTo(cx + w * 0.8, my + h, cx, my + h); g.quadraticCurveTo(cx - w * 0.8, my + h, cx - w, my - 6); }
    g.fill(); g.lineWidth = 10; g.stroke();
    g.save(); g.clip(); g.fillStyle = '#ff6f7d'; g.beginPath(); g.ellipse(cx, my + h + 4, w * 0.55, h * 0.4, 0, 0, 7); g.fill();
    if (ex !== 'sad') { g.fillStyle = '#fff'; g.fillRect(cx - w, my - 10, w * 2, 12 + open * 4); } g.restore();
  } else {
    g.beginPath();
    if (ex === 'sad' || ex === 'hungry' || ex === 'worried' || ex === 'angry') g.arc(cx, my + 40, 40, Math.PI * 1.2, Math.PI * 1.8);
    else if (ex === 'blank') { g.moveTo(cx - 22, my + 4); g.lineTo(cx + 22, my + 4); }
    else if (ex === 'smug') { g.moveTo(cx - 40, my + 6); g.quadraticCurveTo(cx + 10, my + 22, cx + 52, my - 14); }
    else if (ex === 'confused') { g.moveTo(cx - 40, my + 8); g.bezierCurveTo(cx - 15, my - 8, cx + 10, my + 22, cx + 40, my + 2); }
    else { g.moveTo(cx - 50, my - 6); g.quadraticCurveTo(cx, my + 44, cx + 50, my - 6); }
    g.stroke();
    if (spec.tooth && ex === 'smile') { g.fillStyle = '#fff'; g.fillRect(cx - 12, my + 11, 22, 12); g.lineWidth = 5; g.strokeRect(cx - 12, my + 11, 22, 12); }
  }
}

// ---------- avatar ----------
export function makeChar(spec) {
  const root = new THREE.Group(); const k = spec.scale || 1; root.scale.setScalar(k);
  const skin = plastic(spec.skin), shirtM = (() => { const t = shirtTex(spec); return plastic(t ? '#ffffff' : spec.shirt, { map: t }); })(), pantsM = plastic(spec.pants), shoeM = plastic(spec.shoes || '#f2f2f2'), soleM = plastic('#2a2a2a');
  const LH = 1.25, TH = 1.25, HW = 1.08;
  const hips = new THREE.Group(); hips.position.y = LH; root.add(hips);
  const legs = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.31, 0, 0); hips.add(p);
    const leg = mesh(rbox(0.6, LH - 0.16, 0.6, 0.1), pantsM); leg.position.y = -(LH - 0.16) / 2; p.add(leg);
    const shoe = mesh(rbox(0.62, 0.24, 0.74, 0.1), shoeM); shoe.position.set(0, -LH + 0.12, 0.06); p.add(shoe);
    const sole = mesh(rbox(0.63, 0.06, 0.75, 0.03), soleM, false); sole.position.set(0, -LH + 0.03, 0.06); p.add(sole);
    legs.push(p);
  }
  const TW = spec.belly ? 1.5 : 1.26, TD = spec.belly ? 0.86 : 0.62;
  const torso = mesh(rbox(TW, TH, TD, 0.12), spec.dress ? plastic(spec.shirt) : shirtM); torso.position.y = TH / 2; hips.add(torso);
  if (spec.apron) { const a = mesh(rbox(1.0, TH * 1.05, 0.08, 0.03), plastic(spec.apron), false); a.position.set(0, TH * 0.42, TD / 2 + 0.02); hips.add(a); }
  if (spec.dress) { const sk = mesh(new THREE.CylinderGeometry(0.62, 0.95, 0.7, 4, 1), plastic(spec.shirt)); sk.rotation.y = Math.PI / 4; sk.position.y = -0.05; hips.add(sk); }
  const chest = new THREE.Group(); chest.position.y = TH; hips.add(chest);
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * (TW / 2 + 0.29), -0.08, 0); chest.add(p);
    const sl = mesh(rbox(0.56, 0.5, 0.58, 0.1), spec.longSleeve ? shirtM : shirtM); sl.position.y = -0.22; p.add(sl);
    const fa = mesh(rbox(0.5, spec.longSleeve ? 0.62 : 0.72, 0.52, 0.1), spec.longSleeve ? shirtM : skin); fa.position.y = spec.longSleeve ? -0.72 : -0.78; p.add(fa);
    const hand = mesh(rbox(0.5, 0.36, 0.52, 0.14), skin); hand.position.y = -1.18; p.add(hand);
    arms.push(p);
  }
  const neck = new THREE.Group(); neck.position.y = 0.02; chest.add(neck);
  const head = new THREE.Group(); neck.add(head);
  const hd = mesh(rbox(HW, 1.0, 1.0, 0.24), skin); hd.position.y = 0.52; head.add(hd);
  // face decal
  const S = 512, fc = document.createElement('canvas'); fc.width = fc.height = S; const fg = fc.getContext('2d');
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(HW * 0.86, 0.86), new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.position.set(0, 0.5, 0.503); head.add(face);
  let last = '';
  function setFace(st) { const key = JSON.stringify(st); if (key === last) return; last = key; drawFace(fg, S, spec, st); ftex.needsUpdate = true; }
  setFace({});
  // hair / hats
  const hairM = plastic(spec.hair || '#333', { rough: 0.5 });
  if (spec.hairStyle === 'messy') {
    const cap = mesh(rbox(HW + 0.06, 0.34, 1.06, 0.14), hairM); cap.position.set(0, 0.97, -0.01); head.add(cap);
    const back = mesh(rbox(HW + 0.06, 0.6, 0.22, 0.1), hairM); back.position.set(0, 0.74, -0.43); head.add(back);
    for (const s of [-1, 1]) { const sb = mesh(rbox(0.1, 0.42, 0.5, 0.04), hairM, false); sb.position.set(s * 0.555, 0.82, -0.2); head.add(sb); }
    const spikes = [[-0.38, 0.22, 0.42, -0.5, 0.6], [0.0, 0.28, 0.46, 0.1, 0.5], [0.36, 0.2, 0.44, 0.5, 0.55], [-0.25, 0.3, -0.05, -0.3, 0.2], [0.22, 0.34, 0.0, 0.25, -0.2], [0, 0.26, -0.38, 0, -0.6]];
    for (const [x, h, z, rz, rx] of spikes) { const sp = mesh(new THREE.ConeGeometry(0.26, 0.5 + h, 4), hairM, true, 0.025); sp.position.set(x, 1.18 + h * 0.3, z); sp.rotation.set(rx, 0.78, rz); head.add(sp); }
    // fringe flicks over forehead
    for (const [x, r] of [[-0.3, 0.5], [0.05, -0.2], [0.34, -0.5]]) { const f = mesh(new THREE.ConeGeometry(0.17, 0.42, 4), hairM, true, 0.02); f.position.set(x, 0.92, 0.5); f.rotation.set(2.6, 0.78, r); head.add(f); }
  } else if (spec.hairStyle === 'pigtails') {
    const cap = mesh(rbox(HW + 0.08, 0.34, 1.08, 0.14), hairM); cap.position.set(0, 0.98, -0.02); head.add(cap);
    const back = mesh(rbox(HW + 0.08, 0.7, 0.26, 0.1), hairM); back.position.set(0, 0.68, -0.43); head.add(back);
    for (const s of [-1, 1]) { const pt = mesh(rbox(0.4, 0.4, 0.4, 0.16), hairM); pt.position.set(s * 0.74, 0.78, -0.1); head.add(pt); const t2 = mesh(rbox(0.3, 0.46, 0.3, 0.12), hairM); t2.position.set(s * 0.82, 0.48, -0.1); t2.rotation.z = s * 0.3; head.add(t2); }
    const bang = mesh(rbox(HW * 0.9, 0.16, 0.12, 0.05), hairM); bang.position.set(0, 0.92, 0.5); head.add(bang);
  } else if (spec.hairStyle === 'tufts') {
    for (const s of [-1, 1]) { const t = mesh(rbox(0.22, 0.38, 0.6, 0.08), hairM); t.position.set(s * 0.6, 0.62, -0.08); head.add(t); }
  }
  if (spec.hat === 'chef') {
    const band = mesh(rbox(HW + 0.06, 0.32, 1.06, 0.1), plastic('#f7f7f2')); band.position.y = 1.12; head.add(band);
    const puff = mesh(rbox(HW + 0.28, 0.62, 1.2, 0.28), plastic('#ffffff')); puff.position.y = 1.55; head.add(puff);
  } else if (spec.hat === 'cap') {
    const c = mesh(rbox(HW + 0.06, 0.3, 1.06, 0.12), plastic(spec.hatColor)); c.position.y = 1.08; head.add(c);
    const b = mesh(rbox(HW * 0.86, 0.06, 0.5, 0.03), plastic(spec.hatColor)); b.position.set(0, 0.95, 0.66); head.add(b);
  } else if (spec.hat === 'beanie') {
    const c = mesh(rbox(HW + 0.08, 0.42, 1.08, 0.16), plastic(spec.hatColor)); c.position.y = 1.1; head.add(c);
    const r = mesh(rbox(HW + 0.12, 0.16, 1.12, 0.07), plastic(spec.hatColor)); r.position.y = 0.94; head.add(r);
  }
  if (spec.beard) { const b = mesh(rbox(HW * 0.98, 0.42, 0.14, 0.06), plastic(spec.beard)); b.position.set(0, 0.2, 0.5); head.add(b); const mu = mesh(rbox(0.5, 0.1, 0.08, 0.04), plastic(spec.beard)); mu.position.set(0, 0.36, 0.57); head.add(mu); }

  const skinMeshes = [hd, face];
  arms.forEach(a => a.children.forEach(c => { if (c.material === skin) skinMeshes.push(c); }));
  if (spec.mustache) { const mm = plastic(spec.mustache); for (const s of [-1, 1]) { const m = mesh(rbox(0.36, 0.13, 0.1, 0.05), mm); m.position.set(s * 0.19, 0.34, 0.56); m.rotation.z = s * -0.25; head.add(m); const c = mesh(rbox(0.12, 0.16, 0.1, 0.05), mm, false); c.position.set(s * 0.39, 0.41, 0.56); head.add(c); } }
  if (spec.glasses) { const gm = plastic(spec.glasses); for (const s of [-1, 1]) { const fr = new THREE.Group(); fr.position.set(s * 0.19, 0.555, 0.53); head.add(fr);
      for (const [w, h, x, y] of [[0.3, 0.04, 0, 0.13], [0.3, 0.04, 0, -0.13], [0.04, 0.3, -0.13, 0], [0.04, 0.3, 0.13, 0]]) { const b = mesh(rbox(w, h, 0.04, 0.015), gm, false); b.position.set(x, y, 0); fr.add(b); } }
    const br = mesh(rbox(0.1, 0.04, 0.04, 0.015), gm, false); br.position.set(0, 0.6, 0.53); head.add(br); }
  if (spec.hairStyle === 'swoop') {
    const cap = mesh(rbox(HW + 0.06, 0.3, 1.06, 0.13), hairM); cap.position.set(0, 0.98, -0.01); head.add(cap);
    const back = mesh(rbox(HW + 0.06, 0.5, 0.2, 0.08), hairM); back.position.set(0, 0.78, -0.44); head.add(back);
    const sw = mesh(rbox(0.8, 0.26, 0.4, 0.12), hairM); sw.position.set(0.18, 1.12, 0.28); sw.rotation.z = -0.22; head.add(sw);
  }
  if (spec.hood) { const h = mesh(rbox(1.1, 0.5, 0.36, 0.14), shirtM); h.position.set(0, 0.06, -0.42); chest.add(h);
    const pk = mesh(rbox(0.8, 0.36, 0.06, 0.04), plastic(spec.pocket || spec.shirt), false); pk.position.set(0, 0.32, TD / 2 + 0.02); hips.add(pk);
    for (const s of [-1, 1]) { const st = mesh(rbox(0.05, 0.34, 0.05, 0.02), plastic('#f3f3f3'), false); st.position.set(s * 0.16, TH - 0.28, TD / 2 + 0.03); hips.add(st); } }
  if (spec.robe) { const rm = plastic('#ffffff', { map: canvasTex(128, 128, (g, w, h) => { g.fillStyle = spec.robe; g.fillRect(0, 0, w, h); g.fillStyle = spec.robeStar || '#ffd84a';
        for (const [x, y] of [[20, 24], [84, 40], [50, 90], [104, 104], [14, 110]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }, [2, 2]) });
    torso.material = rm; arms.forEach(a => a.children.forEach(c => { if (c.material === shirtM) c.material = rm; }));
    const sk = mesh(new THREE.CylinderGeometry(0.72, 1.05, LH + 0.05, 4, 1), rm); sk.rotation.y = Math.PI / 4; sk.position.y = -(LH + 0.05) / 2 + 0.12; hips.add(sk);
    legs.forEach(l => l.children.forEach(c => { if (c.material === pantsM) c.visible = false; }));
    const belt = mesh(rbox(TW + 0.06, 0.18, TD + 0.06, 0.05), plastic(spec.trim || '#ffd84a')); belt.position.y = 0.12; hips.add(belt); }
  if (spec.cape) { const cp = mesh(rbox(1.5, 2.3, 0.08, 0.04), plastic(spec.cape)); cp.position.set(0, -1.05, -TD / 2 - 0.08); cp.rotation.x = 0.06; chest.add(cp);
    const col = mesh(rbox(1.6, 0.26, 0.9, 0.1), plastic(spec.cape)); col.position.set(0, 0.06, -0.06); chest.add(col); }
  if (spec.crown) { const gold = plastic('#ffc531', { rough: 0.25, cc: 0.9, emissive: 0x4a2a00, ei: 0.4 });
    const band = mesh(rbox(HW + 0.1, 0.26, 1.1, 0.06), gold); band.position.y = 1.12; head.add(band);
    for (const [x, z] of [[-0.45, 0.45], [0, 0.45], [0.45, 0.45], [-0.45, -0.45], [0.45, -0.45], [0, -0.45]]) { const sp = mesh(new THREE.ConeGeometry(0.12, 0.34, 4), gold, true, 0.02); sp.position.set(x, 1.4, z); sp.rotation.y = 0.78; head.add(sp); }
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.045, 8, 20, Math.PI * 1.3), plastic('#bfe3ff', { emissive: 0x6fb6ff, ei: 0.9 })); moon.position.set(0, 1.14, 0.57); moon.rotation.z = 0.8; head.add(moon); }
  if (spec.longBeard) { const bm = plastic(spec.longBeard); const b = mesh(rbox(HW * 0.9, 0.26, 0.16, 0.06), bm); b.position.set(0, 0.1, 0.5); head.add(b);
    const b2 = mesh(rbox(0.7, 0.55, 0.16, 0.12), bm); b2.position.set(0, -0.22, 0.5); head.add(b2);
    if (spec.hair) { for (const s of [-1, 1]) { const t = mesh(rbox(0.14, 0.34, 0.6, 0.06), hairM); t.position.set(s * 0.57, 0.7, -0.12); head.add(t); } } }
  function setInvisible(on, keepHair) { skinMeshes.forEach(m => m.visible = !on); head.children.forEach(c => { if (c.material === hairM) c.visible = !on || !!keepHair; }); }
  if (spec.invisible) setInvisible(true);
  const ch = { root, hips, torso, chest, neck, head, arms, legs, spec, setFace, setInvisible };
  return ch;
}

// pose: walk phase, arm angles, head tilt/turn, bob
export function pose(ch, p = {}) {
  const w = p.walk; const sw = w === undefined ? 0 : Math.sin(w) * 0.6;
  ch.legs[0].rotation.x = sw; ch.legs[1].rotation.x = -sw;
  ch.arms[0].rotation.set(-(p.armL ?? 0) + (w === undefined ? 0 : -sw * 0.8), 0, -(p.armLz ?? 0.06));
  ch.arms[1].rotation.set(-(p.armR ?? 0) + (w === undefined ? 0 : sw * 0.8), 0, p.armRz ?? 0.06);
  ch.hips.position.y = 1.25 + (w === undefined ? (p.bob || 0) : Math.abs(Math.cos(w)) * 0.06) + (p.hop || 0);
  ch.hips.rotation.set(p.lean || 0, 0, 0);
  ch.head.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
  ch.chest.rotation.set(p.slump || 0, p.twist || 0, 0);
}

export const CAST = {
  max: { name: 'Max', skin: '#efc497', shirt: '#e5322f', shirt2: '#fbf6ee', outfit: 'stripes', pants: '#1b1b22', hair: '#ff7a1a', hairStyle: 'messy', shoes: '#f5f5f5', freckles: true, tooth: true },
  grocer: { name: 'Grocer', skin: '#e9c39b', shirt: '#f4f1ea', pants: '#5b2a4e', apron: '#6e2d5f', hair: '#4a2c1a', hairStyle: 'tufts', hat: 'chef', beard: '#4a2c1a', shoes: '#3a2418', scale: 1.12 },
  lulu: { name: 'Lulu', skin: '#f6d8bb', shirt: '#ffcf2e', dress: true, pants: '#7b4bc9', hair: '#c4541f', hairStyle: 'pigtails', shoes: '#7b4bc9', scale: 0.78 },
  bruno: { name: 'Bruno', skin: '#f0c39c', shirt: '#7fb8e6', pants: '#3b3f52', apron: '#fbf7ee', hat: 'chef', mustache: '#5a3218', hair: '#5a3218', hairStyle: 'tufts', shoes: '#3a2418', belly: true, scale: 1.08 },
  leo: { name: 'Leo', skin: '#9a6440', shirt: '#7d4fd6', pocket: '#6a3fc0', hood: true, longSleeve: true, pants: '#2b3b5c', hair: '#1c1512', hairStyle: 'swoop', glasses: '#1c1512', shoes: '#ff5a5f', scale: 0.98 },
  lucid: { name: 'Lord Lucid', skin: '#e7c3a4', robe: '#3b2a78', robeStar: '#ffd84a', trim: '#ffc531', cape: '#1d1640', crown: true, longBeard: '#e9e6f2', hair: '#e9e6f2', pants: '#3b2a78', shoes: '#1d1640', longSleeve: true, scale: 1.16 },
  dave: { name: 'Dave', skin: '#c98d62', shirt: '#2f9e8f', pants: '#2c3e66', hat: 'cap', hatColor: '#2a62d6', shoes: '#f0f0f0', longSleeve: true },
};
