// Massive formations drawn with instancing: thousands of simple block soldiers (no outlines; they are seen from afar).
import React, { useMemo, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { geo, toonMat } from './toon';
import { fxTexture } from './fxsprites';

export interface ArmySpec {
  side: 'roman' | 'marine'; n: number; cols: number; spacing?: number; z?: number; dir: 1 | -1;
  path: [number, number][];            // [frame, x of the front rank]
  losses?: [number, number][];         // [frame, fraction fallen]
  fire?: [number, number][];           // [from, to] frames the line is firing
  testudo?: [number, number][];        // [from, to] frames with shields locked overhead
}
const lerpKeys = (k: [number, number][] | undefined, f: number, d = 0) => {
  if (!k || !k.length) return d;
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (f <= k[i][0]) { const a = k[i - 1], b = k[i]; const t = (f - a[0]) / Math.max(1, b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
  return k[k.length - 1][1];
};
const inRange = (r: [number, number][] | undefined, f: number) => !!r?.some(([a, b]) => f >= a && f < b);

type PartDef = { c: string; o: [number, number, number]; s: [number, number, number]; e?: number; shield?: boolean };
const PARTS: Record<string, PartDef[]> = {
  roman: [
    { c: '#d9a77c', o: [0, 0.33, 0], s: [0.5, 0.66, 0.26] },        // legs
    { c: '#b02a25', o: [0, 0.72, 0], s: [0.56, 0.16, 0.3] },        // tunic skirt
    { c: '#b9bec7', o: [0, 1.0, 0], s: [0.58, 0.42, 0.32] },        // lorica
    { c: '#e3b48a', o: [0, 1.4, 0], s: [0.36, 0.34, 0.34] },        // head
    { c: '#c3c8d0', o: [0, 1.6, 0], s: [0.4, 0.14, 0.4] },          // helmet
    { c: '#c0201c', o: [0, 1.73, 0], s: [0.05, 0.14, 0.34] },       // crest
    { c: '#a8231f', o: [0, 0.95, 0.3], s: [0.56, 0.95, 0.07], shield: true }, // scutum
  ],
  marine: [
    { c: '#55603a', o: [0, 0.34, 0], s: [0.48, 0.68, 0.26] },
    { c: '#5b6b3a', o: [0, 0.95, 0], s: [0.54, 0.56, 0.3] },
    { c: '#8a7a55', o: [0, 1.0, 0], s: [0.58, 0.4, 0.36] },         // plate carrier
    { c: '#e3b48a', o: [0, 1.4, 0], s: [0.34, 0.32, 0.32] },
    { c: '#7a7350', o: [0, 1.58, 0], s: [0.4, 0.16, 0.4] },         // helmet
    { c: '#222426', o: [0.12, 1.12, 0.45], s: [0.08, 0.08, 0.7] },  // rifle
  ],
};

export const Army: React.FC<{ spec: ArmySpec; f: number; fps: number; seed: number }> = ({ spec, f, fps, seed }) => {
  const parts = PARTS[spec.side];
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  const sp = spec.spacing ?? 1.0;
  const layout = useMemo(() => {
    let s = seed + spec.n; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const arr: { dx: number; dz: number; ph: number; fallAt: number; fallDir: number }[] = [];
    for (let i = 0; i < spec.n; i++) {
      const row = Math.floor(i / spec.cols), col = i % spec.cols;
      const cohortGap = spec.side === 'roman' ? Math.floor(col / 20) * 2.2 + Math.floor(row / 16) * 2.2 : 0;
      arr.push({ dx: -row * sp - (spec.side === 'roman' ? Math.floor(row / 16) * 2.2 : 0) + (r() - 0.5) * 0.12,
        dz: (col - spec.cols / 2) * sp + (spec.side === 'roman' ? cohortGap - Math.floor(spec.cols / 40) * 2.2 : 0) + (r() - 0.5) * 0.12,
        ph: r() * 6.28, fallAt: (row / Math.max(1, spec.n / spec.cols)) * 0.85 + r() * 0.15, fallDir: r() < 0.5 ? 1 : -1 });
    }
    return arr;
  }, [spec.n, spec.cols, sp, spec.side, seed]);
  const x0 = lerpKeys(spec.path, f), xPrev = lerpKeys(spec.path, f - 1), moving = Math.abs(x0 - xPrev) > 0.005;
  const loss = lerpKeys(spec.losses, f), firing = inRange(spec.fire, f), testudo = inRange(spec.testudo, f);
  const t = f / fps;
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    const pm = new THREE.Matrix4(), out = new THREE.Matrix4();
    layout.forEach((u, i) => {
      const fallen = u.fallAt < loss;
      const bob = moving && !fallen ? Math.abs(Math.sin(t * 7 + u.ph)) * 0.06 : 0;
      e.set(fallen ? u.fallDir * 1.5 : 0, spec.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 'YXZ');
      if (fallen) e.set(0, spec.dir > 0 ? Math.PI / 2 : -Math.PI / 2, u.fallDir * 1.5, 'YXZ');
      q.setFromEuler(e); v.set(x0 * 1 + u.dx * spec.dir, bob + (fallen ? 0.18 : 0), (spec.z ?? 0) + u.dz);
      m.compose(v, q, sc);
      parts.forEach((p, k) => {
        let o = p.o, s = p.s;
        if (p.shield && testudo && !fallen) { o = [0, 1.95, 0.05]; s = [0.95, 0.07, 0.95]; }  // shields locked overhead
        pm.compose(new THREE.Vector3(o[0], o[1], o[2]), new THREE.Quaternion(), new THREE.Vector3(s[0], s[1], s[2]));
        out.multiplyMatrices(m, pm);
        refs.current[k]?.setMatrixAt(i, out);
      });
    });
    refs.current.forEach((r) => { if (r) { r.instanceMatrix.needsUpdate = true; r.computeBoundingSphere(); } });
  });
  // part offsets are local (x = side, y = up, z = forward); yaw +-PI/2 turns forward onto +-x
  const flashes = firing ? layout.slice(0, Math.min(spec.n, 60)).map((u, i) => {
    if (((f * 7 + i * 13) % 5) > 1) return null;
    const px = x0 + u.dx * spec.dir + spec.dir * 0.9, pz = (spec.z ?? 0) + u.dz;
    return <sprite key={i} position={[px, 1.12, pz]} scale={[0.9, 0.9, 1]}><spriteMaterial map={fxTexture('bang')} transparent depthWrite={false} /></sprite>;
  }) : null;
  const tracers = firing ? Array.from({ length: 24 }, (_, i) => {
    const u = layout[(i * 7) % layout.length]; const ph = ((f + i * 5) % 12) / 12;
    const px = x0 + u.dx * spec.dir + spec.dir * (1 + ph * 60), pz = (spec.z ?? 0) + u.dz + (i % 3 - 1) * ph * 2;
    return <mesh key={'t' + i} position={[px, 1.15, pz]} scale={[2.2, 0.05, 0.05]} geometry={geo('box').g} material={toonMat('#ffd84a', 1.2)} />;
  }) : null;
  return (
    <group>
      {parts.map((p, k) => (
        <instancedMesh key={k} ref={(r) => { refs.current[k] = r; }} args={[geo('box').g, toonMat(p.c, p.e ?? 0), spec.n]} frustumCulled={false} />
      ))}
      {flashes}{tracers}
    </group>
  );
};

export function armyCenter(spec: ArmySpec, f: number) {
  const rows = Math.ceil(spec.n / spec.cols), sp = spec.spacing ?? 1;
  const depth = rows * sp + (spec.side === 'roman' ? Math.floor(rows / 16) * 2.2 : 0);
  const width = spec.cols * sp + (spec.side === 'roman' ? Math.floor(spec.cols / 20) * 2.2 : 0);
  const x0 = lerpKeys(spec.path, f);
  return { p: new THREE.Vector3(x0 - spec.dir * depth / 2, 1, spec.z ?? 0), w: Math.max(depth, width), front: x0 };
}
