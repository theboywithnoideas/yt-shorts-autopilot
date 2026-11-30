import type { Part } from './Parts';
import type { Light, Setting } from '../types';
import { rng, shade } from './rng';

export interface LookPreset { skyTop: string; skyHor: string; fogNear: number; fogFar: number; sun: string; sunI: number; amb: string; ambI: number; hemiG: string; sunDir: [number, number, number]; }
export const LOOK: Record<Light, LookPreset> = {
  day: { skyTop: '#5e93d9', skyHor: '#b8d0ec', fogNear: 30, fogFar: 260, sun: '#fff4e0', sunI: 2.4, amb: '#b9c6e6', ambI: 0.9, hemiG: '#8a7f66', sunDir: [0.6, 1, 0.8] },
  golden: { skyTop: '#f0a070', skyHor: '#ffd8a0', fogNear: 30, fogFar: 240, sun: '#ffc896', sunI: 1.9, amb: '#a49ad0', ambI: 1.3, hemiG: '#7a5a52', sunDir: [-0.8, 0.45, 0.2] },
  night: { skyTop: '#0b1033', skyHor: '#2a3570', fogNear: 20, fogFar: 160, sun: '#9fb6ff', sunI: 1.2, amb: '#3a4a8a', ambI: 0.9, hemiG: '#1a1830', sunDir: [-0.4, 1, 0.5] },
};

export interface WorldDef { ground: string; water?: string; parts: Part[]; stars?: boolean; indoor?: boolean }
const H = (p: Part[], x: number, z: number, r: () => number, ry = 0) => {
  const cols = ['#b5654a', '#e6d7b8', '#d9a84e', '#c9765a', '#a7b8a0', '#d8c3a5'];
  const w = 5 + r() * 2, h = [7, 8.4, 9.8][Math.floor(r() * 3)], d = 5, c = cols[Math.floor(r() * cols.length)];
  p.push({ sh: 'box', p: [x, h / 2, z], s: [w, h, d], c, r: [0, ry, 0] });
  p.push({ sh: 'pyr', p: [x, h + 1.4, z], s: [w * 1.15, 2.8, d * 1.15], c: r() > 0.5 ? '#7a3b33' : '#5b4a5e', r: [0, ry, 0] });
  for (let i = 0; i < 2; i++) for (let j = 0; j < Math.floor(h / 3); j++)
    p.push({ sh: 'box', p: [x + (i - 0.5) * w * 0.45, 2 + j * 2.6, z + d / 2 + 0.03], s: [0.9, 1.3, 0.06], c: '#2d3350', noInk: true });
  p.push({ sh: 'box', p: [x, 1.1, z + d / 2 + 0.03], s: [1, 2.2, 0.06], c: '#5a3a26', noInk: true });
};
const T = (p: Part[], x: number, z: number, r: () => number, snow = false) => {
  const s = 0.8 + r() * 0.8;
  p.push({ sh: 'cyl', p: [x, 1 * s, z], s: [0.4 * s, 2 * s, 0.4 * s], c: '#6e4a2e' });
  if (snow || r() > 0.5) { p.push({ sh: 'cone', p: [x, 3.4 * s, z], s: [2.6 * s, 3.6 * s, 2.6 * s], c: snow ? '#e8f0f6' : '#3f7a4a' }); }
  else p.push({ sh: 'sphere', p: [x, 3.2 * s, z], s: [3 * s, 2.8 * s, 3 * s], c: '#5f9a46' });
};

export function buildWorld(setting: Setting, seed: number): WorldDef {
  const r = rng(seed * 7 + 3); const p: Part[] = [];
  const scatter = (n: number, f: (x: number, z: number) => void, minR = 13) => {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.9 + r() * 1.2) + Math.PI * 0.0; // mostly behind (negative z)
      const d = minR + r() * 50; const x = Math.cos(a) * d, z = Math.sin(a) * d * 0.9 - 4;
      if (z > 6) continue; f(x, z);
    }
  };
  switch (setting) {
    case 'town': {
      for (let i = -5; i <= 5; i++) H(p, i * 7.5, -16 - r() * 2, r);
      for (let i = -3; i <= 3; i++) H(p, i * 8 + 3, -34, r);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) H(p, s * (22 + r() * 3), -4 + i * 8 - 8, r, s * Math.PI / 2);
      scatter(8, (x, z) => T(p, x, z, r), 26);
      p.push({ sh: 'box', p: [0, 0.03, 0], s: [60, 0.06, 7], c: '#b8ab95', noInk: true });
      return { ground: '#8fae5c', parts: p };
    }
    case 'countryside': {
      scatter(26, (x, z) => T(p, x, z, r), 12);
      for (let i = 0; i < 6; i++) p.push({ sh: 'sphere', p: [-60 + i * 24, -6, -70 - r() * 20], s: [40, 22, 30], c: shade('#7fa654', -0.1 * r()) });
      H(p, -14, -18, r, 0.4);
      for (let i = -8; i <= 8; i++) p.push({ sh: 'box', p: [i * 2.2, 0.5, -9], s: [0.15, 1, 0.15], c: '#8a6440' });
      p.push({ sh: 'box', p: [0, 0.8, -9], s: [36, 0.1, 0.08], c: '#8a6440' });
      return { ground: '#86b35a', parts: p };
    }
    case 'coast': {
      scatter(6, (x, z) => p.push({ sh: 'sphere', p: [x, 0.4, z], s: [2 + r() * 3, 1.4, 2 + r() * 3], c: '#8d8478' }), 14);
      H(p, -16, -6, r, 0.6); T(p, 12, -8, r);
      return { ground: '#e4cf98', water: '#3f8fc0', parts: p };
    }
    case 'desert': {
      for (let i = 0; i < 10; i++) p.push({ sh: 'sphere', p: [-80 + i * 18, -5, -40 - r() * 40], s: [34, 14, 22], c: shade('#e2b46c', -0.08 * r()) });
      scatter(10, (x, z) => { p.push({ sh: 'cyl', p: [x, 1.5, z], s: [0.6, 3, 0.6], c: '#5c9a50' }); p.push({ sh: 'cyl', p: [x + 0.5, 1.9, z], s: [0.35, 1.2, 0.35], c: '#5c9a50' }); }, 12);
      return { ground: '#e6c27e', parts: p };
    }
    case 'snow': {
      scatter(26, (x, z) => T(p, x, z, r, true), 12);
      for (let i = 0; i < 5; i++) p.push({ sh: 'cone', p: [-80 + i * 40, 14, -110], s: [60, 40, 40], c: '#dfe8f2' });
      return { ground: '#eef3f8', parts: p };
    }
    case 'castle': {
      for (let i = -3; i <= 3; i++) { p.push({ sh: 'box', p: [i * 6, 5, -20], s: [6, 10, 3], c: '#a39a8c' }); p.push({ sh: 'box', p: [i * 6 - 2, 10.8, -20], s: [1.5, 1.6, 3], c: '#a39a8c' }); }
      for (const x of [-21, 21]) { p.push({ sh: 'cyl', p: [x, 7, -20], s: [6, 14, 6], c: '#9a917f' }); p.push({ sh: 'cone', p: [x, 16, -20], s: [7, 5, 7], c: '#5b4a5e' }); }
      scatter(8, (x, z) => T(p, x, z, r), 28);
      return { ground: '#8aa95a', parts: p };
    }
    case 'lab': {
      p.push({ sh: 'box', p: [0, 5, -10], s: [40, 10, 0.4], c: '#cfd8dc' });
      for (const x of [-16, 16]) p.push({ sh: 'box', p: [x, 5, 0], s: [0.4, 10, 30], c: '#c3ccd2' });
      for (let i = -2; i <= 2; i++) { p.push({ sh: 'box', p: [i * 5, 1, -7], s: [3.6, 0.15, 1.6], c: '#eceff1' }); p.push({ sh: 'box', p: [i * 5, 0.5, -7], s: [3.4, 1, 1.4], c: '#78909c' });
        p.push({ sh: 'cyl', p: [i * 5 - 0.8, 1.45, -7], s: [0.3, 0.8, 0.3], c: ['#7dff9a', '#ff8fb1', '#8fd3ff'][(i + 3) % 3], e: 0.4 }); }
      for (let j = -2; j <= 2; j++) p.push({ sh: 'box', p: [j * 7, 7, -9.7], s: [4, 2.5, 0.1], c: '#2d3350', noInk: true });
      return { ground: '#b0bec5', parts: p, indoor: true };
    }
    case 'space': {
      for (let i = 0; i < 18; i++) { const x = (r() - 0.5) * 100, z = -10 - r() * 60; p.push({ sh: 'cyl', p: [x, 0.1, z], s: [3 + r() * 6, 0.4, 3 + r() * 6], c: '#8e8b96' }); }
      p.push({ sh: 'sphere', p: [60, 70, -200], s: [60, 60, 60], c: '#4f8fd8', e: 0.4 });
      return { ground: '#b5b2bd', parts: p, stars: true };
    }
  }
}
