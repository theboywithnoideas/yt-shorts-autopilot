// ==== The Town Where Lying Makes You Float ====
snowM.visible = false; [tw, th, bd].forEach(g => g.visible = false);           // no winter, no dream sets
Object.assign(key.shadow.camera, { left: -22, right: 22, top: 24, bottom: -16, far: 90 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.mapSize.set(4096, 4096);
{ const C = ['#ffb84d', '#f0705c', '#7fd0c6', '#fbe0a0', '#8fb0f0', '#9fd08a', '#ff9f86'], Rf = ['#a8452f', '#5b4a7a', '#4b6aa0']; let n = 2; // the town carries on behind the square
  [[-21, [-20, -13.4, -6.6, .4, 7.2, 14, 21]], [-31, [-26, -17, -9.5, -2.6, 4.4, 11.4, 19, 27]]].forEach(([z, xs]) => xs.forEach((x, i) => house(x, z - (i % 2) * 1.4, 0, 5.2, 5.6 + (i * 37 % 4) * .8, C[n++ % 7], Rf[n % 3], '#fff0d0')));
  [[-10.2, -16.4, 1.3], [10.6, -16, 1.2], [-3.2, -17, 1], [4, -17, 1.1], [-17, -14, 1.3], [18, -13, 1.2], [-1, -26, 1.1], [13, -27, 1.3]].forEach(a => tree(...a)); }
{ const g = new THREE.Mesh(new THREE.PlaneGeometry(260, 110), matte('#86c46a')); g.rotation.x = -Math.PI / 2; g.position.set(0, .03, -92); g.receiveShadow = true; scene.add(g); // fields and hills past the last street
  [[-34, -62, 22, '#79bb62'], [-6, -72, 26, '#8ccb70'], [26, -64, 23, '#7fc067'], [52, -74, 27, '#8ccb70'], [-60, -72, 26, '#8ccb70']].forEach(([x, z, R, c]) => { const m = M(new THREE.SphereGeometry(R, 40, 24), matte(c), x, 0, z); m.scale.y = .3; m.castShadow = false; scene.add(m); }); }
clouds.children.forEach(c => c.visible = false); { const R = RNG(23); [[-15, 23, -40, 1.1], [13, 27, -44, 1.3], [-3, 34, -48, 1.2], [21, 18, -42, .9], [-26, 15, -46, 1.2], [6, 17.5, -50, .8]].forEach(([x, y, z, k]) => { const c = new THREE.Group(); [[-2.6, 0, 1.25], [-1.2, .75, 1.7], [.6, 1.1, 2.05], [2.1, .4, 1.5], [3.3, -.1, 1.05]].forEach(([a, b, q]) => { const m = M(new THREE.SphereGeometry(q, 24, 16), cloudM, a, b, R() * .6); m.castShadow = m.receiveShadow = false; c.add(m); }); c.position.set(x, y, z); c.scale.set(k, k * .8, k * .7); clouds.add(c); }); }
const ropeM = matte('#e9d3a2'), ropes = [0, 1].map(() => { const m = M(new THREE.CylinderGeometry(.045, .045, 1, 8), ropeM); scene.add(m); return m; }), up_ = new THREE.Vector3(0, 1, 0);
const tie = (m, a, b) => { const d = b.clone().sub(a); m.visible = true; m.scale.y = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(up_, d.normalize()); };
const A = { f1: wd(0, /fine/i, 0), f2: wd(0, /fine/i, 1), float: wd(1, /float/i) };
const lift = t => 12.6 + .5 * t + 1.1 * back((t - A.f1) / .32) + 2.5 * back((t - A.f2) / .4) + .1 * Math.sin(t * 5);      // every lie is a jolt upwards
const jolt = t => [A.f1, A.f2].reduce((a, h) => a + (t > h ? Math.exp(-5.5 * (t - h)) * Math.cos((t - h) * 13) : 0), 0);
const flail = (t, k = 1) => ({ armL: 2.0 + Math.sin(t * 15) * .75 * k, armR: 2.0 + Math.sin(t * 15 + 2.2) * .75 * k, outL: .55 + .25 * Math.cos(t * 13), outR: .55 + .25 * Math.sin(t * 13), elL: .45 + .3 * Math.sin(t * 15 + 1), elR: .45 + .3 * Math.sin(t * 15 + 3), legL: .25 + Math.sin(t * 12) * .6 * k, legR: .25 - Math.sin(t * 12) * .6 * k, knL: .55 + .45 * Math.cos(t * 12), knR: .55 - .45 * Math.cos(t * 12), wob: .12 * Math.sin(t * 15) });
const hang = (c, x, y, z, ry, t, o) => { put(c, x, z, ry); c.root.position.y = y + .18 * Math.sin(t * 2 + o); c.root.rotation.z = .1 * Math.sin(t * 1.7 + o); };
const crowd = t => { // liars already tied to the lamp posts
  hang(leo, -3.7, 7.2, -3.4, .25, t, 0); pose(leo, { armL: .75, armR: .75, elL: 1.25, elR: 1.25, outL: -.3, outR: -.3, legL: .15, legR: -.1, knL: .3, knR: .5, nod: .1 }); F(leo, t, 'smug', 'smug', 0, { smile: -.1 });
  hang(lulu, 4.2, 6.6, -3.4, -.25, t, 2); pose(lulu, { armL: 2.7, armR: 2.7 + .3 * Math.sin(t * 9), outL: .5, outR: .5, legL: .4 * Math.sin(t * 6), legR: -.4 * Math.sin(t * 6), knL: .4, knR: .4, wob: .1 * Math.sin(t * 6) }); F(lulu, t, 'joy');
  [[leo, ropes[0], -5.4], [lulu, ropes[1], 5.4]].forEach(([c, m, x]) => { c.root.updateMatrixWorld(true); tie(m, new THREE.Vector3(x, 5.3, -4.6), V(c.legs[0].foot, 0, .1, 0)); }); };

add(0, 0, (t) => { // already above the rooftops, seen from higher still
  light('day'); key.userData.y = 9; crowd(t); const y = lift(t), j = jolt(t); put(max, .1, 5, .12 + .1 * Math.sin(t * 3)); max.root.position.y = y; max.root.rotation.x = -.5; max.root.rotation.z = .1 * Math.sin(t * 4);
  pose(max, { ...flail(t), nod: -.3 - .1 * j, squash: -.13 * j }); F(max, t, 'fear', 'fear', 0, { smile: -.5, wide: 1, eye: 1 }, 'max'); if (t < .1) max.setFace({ ...mix('fear', 'fear', 0), open: .7 });
  put(bruno, -2.9, -2.4, .25); pose(bruno, { armR: 2.5, elR: .1, outR: .1, nod: -.5, armL: .6, elL: 1.4 }); F(bruno, t, 'shock');
  const a = out(t / 1.1), cy = 21.9 + .5 * (y - 13.2); camera(v([3.2, cy + 3.6, 11.2], [.5, cy, 12.4], a), [.05, lerp(y + .4, lift(t - .08) + 2.35, a), lerp(4, 4.6, a)], lerp(42, 44, a), .03 + .12 * Math.max(0, j), t); capY = 185;
});
add(TLN(1) - .03, 0, (t, l, d) => { // the whole town does it
  light('day'); key.userData.y = 9; crowd(t); const k = out(l / (d * .75)), y = 11.0 + .5 * l + 1.0 * back((t - A.float) / .35) + .1 * Math.sin(t * 5), h = t > A.float ? ring(t - A.float, 2.2, 4) : 0; put(max, 0, 1, .05 + .25 * Math.sin(t * 1.6)); max.root.position.y = y; max.root.rotation.z = .16 * Math.sin(t * 2.6);
  pose(max, { ...flail(t, .8), nod: .05, squash: -.1 * h }); F(max, t, 'fear', 'worry', .4, { smile: -.6 }, 'max');
  put(bruno, -1.2, -1.2, .1); pose(bruno, { armR: 2.5 + .2 * Math.sin(t * 9), elR: .2, nod: -.35 }); F(bruno, t, 'shock');
  camera(v([-3.5, 12.4, 16], [-1.5, 11.2, 27.5], k), v([0, y + 2.2, 0], [0, lerp(y - 1, 11.0, sm(l / d)), 0], k), 36); capY = 185;
});
