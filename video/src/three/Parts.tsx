import React from 'react';
import * as THREE from 'three';
import { geo, toonMat, outlineMat, edgeMat, Shape } from './toon';

export interface Part { sh: Shape; p: [number, number, number]; s: [number, number, number]; r?: [number, number, number]; c: string; e?: number; noInk?: boolean }
export interface PartXf { dp?: [number, number, number]; dr?: [number, number, number]; ds?: number; hide?: boolean }

export const PartMesh: React.FC<{ part: Part; xf?: PartXf; ink: number; resY: number }> = ({ part, xf, ink, resY }) => {
  if (xf?.hide) return null;
  const g = geo(part.sh);
  const p = part.p, r = part.r ?? [0, 0, 0];
  const dp = xf?.dp ?? [0, 0, 0], dr = xf?.dr ?? [0, 0, 0], ds = xf?.ds ?? 1;
  return (
    <group position={[p[0] + dp[0], p[1] + dp[1], p[2] + dp[2]]} rotation={new THREE.Euler(r[0] + dr[0], r[1] + dr[1], r[2] + dr[2])}
      scale={[part.s[0] * ds, part.s[1] * ds, part.s[2] * ds]}>
      <mesh geometry={g.g} material={toonMat(part.c, part.e ?? 0)} />
      {!part.noInk && ink > 0 ? <mesh geometry={g.o} material={outlineMat(ink, resY)} /> : null}
      {!part.noInk && ink > 0 && part.sh !== 'sphere' && part.sh !== 'hemi' && part.sh !== 'torus' ? <lineSegments geometry={g.e} material={edgeMat()} /> : null}
    </group>
  );
};
