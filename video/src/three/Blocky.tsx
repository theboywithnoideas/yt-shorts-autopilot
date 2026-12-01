// Real 3D blocky avatars (original block-figure design: box limbs, rounded block head, flat decal face).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { geo, toonMat, outlineMat, outfitMat, Outfit } from './toon';
import { drawDecalFace } from './draw';
import type { Action, CastMember, Face } from '../types';

const Blk: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; ink: number; resY: number; sh?: 'box' | 'cyl' | 'cone' | 'head' | 'hemi' | 'sphere' | 'pyr'; r?: [number, number, number]; mat?: THREE.Material }> =
  ({ p, s, c, ink, resY, sh = 'box', r = [0, 0, 0], mat }) => {
    const g = geo(sh);
    return (
      <group position={p} scale={s} rotation={r}>
        <mesh geometry={g.g} material={mat ?? toonMat(c)} />
        <mesh geometry={g.o} material={outlineMat(ink, resY)} />
      </group>
    );
  };

function pose(action: Action, t: number) {
  let legX = [0, 0], armX = [0, 0], armZ = [0.06, -0.06], bob = 0, lean = 0, jitter = 0;
  const ph = t * (action === 'run' ? 11 : action === 'march' ? 7 : 6.5);
  switch (action) {
    case 'walk': case 'march': case 'run': { const sw = action === 'run' ? 0.8 : 0.5; legX = [Math.sin(ph) * sw, -Math.sin(ph) * sw]; armX = [-Math.sin(ph) * sw, Math.sin(ph) * sw]; bob = Math.abs(Math.sin(ph)) * 0.04; lean = action === 'run' ? 0.15 : 0; break; }
    case 'jump': { const j = Math.abs(Math.sin(t * 5)); bob = j * 0.5; armZ = [2.6, -2.6]; legX = [-0.3 * j, 0.3 * j]; break; }
    case 'cheer': { const w = Math.sin(t * 12) * 0.25; armZ = [2.7 + w, -(2.7 + w)]; bob = Math.abs(Math.sin(t * 6)) * 0.07; break; }
    case 'point': armX = [0, -1.5]; break;
    case 'think': armX = [0, -2.2]; armZ = [0.06, 0.5]; break;
    case 'panic': { const w = Math.sin(t * 20); armZ = [2.5 + w * 0.4, -(2.5 - w * 0.4)]; jitter = Math.sin(t * 40) * 0.025; legX = [Math.sin(t * 16) * 0.35, -Math.sin(t * 16) * 0.35]; break; }
    case 'shiver': jitter = Math.sin(t * 60) * 0.015; armZ = [-0.35, 0.35]; armX = [-0.6, -0.6]; break;
    case 'fall': { const w = Math.sin(t * 14); armZ = [2.2 + w * 0.5, -(2.2 - w * 0.5)]; legX = [0.5 + w * 0.3, -0.4 - w * 0.3]; break; }
    default: bob = Math.sin(t * 2.2) * 0.008; armZ = [0.06 + Math.sin(t * 2.2) * 0.02, -0.06 - Math.sin(t * 2.2) * 0.02];
  }
  return { legX, armX, armZ, bob, lean, jitter };
}

export const BlockyActor: React.FC<{ m: CastMember; t: number; action: Action; face: Face; blink: boolean; yaw: number; ink: number; resY: number; tint: THREE.Color }> =
  ({ m, t, action, face, blink, yaw, ink, resY, tint }) => {
    const { cv, tex } = useMemo(() => {
      const c = document.createElement('canvas'); c.width = c.height = 300;
      const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return { cv: c, tex: x };
    }, []);
    const ctx = cv.getContext('2d')!;
    drawDecalFace(ctx, face, blink, !!m.beard, !!m.glasses, m.hair, m.acc === 'shades' ? (m.accColor ?? '#e0457b') : ''); tex.needsUpdate = true;

    const H = m.height ?? 1.7, U = H / 5.3;
    const legH = 2 * U, torsoH = 2 * U, torsoW = 2 * U, limbW = U * 0.96, D = U;
    const { legX, armX, armZ, bob, lean, jitter } = pose(action, t);
    const hipY = legH, shY = legH + torsoH, head = U * 1.15;
    const legCol = m.dress ? m.shirt : m.pants;
    const hairOn = (m.hat === 'none' || m.hat === 'bun') && (m.hairStyle as string) !== 'bald';
    const outfit: Outfit = m.outfit ?? (m.shirt2 ? 'stripes' : 'plain');
    const acc = m.shirt2 ?? '#2b2b55';
    const oo = { kind: outfit, c1: m.shirt, c2: acc, skin: m.skin, sleeves: m.sleeves, shoes: m.shoes, pants: legCol };
    return (
      <group rotation={[0, yaw, 0]}>
        <group position={[jitter, bob * H, 0]} rotation={[lean, 0, 0]}>
          {[-1, 1].map((s, i) => (
            <group key={'l' + i} position={[s * U / 2, hipY, 0]} rotation={[legX[i], 0, 0]}>
              <Blk p={[0, -legH / 2, 0]} s={[limbW, legH, D]} c={legCol} mat={outfitMat('leg', oo)} ink={ink} resY={resY} />
            </group>
          ))}
          <Blk p={[0, hipY + torsoH / 2, 0]} s={[torsoW, torsoH, D]} c={m.shirt} mat={outfitMat('torso', oo)} ink={ink} resY={resY} />
          {[-1, 1].map((s, i) => (
            <group key={'a' + i} position={[s * (torsoW / 2 + limbW / 2), shY - U * 0.35, 0]} rotation={[armX[i], 0, armZ[i]]}>
              <Blk p={[0, -U + U * 0.35, 0]} s={[limbW, 2 * U, D]} c={m.shirt} mat={outfitMat('arm', oo)} ink={ink} resY={resY} />
            </group>
          ))}
          {m.acc === 'bag' ? <>
            <mesh position={[0, hipY + torsoH / 2, D * 0.52]} rotation={[0, 0, -0.75]} scale={[torsoW * 1.35, U * 0.12, 0.02]} geometry={geo('box').g} material={toonMat('#5a3a22')} />
            <Blk p={[torsoW * 0.32, hipY + torsoH * 0.18, D * 0.6]} s={[U * 0.55, U * 0.45, U * 0.2]} c={m.accColor ?? '#8a5a32'} ink={ink} resY={resY} />
          </> : null}
          <group position={[0, shY + head / 2 + U * 0.04, 0]}>
            {m.acc === 'crown' ? <group position={[0, head * 0.62, 0]}>
              <Blk p={[0, 0, 0]} s={[head * 1.05, head * 0.25, head * 1.0]} c={m.accColor ?? '#f2c230'} ink={ink} resY={resY} sh="cyl" />
              {[0, 1, 2, 3, 4, 5].map((i) => <Blk key={i} p={[Math.sin(i * 1.047) * head * 0.45, head * 0.2, Math.cos(i * 1.047) * head * 0.45]} s={[head * 0.2, head * 0.25, head * 0.2]} c={m.accColor ?? '#f2c230'} ink={ink} resY={resY} sh="pyr" />)}
            </group> : null}
            {m.acc === 'headphones' ? <>
              <Blk p={[0, head * 0.6, 0]} s={[head * 1.3, head * 0.1, head * 0.22]} c={m.accColor ?? '#222'} ink={ink} resY={resY} />
              {[-1, 1].map((sd) => <Blk key={sd} p={[sd * head * 0.65, head * 0.05, 0]} s={[head * 0.18, head * 0.45, head * 0.45]} c={m.accColor ?? '#222'} ink={ink} resY={resY} sh="cyl" />)}
            </> : null}
            <Blk p={[0, 0, 0]} s={[head * 1.2, head * 1.05, head * 1.05]} c={m.skin} ink={ink} resY={resY} sh="head" />
            <mesh position={[0, -head * 0.02, head * 0.545]}>
              <planeGeometry args={[head * 1.2, head * 1.2]} />
              <meshBasicMaterial map={tex} transparent alphaTest={0.3} color={tint} />
            </mesh>
            {hairOn ? <Hair m={m} head={head} ink={ink} resY={resY} /> : null}
            {m.hat === 'cap' ? <>
              <Blk p={[0, head * 0.52, 0]} s={[head * 1.3, head * 0.3, head * 1.08]} c={m.hatColor ?? '#3b3346'} ink={ink} resY={resY} />
              <Blk p={[0, head * 0.42, head * 0.7]} s={[head * 1.0, head * 0.07, head * 0.45]} c={m.hatColor ?? '#3b3346'} ink={ink} resY={resY} />
            </> : null}
            {m.hat === 'hood' ? <Blk p={[0, head * 0.1, -head * 0.12]} s={[head * 1.45, head * 1.2, head * 1.05]} c={m.hatColor ?? m.shirt} ink={ink} resY={resY} /> : null}
            {!hairOn && m.hat !== 'cap' && m.hat !== 'hood' ? <Blk p={[0, head * 0.65, 0]} s={[head * 1.2, head * 0.5, head * 1.1]} c={m.hatColor ?? '#3b3346'} ink={ink} resY={resY} /> : null}
          </group>
        </group>
      </group>
    );
  };

// Hair styles: a rounded mop over the top/back of the head plus chunky strands. Fixed per character.
// Each strand sits on a ring around the head (angle a, 0 = front) and points by tilt (0 up, PI/2 outward, PI down) and sway (sideways).
type HairStyle = 'messy' | 'swoop' | 'long' | 'slick' | 'spiky' | 'curly' | 'bald';
const Hair: React.FC<{ m: CastMember; head: number; ink: number; resY: number }> = ({ m, head, ink, resY }) => {
  let seed = 0; for (const ch of m.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const style = (m.hairStyle ?? 'messy') as HairStyle, c = m.hair, h = head;
  const B = (k: string, p: [number, number, number], sc: [number, number, number], r: [number, number, number] = [0, 0, 0], sh: any = 'box') =>
    <Blk key={k} p={p} s={sc} r={r} c={c} ink={ink} resY={resY} sh={sh} />;
  const out: React.ReactNode[] = [];
  const mopH = style === 'slick' ? 0.62 : style === 'curly' ? 0.95 : 0.82, mopW = style === 'curly' ? 1.5 : style === 'slick' ? 1.3 : 1.38;
  out.push(B('mop', [0, h * 0.27, -h * 0.07], [h * mopW, h * mopH, h * (mopW - 0.1)], [0, 0, 0], 'hemi'));
  if (style !== 'slick') out.push(B('back', [0, -h * 0.02, -h * 0.42], [h * 1.28, h * 0.9, h * 0.4], [0, 0, 0], 'head'));
  const strand = (k: string, a: number, y: number, r: number, len: number, wid: number, tilt: number, sway: number) => out.push(
    <group key={k} position={[Math.sin(a) * r, y, Math.cos(a) * r * 0.95 - h * 0.06]} rotation={[0, a, 0]}>
      <Blk p={[0, 0, 0]} s={[wid, len, wid * 0.65]} r={[tilt, 0, sway]} c={c} ink={ink} resY={resY} sh="pyr" />
    </group>);
  const R = (lo: number, hi: number) => lo + rnd() * (hi - lo);
  if (style === 'messy') {
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + R(-0.12, 0.12), front = Math.cos(a) > 0.55;
      strand('m' + i, a, h * (front ? R(0.42, 0.48) : R(0.25, 0.58)), h * (front ? 0.5 : 0.62), h * (front ? R(0.32, 0.45) : R(0.45, 0.75)), h * R(0.26, 0.38), front ? R(2.2, 2.5) : R(1.4, 1.9), R(-0.35, 0.35)); }
    for (let i = 0; i < 8; i++) strand('u' + i, rnd() * 6.28, h * R(0.6, 0.7), h * R(0.1, 0.35), h * R(0.4, 0.55), h * 0.32, R(0.4, 1.0), R(-0.5, 0.5));
  }
  if (style === 'swoop') {  // fringe swept to one side, tidy sides
    const dir = rnd() > 0.5 ? 1 : -1;
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; strand('f' + i, a, h * R(0.36, 0.44), h * 0.5, h * R(0.6, 0.8), h * R(0.3, 0.38), 2.1, dir * R(0.8, 1.1)); }
    for (let i = 0; i < 10; i++) { const a = 1.2 + (i / 9) * (Math.PI * 2 - 2.4); strand('s' + i, a, h * R(0.15, 0.4), h * 0.63, h * R(0.4, 0.6), h * R(0.28, 0.36), R(2.4, 2.8), R(-0.2, 0.2)); }
    for (let i = 0; i < 3; i++) strand('t' + i, R(-0.5, 0.5), h * 0.58, h * 0.25, h * 0.45, h * 0.32, R(0.9, 1.3), dir * 0.5);
  }
  if (style === 'long') {  // fringe + long strands falling past the shoulders at the sides and back
    for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3; strand('f' + i, a, h * 0.38, h * 0.5, h * R(0.45, 0.6), h * 0.32, 2.75, R(-0.2, 0.2)); }
    for (let i = 0; i < 14; i++) { const a = 1.05 + (i / 13) * (Math.PI * 2 - 2.1);
      strand('l' + i, a, h * R(-0.25, 0.05), h * 0.62, h * R(1.2, 1.6), h * R(0.34, 0.44), Math.PI - R(0.05, 0.25), R(-0.15, 0.15)); }
  }
  if (style === 'slick') {  // combed back: strands lie flat pointing backwards
    for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.22; strand('b' + i, a, h * 0.52, h * 0.35, h * R(0.7, 0.9), h * 0.3, -1.25, R(-0.1, 0.1)); }
  }
  if (style === 'spiky') {
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + R(-0.15, 0.15); strand('k' + i, a, h * R(0.42, 0.55), h * R(0.25, 0.5), h * R(0.55, 0.8), h * 0.3, R(0.35, 0.8), R(-0.2, 0.2)); }
  }
  if (style === 'curly') {
    for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, y = R(0.0, 0.7), r = h * (0.72 - y * 0.45), sz = h * R(0.3, 0.42);
      out.push(B('c' + i, [Math.sin(a) * r, h * (0.2 + y * 0.6), Math.cos(a) * r * (Math.cos(a) > 0.4 ? 0.8 : 1) - h * 0.08], [sz, sz, sz], [0, 0, 0], 'sphere')); }
  }
  return <group>{out}</group>;
};
