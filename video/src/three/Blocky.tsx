// Real 3D blocky avatars (original block-figure design: box limbs, rounded block head, flat decal face).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { geo, toonMat, outlineMat, outfitMat, Outfit } from './toon';
import { drawDecalFace } from './draw';
import type { Action, CastMember, Face } from '../types';

const Blk: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; ink: number; resY: number; sh?: 'box' | 'cyl' | 'cone' | 'head' | 'hemi' | 'sphere'; r?: [number, number, number]; mat?: THREE.Material }> =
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
    drawDecalFace(ctx, face, blink, !!m.beard, !!m.glasses, m.hair); tex.needsUpdate = true;

    const H = m.height ?? 1.7, U = H / 5.3;
    const legH = 2 * U, torsoH = 2 * U, torsoW = 2 * U, limbW = U * 0.96, D = U;
    const { legX, armX, armZ, bob, lean, jitter } = pose(action, t);
    const hipY = legH, shY = legH + torsoH, head = U * 1.15;
    const legCol = m.dress ? m.shirt : m.pants;
    const hairOn = (m.hat === 'none' || m.hat === 'bun') && m.hairStyle !== 'bald';
    const outfit: Outfit = m.outfit ?? (m.shirt2 ? 'stripes' : 'plain');
    const acc = m.shirt2 ?? '#2b2b55';
    return (
      <group rotation={[0, yaw, 0]}>
        <group position={[jitter, bob * H, 0]} rotation={[lean, 0, 0]}>
          {[-1, 1].map((s, i) => (
            <group key={'l' + i} position={[s * U / 2, hipY, 0]} rotation={[legX[i], 0, 0]}>
              <Blk p={[0, -legH / 2, 0]} s={[limbW, legH, D]} c={legCol} mat={outfitMat(outfit === 'trim' ? 'trim' : 'plain', 'leg', legCol, acc)} ink={ink} resY={resY} />
            </group>
          ))}
          <Blk p={[0, hipY + torsoH / 2, 0]} s={[torsoW, torsoH, D]} c={m.shirt} mat={outfitMat(outfit, 'torso', m.shirt, acc)} ink={ink} resY={resY} />
          {[-1, 1].map((s, i) => (
            <group key={'a' + i} position={[s * (torsoW / 2 + limbW / 2), shY - U * 0.35, 0]} rotation={[armX[i], 0, armZ[i]]}>
              <Blk p={[0, -U + U * 0.35, 0]} s={[limbW, 2 * U, D]} c={m.shirt} mat={outfitMat(outfit, 'arm', m.shirt, acc)} ink={ink} resY={resY} />
            </group>
          ))}
          <group position={[0, shY + head / 2 + U * 0.04, 0]}>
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

// Hair styles: a rounded cap over the top/back of the head plus style pieces. Fixed per character.
const Hair: React.FC<{ m: CastMember; head: number; ink: number; resY: number }> = ({ m, head, ink, resY }) => {
  let seed = 0; for (const ch of m.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const style = m.hairStyle ?? 'messy', c = m.hair, h = head;
  const B = (p: [number, number, number], sc: [number, number, number], r: [number, number, number] = [0, 0, 0], sh: any = 'box') =>
    <Blk p={p} s={sc} r={r} c={c} ink={ink} resY={resY} sh={sh} />;
  const pieces: React.ReactNode[] = [];
  pieces.push(<group key="cap">{B([0, h * 0.27, -h * 0.06], [h * 1.3, h * 0.66, h * 1.16], [0, 0, 0], 'hemi')}</group>);
  pieces.push(<group key="back">{B([0, -h * 0.05, -h * 0.4], [h * 1.24, h * 0.8, h * 0.32], [0, 0, 0], 'head')}</group>);
  if (style === 'messy') for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 - 0.2 + (i / 11) * (Math.PI + 0.4) + (rnd() - 0.5) * 0.2; // front arc, tips flop down/out
    const x = Math.sin(a) * h * 0.52, z = Math.cos(a) * h * 0.45 + h * 0.02, sc = 0.38 + rnd() * 0.22;
    pieces.push(<group key={'t' + i}>{B([x, h * 0.52 + rnd() * h * 0.06, z], [h * sc, h * sc * 1.4, h * sc * 0.7], [Math.cos(a) * 2.0, 0, -Math.sin(a) * 1.3], 'cone')}</group>);
  }
  if (style === 'swoop') {
    pieces.push(<group key="f1">{B([-h * 0.15, h * 0.42, h * 0.42], [h * 0.9, h * 0.25, h * 0.35], [0.5, 0, 0.35])}</group>);
    pieces.push(<group key="f2">{B([h * 0.3, h * 0.3, h * 0.48], [h * 0.45, h * 0.45, h * 0.12], [0.2, 0, -0.5], 'cone')}</group>);
  }
  if (style === 'long') {
    pieces.push(<group key="l1">{B([0, -h * 0.55, -h * 0.42], [h * 1.2, h * 1.2, h * 0.25])}</group>);
    for (const s of [-1, 1]) pieces.push(<group key={'ls' + s}>{B([s * h * 0.62, -h * 0.45, -h * 0.05], [h * 0.18, h * 1.3, h * 0.5])}</group>);
  }
  if (style === 'slick') pieces.push(<group key="sl">{B([0, h * 0.45, h * 0.1], [h * 1.25, h * 0.2, h * 0.95], [-0.15, 0, 0], 'hemi')}</group>);
  return <group>{pieces}</group>;
};
