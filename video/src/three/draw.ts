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

function drawFace(c: Ctx, face: Face, blink: boolean, hy: number, hw: number, hh: number, glasses: boolean) {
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
