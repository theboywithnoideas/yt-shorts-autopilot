import type { Part } from './Parts';
import type { PropKind } from '../types';
import { shade } from './rng';

const B = (p: [number, number, number], s: [number, number, number], c: string, r?: [number, number, number]): Part => ({ sh: 'box', p, s, c, r });
const C = (p: [number, number, number], s: [number, number, number], c: string, r?: [number, number, number]): Part => ({ sh: 'cyl', p, s, c, r });
const K = (p: [number, number, number], s: [number, number, number], c: string, r?: [number, number, number]): Part => ({ sh: 'cone', p, s, c, r });
const S = (p: [number, number, number], s: [number, number, number], c: string, e = 0): Part => ({ sh: 'sphere', p, s, c, e });

// Every hero prop: list of parts in metres, origin at ground centre. Returns parts + focus height.
export function buildProp(kind: PropKind, c1: string, c2 = '#c9b48a'): { parts: Part[]; h: number; w: number } {
  const dk = shade(c1, -0.35), lt = shade(c1, 0.25), iron = '#4a4a52', wood = '#9b6b3f', stone = '#a8a092';
  const P: Part[] = [];
  switch (kind) {
    case 'bridge': {
      for (let i = -4; i <= 4; i++) P.push(B([i * 1.6, 2.2, 0], [1.55, 0.25, 3.2], i % 2 ? wood : shade(wood, -0.1)));
      for (const z of [-1.6, 1.6]) {
        P.push(B([0, 3.0, z], [14.4, 0.12, 0.12], iron));
        for (let i = -4; i <= 4; i++) P.push(B([i * 1.6, 2.6, z], [0.1, 0.8, 0.1], iron));
      }
      for (const x of [-7.6, 7.6]) { P.push(B([x, 1.1, 0], [1.4, 2.2, 3.8], stone)); P.push(B([x, 4.5, -1.6], [0.6, 4.6, 0.6], dk)); P.push(B([x, 4.5, 1.6], [0.6, 4.6, 0.6], dk)); }
      return { parts: P, h: 2.5, w: 16 };
    }
    case 'tower': case 'clock_tower': {
      for (let i = 0; i < 6; i++) P.push(B([0, 1 + i * 2, 0], [3 - i * 0.12, 2, 3 - i * 0.12], i % 2 ? c1 : shade(c1, -0.08)));
      P.push(K([0, 13.6, 0], [3.4, 3.2, 3.4], c2 === '#c9b48a' ? '#7a3b33' : c2));
      if (kind === 'clock_tower') { P.push(C([0, 9.5, 1.42], [1.6, 0.12, 1.6], '#f3ead2', [Math.PI / 2, 0, 0])); P.push(B([0, 9.8, 1.5], [0.1, 0.7, 0.05], '#111')); P.push(B([0.2, 9.5, 1.52], [0.5, 0.08, 0.05], '#111')); }
      else for (let i = 0; i < 6; i++) P.push(B([0, 1.5 + i * 2, 1.45], [0.6, 0.9, 0.05], '#2c2a3a'));
      return { parts: P, h: 8, w: 4 };
    }
    case 'ship': case 'boat': {
      const L = kind === 'ship' ? 10 : 4.5;
      P.push(B([0, 0.8, 0], [L, 1.6, L * 0.32], c1)); P.push(B([0, 1.7, 0], [L * 1.02, 0.25, L * 0.34], dk));
      P.push(K([L / 2 + L * 0.08, 0.8, 0], [L * 0.32, L * 0.18, 1.6], c1, [0, 0, -Math.PI / 2]));
      const masts = kind === 'ship' ? [-2.5, 1.5] : [0];
      for (const x of masts) { P.push(C([x, 5, 0], [0.22, 6.5, 0.22], wood)); P.push(B([x, 5.6, 0], [0.08, 3.8, L * 0.3], '#f2ecd8')); }
      if (kind === 'ship') P.push(B([-3.6, 2.6, 0], [2.2, 1.6, 2.6], c2));
      return { parts: P, h: 3, w: L * 1.2 };
    }
    case 'balloon': {
      P.push(S([0, 6.5, 0], [5.4, 6, 5.4], c1)); P.push(S([0, 6.5, 0], [5.45, 2.2, 5.45], c2));
      P.push(K([0, 3.6, 0], [2.2, 1.8, 2.2], c1, [Math.PI, 0, 0]));
      for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) P.push(B([x, 2.2, z], [0.04, 1.6, 0.04], '#3a2b20'));
      P.push(B([0, 0.6, 0], [1.5, 1.1, 1.5], wood));
      return { parts: P, h: 5, w: 6 };
    }
    case 'rocket': {
      P.push(C([0, 4.5, 0], [2, 7, 2], '#eeeae2')); P.push(K([0, 9.2, 0], [2, 2.4, 2], c1));
      P.push(C([0, 5.5, 1.0], [0.8, 0.1, 0.8], '#8fc6e8', [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; P.push(B([Math.cos(a) * 1.2, 1.4, Math.sin(a) * 1.2], [0.15, 2, 1.2], c1, [0, -a, 0])); }
      P.push(C([0, 0.5, 0], [1.3, 1, 1.3], iron));
      return { parts: P, h: 5, w: 4 };
    }
    case 'car': {
      P.push(B([0, 0.75, 0], [4, 0.8, 1.8], c1)); P.push(B([-0.2, 1.45, 0], [2.2, 0.7, 1.6], lt));
      P.push(B([0.75, 1.45, 0], [0.1, 0.55, 1.4], '#8fc6e8'));
      for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) P.push(C([x, 0.4, z], [0.8, 0.3, 0.8], '#1d1b22', [Math.PI / 2, 0, 0]));
      return { parts: P, h: 1.2, w: 4.5 };
    }
    case 'cannon': {
      P.push(C([0.3, 1.3, 0], [0.8, 3.2, 0.8], iron, [0, 0, -1.2])); P.push(B([0, 0.6, 0], [2, 0.5, 1.2], wood));
      for (const z of [-0.75, 0.75]) P.push(C([0, 0.6, z], [1.2, 0.18, 1.2], dk, [Math.PI / 2, 0, 0]));
      return { parts: P, h: 1.2, w: 3.5 };
    }
    case 'statue': {
      P.push(B([0, 1, 0], [3, 2, 3], stone)); P.push(C([0, 3.4, 0], [1.4, 2.8, 1.0], c1));
      P.push(S([0, 5.3, 0], [1.1, 1.2, 1.1], c1)); P.push(C([0.9, 4.2, 0], [0.35, 2, 0.35], c1, [0, 0, -0.6]));
      return { parts: P, h: 4, w: 3.5 };
    }
    case 'windmill': {
      P.push(K([0, 4, 0], [4, 8, 4], c1)); P.push(K([0, 8.6, 0], [2.6, 1.6, 2.6], c2));
      for (let i = 0; i < 4; i++) P.push(B([0, 7.4, 1.6], [0.6, 6, 0.08], '#f0e6cf', [0, 0, i * Math.PI / 2]));
      P.push(B([0, 1, 1.85], [1, 2, 0.1], wood));
      return { parts: P, h: 6, w: 7 };
    }
    case 'lighthouse': {
      for (let i = 0; i < 5; i++) P.push(C([0, 1.2 + i * 2.2, 0], [2.6 - i * 0.2, 2.2, 2.6 - i * 0.2], i % 2 ? c1 : '#f3efe6'));
      P.push(S([0, 12.4, 0], [1.6, 1.4, 1.6], '#ffe39a', 1.2)); P.push(K([0, 13.6, 0], [2, 1.2, 2], dk));
      return { parts: P, h: 9, w: 3 };
    }
    case 'pyramid': {
      for (let i = 0; i < 6; i++) P.push(B([0, 0.75 + i * 1.5, 0], [14 - i * 2.3, 1.5, 14 - i * 2.3], i % 2 ? c1 : shade(c1, -0.06)));
      return { parts: P, h: 4, w: 14 };
    }
    case 'crates': {
      let n = 0;
      for (let y = 0; y < 3; y++) for (let x = 0; x < 3 - y; x++) P.push(B([(x - (2 - y) / 2) * 1.25, 0.6 + y * 1.2, 0], [1.15, 1.15, 1.15], (n++ % 2) ? wood : c1));
      return { parts: P, h: 1.5, w: 4 };
    }
    case 'giant_tree': {
      P.push(C([0, 3, 0], [1.6, 6, 1.6], '#7a4e2d'));
      for (const [x, y, z, s] of [[0, 7.5, 0, 6], [-2, 6, 1, 4], [2.2, 6.3, -0.5, 4.2], [0.5, 9.4, 0.5, 3.6]]) P.push(S([x, y, z], [s, s * 0.85, s], c1 === '#888888' ? '#5f9a46' : c1));
      return { parts: P, h: 5, w: 8 };
    }
    case 'wall': {
      for (let i = -5; i <= 5; i++) { P.push(B([i * 1.4, 1.5, 0], [1.38, 3, 1.4], i % 2 ? stone : shade(stone, -0.08))); if (i % 2 === 0) P.push(B([i * 1.4, 3.4, 0], [1.2, 0.8, 1.4], stone)); }
      return { parts: P, h: 2, w: 15 };
    }
    case 'telescope': {
      P.push(C([0, 2.6, 0], [0.9, 4.2, 0.9], c1, [0, 0, 0.9])); P.push(C([1.7, 3.8, 0], [1.1, 0.6, 1.1], dk, [0, 0, 0.9]));
      for (const a of [0, 2.1, 4.2]) P.push(C([Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7], [0.12, 2, 0.12], wood, [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]));
      return { parts: P, h: 2.4, w: 3.5 };
    }
    case 'machine': {
      P.push(B([0, 1.2, 0], [3, 2.4, 2], c1)); P.push(C([-0.8, 3.2, 0], [0.5, 1.8, 0.5], iron));
      P.push({ sh: 'torus', p: [0.9, 1.4, 1.05], s: [1.6, 1.6, 1.6], c: c2 });
      P.push(S([0.6, 2.7, 0], [0.5, 0.5, 0.5], '#ff5a4a', 0.8)); P.push(S([-0.2, 2.6, 0.5], [0.35, 0.35, 0.35], '#7dff9a', 0.8));
      return { parts: P, h: 1.6, w: 3.5 };
    }
    default: return { parts: [], h: 1.6, w: 2 };
  }
}
