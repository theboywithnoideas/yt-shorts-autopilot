// ==== You Can't Outrun Mom's Slipper ====
snowM.visible = false; [tw, th, bd].forEach(g => g.visible = false);
key.shadow.mapSize.set(3072, 3072); Object.assign(key.shadow.camera, { left: -15, right: 15, top: 17, bottom: -11 }); key.shadow.camera.updateProjectionMatrix();
const { mom, dad, gran } = makeFamily(); [mom, dad, gran].forEach(c => { ALL.push(c); scene.add(c.root); });
const slip = makeSlipper(); scene.add(slip); const HID = [slip];
const hud = document.getElementById('hud').getContext('2d'), KEYW = new Set("slipper,never,vase,missed,ran,bus,plane,moon,dad,hugged,run,miss".split(','));
// puffy clouds
clouds.children.forEach(c => c.visible = false); [[-15, 23, -80, 1.5], [14, 27, -84, 1.7], [-3, 36, -88, 1.6], [24, 18, -82, 1.3], [-28, 15, -86, 1.6]].forEach(([x, y, z, k]) => { const c = new THREE.Group(); [[-2.6, 0, 1.25], [-1.2, .75, 1.7], [.6, 1.1, 2.05], [2.1, .4, 1.5], [3.3, -.1, 1.05]].forEach(([a, b, q]) => { const m = M(new THREE.SphereGeometry(q, 24, 16), cloudM, a, b, 0); m.castShadow = m.receiveShadow = false; c.add(m); }); c.position.set(x, y, z); c.scale.set(k, k * .8, k * .7); clouds.add(c); });

// ---- Max's street (x = 400, runs along z) ----
const SX = 400; { const g = new THREE.Group(); g.position.x = SX; scene.add(g);
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(200, 260), matte('#7fc65f')); grass.rotation.x = -Math.PI / 2; grass.position.set(0, .02, -20); grass.receiveShadow = true; g.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 200), matte('#6d7488')); road.rotation.x = -Math.PI / 2; road.position.set(0, .05, -10); road.receiveShadow = true; g.add(road);
  const slabT = tex(128, 128, c => { c.fillStyle = '#e3d6c2'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#c4b49d'; c.fillRect(0, 0, 128, 7); }, [1, 100]); for (const s of [-1, 1]) { const w = M(new THREE.BoxGeometry(2.1, .24, 200), new THREE.MeshStandardMaterial({ map: slabT, roughness: .9 }), s * 4.75, .1, -10); g.add(w); }
  for (let z = -100; z < 80; z += 3.6) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.26, 1.7), matte('#fff6df')); d.rotation.x = -Math.PI / 2; d.position.set(0, .07, z); d.receiveShadow = true; g.add(d); }
  const C = ['#ffb84d', '#f0705c', '#7fd0c6', '#fbe0a0', '#8fb0f0', '#ff9f86', '#c79bea'], Rf = ['#a8452f', '#5b4a7a', '#4b6aa0'], D = ['#2f8f83', '#fff0d0', '#d9503f', '#7a4ed0']; let n = 0;
  for (let z = -66; z <= 22; z += 7.4) for (const s of [-1, 1]) { n++; house(SX + s * 11.2, z + (s > 0 ? 2 : 0), -s * Math.PI / 2, 5.4, 5.4 + (n * 37 % 4) * .7, C[(n * 3) % 7], Rf[n % 3], D[n % 4]); if (n % 3 === 0) tree(SX + s * 6.9, z + 3.9, .8 + (n % 2) * .15);
    if (n % 4 === 1) { const l = new THREE.Group(); l.position.set(s * 4.0, .2, z + 3.4); g.add(l); l.add(M(new THREE.CylinderGeometry(.08, .12, 4.3, 12), dark, 0, 2.15, 0), M(rbox(.44, .55, .44, .12), LAMP, 0, 4.5, 0), M(rbox(.58, .14, .58, .05), dark, 0, 4.83, 0)); } }
  [[-26, -112, 30, '#79bb62'], [14, -122, 36, '#8ccb70'], [50, -112, 30, '#7fc067']].forEach(([x, z, R, c]) => { const m = M(new THREE.SphereGeometry(R, 40, 24), matte(c), x, 0, z); m.scale.y = .32; m.castShadow = false; g.add(m); }); }

// ---- living room (x = 520) ----
const LX = 520, pieces = []; { const g = new THREE.Group(); g.position.x = LX; scene.add(g); const wall = matte('#ffc48a'), trim = matte('#fff6ea'), teal = matte('#3b6fd1');
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ roughness: .8, map: tex(256, 256, c => { const P = ['#b9774a', '#c28252', '#b06f43', '#bd7c4d']; for (let i = 0; i < 4; i++) { c.fillStyle = P[i]; c.fillRect(0, i * 64, 256, 64); c.fillStyle = '#8f5632'; c.fillRect(0, i * 64, 256, 3); c.fillRect((i * 97) % 256, i * 64, 3, 64); } }, [9, 7]) })); fl.rotation.x = -Math.PI / 2; fl.position.y = .04; fl.receiveShadow = true; g.add(fl);
  g.add(M(new THREE.BoxGeometry(40, 16, .4), wall, 0, 8, -6), M(new THREE.BoxGeometry(40, 1.0, .2), trim, 0, .5, -5.75)); for (const s of [-1, 1]) g.add(M(new THREE.BoxGeometry(.4, 16, 30), wall, s * 12, 8, 4));
  const st = tex(64, 64, c => { c.fillStyle = '#ffc48a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#ffb573'; c.fillRect(0, 0, 32, 64); }, [22, 1]); const wp = new THREE.Mesh(new THREE.PlaneGeometry(40, 15), new THREE.MeshStandardMaterial({ map: st, roughness: .95 })); wp.position.set(0, 8.4, -5.78); wp.receiveShadow = true; g.add(wp);
  const rug = M(new THREE.CylinderGeometry(4.3, 4.3, .08, 60), matte('#e8554e'), 0, .08, .4), r2 = M(new THREE.CylinderGeometry(3.6, 3.6, .09, 60), matte('#ffe3b0'), 0, .09, .4), r3 = M(new THREE.CylinderGeometry(3.1, 3.1, .1, 60), matte('#e8554e'), 0, .1, .4); g.add(rug, r2, r3);
  g.add(M(rbox(5.2, 1.1, 2, .3, 8), teal, -5.6, .85, -3.9), M(rbox(5.2, 2.2, .8, .35, 8), teal, -5.6, 1.7, -4.9)); for (const s of [-1, 1]) g.add(M(rbox(.8, 1.7, 2.1, .32, 8), teal, -5.6 + s * 2.6, 1.05, -3.9), M(rbox(1.2, 1.0, .4, .18, 8), matte(s < 0 ? '#ffc42e' : '#ff8fb8'), -5.6 + s * 1.3, 1.75, -4.0));
  for (const [x, y, w, h, c] of [[-6.8, 5.3, 1.7, 2.1, '#7fd0c6'], [-4.3, 5.8, 1.4, 1.4, '#ffd76b']]) { g.add(M(rbox(w + .3, h + .3, .16, .06), wood, x, y, -5.7), M(rbox(w, h, .1, .03), matte(c), x, y, -5.6), M(new THREE.SphereGeometry(.3, 20, 14), matte('#f0705c'), x, y - .1, -5.6)); }
  g.add(M(new THREE.CylinderGeometry(.09, .09, 5.2, 14), dark, -2.1, 2.6, -3.6), M(new THREE.CylinderGeometry(.6, .7, .14, 30), dark, -2.1, .1, -3.6), M(new THREE.CylinderGeometry(.6, 1.05, 1.2, 36), LAMP, -2.1, 5.3, -3.6));
  // window
  g.add(M(rbox(3.2, 3.6, .16, .06), trim, 2.5, 4.5, -5.7), M(rbox(2.8, 3.2, .1, .03), new THREE.MeshStandardMaterial({ color: '#8fd3ff', emissive: '#5fb4ee', emissiveIntensity: .5 }), 2.5, 4.5, -5.62), M(rbox(.12, 3.2, .14, .03), trim, 2.5, 4.5, -5.55), M(rbox(2.8, .12, .14, .03), trim, 2.5, 4.5, -5.55));
  // the vase: shards of one big striped pot
  const vt = tex(64, 256, c => { c.fillStyle = '#f7f3ff'; c.fillRect(0, 0, 64, 256); c.fillStyle = '#3a62d8'; for (const y of [30, 112, 196]) c.fillRect(0, y, 64, 26); c.fillStyle = '#ffc42e'; c.fillRect(0, 76, 64, 10); c.fillRect(0, 160, 64, 10); }), vm = new THREE.MeshStandardMaterial({ map: vt, roughness: .3, side: THREE.DoubleSide }), R = RNG(31);
  [[-.1, 2.9, 0], [-1.35, 3.25, .8], [1.1, 3.1, 2.1], [.55, 3.95, 3.3], [-.75, 4.05, 4.4], [1.9, 2.5, 5.2], [-2.0, 2.4, 1.6], [-.5, 2.1, 2.9], [.6, 2.0, 5.6], [1.55, 3.75, .4]].forEach(([x, z, a], i) => { const m = M(new THREE.SphereGeometry(.72, 14, 12, i, .75 + R() * .55, .5 + R() * 1.0, .6 + R() * .45), vm); m.geometry.center(); m.position.set(x, .3 + R() * .05, z); m.rotation.set(-1.2 + R() * .7, a, R()); g.add(m); });
  const base = new THREE.Group(); base.add(M(new THREE.SphereGeometry(.75, 30, 16, 0, 6.2832, 1.75, 1.0), vm, 0, .74, 0), M(new THREE.CylinderGeometry(.42, .48, .14, 28), matte('#3a62d8'), 0, .07, 0)); base.position.set(.1, .14, 3.15); base.rotation.y = .6; g.add(base); }
const A = { never: wd(0, /never/i), miss: wd(0, /missed/i), who: wd(1, /who/i), vase: wd(1, /vase/i), me: wd(2, /me/i), ran: wd(3, /anyway/i) + .1 };
const T1 = TLN(1) - .05, T2 = TLN(2) - .08;
const WIN_ = []; // [from, to, shutter, samples]
const BLUR = t => { if (t < .55) return [lerp(.07, .022, sm(t / .4)), 14]; if (t < T1) return [.022, 5]; if (t < T1 + .18) return [.045, 9]; if (t > A.ran - .3 && t < A.ran + 1.9) return [.034, 7]; const w = WIN_.find(w => t >= w[0] && t < w[1]); return w ? [w[2], w[3]] : [0, 1]; };
let OVER = null; // drawn on top of the captions for one frame
const expo = x => x >= 1 ? 1 : 1 - Math.pow(2, -9 * cl(x));

add(0, SX, (t) => { // the camera rushes down the street and lands right in front of Max, slipper on his heels
  light('day'); const z = -14 + 12.5 * t, k = expo(t / .62), g = ring(t - A.never, 2.4, 4); key.userData.z = z - 4; const wob = .35 * Math.sin(t * 5);
  put(max, SX + wob, z, .05 * Math.cos(t * 5)); const p = runCycle(t * 21, 1.05); pose(max, { ...p, armL: p.armL + 1.3, armR: p.armR + 1.3, outL: .35, outR: .35, nod: -.12, turn: .5 * Math.sin(t * 3.1) * sm((t - .6) / .4), wob: .15 * Math.sin(t * 21) });
  F(max, t, 'fear', 'fear', 0, { smile: -.6, wide: 1, eye: 1, ly: -.3 }, 'max'); if (t < .12) max.setFace({ ...mix('fear', 'fear', 0), open: .8 });
  const near = lerp(3.0, 1.5, sm(t / 2)) - .4 * Math.max(0, g); slip.visible = true; slip.scale.setScalar(1.9); slip.position.set(SX + wob * .6 + 1.5 + .18 * Math.sin(t * 6), 5.0 + .22 * Math.sin(t * 8) + .3 * g, z - near); slip.rotation.set(.62 + .12 * Math.sin(t * 9), -.28, .18 * Math.sin(t * 7));
  put(mom, SX - 1.5, -21, .1); pose(mom, { armR: 1.5, outR: .2, elR: .05, armL: -.5, outL: .5, lean: .3, legL: .4, legR: -.35, knR: .3 }); mom.slip[1].visible = false; F(mom, t, 'fear', 'fear', 0, { browT: 1, open: .7 });
  camera(v([SX - 2.4, 14, z + 28], [SX - .35, 1.7, z + 8.6], k), v([SX, 3, z - 14], [SX + .55, 3.35, z - 1], k), lerp(52, 46, k), .05 * k, t); capY = 180;
});
add(T1, LX, (t, l, d) => { // low angle from the broken vase up to Mom
  light('day'); key.userData.z = 0; const up = back((l - .02) / .28), hit = ring(t - A.vase, 2.6, 5), k = out(l / .4); put(mom, LX + .1, .1, .02); mom.slip[1].visible = false;
  pose(mom, { armR: .4 + 2.25 * up + .2 * hit, outR: .35, elR: .55 - .2 * up, armL: .35, outL: .75, elL: 1.5, lean: .1 + .12 * sm((t - A.vase + .1) / .15), nod: .18, twist: .08 * Math.sin(l * 9), squash: -.06 * hit, wob: .25 * hit }); F(mom, t, 'fear', 'fear', 0, { smile: -.8, browT: 1.25, browY: -.5, wide: .6, blush: 0, ly: .5, eye: 1 }, 'mom'); mom.setFace({ ...mix('fear', 'fear', 0), smile: -.8, browT: 1.25, browY: -.5, wide: .6, blush: 0, ly: .5, open: say(mom, t, 'mom') });
  slip.visible = true; slip.scale.setScalar(1.25); mom.root.updateMatrixWorld(true); const hp = V(mom.arms[1].hand, 0, -.12, .12); slip.position.copy(hp); slip.quaternion.copy(mom.arms[1].hand.getWorldQuaternion(new THREE.Quaternion())); slip.rotateX(-1.35); slip.translateZ(.2);
  camera(v([LX - 1.0, .9, 11.8], [LX - .55, 1.05, 10.2 - .9 * sm((t - A.vase + .08) / .16)], k), [LX + .55, 3.15, 0], 40, .1 * Math.max(0, hit), t); capY = 175;
});
add(T2, LX, (t, l, d) => { // not me... gone
  light('day'); key.userData.z = 2; const go = t - (A.ran - .1), wind = sm((go + .28) / .2) * (go < 0 ? 1 : 0), x = go > 0 ? 34 * go * go + 6 * go : -.5 * wind, no = Math.sin(l * 17);
  put(max, LX + .25 + x, 1.2, go > -.28 ? sm((go + .28) / .16) * 1.35 : .02); max.root.visible = x < 13;
  if (go > 0) { const p = runCycle(t * 30, 1.15); pose(max, { ...p, lean: .5 }); } else pose(max, { armL: 1.35 - wind * .6, armR: 1.35 + wind * .4, outL: .5, outR: .5, elL: 1.15, elR: 1.15, turn: (1 - wind) * .22 * no, nod: .03, y: -.14 * wind, lean: -.25 * wind, knL: .6 * wind, legL: .9 * wind, squash: .06 * ring(l, 3, 5) });
  F(max, t, 'fear', 'worry', (t - A.me - .25) / .15, { smile: -.6, wide: .8 }, 'max'); if (go > .02) puff(go * .85, LX + .4, 1.3, 20, 1.7);
  const sl = go - .4, a = out(sl / .28), b = Math.max(0, sl - .95); slip.visible = sl > 0 && b < .5; slip.scale.setScalar(1.75); // hovers, looks left, looks right, goes
  slip.position.set(LX + lerp(-6, .5, a) - .5 * sm((sl - .8) / .15) + 60 * b * b + 8 * b, 3.1 + .1 * Math.sin(sl * 9), 1.9); slip.rotation.set(.25 - .25 * sm((sl - .8) / .15), lerp(Math.PI / 2, -.75, sm((sl - .2) / .16)) + (.75 + Math.PI / 2) * sm((sl - .55) / .16), .12 * Math.sin(sl * 9));
  const k = sm(l / d); camera(v([LX + .5, 2.5, 11.6], [LX + .5, 2.6, 10.6], k), [LX + .55, 2.7, 0], 38, go > 0 ? .07 * Math.exp(-4 * go) : 0, t); capY = 175;
});
