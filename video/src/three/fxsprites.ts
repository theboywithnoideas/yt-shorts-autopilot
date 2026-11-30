import * as THREE from 'three';
import type { FxKind } from '../types';
const INK = '#241726';
const cache = new Map<string, THREE.CanvasTexture>();
export function fxTexture(kind: FxKind): THREE.CanvasTexture {
  let t = cache.get(kind); if (t) return t;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d')!;
  c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 10;
  const star = (x: number, y: number, r: number, n: number, col: string, inner = 0.45) => {
    c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * inner : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fillStyle = col; c.fill(); c.stroke(); };
  const puff = (x: number, y: number, r: number, col: string) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.stroke(); };
  const glyph = (g: string, col: string) => { c.font = 'bold 210px Arial Black, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 16; c.strokeText(g, 128, 136); c.fillStyle = col; c.fillText(g, 128, 136); };
  switch (kind) {
    case 'bang': star(128, 128, 118, 10, '#ffd23f', 0.55); star(128, 128, 60, 8, '#ff6b3d', 0.5); break;
    case 'question': glyph('?', '#ffffff'); break;
    case 'exclaim': glyph('!', '#ffe14d'); break;
    case 'stars': star(70, 80, 40, 5, '#ffe14d'); star(180, 70, 32, 5, '#ffe14d'); star(130, 170, 36, 5, '#ffe14d'); break;
    case 'dust': case 'smoke': c.lineWidth = 5; c.strokeStyle = '#6d6470'; puff(80, 150, 55, '#d9d2c5'); puff(150, 120, 70, '#e8e2d6'); puff(190, 170, 45, '#cfc7b8'); break;
    case 'sweat': c.beginPath(); c.moveTo(128, 40); c.quadraticCurveTo(200, 160, 128, 200); c.quadraticCurveTo(56, 160, 128, 40); c.fillStyle = '#8fd3ff'; c.fill(); c.stroke(); break;
    case 'hearts': c.beginPath(); c.moveTo(128, 210); c.bezierCurveTo(10, 120, 60, 20, 128, 80); c.bezierCurveTo(196, 20, 246, 120, 128, 210); c.fillStyle = '#ff5d7a'; c.fill(); c.stroke(); break;
    case 'zzz': c.font = 'bold 120px Arial Black, Arial'; c.lineWidth = 12; c.strokeText('Z', 70, 180); c.fillStyle = '#fff'; c.fillText('Z', 70, 180); c.font = 'bold 80px Arial Black, Arial'; c.strokeText('z', 170, 90); c.fillText('z', 170, 90); break;
    case 'splash': for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 6); puff(128 + Math.cos(a) * 80, 190 + Math.sin(a) * 120, 18, '#9bd8ff'); } break;
    case 'lines': for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(30, 50 + i * 38); c.lineTo(226 - (i % 2) * 60, 50 + i * 38); c.lineWidth = 9; c.stroke(); } break;
    default: break;
  }
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; cache.set(kind, t); return t;
}
