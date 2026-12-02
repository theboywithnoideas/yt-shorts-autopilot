import * as THREE from 'three';
import { rbox, plastic } from './chars.js';

function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
function m(g, mat, cast = true) { const o = new THREE.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = true; return o; }
function rnd(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }

export function buildWorld(scene0) {
  const scene = new THREE.Group(); scene0.add(scene);
  const W = { marbles: [], root: scene }; const R = rnd(7);
  // ground: cobblestone
  const cob = tex(512, 512, (g, w, h) => {
    g.fillStyle = '#8f7f6c'; g.fillRect(0, 0, w, h); const r = rnd(3);
    for (let y = 0; y < h; y += 42) for (let x = (y / 42) % 2 ? -32 : 0; x < w; x += 64) {
      const l = 150 + r() * 40 | 0; g.fillStyle = `rgb(${l + 18},${l + 6},${l - 12})`; g.beginPath(); g.roundRect(x + 3, y + 3, 58, 36, 12); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.roundRect(x + 8, y + 6, 40, 10, 5); g.fill();
    }
  }, [10, 10]);
  const ground = m(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cob, roughness: 0.85 }), false); ground.rotation.x = -Math.PI / 2; scene.add(ground);
  // houses: two rows along x behind stall and across the street
  const wallCols = ['#f3e2c4', '#e8a77f', '#f6d9a8', '#d98e6b', '#efe6d6', '#e9b98a'];
  const roofCols = ['#b8432f', '#9c3a2c', '#c4572f'];
  const winTex = tex(64, 64, (g) => { g.fillStyle = '#2b3d52'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,220,150,0.35)'; g.fillRect(6, 6, 24, 52); });
  function house(x, z, rotY, i) {
    const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.rotation.y = rotY; scene.add(grp);
    const w = 4.2 + R() * 1.6, h = 6 + R() * 3.5, d = 4;
    const body = m(rbox(w, h, d, 0.15), plastic(wallCols[i % wallCols.length], { cc: 0.1, rough: 0.7 })); body.position.y = h / 2; grp.add(body);
    const roof = m(rbox(w + 0.5, 0.6, d + 0.5, 0.15), plastic(roofCols[i % 3], { cc: 0.1, rough: 0.6 })); roof.position.y = h + 0.3; grp.add(roof);
    const shut = plastic('#2f8f7a', { cc: 0.2 });
    for (let fy = 2.6; fy < h - 1; fy += 2.4) for (let fx = -w / 2 + 1.1; fx < w / 2 - 0.6; fx += 1.5) {
      const win = m(new THREE.PlaneGeometry(0.7, 1.1), new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.3 }), false); win.position.set(fx, fy, d / 2 + 0.01); grp.add(win);
      for (const s of [-1, 1]) { const sh = m(rbox(0.32, 1.15, 0.08, 0.03), shut); sh.position.set(fx + s * 0.55, fy, d / 2 + 0.05); grp.add(sh); }
      const sill = m(rbox(0.9, 0.1, 0.22, 0.03), plastic('#f7f2e8')); sill.position.set(fx, fy - 0.62, d / 2 + 0.08); grp.add(sill);
    }
    const door = m(rbox(1.0, 1.9, 0.12, 0.06), plastic('#6a3f24', { cc: 0.1 })); door.position.set(w / 2 - 1.0, 0.95, d / 2 + 0.03); grp.add(door);
    return w;
  }
  let x = -14; let i = 0; while (x < 16) { const w = house(x + 2.5, -6.5, 0, i++); x += w + 0.25; }
  x = -14; while (x < 16) { const w = house(x + 2.5, 17, Math.PI, i++ + 2); x += w + 0.25; }
  // lamp posts + planters
  for (const lx of [-5.5, 5.5]) {
    const pole = m(new THREE.CylinderGeometry(0.08, 0.1, 4, 8), plastic('#2d2d33', { cc: 0.5 })); pole.position.set(lx, 2, -3.6); scene.add(pole);
    const lampM = new THREE.MeshStandardMaterial({ color: '#fff1c4', emissive: '#ffcf70', emissiveIntensity: 0.0 }); W.lamps = (W.lamps || []).concat(lampM);
    const lamp = m(rbox(0.45, 0.55, 0.45, 0.1), lampM); lamp.position.set(lx, 4.2, -3.6); scene.add(lamp);
  }
  // ---- stall ----
  const st = new THREE.Group(); scene.add(st); W.stall = st;
  const wood = tex(256, 256, (g, w, h) => { g.fillStyle = '#9a6538'; g.fillRect(0, 0, w, h); const r = rnd(11); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(60,30,10,${0.05 + r() * 0.1})`; g.fillRect(0, y, w, 1); } g.fillStyle = 'rgba(40,20,5,0.5)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3); });
  const woodM = plastic('#ffffff', { map: wood, cc: 0.15, rough: 0.7 });
  const counter = m(rbox(4.2, 1.6, 1.3, 0.08), woodM); counter.position.set(0, 0.8, 0.25); st.add(counter);
  const top = m(rbox(4.4, 0.14, 1.5, 0.05), plastic('#c08b55', { cc: 0.4 })); top.position.set(0, 1.67, 0.25); st.add(top);
  for (const sx of [-2.05, 2.05]) { const post = m(rbox(0.18, 4.2, 0.18, 0.05), woodM); post.position.set(sx, 2.1, 0.85); st.add(post); const p2 = post.clone(); p2.position.z = -1.4; st.add(p2); }
  const stripe = tex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbf1dc' : '#d8342c'; g.fillRect(i * 32, 0, 32, h); } });
  const awn = m(new THREE.BoxGeometry(4.6, 0.08, 2.6), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.8 })); awn.position.set(0, 4.35, 0.15); awn.rotation.x = 0.28; st.add(awn);
  for (let k = 0; k < 9; k++) { const sc = m(new THREE.CylinderGeometry(0.255, 0.255, 0.06, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: k % 2 ? '#fbf1dc' : '#d8342c', roughness: 0.8, side: THREE.DoubleSide })); sc.rotation.set(Math.PI / 2, 0, -Math.PI / 2); sc.position.set(-2.04 + k * 0.51, 4.0, 1.42); st.add(sc); }
  // sign board (no text)
  // crates of goods in front
  const crateM = plastic('#b57a43', { map: wood, cc: 0.1, rough: 0.8 });
  function crate(x, kind) {
    const c = m(rbox(1.15, 0.6, 0.75, 0.04), crateM); c.position.set(x, 0.3, 1.3); st.add(c);
    for (let k = 0; k < 6; k++) {
      const px = x - 0.38 + (k % 3) * 0.38, pz = 1.13 + Math.floor(k / 3) * 0.32;
      let o;
      if (kind === 'apple') { o = m(new THREE.SphereGeometry(0.16, 16, 12), plastic('#d92b2b', { cc: 0.8 })); o.position.set(px, 0.68, pz); }
      else if (kind === 'bread') { o = m(new THREE.CapsuleGeometry(0.12, 0.26, 4, 10), plastic('#d9963f', { cc: 0.2, rough: 0.7 })); o.rotation.z = Math.PI / 2; o.position.set(px, 0.68, pz); }
      else { o = m(new THREE.CylinderGeometry(0.1, 0.12, 0.38, 12), plastic('#f8f8f4', { cc: 0.9 })); o.position.set(px, 0.78, pz); }
      st.add(o);
    }
  }
  crate(-1.3, 'apple'); crate(0, 'bread'); crate(1.3, 'milk');
  // brass scale on counter
  const brass = new THREE.MeshPhysicalMaterial({ color: '#d4a24a', metalness: 0.85, roughness: 0.28, clearcoat: 0.4 });
  const sc = new THREE.Group(); sc.position.set(0.9, 1.74, 0.3); st.add(sc); W.scale = sc;
  const base = m(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 24), brass); sc.add(base);
  const postS = m(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 12), brass); postS.position.y = 0.5; sc.add(postS);
  const beam = new THREE.Group(); beam.position.y = 0.95; sc.add(beam); W.beam = beam;
  const bar = m(new THREE.BoxGeometry(1.1, 0.05, 0.05), brass); beam.add(bar);
  W.pans = [];
  for (const s of [-1, 1]) {
    const hang = new THREE.Group(); hang.position.x = s * 0.52; beam.add(hang);
    const str = m(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 4), brass); str.position.y = -0.27; hang.add(str);
    const pan = m(new THREE.CylinderGeometry(0.26, 0.18, 0.06, 24), brass); pan.position.y = -0.56; hang.add(pan);
    W.pans.push({ hang, pan });
  }
  // jar of memory marbles
  const jar = new THREE.Group(); jar.position.set(-0.9, 1.74, 0.35); st.add(jar); W.jar = jar;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#dff4ff', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = 0.48; jar.add(glass);
  const lid = m(new THREE.CylinderGeometry(0.38, 0.38, 0.1, 32), brass); lid.position.y = 0.98; jar.add(lid);
  const R2 = rnd(5);
  for (let k = 0; k < 22; k++) { const mb = marble(0.075 + R2() * 0.03, 0.6 + R2() * 0.8); const a = R2() * 6.28, r = R2() * 0.26; mb.position.set(Math.cos(a) * r, 0.1 + Math.floor(k / 7) * 0.13 + R2() * 0.05, Math.sin(a) * r); jar.add(mb); }
  const jl = new THREE.PointLight('#ffb347', 2.2, 3.2, 2); jl.position.set(0, 0.4, 0.2); jar.add(jl);
  return W;
}
const marbleGeo = new THREE.SphereGeometry(1, 24, 18);
export function marble(r, glow = 1) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(marbleGeo, new THREE.MeshStandardMaterial({ color: '#ffb340', emissive: '#ff9a1f', emissiveIntensity: 1.6 * glow, roughness: 0.2 }));
  core.scale.setScalar(r); g.add(core);
  const halo = new THREE.Mesh(marbleGeo, new THREE.MeshBasicMaterial({ color: '#ffc870', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(r * 1.7); g.add(halo);
  g.userData = { core, halo, r };
  return g;
}
