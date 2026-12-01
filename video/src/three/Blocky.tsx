// Real 3D blocky avatars (original block-figure design: box limbs, rounded block head, flat decal face).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { geo, toonMat, outlineMat } from './toon';
import { drawFace } from './draw';
import type { Action, CastMember, Face } from '../types';

const Blk: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; ink: number; resY: number; sh?: 'box' | 'cyl' }> =
  ({ p, s, c, ink, resY, sh = 'box' }) => {
    const g = geo(sh);
    return (
      <group position={p} scale={s}>
        <mesh geometry={g.g} material={toonMat(c)} />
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
    ctx.clearRect(0, 0, 300, 300); ctx.save(); ctx.translate(150, 150); ctx.scale(1.45, 1.45); ctx.translate(-27, -12);
    drawFace(ctx, face, blink, 0, 150, 140, !!m.glasses); ctx.restore(); tex.needsUpdate = true;

    const H = m.height ?? 1.7, U = H / 5.3;
    const legH = 2 * U, torsoH = 2 * U, torsoW = 2 * U, limbW = U * 0.96, D = U;
    const { legX, armX, armZ, bob, lean, jitter } = pose(action, t);
    const hipY = legH, shY = legH + torsoH, head = U * 1.15;
    const legCol = m.dress ? m.shirt : m.pants;
    const stripes = m.shirt2 ? [0.25, 0.75].map((k) => k * torsoH) : [];
    const hairOn = m.hat === 'none' || m.hat === 'bun';
    return (
      <group rotation={[0, yaw, 0]}>
        <group position={[jitter, bob * H, 0]} rotation={[lean, 0, 0]}>
          {[-1, 1].map((s, i) => (
            <group key={'l' + i} position={[s * U / 2, hipY, 0]} rotation={[legX[i], 0, 0]}>
              <Blk p={[0, -legH / 2, 0]} s={[limbW, legH, D]} c={legCol} ink={ink} resY={resY} />
            </group>
          ))}
          <Blk p={[0, hipY + torsoH / 2, 0]} s={[torsoW, torsoH, D]} c={m.shirt} ink={ink} resY={resY} />
          {stripes.map((y, i) => <mesh key={'s' + i} position={[0, hipY + y, 0]} scale={[torsoW * 1.01, torsoH * 0.18, D * 1.01]} geometry={geo('box').g} material={toonMat(m.shirt2!)} />)}
          {[-1, 1].map((s, i) => (
            <group key={'a' + i} position={[s * (torsoW / 2 + limbW / 2), shY - U * 0.35, 0]} rotation={[armX[i], 0, armZ[i]]}>
              <Blk p={[0, -U + U * 0.35, 0]} s={[limbW, 2 * U, D]} c={m.shirt} ink={ink} resY={resY} />
              <Blk p={[0, -2 * U + U * 0.25, 0]} s={[limbW * 1.02, U * 0.4, D * 1.02]} c={m.skin} ink={0} resY={resY} />
            </group>
          ))}
          <group position={[0, shY + head / 2 + U * 0.04, 0]}>
            <Blk p={[0, 0, 0]} s={[head * 1.25, head, head]} c={m.skin} ink={ink} resY={resY} sh="cyl" />
            <mesh position={[0, -head * 0.02, head * 0.505]}>
              <planeGeometry args={[head * 1.0, head * 1.0]} />
              <meshBasicMaterial map={tex} transparent alphaTest={0.3} color={tint} />
            </mesh>
            {hairOn ? <Blk p={[0, head * 0.42, -head * 0.06]} s={[head * 1.32, head * 0.3, head * 1.12]} c={m.hair} ink={ink} resY={resY} /> : null}
            {hairOn ? <Blk p={[0, head * 0.1, -head * 0.5]} s={[head * 1.3, head * 0.75, head * 0.18]} c={m.hair} ink={ink} resY={resY} /> : null}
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
