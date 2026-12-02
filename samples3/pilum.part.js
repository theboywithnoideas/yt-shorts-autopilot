
// ================= Pilum sample: Romans vs Helvetii (58 BC) =================
const easeOut3 = (k) => 1 - Math.pow(1 - clamp(k), 3);
// ---------- Gaul warrior (faces right; flip to face left), origin = ground between feet ----------
const GAU = { skin: '#e8b892', hair: '#d9762a', hair2: '#b3561a', tunic: '#2f7a5a', check: '#c9a23a', trou: '#8a4a2a', trou2: '#5e8a3a', shield: '#a8743c', shield2: '#7a4e22', boss: '#b8c0c8', torc: '#f1c24a' };
function ovalShield(x, y, w, h, o = {}) {
  const p = ell(x, y, w / 2, h / 2);
  paintPath(p, o.col || GAU.shield, { sh: 14, decor: () => { g.strokeStyle = 'rgba(60,30,10,0.45)'; g.lineWidth = 5; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(x + i * w / 13, y - h); g.lineTo(x + i * w / 13, y + h); g.stroke(); }
    g.strokeStyle = o.paint || '#e9d8a6'; g.lineWidth = 9; g.beginPath(); g.ellipse(x, y, w / 2 - 16, h / 2 - 16, 0, 0, 7); g.stroke();
    g.fillStyle = 'rgba(60,30,10,0.9)'; g.fillRect(x - 9, y - h / 2, 18, h); } });
  paintPath(ell(x, y, 30, 26), GAU.boss, { sh: 5, ow: 5 });
}
// bent pilum stuck in a shield: shaft points back toward the thrower (+x in Gaul space is forward, so the spear comes from +x)
function stuckPilum(x, y, bend, len = 1) {
  g.save(); g.translate(x, y);
  // wooden shaft outside the shield, tilted, drooping with the bend
  const a = -0.2 + bend * 0.9; g.rotate(a);
  paintPath(tube([[40, 0], [130 * len, 0]], 14, 13), '#b9b2a6', { sh: 3, ow: 5 }); // soft iron neck (outside part)
  paintPath(tube([[130 * len, 0], [470 * len, 0]], 18, 16), '#8a5a32', { sh: 4, ow: 5 }); // wooden shaft
  paintPath(rrect(122 * len, -14, 26, 28, 6), '#6e6a64', { sh: 3, ow: 5 });
  g.restore();
  // pointy tip poking out behind the shield
  g.save(); g.translate(x, y); paintPath(tube([[0, 0], [-60, 10]], 12, 8), '#b9b2a6', { sh: 2, ow: 4 }); const tp = new Path2D(); tp.moveTo(-58, 2); tp.lineTo(-58, 20); tp.lineTo(-96, 14); tp.closePath(); paintPath(tp, '#d6dce2', { noShade: true, ow: 4 }); g.restore();
}
function drawGaul(o) {
  const { walk = 0, mouth = -1, brow = 0, t = 0, blink = false, worried = 0, laugh = 0, shield = 'front', stuck = -1, drop = 0, tug = 0, sag = 0, spear = true, hair = GAU.hair, tunic = GAU.tunic, seed = 0 } = o;
  const ph = walk * Math.PI * 2, bob = Math.abs(Math.sin(ph)) * 7 * (walk ? 1 : 0) + laugh * Math.abs(Math.sin(t * 14)) * 6;
  g.save(); g.translate(0, -bob);
  // back hair
  paintPath(tube([[-10, -470], [-40, -380], [-36, -300]], 120, 60), hair, { sh: 10 });
  if (spear && shield !== 'none') { paintPath(tube([[-70, -30], [-60, -640]], 11, 10), '#7a5230', { sh: 3, ow: 5 }); const sp = new Path2D(); sp.moveTo(-72, -632); sp.quadraticCurveTo(-60, -700, -58, -730); sp.quadraticCurveTo(-48, -690, -48, -632); sp.closePath(); paintPath(sp, '#c8ced6', { noShade: true, ow: 4 }); }
  paintPath(limb([-34, -322], [-60, -262], [-64, -215], 36, 28), GAU.skin, { sh: 5 }); paintPath(ell(-64, -210, 17, 17), GAU.skin, { sh: 4, ow: 5 });
  legG(-14, Math.sin(ph + Math.PI) * 0.42, true);
  legG(18, Math.sin(ph) * 0.42, false);
  // tunic with check pattern + belt
  const tp = new Path2D(); tp.moveTo(-58, -150); tp.quadraticCurveTo(-74, -300, -50, -346); tp.quadraticCurveTo(10, -366, 58, -344); tp.quadraticCurveTo(80, -290, 66, -150); tp.closePath();
  paintPath(tp, tunic, { sh: 12, decor: () => { g.strokeStyle = 'rgba(240,200,80,0.55)'; g.lineWidth = 6; for (let i = -100; i < 120; i += 34) { g.beginPath(); g.moveTo(i, -380); g.lineTo(i, -140); g.stroke(); g.beginPath(); g.moveTo(-100, -380 + (i + 100)); g.lineTo(100, -380 + (i + 100)); g.stroke(); } } });
  paintPath(rrect(-62, -200, 132, 18, 6), '#5a3a1e', { noShade: true, ow: 4 }); paintPath(rrect(-4, -204, 26, 26, 4), GAU.torc, { noShade: true, ow: 4 });
  headG();
  // shield arm
  const sx = 96, sy = -250 + drop * 230 + sag * 120, rot = drop * 1.2 + sag * 0.5;
  if (shield === 'front' || shield === 'drop') {
    const hand = [lerp(96, 90, sag), lerp(-240, -150, sag + drop * 0.5)];
    if (drop < 1) paintPath(limb([42, -322], [70, lerp(-262, -230, sag)], hand, 36, 28), GAU.skin, { sh: 5 });
    g.save(); g.translate(sx, sy); g.rotate(rot + tug * Math.sin(t * 22) * 0.05); g.translate(-sx, -sy);
    ovalShield(sx, sy, 150, 300, { paint: o.paint });
    if (stuck >= 0) stuckPilum(sx + 10, sy - 20, stuck);
    g.restore();
  } else { // free arm: pointing / laughing
    const hand = laugh ? [118, -480 + Math.sin(t * 14) * 10] : [150, -380]; paintPath(limb([42, -322], [100, -330], hand, 36, 28), GAU.skin, { sh: 5 }); paintPath(ell(hand[0], hand[1], 19, 19), GAU.skin, { sh: 4, ow: 5 }); }
  g.restore();
  function legG(hx, a, back) {
    const hip = [hx, -170], knee = [hx + Math.sin(a) * 85, -170 + Math.cos(a) * 85];
    const b = a < 0 ? a * 0.2 : a * 1.5 - 0.35 * Math.abs(Math.sin(ph)), ank = [knee[0] + Math.sin(-b * 0.3) * 85, Math.min(-12, knee[1] + Math.cos(b * 0.3) * 85)];
    paintPath(limb(hip, knee, ank, 46, 38), back ? shade(GAU.trou, 0.85) : GAU.trou, { sh: 6, decor: () => { g.strokeStyle = 'rgba(120,170,70,0.6)'; g.lineWidth = 5; for (let i = -300; i < 0; i += 26) { g.beginPath(); g.moveTo(hx - 60, i); g.lineTo(hx + 60, i + 20); g.stroke(); } } });
    paintPath(rrect(ank[0] - 22, ank[1] - 8, 58, 20, 8), '#4a2e18', { sh: 4, ow: 5 });
  }
  function headG() {
    g.save(); g.translate(14, -414);
    paintPath(tube([[0, 44], [-2, 74]], 46, 52), GAU.skin, { sh: 4 });
    paintPath(ell(0, 0, 56, 62), GAU.skin, { sh: 10 });
    HEAD = scr(10, -40);
    // hair (top + side), torc
    const hp = new Path2D(); hp.moveTo(-64, 20); hp.quadraticCurveTo(-80, -70, -10, -78); hp.quadraticCurveTo(50, -84, 62, -30); hp.quadraticCurveTo(30, -50, 6, -36); hp.quadraticCurveTo(-20, -20, -30, 10); hp.closePath();
    paintPath(hp, hair, { sh: 8, decor: () => { g.strokeStyle = GAU.hair2; g.lineWidth = 4; for (let i = -60; i < 60; i += 14) { g.beginPath(); g.moveTo(i, -80); g.quadraticCurveTo(i - 10, -40, i - 24, 0); g.stroke(); } } });
    if (blink) { g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(18, -4); g.quadraticCurveTo(30, 2, 42, -4); g.stroke(); }
    else if (laugh) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(16, -2); g.quadraticCurveTo(30, -14, 44, -2); g.stroke(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(30, -6, 13 + worried * 3, 16 + worried * 4, 0, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(34, -4 + worried * 2, 7 - worried * 2, 0, 7); g.fill(); }
    g.strokeStyle = shade(hair, 0.8); g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(12, -28 - brow * 2 + worried * 6); g.lineTo(46, -26 + brow * 10 - worried * 10); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(52, -10); g.quadraticCurveTo(78, 8, 54, 18); g.stroke();
    mouthAt(36, 38, mouth >= 0 ? mouth : laugh ? 0.7 + 0.3 * Math.sin(t * 14) : -1, worried);
    // big droopy mustache
    const mu = new Path2D(); mu.moveTo(8, 24); mu.quadraticCurveTo(36, 14, 66, 26); mu.quadraticCurveTo(76, 50, 70, 76); mu.quadraticCurveTo(60, 50, 40, 34); mu.quadraticCurveTo(22, 50, 6, 70); mu.quadraticCurveTo(0, 44, 8, 24); mu.closePath();
    paintPath(mu, hair, { sh: 4, ow: 5 });
    g.restore();
    paintPath(tube([[-10, -340], [40, -348]], 16, 16), GAU.torc, { noShade: true, ow: 4 });
  }
}

// ---------- sprites ----------
const SPR = {}; const SW = 420, SHh = 640, SOX = 210, SOY = 600, SSC = 0.8;
function makeSprite(key, fn) { const c = canvas(SW, SHh); const old = g; g = c.getContext('2d'); g.translate(SOX, SOY); g.scale(SSC, SSC); fn(); g = old; SPR[key] = c; }
function sprite(key, sx, sy, px, flip) { const c = SPR[key]; const s = px / SSC; g.save(); g.translate(sx, sy); g.scale(flip ? -s : s, s); g.drawImage(c, -SOX, -SOY); g.restore(); }
function buildSprites() {
  for (let i = 0; i < 8; i++) {
    makeSprite('rw' + i, () => drawRoman({ walk: i / 8, shield: 'front' }));
    makeSprite('gw' + i, () => drawGaul({ walk: i / 8, shield: 'front', seed: i }));
    makeSprite('gw2' + i, () => drawGaul({ walk: i / 8, shield: 'front', hair: '#8a5a2a', tunic: '#2a4f8a', paint: '#c8382a' }));
  }
  makeSprite('rs', () => drawRoman({ shield: 'side', arm: 0 }));
  makeSprite('rt', () => drawRoman({ shield: 'side', arm: 1, pilum: false }));
  makeSprite('gs', () => drawGaul({ shield: 'front', stuck: 1, sag: 1 }));
  makeSprite('gd', () => drawGaul({ shield: 'none', spear: false, worried: 1 }));
  makeSprite('gl', () => drawGaul({ shield: 'none', laugh: 1, t: 0.1 }));
}

// ---------- world helpers ----------
function at(x, z, y = 0) { return proj(x, y, z); }
function person(key, x, z, flip, y = 0) { const a = proj(x, y, z); if (!a) return; const px = a[2] * 1.8 / 520 * 1.0; if (a[0] < -300 || a[0] > W + 300) return; sprite(key, a[0], a[1], px, flip); }
function hillY(x) { return x < -6 ? Math.min(3.2, (-6 - x) * 0.22) : 0; }
function hill(L) { // a gentle rise on the Roman (left) side, drawn as ground silhouettes per depth
  for (let z = CAM.z + 200; z > CAM.z + 2; z -= 20) {
    const p = new Path2D(); let first = true; for (let x = CAM.x - 200; x <= CAM.x + 200; x += 4) { const a = proj(x, hillY(x), z); if (!a) continue; first ? p.moveTo(a[0], a[1]) : p.lineTo(a[0], a[1]); first = false; }
    const b = proj(CAM.x + 200, 0, z), c = proj(CAM.x - 200, 0, z); if (!b || !c) continue; p.lineTo(b[0], H + 400); p.lineTo(c[0], H + 400); p.closePath();
    g.fillStyle = shade(L.ground, 0.92 + 0.08 * ((z / 20) % 2)); g.fill(p);
  }
}
function signPost(x, z, text) { const a = proj(x, 0, z), b = proj(x, 2.1, z); if (!a || !b) return; const s = a[2] / 100;
  paintPath(tube([[a[0], a[1]], [b[0], b[1]]], 14 * s, 12 * s), '#7a5230', { sh: 3, ow: 4 * s });
  paintPath(rrect(b[0] - 120 * s, b[1] - 40 * s, 240 * s, 90 * s, 10 * s), '#c89a58', { sh: 8 * s, ow: 5 * s }); label(text, b[0], b[1] + 6 * s, 56 * s, '#3a2410', -0.04, '#c89a58'); }

// ---------- shots ----------
// Each shot: [lineIndex(or fraction), draw(fn of local k, f), camera from/to]
let P = null, L = null;
const DISS = 8;
const SCENE = canvas(W, H), SCENE2 = canvas(W, H);
function amp(f) { return clamp((P.amp[f] || 0) * 1.4); }
function talking(who, f) { return P.talk.some(([w, a, b]) => w === who && f >= a && f < b) ? amp(f) : -1; }
function setCam(c0, c1, k) { const e = ease(k); CAM = { x: lerp(c0.x, c1.x, e), z: lerp(c0.z, c1.z, e), h: lerp(c0.h, c1.h, e), hor: lerp(c0.hor, c1.hor, e), foc: lerp(c0.foc ?? 1300, c1.foc ?? 1300, e) }; }
function world(Lt, t, f) { sky(Lt, t); landscape(Lt); hill(Lt); }
function romansLine(f, opts = {}) { const t = f / FPS; const items = [];
  for (let j = 0; j < (opts.ranks ?? 4); j++) for (let i = 0; i < (opts.files ?? 22); i++) { const z = -12.2 + i * 1.3 + (j % 2) * 0.65, x = (opts.x ?? -12) - j * 1.6 + (opts.adv ?? 0) + (hash(i, j) - .5) * 0.3; items.push([z, () => person(opts.key ? opts.key(i, j) : (opts.walk ? 'rw' + (Math.floor(t * 8 + i) % 8) : (opts.throwAt != null && f >= opts.throwAt + (i % 4) * 2 ? 'rt' : 'rs')), x, z, false, hillY(x))]); }
  return items; }
function gaulsLine(f, opts = {}) { const t = f / FPS; const items = [];
  for (let j = 0; j < (opts.ranks ?? 5); j++) for (let i = 0; i < (opts.files ?? 22); i++) { const z = -12.2 + i * 1.3 + (j % 2) * 0.65, x = (opts.x ?? 6) + j * 1.5 + (hash(j, i) - .5) * 0.4 - (opts.adv ?? 0);
    const k = opts.key ? opts.key(i, j) : ((hash(i, j) < 0.5 ? 'gw' : 'gw2') + (opts.walk ? Math.floor(t * 8 + i * 3) % 8 : 0)); items.push([z, () => person(k, x, z, true, hillY(x))]); }
  return items; }
function drawItems(items) { items.sort((a, b) => b[0] - a[0]).forEach(([, fn]) => fn()); }
function flyingPila(f, f0, n = 26) { // pila arcing from the Roman line to the Gaul line
  for (let i = 0; i < n; i++) { const st = f0 + (i % 6) * 2 + Math.floor(i / 6), k = (f - st) / 22; if (k < 0 || k > 1) continue;
    const z = -8 + (i * 1.9) % 26, x0 = -12.5, x1 = 6 + (i % 3) * 1.2, x = lerp(x0, x1, k), y = 2.4 + hillY(x0) * (1 - k) + Math.sin(Math.PI * k) * 6 - k * 1.2;
    const a = proj(x, y, z), b = proj(x - 1.0, y - (Math.cos(Math.PI * k) * 6 * Math.PI / 22 * 1.0), z); if (!a || !b) continue;
    const ang = Math.atan2(a[1] - b[1], a[0] - b[0]); g.save(); g.translate(a[0], a[1]); g.rotate(ang); const s = a[2] / 100;
    paintPath(tube([[-180 * s, 0], [-40 * s, 0]], 6 * s + 1, 5 * s + 1), '#8a5a32', { noShade: true, ow: Math.max(1.5, 2.5 * s) }); paintPath(tube([[-40 * s, 0], [10 * s, 0]], 4 * s + 1, 3 * s + 1), '#c8ced6', { noShade: true, ow: Math.max(1.5, 2.5 * s) }); g.restore(); }
}
const SHOTS = []; // filled by init: {from,to,draw(k,f), light}
function closeRoman(Lt, f, k, o = {}) { // hero close-up: low camera, Roman big on the left third
  setCam({ x: 0, z: -6, h: 1.0, hor: 1180 }, { x: 0, z: -6, h: 1.0, hor: 1180 }, 0); world(Lt, f / FPS, f);
  drawItems(gaulsLine(f, { x: 16, files: 10, ranks: 2, key: o.gkey }));
  const s = o.scale ?? 1.9, x = o.x ?? 330, y = o.y ?? 1800; g.save(); g.translate(x, y); g.scale(s, s); drawRoman({ shield: 'side', mouth: talking('roman', f), t: f / FPS, brow: o.brow ?? 0.6, arm: o.arm ?? 0, talkNod: Math.sin(f / FPS * 3) * 0.02, blink: (f % 97) < 4 }); g.restore();
}
function closeGaul(Lt, f, k, o = {}) {
  setCam({ x: 0, z: -6, h: 1.0, hor: 1150 }, { x: 0, z: -6, h: 1.0, hor: 1150 }, 0); world(Lt, f / FPS, f);
  drawItems(romansLine(f, { x: -14, files: 10, ranks: 2 }));
  const s = o.scale ?? 1.9; g.save(); g.translate(o.x ?? 720, o.y ?? 1820); g.scale(-s, s); drawGaul({ mouth: talking('gaul', f), t: f / FPS, ...o.pose }); g.restore();
}
function explainer(f, k) { // the pilum alone on a dark blueprint, soft-iron neck glows and folds
  const t = f / FPS; const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0e1a3a'); gr.addColorStop(1, '#1d2d5e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(140,180,255,0.12)'; g.lineWidth = 2; for (let x = 0; x < W; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (let y = 0; y < H; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  // shield edge on the right, pilum flying in from the left and hitting at k=0.3, then the neck folds
  const hit = 0.28, fly = easeOut3(k / hit), bend = ease(seg(k, hit + 0.05, hit + 0.35));
  ovalShield(900, 960, 120, 760, {});
  const tipX = lerp(-200, 900, Math.min(1, fly)), y = 960;
  g.save(); g.translate(tipX, y);
  // tip + soft iron neck (long), joint, wooden shaft; neck pivots down at the shield face
  const neck = 380; const glow = 0.5 + 0.5 * Math.sin(t * 6);
  g.save(); g.shadowColor = `rgba(255,140,40,${0.8 * glow})`; g.shadowBlur = 40; paintPath(tube([[-neck, 0], [0, 0]], 22, 16), '#d8a070', { sh: 4 }); g.restore();
  const tp = new Path2D(); tp.moveTo(0, -18); tp.lineTo(60, 0); tp.lineTo(0, 18); tp.closePath(); paintPath(tp, '#e8eef4', { noShade: true });
  g.translate(-neck * 0.25, 0); g.rotate(bend * 0.85); // fold point near the shield
  paintPath(tube([[-neck * 0.75, 0], [0, 0]], 22, 22), '#d8a070', { sh: 4 }); paintPath(rrect(-neck * 0.75 - 30, -20, 36, 40, 8), '#7a7268', { sh: 3 });
  paintPath(tube([[-neck * 0.75 - 30, 0], [-neck * 0.75 - 720, 0]], 34, 30), '#8a5a32', { sh: 5 });
  g.restore();
  if (k > 0.45) { const a = easeOut3(seg(k, 0.45, 0.6)); g.globalAlpha = a; label('SOFT IRON', 450, 560, 110, '#ffd23f', -0.05); g.globalAlpha = 1; }
  if (k > 0.75) { const a = easeOut3(seg(k, 0.75, 0.85)); g.save(); g.globalAlpha = a; g.translate(540, 1420); g.rotate(-0.08); paintPath(tube([[-160, 0], [160, 0]], 26, 26), '#d02a2a', { noShade: true, ow: 6 }); label("CAN'T THROW BACK", 0, 120, 62, '#ffffff', 0); g.restore(); g.globalAlpha = 1; }
}

function buildShots() {
  const ls = P.lines.map((l) => [Math.round(l.start * FPS), Math.round(l.end * FPS)]), N = P.frames; const S = (a, b, light, draw, fx) => SHOTS.push({ from: a, to: b, light, draw, fx: fx || [] });
  const LD = LIGHT.day, LG = LIGHT.golden;
  // L0 hook: hero with his spear, glint on the tip
  S(0, ls[1][0] - 4, LD, (f, k) => { closeRoman(LD, f, k, { scale: lerp(1.75, 2.0, ease(k)), x: lerp(360, 380, k), y: lerp(1780, 1880, k), arm: 0 }); const tip = (HEAD ? [HEAD[0] - 140 * 1.9, HEAD[1] - 300] : [0, 0]); if (k > 0.4 && k < 0.8) { const a = Math.sin(Math.PI * seg(k, 0.4, 0.8)); g.save(); g.globalCompositeOperation = 'lighter'; g.translate(tip[0] + 40, tip[1] - 60); g.rotate(k * 3); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); g.fillStyle = `rgba(255,250,220,${a})`; g.beginPath(); g.ellipse(0, 0, 90 * a, 8, 0, 0, 7); g.fill(); } g.restore(); } });
  // L1 setting: the field, Gauls marching uphill toward the Roman line, sign "58 BC"
  S(ls[1][0] - 4, ls[2][0] - 4, LD, (f, k) => { setCam({ x: 8, z: -14.5, h: 1.5, hor: 1200, foc: 1100 }, { x: -9.5, z: -15, h: 2.0, hor: 1240, foc: 1100 }, k); world(LD, f / FPS, f);
    const adv = k * 3; drawItems([...romansLine(f, { x: -12 }), ...gaulsLine(f, { walk: true, adv, x: 10 }), [-11, () => signPost(-0.5, -11, '58 BC')]]); });
  // L2 Gaul mocks (close, laughing between words)
  S(ls[2][0] - 4, ls[3][0] - 4, LD, (f, k) => closeGaul(LD, f, k, { scale: lerp(1.8, 2.0, k), pose: { shield: 'none', laugh: talking('gaul', f) < 0 ? 1 : 0, brow: 1, spear: false } }));
  // L3 the throw: Romans throw (wide), pila arc, then cut close on one shield: punch through + bend
  const l3 = ls[3], mid = Math.round(lerp(l3[0], l3[1], 0.5));
  S(ls[3][0] - 4, mid, LD, (f, k) => { setCam({ x: -10.5, z: -14.5, h: 1.8, hor: 1220, foc: 1100 }, { x: -7, z: -15, h: 2.4, hor: 1250, foc: 1100 }, k); world(LD, f / FPS, f); drawItems([...romansLine(f, { x: -12, throwAt: ls[3][0] + 6 }), ...gaulsLine(f, { x: 7 })]); flyingPila(f, ls[3][0] + 8); });
  const hitF = mid + 10; P.hits.push(hitF);
  S(mid, ls[4][0] - 4, LD, (f, k) => { closeGaul(LD, f, k, { scale: 1.9, x: 760, pose: { shield: 'front', stuck: f < hitF ? -1 : ease(seg(f, hitF + 4, hitF + 22)), worried: f > hitF ? 1 : 0 } });
    if (f < hitF) { const kk = (f - mid) / (hitF - mid); const x = lerp(-300, 640, kk), y = lerp(860, 1300, kk); g.save(); g.translate(x, y); g.rotate(0.42); paintPath(tube([[-520, 0], [-120, 0]], 18, 16), '#8a5a32', { sh: 3 }); paintPath(tube([[-120, 0], [40, 0]], 12, 10), '#b9b2a6', { sh: 2 }); g.restore(); } }, [['ring', hitF], ['shake', hitF], ['burst', hitF, 'THUNK!']]);
  // L4 Gaul tugs at the bent spear
  S(ls[4][0] - 4, ls[5][0] - 4, LD, (f, k) => closeGaul(LD, f, k, { scale: lerp(2.0, 2.25, k), x: 780, y: 1900, pose: { shield: 'front', stuck: 1, worried: 1, tug: 1 } }), [['question', ls[4][0] + 20]]);
  // L5 explanation (night-blue blueprint)
  S(ls[5][0] - 4, ls[6][0] - 4, LIGHT.night, (f, k) => explainer(f, k), [['ring', Math.round(lerp(ls[5][0], ls[6][0], 0.28))]]);
  P.hits.push(Math.round(lerp(ls[5][0] - 4, ls[6][0] - 4, 0.28)));
  // L6 shield too heavy: sags to the ground
  S(ls[6][0] - 4, ls[7][0] - 4, LG, (f, k) => { closeGaul(LG, f, k, { scale: lerp(1.9, 1.7, k), x: 760, y: 1840, pose: { shield: 'front', stuck: 1, worried: 1, sag: ease(seg(k, 0.1, 0.8)) } }); if (k > 0.3) for (let i = 0; i < 3; i++) { const a = ((f / FPS) * 1.2 + i / 3) % 1; g.globalAlpha = 1 - a; paintPath(ell(560 + i * 40, 900 + a * 160, 12, 18), '#9ad8ff', { sh: 3, ow: 4 }); g.globalAlpha = 1; } });
  // L7 drop shields, Romans charge
  const l7 = ls[7], dropF = P.lines[7].words.find((w) => /drop/i.test(w[0])), dF = dropF ? Math.round(dropF[1] * FPS) : Math.round(lerp(l7[0], l7[1], 0.55)); P.hits.push(dF);
  const chF = P.lines[7].words.find((w) => /charge/i.test(w[0])), cF = chF ? Math.round(chF[1] * FPS) - 10 : Math.round(lerp(l7[0], l7[1], 0.8));
  S(ls[7][0] - 4, ls[8][0] - 4, LG, (f, k) => { setCam({ x: 5, z: -16.5, h: 1.7, hor: 1200, foc: 1000 }, { x: 2.5, z: -16, h: 1.4, hor: 1230, foc: 1000 }, k); world(LG, f / FPS, f);
    const run = Math.max(0, (f - cF) / FPS); const gk = (i, j) => (f >= dF + (i % 5) * 2 ? 'gd' : 'gs');
    const shields = []; if (f >= dF) for (let i = 0; i < 22; i++) for (let j = 0; j < 2; j++) { const z = -12.2 + i * 1.3 + (j % 2) * 0.65, x = 7 + j * 1.5 - 0.9; shields.push([z + 0.01, () => { const a = proj(x, 0, z); if (!a) return; const s = a[2] / 100 * 0.55; const kk = easeOut3(seg(f, dF + (i % 5) * 2, dF + (i % 5) * 2 + 8)); g.save(); g.translate(a[0], a[1]); g.scale(s, s * lerp(1, 0.35, kk)); g.rotate(-kk * 0.2); ovalShield(0, -150 * (1 - kk), 150, 300, {}); if (j === 0) stuckPilum(10, -170 * (1 - kk), 1, 0.7); g.restore(); }]); }
    drawItems([...romansLine(f, { x: -12, adv: Math.min(13, run * 7), walk: run > 0 }), ...gaulsLine(f, { x: 7, key: gk }), ...shields]); }, [['dust', dF]]);
  // L8 payoff: hero calm and big, shields on the ground behind
  S(ls[8][0] - 4, N + 1, LG, (f, k) => { setCam({ x: 0, z: -6, h: 1.0, hor: 1180 }, { x: 0, z: -6, h: 1.0, hor: 1180 }, 0); world(LG, f / FPS, f);
    for (let i = 0; i < 9; i++) { const a = proj(1.5 + i * 0.9, 0, 2 + (i % 3) * 2.5); if (!a) continue; const s = a[2] / 100 * 0.5; g.save(); g.translate(a[0], a[1]); g.scale(s, s * 0.35); ovalShield(0, 0, 150, 300, {}); stuckPilum(10, -20, 1, 0.7); g.restore(); }
    const s = lerp(2.0, 2.15, k); g.save(); g.translate(380, 1860); g.scale(s, s); drawRoman({ shield: 'side', mouth: talking('roman', f), t: f / FPS, brow: 0.2, arm: 1, blink: false }); g.restore(); }, [['rays', ls[8][0]]]);
}
function shotAt(f) { return SHOTS.find((s) => f >= s.from && f < s.to) || SHOTS.at(-1); }
function drawShot(cv, s, f) { const old = g; g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const k = clamp((f - s.from) / Math.max(1, s.to - s.from)); s.draw(f, k); fx(s, f); g = old; }
function fx(s, f) {
  for (const [kind, at, word] of s.fx) { const a = (f - at) / FPS; if (a < 0) continue;
    if (kind === 'ring' && a < 0.6) { const k = easeOut3(a / 0.6); g.save(); g.globalAlpha = 1 - k; g.strokeStyle = '#fff6d0'; g.lineWidth = 50 * (1 - k) + 6; g.beginPath(); g.ellipse(620, 960, 60 + k * 700, (60 + k * 700) * 0.8, 0, 0, 7); g.stroke(); g.restore(); }
    if (kind === 'burst' && a < 0.6) burst(560, 640, 200 * easeOut3(a / 0.12), word, '#ffd23f');
    if (kind === 'question' && a < 2) label('?', (HEAD ? HEAD[0] : 600) - 200, (HEAD ? HEAD[1] : 700) - 180 - easeOut3(a / 0.3) * 40, 220 * (0.6 + 0.4 * easeOut3(a / 0.25)), '#ffd23f', Math.sin(f / FPS * 6) * 0.1);
    if (kind === 'rays' && a < 1.8) { const k = a / 1.8, al = Math.sin(Math.PI * Math.min(1, k * 1.4)); g.save(); g.globalCompositeOperation = 'lighter'; g.translate(380, 900); g.rotate(f / FPS * 0.6); for (let i = 0; i < 14; i++) { g.rotate(Math.PI * 2 / 14); g.fillStyle = `rgba(255,214,120,${0.2 * al})`; g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -90); g.lineTo(1400, 90); g.fill(); } g.restore(); }
    if (kind === 'dust' && a < 1.2) for (let i = 0; i < 9; i++) { const an = Math.PI + i / 8 * Math.PI, d = 60 + a * 380; g.globalAlpha = Math.max(0, 1 - a); paintPath(ell(620 + Math.cos(an) * d, 1180 + Math.sin(an) * d * 0.25, 50 + a * 70, 30 + a * 40), '#e8dcc6', { sh: 8, ow: 4 }); g.globalAlpha = 1; }
  }
}
function captions(f) {
  const c = (P.captions || []).find((x) => f >= x.from && f < x.to); if (!c) return; const px = 118;
  g.save(); g.translate(540, H * 0.65); g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const words = c.w; let total = 0; const ws = words.map((w) => { const m = g.measureText(w[0].toUpperCase()).width; total += m; return m; }); total += (words.length - 1) * px * 0.28;
  const sc = Math.min(1, (W * 0.9) / total); g.scale(sc, sc); let x = -total / 2;
  words.forEach((w, i) => { const tx = w[0].toUpperCase(), cx = x + ws[i] / 2; g.lineWidth = px * 0.16; g.strokeStyle = '#000'; g.strokeText(tx, cx, 0); g.fillStyle = w[1] ? '#ffd21f' : '#ffffff'; g.fillText(tx, cx, 0); x += ws[i] + px * 0.28; });
  g.restore();
}
function render(f) {
  const s = shotAt(f), I = SHOTS.indexOf(s), prev = I > 0 ? SHOTS[I - 1] : null;
  drawShot(SCENE, s, f); const age = f - s.from, dk = prev && age < DISS ? ease(age / DISS) : 1; if (dk < 1) drawShot(SCENE2, prev, f);
  const push = 1 + Math.min(0.12, age * 0.0018);
  let kick = 0; for (const h of P.hits) { const a = f - h; if (a >= 0 && a < 7) kick += 9 * (1 - a / 7) * (a % 2 ? -1 : 1); }
  g = MAIN; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const draw = (src, z, a) => { g.save(); g.globalAlpha = a; g.translate(W / 2 + kick, H / 2 - kick * 0.6); g.rotate(kick * 0.0012); g.scale(z, z); g.translate(-W / 2, -H / 2); g.drawImage(src, 0, 0); g.restore(); };
  if (dk < 1) { draw(SCENE2, 1 + Math.min(0.12, (f - prev.from) * 0.0018), 1); draw(SCENE, push, dk); } else draw(SCENE, push, 1);
  g.save(); g.globalAlpha = 0.04; g.globalCompositeOperation = 'overlay'; g.drawImage(GRAIN, 0, 0); g.restore();
  captions(f);
}
window.init = (plan) => { P = plan; P.hits = []; buildSprites(); buildShots(); return SHOTS.map((s) => [s.from, s.to]); };
window.render = render; window.ready = true;
</script></body></html>
