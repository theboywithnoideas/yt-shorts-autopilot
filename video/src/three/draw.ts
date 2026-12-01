// Canvas2D cartoon character drawing: bean heads, stick limbs, plum ink.
import type { Action, CastMember, Face } from '../types';
export const CW = 600, CH = 1000, SOLE = 975;
const INK = '#241726';
type Ctx = CanvasRenderingContext2D;

function line(c: Ctx, pts: [number, number][], w: number) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.strokeStyle = INK; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
function dot(c: Ctx, x: number, y: number, r: number, col = INK) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); }
function fillInk(c: Ctx, col: string, w = 9) { c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); }
function limb(c: Ctx, x: number, y: number, len: number, a1: number, a2: number, w: number): [number, number] {
  const kx = x + Math.sin(a1) * len / 2, ky = y + Math.cos(a1) * len / 2;
  const ex = kx + Math.sin(a2) * len / 2, ey = ky + Math.cos(a2) * len / 2;
  line(c, [[x, y], [kx, ky], [ex, ey]], w); return [ex, ey];
}

export interface Pose { t: number; action: Action; face: Face; blink: boolean; facing: number }

export function drawCharacter(c: Ctx, m: CastMember, pose: Pose) {
  c.clearRect(0, 0, CW, CH);
  if (m.style === 'blocky') return drawBlocky(c, m, pose);
  const { t, action } = pose;
  const HH = 268, headW = 290, cx = CW / 2;
  let bob = 0, lean = 0, jitter = 0;
  // raw limb angles (radians from straight down, + = toward facing side)
  let legA = [0, 0], legK = [0, 0], armA = [-0.22, 0.22], armE = [-0.12, 0.12];
  const ph = t * (action === 'run' ? 11 : action === 'march' ? 7 : 6.5);
  switch (action) {
    case 'walk': case 'march': case 'run': {
      const sw = action === 'run' ? 0.75 : action === 'march' ? 0.5 : 0.42;
      legA = [Math.sin(ph) * sw, -Math.sin(ph) * sw];
      legK = [legA[0] - Math.max(0, -Math.cos(ph)) * 0.7, legA[1] - Math.max(0, Math.cos(ph)) * 0.7];
      const as = action === 'march' ? 0.9 : sw * 1.1;
      armA = [-Math.sin(ph) * as, Math.sin(ph) * as]; armE = [armA[0] + 0.35, armA[1] + 0.35];
      bob = Math.abs(Math.sin(ph)) * 0.05 * HH; lean = action === 'run' ? 0.12 : 0.04; break;
    }
    case 'jump': { const j = Math.abs(Math.sin(t * 5)); bob = j * 0.5 * HH; armA = [-2.6, 2.6]; armE = [-2.9, 2.9]; legA = [-0.3 * j, 0.3 * j]; legK = [0.2 * j, -0.2 * j]; break; }
    case 'cheer': { const w = Math.sin(t * 12) * 0.3; armA = [-(2.6 + w), 2.6 + w]; armE = [-(2.9 + w), 2.9 + w]; bob = Math.abs(Math.sin(t * 6)) * 0.08 * HH; break; }
    case 'point': armA = [-0.2, 1.5]; armE = [-0.1, 1.6]; lean = 0.03; break;
    case 'think': armA = [-0.2, 0.5]; armE = [-0.1, 2.75]; break;
    case 'panic': { const w = Math.sin(t * 20); armA = [-(2.5 + w * 0.5), 2.5 - w * 0.5]; armE = [-(2.9 - w * 0.4), 2.9 + w * 0.4]; jitter = Math.sin(t * 40) * 6; legA = [Math.sin(t * 16) * 0.3, -Math.sin(t * 16) * 0.3]; legK = legA; break; }
    case 'shiver': jitter = Math.sin(t * 60) * 4; armA = [0.45, -0.45]; armE = [1.9, -1.9]; break;
    case 'fall': { const w = Math.sin(t * 14); armA = [-(2.2 + w * 0.6), 2.2 - w * 0.6]; armE = [-2.6, 2.6]; legA = [0.5 + w * 0.3, -0.4 - w * 0.3]; legK = [0.1, -0.8]; break; }
    default: { const br = Math.sin(t * 2.2); bob = br * 0.008 * HH; armA = [-0.22 - br * 0.02, 0.22 + br * 0.02]; }
  }
  const f = pose.facing;
  c.save();
  c.translate(cx + jitter, 0);
  if (f < 0) c.scale(-1, 1);
  c.translate(0, SOLE); c.rotate(lean); c.translate(0, -SOLE - bob);
  const hipY = SOLE - 1.4 * HH, shY = hipY - 1.15 * HH, limbW = Math.max(14, headW * 0.055);
  // legs
  const legLen = 1.4 * HH - 12;
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * 34;
    const [ex, ey] = limb(c, x, hipY, legLen, legA[i], legK[i], limbW);
    c.beginPath(); c.ellipse(ex + 14, ey + 4, 30, 15, 0, 0, Math.PI * 2); fillInk(c, '#2d2430', 6);
  }
  // torso
  const tw = 170, bw = m.dress ? 230 : 160;
  c.beginPath();
  c.moveTo(-tw / 2 + 20, shY); c.quadraticCurveTo(-tw / 2 - 6, shY + 10, -tw / 2, shY + 50);
  c.lineTo(-bw / 2, hipY + (m.dress ? 150 : 20)); c.lineTo(bw / 2, hipY + (m.dress ? 150 : 20));
  c.lineTo(tw / 2, shY + 50); c.quadraticCurveTo(tw / 2 + 6, shY + 10, tw / 2 - 20, shY); c.closePath();
  fillInk(c, m.shirt);
  if (!m.dress) { c.beginPath(); c.rect(-bw / 2 + 2, hipY - 30, bw - 4, 50); fillInk(c, m.pants, 7); }
  // arms
  const armLen = 1.15 * HH;
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * (tw / 2 - 18);
    const s = i ? 1 : -1;
    const [hx, hy] = limb(c, x, shY + 30, armLen, armA[i], armE[i], limbW); void s;
    dot(c, hx, hy, limbW * 1.05);
  }
  // head
  const hy = shY - HH * 0.52, hw = headW / 2, hh = HH / 2 * 0.98;
  c.beginPath();
  c.moveTo(0, hy - hh);
  c.bezierCurveTo(hw * 1.05, hy - hh, hw * 1.08, hy + hh * 0.55, hw * 0.55, hy + hh * 0.92);
  c.quadraticCurveTo(0, hy + hh * 1.1, -hw * 0.55, hy + hh * 0.92);
  c.bezierCurveTo(-hw * 1.08, hy + hh * 0.55, -hw * 1.05, hy - hh, 0, hy - hh);
  fillInk(c, m.skin, 10);
  // hair
  c.fillStyle = m.hair;
  if (m.hat === 'none' || m.hat === 'bun') {
    c.beginPath(); c.ellipse(0, hy - hh * 0.62, hw * 0.86, hh * 0.42, 0, Math.PI, 0); fillInk(c, m.hair, 8);
    if (m.hat === 'bun') { c.beginPath(); c.arc(0, hy - hh * 1.05, 42, 0, Math.PI * 2); fillInk(c, m.hair, 8); }
  }
  if (m.beard) { c.beginPath(); c.moveTo(-hw * 0.6, hy + hh * 0.25); c.quadraticCurveTo(0, hy + hh * 1.45, hw * 0.6, hy + hh * 0.25); c.quadraticCurveTo(0, hy + hh * 0.7, -hw * 0.6, hy + hh * 0.25); fillInk(c, m.hair, 8); }
  drawFace(c, pose.face, pose.blink, hy, hw, hh, !!m.glasses);
  drawHat(c, m.hat, m.hatColor ?? '#3b3346', hy, hw, hh);
  c.restore();
}

export function drawFace(c: Ctx, face: Face, blink: boolean, hy: number, hw: number, hh: number, glasses: boolean) {
  const ex = hw * 0.26 * 2 * 0.5 + 6, ox = hw * 0.18, ey = hy - hh * 0.02;
  const big = face === 'shocked' || face === 'scared';
  for (const s of [-1, 1]) {
    const x = ox + s * ex;
    if (blink || face === 'laughing') line(c, [[x - 16, ey], [x, ey + (face === 'laughing' ? -8 : 2)], [x + 16, ey]], 8);
    else if (face === 'happy') line(c, [[x - 15, ey + 4], [x, ey - 10], [x + 15, ey + 4]], 8);
    else { c.beginPath(); c.ellipse(x, ey, big ? 15 : 11, big ? 22 : 17, 0, 0, Math.PI * 2); c.fillStyle = INK; c.fill(); }
    // brows
    const by = ey - (big ? 50 : 38);
    if (face === 'angry' || face === 'determined') line(c, [[x - 20 * s, by - 10], [x + 18 * s, by + 6]], 8);
    else if (face === 'sad' || face === 'scared' || face === 'confused') line(c, [[x - 20 * s, by + 6], [x + 18 * s, by - 8 * (face === 'confused' && s > 0 ? -1 : 1)]], 8);
    else if (face === 'smug') line(c, [[x - 18, by + (s > 0 ? -6 : 4)], [x + 18, by + (s > 0 ? -2 : 4)]], 8);
    else line(c, [[x - 18, by], [x + 18, by - 4]], 7);
    if (glasses) { c.beginPath(); c.arc(x, ey, 30, 0, Math.PI * 2); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); }
  }
  if (glasses) line(c, [[ox - ex + 30, ey], [ox + ex - 30, ey]], 6);
  const my = hy + hh * 0.45, mx = ox;
  c.beginPath();
  switch (face) {
    case 'happy': case 'laughing': c.moveTo(mx - 38, my - 8); c.quadraticCurveTo(mx, my + 46, mx + 38, my - 8); c.closePath(); fillInk(c, '#7a2a3a', 7); break;
    case 'shocked': case 'scared': c.ellipse(mx, my + 8, 20, 28, 0, 0, Math.PI * 2); fillInk(c, '#5a1f2e', 7); break;
    case 'sad': line(c, [[mx - 26, my + 12], [mx, my - 2], [mx + 26, my + 12]], 8); break;
    case 'angry': line(c, [[mx - 26, my + 6], [mx + 26, my + 6]], 9); break;
    case 'smug': line(c, [[mx - 26, my + 4], [mx + 10, my + 8], [mx + 30, my - 6]], 8); break;
    case 'confused': line(c, [[mx - 26, my + 6], [mx - 8, my], [mx + 10, my + 8], [mx + 28, my + 2]], 7); break;
    case 'determined': line(c, [[mx - 22, my + 4], [mx + 22, my + 2]], 9); break;
    default: line(c, [[mx - 20, my + 2], [mx, my + 8], [mx + 20, my + 2]], 8);
  }
}

function drawHat(c: Ctx, hat: string, col: string, hy: number, hw: number, hh: number) {
  const top = hy - hh;
  c.beginPath();
  switch (hat) {
    case 'top': c.rect(-hw * 0.6, top - 170, hw * 1.2, 190); fillInk(c, col); c.beginPath(); c.ellipse(0, top + 18, hw * 1.0, 22, 0, 0, Math.PI * 2); fillInk(c, col); c.beginPath(); c.rect(-hw * 0.6, top - 10, hw * 1.2, 24); fillInk(c, '#b33a3a', 6); break;
    case 'bowler': c.ellipse(0, top + 10, hw * 0.75, 90, 0, Math.PI, 0); fillInk(c, col); c.beginPath(); c.ellipse(0, top + 14, hw * 1.0, 18, 0, 0, Math.PI * 2); fillInk(c, col); break;
    case 'cap': c.ellipse(0, top + 30, hw * 0.92, 95, 0, Math.PI, 0); fillInk(c, col); c.beginPath(); c.ellipse(hw * 0.75, top + 30, hw * 0.55, 18, 0, 0, Math.PI * 2); fillInk(c, col); break;
    case 'helmet': case 'military': c.ellipse(0, top + 40, hw * 1.0, 110, 0, Math.PI, 0); fillInk(c, col); c.beginPath(); c.rect(-hw * 1.05, top + 28, hw * 2.1, 24); fillInk(c, hat === 'military' ? '#d8b24a' : col, 6); break;
    case 'crown': c.moveTo(-hw * 0.7, top + 20); c.lineTo(-hw * 0.7, top - 70); c.lineTo(-hw * 0.35, top - 20); c.lineTo(0, top - 90); c.lineTo(hw * 0.35, top - 20); c.lineTo(hw * 0.7, top - 70); c.lineTo(hw * 0.7, top + 20); c.closePath(); fillInk(c, '#f2c23a'); break;
    case 'cowboy': c.ellipse(0, top + 16, hw * 1.35, 30, 0, 0, Math.PI * 2); fillInk(c, col); c.beginPath(); c.ellipse(0, top, hw * 0.62, 100, 0, Math.PI, 0); fillInk(c, col); break;
    case 'beanie': c.ellipse(0, top + 40, hw * 0.95, 120, 0, Math.PI, 0); fillInk(c, col); dot(c, 0, top - 85, 26, INK); dot(c, 0, top - 85, 20, col); break;
    case 'chef': c.rect(-hw * 0.6, top - 60, hw * 1.2, 90); fillInk(c, '#f6f6f2'); c.beginPath(); c.ellipse(0, top - 90, hw * 0.85, 70, 0, 0, Math.PI * 2); fillInk(c, '#f6f6f2'); break;
    case 'hood': c.ellipse(0, hy, hw * 1.12, hh * 1.12, 0, Math.PI * 1.02, -0.02); fillInk(c, col); break;
  }
}


// ---------- blocky avatar style (original block-figure look: box limbs, rounded block head, decal face) ----------
function box(c: Ctx, x: number, y: number, w: number, h: number, ang: number, col: string, col2?: string) {
  // a rigid block hanging from its top-centre pivot (x, y), rotated by ang
  c.save(); c.translate(x, y); c.rotate(-ang);
  c.beginPath(); c.rect(-w / 2, 0, w, h); c.fillStyle = col; c.fill();
  if (col2) { c.fillStyle = col2; for (let yy = 0; yy < h; yy += 44) c.fillRect(-w / 2, yy + 22, w, 22); }
  c.beginPath(); c.rect(-w / 2, 0, w, h); c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = 'miter'; c.stroke();
  c.restore();
}
function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function drawBlocky(c: Ctx, m: CastMember, pose: Pose) {
  const { t, action } = pose;
  let legA = [0, 0], armA = [0.04, -0.04], bob = 0, lean = 0, jitter = 0;
  const ph = t * (action === 'run' ? 11 : action === 'march' ? 7 : 6.5);
  switch (action) {
    case 'walk': case 'march': case 'run': { const sw = action === 'run' ? 0.7 : 0.45; legA = [Math.sin(ph) * sw, -Math.sin(ph) * sw]; armA = [-Math.sin(ph) * sw, Math.sin(ph) * sw]; bob = Math.abs(Math.sin(ph)) * 10; lean = action === 'run' ? 0.08 : 0; break; }
    case 'jump': { const j = Math.abs(Math.sin(t * 5)); bob = j * 120; armA = [-2.9, 2.9]; legA = [-0.25 * j, 0.25 * j]; break; }
    case 'cheer': { const w = Math.sin(t * 12) * 0.25; armA = [-(2.8 + w), 2.8 + w]; bob = Math.abs(Math.sin(t * 6)) * 18; break; }
    case 'point': armA = [0.05, 1.57]; break;
    case 'think': armA = [0.05, 2.5]; break;
    case 'panic': { const w = Math.sin(t * 20); armA = [-(2.6 + w * 0.4), 2.6 - w * 0.4]; jitter = Math.sin(t * 40) * 6; legA = [Math.sin(t * 16) * 0.25, -Math.sin(t * 16) * 0.25]; break; }
    case 'shiver': jitter = Math.sin(t * 60) * 4; armA = [0.5, -0.5]; break;
    case 'fall': { const w = Math.sin(t * 14); armA = [-(2.3 + w * 0.5), 2.3 - w * 0.5]; legA = [0.5 + w * 0.3, -0.4 - w * 0.3]; break; }
    default: { const br = Math.sin(t * 2.2); bob = br * 2; }
  }
  c.save();
  c.translate(CW / 2 + jitter, 0);
  if (pose.facing < 0) c.scale(-1, 1);
  c.translate(0, SOLE); c.rotate(lean); c.translate(0, -SOLE - bob);
  const U = 118;                               // one block unit
  const legH = 2 * U, torsoH = 2 * U, torsoW = 2 * U, limbW = U * 0.98;
  const hipY = SOLE - legH, shY = hipY - torsoH;
  for (let i = 0; i < 2; i++) box(c, (i ? 1 : -1) * U / 2, hipY, limbW, legH, legA[i], m.dress ? m.shirt : m.pants);
  // torso
  c.beginPath(); c.rect(-torsoW / 2, shY, torsoW, torsoH); c.fillStyle = m.shirt; c.fill();
  if (m.shirt2) { c.fillStyle = m.shirt2; for (let yy = 0; yy < torsoH; yy += 44) c.fillRect(-torsoW / 2, shY + yy + 22, torsoW, Math.min(22, torsoH - yy - 22)); }
  c.beginPath(); c.rect(-torsoW / 2, shY, torsoW, torsoH); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  for (let i = 0; i < 2; i++) box(c, (i ? 1 : -1) * (torsoW / 2 + limbW / 2), shY + 6, limbW, 2 * U - 6, armA[i], m.shirt, m.shirt2);
  // head: rounded block
  const hw = U * 0.62, hh = U * 0.6, hy = shY - hh - 6;
  rrect(c, -hw, hy - hh, hw * 2, hh * 2, hw * 0.45); c.fillStyle = m.skin; c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  // spiky block hair
  if (m.hat === 'none' || m.hat === 'bun') {
    c.beginPath(); c.moveTo(-hw * 1.08, hy - hh * 0.1);
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) { const x = -hw * 1.08 + (hw * 2.16 * i) / spikes; c.lineTo(x, hy - hh * (i % 2 ? 1.35 : 0.95)); }
    c.lineTo(hw * 1.08, hy - hh * 0.1); c.lineTo(hw * 0.9, hy - hh * 0.55); c.lineTo(-hw * 0.9, hy - hh * 0.55); c.closePath();
    fillInk(c, m.hair, 7);
  }
  drawFace(c, pose.face, pose.blink, hy + hh * 0.05, hw * 1.15, hh * 0.95, !!m.glasses);
  drawHat(c, m.hat, m.hatColor ?? '#3b3346', hy, hw * 1.05, hh);
  c.restore();
}

// Classic block-avatar decal face: white round eyes with small pupils, thin brows, open coloured mouth. Drawn on a 300x300 canvas.
export function drawDecalFace(c: Ctx, face: Face, blink: boolean, beard = false, glasses = false, hair = '#2a1d17', shades = '', mouth = -1) {
  c.clearRect(0, 0, 300, 300);
  const ink = '#1a1418', cx = 150, ey = 128, ex = 46;
  const wide = face === 'shocked' || face === 'scared';
  const closed = blink || face === 'laughing' || face === 'happy';
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    if (closed) {
      c.beginPath(); c.lineWidth = 7; c.strokeStyle = ink;
      if (face === 'happy' || face === 'laughing') { c.moveTo(x - 18, ey + 6); c.quadraticCurveTo(x, ey - 18, x + 18, ey + 6); }
      else { c.moveTo(x - 18, ey); c.lineTo(x + 18, ey); }
      c.stroke();
    } else {
      const rx = wide ? 24 : 20, ry = wide ? 30 : 25;
      c.beginPath(); c.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = '#ffffff'; c.fill(); c.lineWidth = 5; c.strokeStyle = ink; c.stroke();
      const px = face === 'smug' ? x + 6 : face === 'confused' ? x - 5 * s : x, py = ey + (face === 'sad' ? 6 : 2);
      c.beginPath(); c.arc(px, py, wide ? 5 : 8, 0, Math.PI * 2); c.fillStyle = ink; c.fill();
      if (face === 'smug' || face === 'determined' || face === 'angry') { // heavy lids
        c.beginPath(); c.ellipse(x, ey, rx + 1, ry + 1, 0, Math.PI, Math.PI * 2); c.lineTo(x - rx, ey - ry * 0.15); c.closePath();
        c.save(); c.clip(); c.fillStyle = '#e9cfa9'; c.fillRect(x - rx - 2, ey - ry - 2, rx * 2 + 4, ry * (face === 'smug' ? 0.95 : 0.75)); c.restore();
        c.beginPath(); c.moveTo(x - rx, ey - ry * (face === 'smug' ? 0.05 : 0.25)); c.lineTo(x + rx, ey - ry * (face === 'smug' ? 0.05 : 0.25)); c.lineWidth = 5; c.stroke();
      }
    }
    // brows
    const by = ey - (wide ? 52 : 40);
    c.beginPath(); c.lineWidth = 6; c.strokeStyle = ink;
    if (face === 'angry' || face === 'determined') { c.moveTo(x - 20 * s, by - 8); c.lineTo(x + 16 * s, by + 8); }
    else if (face === 'sad' || face === 'scared') { c.moveTo(x - 18 * s, by + 6); c.quadraticCurveTo(x, by - 10, x + 18 * s, by - 6); }
    else if (face === 'confused' && s > 0) { c.moveTo(x - 18, by - 10); c.lineTo(x + 18, by - 2); }
    else { c.moveTo(x - 18, by + 2); c.quadraticCurveTo(x, by - 8, x + 18, by + 2); }
    c.stroke();
  }
  if (glasses) { c.lineWidth = 6; c.strokeStyle = '#1a1418'; for (const s of [-1, 1]) { c.beginPath(); c.arc(cx + s * ex, ey, 32, 0, Math.PI * 2); c.stroke(); } c.beginPath(); c.moveTo(cx - 14, ey); c.lineTo(cx + 14, ey); c.stroke(); }
  if (beard) { c.fillStyle = hair; c.beginPath(); c.moveTo(20, 150); c.quadraticCurveTo(30, 300, 150, 298); c.quadraticCurveTo(270, 300, 280, 150); c.lineTo(250, 160); c.quadraticCurveTo(240, 250, 150, 252); c.quadraticCurveTo(60, 250, 50, 160); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(100, 195); c.quadraticCurveTo(150, 170, 200, 195); c.quadraticCurveTo(150, 188, 100, 195); c.fill(); }
  if (shades) {  // tinted sunglasses over the eyes
    c.lineWidth = 6; c.strokeStyle = '#1a1418';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * ex, ey + 4, 38, 28, 0, 0, Math.PI * 2); c.fillStyle = shades; c.globalAlpha = 0.92; c.fill(); c.globalAlpha = 1; c.stroke();
      c.beginPath(); c.ellipse(cx + s * ex - 10, ey - 6, 12, 6, -0.4, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fill(); }
    c.beginPath(); c.moveTo(cx - 10, ey - 4); c.lineTo(cx + 10, ey - 4); c.moveTo(cx - ex - 38, ey); c.lineTo(10, ey - 6); c.moveTo(cx + ex + 38, ey); c.lineTo(290, ey - 6); c.stroke();
  }
  const my = 205, fillM = '#e8553b';
  c.beginPath(); c.lineWidth = 6; c.strokeStyle = ink;
  if (mouth >= 0.08) {  // talking: open mouth sized by the voice, keeps a hint of the expression
    const w = face === 'happy' || face === 'laughing' ? 30 : 22, h = 6 + mouth * 26, up = face === 'sad' || face === 'angry' ? 4 : -2;
    c.ellipse(cx, my + up + h * 0.3, w, h, 0, 0, Math.PI * 2); c.fillStyle = '#7a1f22'; c.fill(); c.stroke();
    c.beginPath(); c.ellipse(cx, my + up + h * 0.3 + h * 0.45, w * 0.55, h * 0.4, 0, Math.PI, 0); c.fillStyle = fillM; c.fill();  // tongue
    return;
  }
  switch (face) {
    case 'happy': case 'laughing': c.moveTo(cx - 40, my - 12); c.quadraticCurveTo(cx, my + 40, cx + 40, my - 12); c.closePath(); c.fillStyle = fillM; c.fill(); c.stroke(); break;
    case 'shocked': case 'scared': c.moveTo(cx - 20, my + 8); c.quadraticCurveTo(cx, my - 22, cx + 20, my + 8); c.quadraticCurveTo(cx, my + 16, cx - 20, my + 8); c.fillStyle = fillM; c.fill(); c.stroke(); break;
    case 'sad': c.moveTo(cx - 24, my + 10); c.quadraticCurveTo(cx, my - 10, cx + 24, my + 10); c.stroke(); break;
    case 'angry': c.moveTo(cx - 24, my + 6); c.quadraticCurveTo(cx, my - 6, cx + 24, my + 6); c.stroke(); break;
    case 'smug': c.moveTo(cx - 22, my); c.quadraticCurveTo(cx + 6, my + 12, cx + 28, my - 10); c.stroke(); break;
    case 'confused': c.moveTo(cx - 24, my + 4); c.lineTo(cx - 8, my - 4); c.lineTo(cx + 8, my + 6); c.lineTo(cx + 24, my - 2); c.stroke(); break;
    case 'determined': c.moveTo(cx - 22, my + 2); c.lineTo(cx + 22, my); c.stroke(); break;
    default: c.moveTo(cx - 20, my - 2); c.quadraticCurveTo(cx, my + 14, cx + 20, my - 2); c.stroke();
  }
}
