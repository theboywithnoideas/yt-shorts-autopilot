// Max's family: Mom, Dad, Grandma (Lulu and Max are in chars3.js) + the slipper.
import * as THREE from 'three';
import { makeChar, M, matte, rbox } from '../chars3.js';
const ball = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = M(new THREE.SphereGeometry(r, 28, 20), m, x, y, z); o.scale.set(sx, sy, sz); return o; };
export function makeSlipper(c = { sole: '#fff3e0', top: '#ff4f9a', fluff: '#fffdf8' }) { // toe points to +z, origin on the insole
  const g = new THREE.Group(), foot = (k, d) => { const s = new THREE.Shape(); s.moveTo(-.25 * k, -.42 * k); s.bezierCurveTo(-.27 * k, -.66 * k, .27 * k, -.66 * k, .25 * k, -.42 * k); s.bezierCurveTo(.2 * k, -.1, .33 * k, .1, .33 * k, .32 * k); s.bezierCurveTo(.33 * k, .72 * k, -.33 * k, .72 * k, -.33 * k, .32 * k); s.bezierCurveTo(-.33 * k, .1, -.2 * k, -.1, -.25 * k, -.42 * k); const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 4, curveSegments: 18 }); e.rotateX(Math.PI / 2); return e; };
  const top = matte(c.top, { rough: .85 }), fl = matte(c.fluff, { rough: 1 }); g.add(M(foot(1, .1), matte(c.sole), 0, -.02, 0), M(foot(.9, .04), top, 0, .04, 0));
  const dome = M(new THREE.SphereGeometry(.38, 36, 18, 0, 6.2832, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: c.top, roughness: .85, side: THREE.DoubleSide }), 0, -.01, .3); dome.scale.set(1, .98, .95); // closed toe cap, cut open at the back by the fluff collar
  g.add(dome); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; g.add(ball(.1, fl, Math.cos(a) * .35, .03 + Math.sin(a) * .36, .0 + .06 * Math.sin(a))); }
  g.add(ball(.13, fl, 0, .36, .34)); return g;
}
export function makeFamily() {
  const mom = makeChar({ name: 'Mom', skin: '#ffd0a4', shirt: '#17a2a0', pants: '#ffd0a4', shoes: '#ffd0a4', sole: '#ffd0a4', hair: '#d8500f', brow: '#7a2c0c', style: 'none', collar: '#fff6ea', scale: 1.14 });
  { const hm = matte('#d8500f', { rough: .7 }), h = mom.hair, W = mom.body.children[0].material; h.add(M(rbox(1.16, .52, 1.06, .25, 8), hm, 0, .1, -.04), M(rbox(1.14, .78, .4, .18, 8), hm, 0, -.16, -.36));
    for (const s of [-1, 1]) { const f = M(rbox(.62, .3, .2, .1, 6), hm, s * .27, .07, .47); f.rotation.z = -s * .5; const q = M(rbox(.17, .66, .44, .08, 6), hm, s * .55, -.18, .06); h.add(f, q, ball(.075, matte('#ffc42e', { rough: .35 }), s * .58, -.5, .12)); }
    const bun = new THREE.Group(); bun.position.set(0, .42, -.12); bun.add(ball(.36, hm, 0, .2, 0, 1, .92, 1), M(new THREE.TorusGeometry(.24, .07, 12, 28).rotateX(Math.PI / 2), matte('#ffc42e'), 0, -.02, 0)); h.add(bun); h.userData.wob = [bun];
    const g = rbox(1.26, .84, .72, .1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / .84; p.setX(i, p.getX(i) * (1 + .3 * k)); p.setZ(i, p.getZ(i) * (1 + .5 * k)); } g.computeVertexNormals(); mom.hips.add(M(g, W, 0, -.34, 0), M(rbox(1.27, .15, .7, .05), matte('#fff6ea'), 0, .05, 0));
    mom.slip = mom.legs.map(l => { const s = makeSlipper(); s.scale.set(.98, .9, .82); s.position.set(0, -.07, .06); l.foot.add(s); return s; }); }
  const dad = makeChar({ name: 'Dad', skin: '#f7bd8c', shirt: '#3c9d54', pants: '#e9d7ae', shoes: '#8a5835', hair: '#6b3016', brow: '#4a1f0d', style: 'none', scale: 1.24 });
  { const hm = matte('#6b3016', { rough: .7 }), gr = dad.body.children[0].material, h = dad.hair; // small head, huge shoulders
    dad.body.add(M(rbox(1.92, .8, .98, .28, 8), gr, 0, .8, .02), M(rbox(.66, .12, .72, .05), matte('#fff6ea'), 0, 1.19, .04)); for (const y of [.98, .74]) dad.body.add(ball(.04, matte('#fff6ea'), 0, y, .52));
    dad.arms.forEach((a, i) => { a.p.position.x = (i ? 1 : -1) * 1.2; a.p.scale.set(1.62, 1.22, 1.5); }); dad.head.scale.setScalar(.92); dad.legs.forEach(l => l.p.scale.set(1.05, 1, 1.1));
    h.add(M(rbox(1.14, .4, 1.04, .17, 8), hm, 0, .16, -.03), M(rbox(1.12, .5, .3, .12, 6), hm, 0, -.08, -.4)); [[-.3, .36, .2, .2], [.02, .42, .22, .05], [.32, .36, .18, -.2]].forEach(([x, y, z, r]) => { const m = M(rbox(.42, .3, .5, .13, 6), hm, x, y, z); m.rotation.z = r; h.add(m); });
    for (const s of [-1, 1]) { const m = M(rbox(.38, .17, .15, .075, 6), hm, s * .17, .325, .53); m.rotation.z = -s * .2; dad.head.add(m); } }
  const gran = makeChar({ name: 'Grandma', skin: '#ffd9bb', shirt: '#9a5bd6', long: true, pants: '#6a4a86', shoes: '#ffd24a', hair: '#eef0f6', brow: '#a8abc0', style: 'none', glasses: '#e0457b', collar: '#fff6ea', scale: .9 });
  { const hm = matte('#eef0f6', { rough: .95 }), h = gran.hair, W = gran.body.children[0].material; [[0, .3, 0, .42], [-.36, .24, .1, .3], [.36, .24, .1, .3], [-.2, .28, .36, .25], [.2, .3, .36, .25], [0, .1, -.4, .42], [-.5, -.04, -.1, .26], [.5, -.04, -.1, .26], [-.36, -.1, -.4, .3], [.36, -.1, -.4, .3], [0, -.24, -.44, .3], [0, .52, -.12, .3]].forEach(([x, y, z, r]) => h.add(ball(r, hm, x, y, z)));
    const g = rbox(1.26, .9, .72, .1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / .9; p.setX(i, p.getX(i) * (1 + .28 * k)); p.setZ(i, p.getZ(i) * (1 + .45 * k)); } g.computeVertexNormals(); gran.hips.add(M(g, matte('#ffb0c8'), 0, -.36, 0));
    gran.slip = gran.legs.map(l => { const s = makeSlipper({ sole: '#fff3e0', top: '#ffc42e', fluff: '#fff' }); s.scale.set(1.05, 1, .95); s.position.set(0, -.07, .06); l.foot.add(s); return s; }); }
  return { mom, dad, gran };
}
