// Shot library. Each shot sets every actor from scratch for local time lt (s).
const E = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const L = (a, b, t) => a + (b - a) * t;
const LV = (a, b, t) => a.map((v, i) => L(v, b[i], t));
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
function cam(x, a, b, t, fov = 40) { const p = LV(a[0], b[0], t), q = LV(a[1], b[1], t); x.camera.position.set(...p); x.camera.lookAt(...q); x.camera.fov = L(a[2] ?? fov, b[2] ?? fov, t); }
// orbit camera: target, distance, yaw (0 = from +z), height offset
function orb(x, a, b, u) {
  const f = (o) => { const [t, d, yaw, dy, fov] = o; return [[t[0] + Math.sin(yaw) * d, t[1] + dy, t[2] + Math.cos(yaw) * d], t, fov]; };
  cam(x, f(a), f(b), u);
}
const P = [1.9, 0, 1.7], PR = -0.85;
function show(x, k, pos, rotY = 0) { const c = x.C[k]; c.root.visible = true; c.root.position.set(...pos); c.root.rotation.y = rotY; return c; }
// lip flap from word timings of lines spoken by `who`
function talk(plan, who, T) {
  if (!plan || !plan.lines) return 0;
  for (const l of plan.lines) if (l.who === who && T >= l.start - 0.02 && T <= l.end) {
    for (const w of l.words) if (T >= w[1] && T <= w[2] + 0.04) { const u = (T - w[1]) / Math.max(0.08, w[2] - w[1]); return 0.35 + 0.65 * Math.abs(Math.sin(u * Math.PI * Math.max(1, Math.round((w[2] - w[1]) / 0.16)))); }
    return 0.1;
  }
  return 0;
}
const blink = (T, seed = 0) => { const p = (T + seed * 1.37) % 3.1; return p < 0.12 ? 1 : 0; };
// put a marble along an arc from a to b
function arcMarble(x, i, a, b, u, r, glow = 1) {
  const mb = x.FM[i]; mb.visible = true; const h = 0.9 * Math.sin(Math.PI * u);
  mb.position.set(L(a[0], b[0], u), L(a[1], b[1], u) + h, L(a[2], b[2], u)); mb.scale.setScalar(r / 0.1); mb.userData.core.material.emissiveIntensity = 1.6 * glow; return mb;
}
const STALL_PAN_R = [1.42, 1.74 + 0.95 - 0.56 + 0.05, 0.3]; // world pos of right pan (approx)
function tip(x, amt) { x.W.beam.rotation.z = -amt * 0.22; for (const p of x.W.pans) p.hang.rotation.z = amt * 0.22; }
function grocer(x, T, o = {}) {
  const g = show(x, 'grocer', o.pos || [-0.5, 0, -0.5], o.rot ?? 0.5); const m = talk(x.plan, 'grocer', T);
  x.pose(g, { armR: o.armR ?? 0.3, armL: o.armL ?? 0.25, tilt: o.tilt ?? Math.sin(T * 1.3) * 0.04, nod: m * 0.05, bob: Math.sin(T * 2) * 0.01 });
  g.setFace({ expr: o.expr || 'smile', mouth: m, blink: blink(T, 2) }); return g;
}
function head(c) { const v = new c.root.position.constructor(); c.head.getWorldPosition(v); v.y += 0.5 * c.root.scale.y; return v.toArray(); }

export const SHOTS = {
  // ---------- character sheet poses ----------
  sheet(x, lt, dur, p) {
    x.setLight(p.light || 'golden'); if (!p.stall) { x.W.root.visible = false; x.studio.visible = true; x.scene.fog.near = 200; x.scene.fog.far = 400; x.setLight.cur = null; x.sky('#8fd3ff', '#d9f1ff'); x.studio.material.color.set('#bfe6ff'); }
    const c = show(x, p.who || 'max', [0, 0, 0], p.rot || 0);
    x.pose(c, p.pose || {}); c.setFace(p.face || {});
    cam(x, [p.cam || [0, 2.2, 9.5], p.look || [0, 1.9, 0], p.fov || 30], [p.cam || [0, 2.2, 9.5], p.look || [0, 1.9, 0], p.fov || 30], 0);
  },
  // ---------- story ----------
  intro(x, lt, dur, p, T) {
    x.setLight('golden');
    grocer(x, T, { expr: 'smug', armR: 0.4 + Math.sin(T * 3) * 0.05 });
    const u = E(lt / dur);
    orb(x, [[0.2, 2.2, 0], 15, 0.35, 2.2, 44], [[0.4, 2.4, 0.4], 7.5, 0.18, 0.5, 40], u);
    const l = show(x, 'lulu', [L(5, P[0], E(cl(lt / (dur * 0.9)))), 0, L(4.5, P[2], E(cl(lt / (dur * 0.9))))], -2.2);
    x.pose(l, lt < dur * 0.9 ? { walk: T * 8 } : {}); l.setFace({ expr: 'smile', blink: blink(T, 1) });
  },
  lulu(x, lt, dur, p, T) {
    x.setLight('golden');
    grocer(x, T, { expr: 'smile' });
    const l = show(x, 'lulu', P, PR); const ph = lt / dur;
    const touch = cl((ph - 0.05) / 0.15), fly = cl((ph - 0.22) / 0.35), got = cl((ph - 0.62) / 0.1);
    x.pose(l, { armL: touch * 2.5 * (1 - got), armLz: touch * 0.45 * (1 - got), armR: got * 1.4, hop: got > 0 ? Math.abs(Math.sin(lt * 9)) * 0.12 * got : 0 });
    l.setFace({ expr: fly > 0.6 && got < 1 ? 'blank' : got ? 'happy' : 'smile', blink: blink(T, 1) });
    const hp = head(l);
    if (fly > 0) arcMarble(x, 0, [hp[0] - 0.4, hp[1], hp[2]], pan(x), E(fly), 0.07, 0.5);
    tip(x, fly >= 1 ? 0.25 : 0);
    if (got) { x.milk.visible = true; x.milk.position.set(P[0] - 0.05, 1.2, P[2] + 0.45); }
    orb(x, [[0.9, 2.0, 0.7], 7.2, 0.28, 0.4, 40], [[1.0, 2.0, 0.8], 6.4, 0.22, 0.3, 40], E(ph));
  },
  dave(x, lt, dur, p, T) {
    x.setLight('golden');
    grocer(x, T, { expr: cl((lt / dur - 0.5) / 0.05) ? 'shock' : 'smile' });
    const d = show(x, 'dave', P, PR); const ph = lt / dur;
    const touch = cl((ph - 0.05) / 0.15), fly = cl((ph - 0.2) / 0.35), got = cl((ph - 0.62) / 0.1);
    x.pose(d, { armL: touch * 2.5 * (1 - got), armLz: touch * 0.45 * (1 - got), armR: got * 1.3 });
    d.setFace({ expr: fly > 0.6 && got < 1 ? 'blank' : got ? 'happy' : 'smile', blink: blink(T, 3) });
    const hp = head(d);
    if (fly > 0) arcMarble(x, 0, [hp[0] - 0.5, hp[1] + 0.1, hp[2]], pan(x), E(fly), 0.22, 1.7);
    tip(x, fly >= 1 ? 1 : 0);
    if (got) { x.bread.visible = true; x.bread.position.set(P[0] + 0.1, 1.35, P[2] + 0.5); x.bread.rotation.set(0, -0.85, Math.PI / 2); }
    x.W.flash = fly >= 1 ? Math.max(0, 0.35 - (ph - 0.55) * 3) : 0;
    orb(x, [[1.0, 2.3, 0.8], 7.6, -0.1, 0.6, 40], [[1.0, 2.4, 0.9], 6.6, -0.05, 0.4, 40], E(ph));
  },
  maxIntro(x, lt, dur, p, T) {
    x.setLight('golden'); grocer(x, T, {});
    const ph = lt / dur, wk = cl(ph / 0.5);
    const m = show(x, 'max', [L(5.8, P[0], E(wk)), 0, L(-0.1, P[2], E(wk))], wk < 1 ? -1.17 : L(-1.17, -0.3, E(cl((ph - 0.5) / 0.15))));
    x.pose(m, wk < 1 ? { walk: T * 8.5 } : { slump: 0.12, armL: 0.5, armR: 0.5, armLz: -0.35, armRz: -0.35, tilt: 0.1 * E(cl((ph - 0.6) / 0.2)) });
    m.setFace({ expr: wk < 1 ? 'smile' : 'hungry', blink: blink(T), look: wk < 1 ? 0 : -0.3 });
    const hp = head(m);
    orb(x, [[hp[0], hp[1] - 0.8, hp[2]], 8, 0.1, 0.3, 40], [[hp[0], hp[1] - 0.6, hp[2]], 5.8, 0.05, 0.1, 38], E(ph));
    if (ph > 0.65) x.camera.position.x += Math.sin(lt * 70) * 0.02 * (1 - cl((ph - 0.65) / 0.3));
  },
  grocerCU(x, lt, dur, p, T) {
    x.setLight('golden');
    const g = grocer(x, T, { expr: p.expr || 'smug', rot: 0.35, armR: 0.9 + Math.max(0, Math.sin(lt * 6)) * 0.12 });
    const ph = lt / dur; const hp = head(g);
    orb(x, [[hp[0], hp[1] - 0.15, hp[2]], 6.0, 0.4, -0.1, 36], [[hp[0], hp[1] - 0.1, hp[2]], 5.2, 0.35, -0.1, 34], E(ph));
  },
  maxPay(x, lt, dur, p, T) {
    x.setLight('golden'); grocer(x, T, { expr: 'smile' });
    const m = show(x, 'max', P, PR + 0.35); const ph = lt / dur;
    const t0 = p.t0 ?? 0.5, touch = cl((ph - t0 + 0.12) / 0.12), fly = cl((ph - t0) / 0.3);
    const mt = talk(x.plan, 'max', T);
    x.pose(m, { armL: touch * 2.5, armLz: touch * 0.45, tilt: -0.08 + touch * 0.12, nod: -0.05 });
    m.setFace({ expr: fly > 0.5 ? 'blank' : 'worried', mouth: mt, blink: blink(T) });
    const hp = head(m);
    if (fly > 0) arcMarble(x, 1, [hp[0] - 0.5, hp[1] + 0.1, hp[2]], pan(x), E(fly), 0.15, 1.2);
    orb(x, [[hp[0], hp[1] - 0.5, hp[2]], 5.6, -0.05, 0.1, 36], [[hp[0] - 0.4, hp[1] - 0.4, hp[2] - 0.3], 6.6, 0.1, 0.4, 38], E(cl((ph - t0 + 0.1) / 0.5)));
  },
  pop(x, lt, dur, p, T) {
    x.setLight('golden'); grocer(x, T, { expr: 'smile' });
    const m = show(x, 'max', P, PR + 0.35); const ph = lt / dur;
    arcMarble(x, 1, [0, 0, 0], pan(x), 1, 0.15, 1.2); tip(x, 0.7 * (1 - Math.exp(-lt * 6)) * (1 + 0.2 * Math.sin(lt * 14) * Math.exp(-lt * 3)));
    const happy = ph > 0.5;
    x.pose(m, { armR: happy ? 1.4 : 0, hop: happy ? Math.abs(Math.sin(lt * 8)) * 0.1 : 0 });
    m.setFace({ expr: happy ? 'happy' : 'blank', blink: 0 });
    if (happy) { x.bread.visible = true; x.bread.position.set(P[0] + 0.25, 1.4, P[2] + 0.5); x.bread.rotation.set(0, -0.5, Math.PI / 2); }
    const hp = head(m);
    orb(x, [[hp[0], hp[1] - 0.45, hp[2]], 5.4, 0.0, 0.0, 36], [[hp[0], hp[1] - 0.4, hp[2]], 4.6, 0.0, 0.0, 34], E(ph));
    x.W.flash = Math.max(0, 0.5 - lt * 2.5);
  },
  montage(x, lt, dur, p, T) {
    const n = p.n || 3, k = Math.min(n - 1, Math.floor((lt / dur) * n)), u = ((lt / dur) * n) % 1, kk = k + (p.k0 || 0);
    x.setLight(['day', 'dusk', 'day', 'golden', 'dusk'][kk % 5]); grocer(x, T, { expr: 'smile' });
    const m = show(x, 'max', P, PR + 0.35);
    const touch = cl(u / 0.2), fly = cl((u - 0.15) / 0.5);
    x.pose(m, { armL: touch * 2.5 * (1 - cl((u - 0.7) / 0.2)), armLz: touch * 0.45, slump: 0.04 * kk });
    m.setFace({ expr: fly > 0.3 ? 'blank' : (kk > 1 ? 'sad' : 'worried'), blink: 0 });
    const hp = head(m);
    arcMarble(x, 2, [hp[0] - 0.5, hp[1] + 0.1, hp[2]], pan(x), E(fly), 0.16, 1.4);
    tip(x, fly >= 1 ? 0.8 : 0.1);
    const yaw = [0.35, -0.2, 0.15, -0.3, 0.3][kk % 5];
    orb(x, [[1.2, 2.4, 0.9], 6.8, yaw, 0.5, 40], [[1.2, 2.4, 0.9], 6.0, yaw * 0.8, 0.4, 40], E(u));
    x.W.flash = u < 0.08 && k > 0 ? 0.5 * (1 - u / 0.08) : 0;
  },
  lastMemory(x, lt, dur, p, T) {
    x.setLight('night');
    const m = show(x, 'max', [2.2, 0, 3.4], 0.1); const ph = lt / dur;
    x.pose(m, { slump: 0.18, nod: 0.1, tilt: 0.06 }); m.setFace({ expr: 'blank', blink: blink(T), look: Math.sin(lt * 1.6) * 0.6 });
    const hp = head(m); const a = lt * 1.6;
    const mb = x.FM[3]; mb.visible = true; mb.scale.setScalar(0.6); mb.userData.core.material.emissiveIntensity = 3;
    mb.position.set(hp[0] + Math.cos(a) * 0.9, hp[1] + 0.75 + Math.sin(a * 2) * 0.08, hp[2] + Math.sin(a) * 0.9);
    orb(x, [[hp[0], hp[1] - 0.5, hp[2]], 8.5, 0.15, 0.4, 40], [[hp[0], hp[1] - 0.2, hp[2]], 4.6, 0.05, 0.1, 36], E(ph));
  },
  loop(x, lt, dur, p, T) {
    x.setLight('dawn'); grocer(x, T, { expr: 'smile' });
    const m = show(x, 'max', P, PR + 0.35); const ph = lt / dur;
    const touch = cl((ph - 0.25) / 0.1), fly = cl((ph - 0.35) / 0.3), got = cl((ph - 0.72) / 0.06);
    x.pose(m, { armL: touch * 2.5 * (1 - got), armLz: touch * 0.45 * (1 - got), armR: got * 1.4 });
    m.setFace({ expr: got ? 'smile' : fly > 0.3 ? 'blank' : 'smile', blink: blink(T) });
    const hp = head(m);
    if (fly > 0) arcMarble(x, 3, [hp[0] - 0.5, hp[1] + 0.1, hp[2]], pan(x), E(fly), 0.09, 2.5);
    tip(x, fly >= 1 ? 0.35 : 0);
    if (got) { x.bread.visible = true; x.bread.position.set(P[0] + 0.25, 1.4, P[2] + 0.5); x.bread.rotation.set(0, -0.5, Math.PI / 2); }
    orb(x, [[0.8, 2.2, 0.6], 11, 0.1, 2.5, 42], [[1.0, 2.2, 0.8], 7, 0.25, 0.5, 40], E(ph));
  },
  wave(x, lt, dur, p, T) {
    x.setLight('dawn');
    const g = grocer(x, T, { expr: 'happy', rot: 0.45, armL: 2.7 + Math.sin(lt * 10) * 0.3, armR: 0.2 });
    const hp = head(g);
    orb(x, [[hp[0], hp[1] - 0.3, hp[2]], 6.4, 0.45, -0.1, 38], [[hp[0], hp[1] - 0.25, hp[2]], 5.8, 0.45, -0.1, 36], E(lt / dur));
  },
  confused(x, lt, dur, p, T) {
    x.setLight('dawn'); grocer(x, T, { expr: 'happy', armL: 2.5 });
    const m = show(x, 'max', P, 0.05); const mt = talk(x.plan, 'max', T);
    x.pose(m, { armR: 1.4, tilt: 0.2 * E(cl(lt / 0.5)), nod: -0.04 });
    m.setFace({ expr: 'confused', mouth: mt, blink: blink(T, 1), look: -0.5 });
    x.bread.visible = true; x.bread.position.set(P[0] + 0.55, 1.4, P[2] + 0.35); x.bread.rotation.set(0, 0.2, Math.PI / 2);
    const hp = head(m);
    orb(x, [[hp[0], hp[1] - 0.55, hp[2]], 6.0, 0.1, 0.0, 36], [[hp[0], hp[1] - 0.35, hp[2]], 4.4, 0.0, 0.0, 34], E(cl(lt / dur)));
  },
};
function pan(x) { const v = new x.THREE.Vector3(); x.W.pans[1].pan.getWorldPosition(v); return [v.x, v.y + 0.16, v.z]; }
SHOTS.lineup = (x, lt, dur, p, T) => {
  x.setLight('golden'); x.W.root.visible = false; x.studio.visible = true; x.scene.fog.near = 200; x.scene.fog.far = 400; x.setLight.cur = null; x.sky('#8fd3ff', '#d9f1ff'); x.studio.material.color.set('#bfe6ff');
  const pos = { lulu: [-2.6, 0, 0.3, 0.25], max: [0, 0, 0.8, 0], grocer: [2.7, 0, 0, -0.25], dave: [-5.0, 0, -0.4, 0.3] };
  for (const k in pos) { const c = show(x, k, pos[k].slice(0, 3), pos[k][3]); x.pose(c, k === 'max' ? { armR: 0.3, armRz: 0.5 } : {}); c.setFace({ expr: k === 'grocer' ? 'smug' : k === 'max' ? 'happy' : 'smile', mouth: k === 'max' ? 0.6 : 0 }); }
  cam(x, [[-0.8, 2.6, 13], [-0.9, 2.0, 0], 32], [[-0.8, 2.6, 13], [-0.9, 2.0, 0], 32], 0);
};
