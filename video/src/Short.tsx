import React, { useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, staticFile, delayRender, continueRender } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type { Plan, Shot, ActorInShot, CastMember, PropState, Action } from './types';
import { buildProp } from './three/props';
import { buildWorld, LOOK } from './three/world';
import { PartMesh, Part, PartXf } from './three/Parts';
import { BlockyActor } from './three/Blocky';
import { Army, armyCenter } from './three/Army';
import { drawCharacter, CW, CH, SOLE } from './three/draw';
import { fxTexture } from './three/fxsprites';
import { groundTex } from './three/toon';
import { rng, smoother, clamp } from './three/rng';
import { Captions } from './Captions';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const shotAt = (plan: Plan, f: number) => {
  let i = plan.shots.findIndex((s) => f >= s.from && f < s.to);
  if (i < 0) i = f < plan.shots[0].from ? 0 : plan.shots.length - 1;
  return i;
};

function hash(s: string) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

// ---------- actor state ----------
export function placeOnGround(plan: Plan, pos: THREE.Vector3) {
  if (plan.prop.kind !== 'bridge') return pos;
  const px = plan.prop.x ?? 0, pz = plan.prop.z ?? 0, sc = plan.prop.scale ?? 1;
  const dx = pos.x - px, onDeck = Math.abs(dx) < 7.2 * sc && Math.abs(pos.z - pz) < 1.6 * sc;
  if (onDeck) pos.y = 2.35 * sc;
  else if (Math.abs(dx) < 6.5 * sc) pos.x = px + Math.sign(dx || 1) * 6.6 * sc; // keep people out of the river
  return pos;
}
interface ActorNow { a: ActorInShot; m: CastMember; pos: THREE.Vector3; facingWorld: number; t: number; face: ActorInShot['face']; action: Action }
const SPEED: Partial<Record<Action, number>> = { walk: 1.3, march: 1.2, run: 3.6, panic: 1.5 };
function actorsNow(plan: Plan, shot: Shot, f: number): ActorNow[] {
  const out: ActorNow[] = [];
  const dur = Math.max(1, shot.to - shot.from), k = clamp((f - shot.from) / dur);
  for (const a of shot.actors) {
    const m = plan.cast.find((c) => c.id === a.id); if (!m) continue;
    const sp = SPEED[a.action] ?? 0; const fw = a.facing ?? 1;
    const tx = a.toX ?? a.x + (sp ? fw * sp * dur / plan.fps : 0), tz = a.toZ ?? a.z;
    const pos = V(a.x + (tx - a.x) * k, 0, a.z + (tz - a.z) * k);
    placeOnGround(plan, pos);
    const facingWorld = tx !== a.x ? Math.sign(tx - a.x) : fw;
    const face = a.face2 && a.faceAt !== undefined && f >= a.faceAt ? a.face2 : a.face;
    out.push({ a, m, pos, facingWorld, t: f / plan.fps + hash(a.id) * 3, face, action: a.action });
  }
  return out;
}

// ---------- prop state ----------
function propState(plan: Plan, idx: number, f: number): { state: PropState; t: number } {
  let st: PropState = 'intact', at = 0;
  for (let i = 0; i <= idx; i++) {
    const p = plan.shots[i].prop; if (!p) continue;
    if (p.state === 'intact') { st = 'intact'; at = 0; continue; }
    if (f >= p.at) { st = p.state; at = p.at; }
  }
  return { state: st, t: Math.max(0, (f - at) / plan.fps) };
}
function partXf(state: PropState, t: number, part: Part, i: number, seed: number, center: THREE.Vector3): PartXf {
  const r = rng(seed + i * 131); const a = r(), b = r(), c = r();
  if (state === 'collapse') {
    const tt = Math.max(0, t - a * 0.5); const floor = -(part.p[1] - Math.min(part.s[1], part.s[0], part.s[2]) * 0.5);
    const dy = Math.max(floor, -4.9 * tt * tt);
    const land = clamp(-dy / Math.max(0.01, -floor));
    return { dp: [(b - 0.5) * 1.5 * land, dy, (c - 0.5) * 1.5 * land], dr: [(a - 0.5) * 1.4 * land, 0, (b - 0.5) * 1.6 * land] };
  }
  if (state === 'explode') {
    const d = V(part.p[0] - center.x, part.p[1] - center.y * 0.5, part.p[2] - center.z).normalize();
    const v = 7 + a * 7; const dy = Math.max(-part.p[1], (4 + b * 5) * t - 4.9 * t * t);
    return { dp: [d.x * v * Math.min(t, 1.6), dy, d.z * v * Math.min(t, 1.6)], dr: [t * (a - 0.5) * 8, t * b * 4, t * (c - 0.5) * 8], hide: t > 3.5 && a > 0.6 };
  }
  return {};
}

// ---------- camera ----------
interface Cam { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number }
function targetOf(plan: Plan, shot: Shot, f: number, prop: { h: number; w: number; x: number; z: number }) {
  const tg = shot.camera.target ?? 'group';
  if (tg.startsWith('cast:')) { const a = actorsNow(plan, shot, f).find((x) => x.a.id === tg.slice(5)); if (a) return { p: a.pos.clone().setY(1.35 * ((a.m.height ?? 1.7) / 1.7)), w: 1 }; }
  if (tg === 'prop' && plan.prop.kind !== 'none') return { p: V(prop.x, prop.h, prop.z), w: prop.w };
  if (tg.startsWith('army:') && plan.armies?.length) { const a = plan.armies.find((x) => x.side === tg.slice(5)) ?? plan.armies[0]; const c = armyCenter(a, f); return { p: c.p, w: c.w }; }
  if (tg === 'battle' && plan.armies?.length) { const cs = plan.armies.map((a) => armyCenter(a, f)); const xs = cs.flatMap((c) => [c.front, c.p.x * 2 - c.front]);
    const lo = Math.min(...xs), hi = Math.max(...xs); return { p: V((lo + hi) / 2, 1, 0), w: hi - lo }; }
  const as = actorsNow(plan, shot, f);
  if (as.length) { const c = V(); as.forEach((a) => c.add(a.pos)); c.multiplyScalar(1 / as.length); let spread = 1; as.forEach((a) => (spread = Math.max(spread, a.pos.distanceTo(c) * 2))); return { p: c.setY(1.2), w: spread }; }
  return { p: V(prop.x, prop.h, prop.z), w: prop.w };
}
function camFor(plan: Plan, idx: number, f: number, prop: { h: number; w: number; x: number; z: number }): Cam {
  const shot = plan.shots[idx]; const cam = shot.camera;
  const { p: T, w } = targetOf(plan, shot, f, prop);
  const k = clamp((f - shot.from) / Math.max(1, shot.to - shot.from));
  const isActor = (cam.target ?? '').startsWith('cast:');
  let side = clamp(cam.side ?? 0, -1, 1);
  if (isActor && Math.abs(side) < 0.35 && plan.prop.kind !== 'none') side = idx % 2 ? 0.45 : -0.45; // keep big props from filling the background
  // Constant, steady drift (no stop-start easing inside a shot): a slow push plus a small orbit for parallax.
  const drift = 0.15 + 0.85 * k;  // already moving on frame 1, never decelerates to a halt
  const az = side * 0.9 + (cam.type === 'top' ? 0 : ((idx % 2 ? 1 : -1) * 0.14 * (k - 0.5)));
  const push = 1 - Math.max(0.3, cam.push ?? 0.3) * 0.32 * drift;
  let d = 7, h = 1.0, fov = 34, lookUp = 0;
  switch (cam.type) {
    case 'wide': d = Math.max(13, w * 0.85 + 5); h = d * 0.16; fov = 40; break;
    case 'medium': d = isActor ? 4.6 : Math.max(6.5, Math.min(18, Math.max(w * 0.7 + 4, cam.target === 'prop' ? prop.h * 1.7 : 0))); h = 0.5; fov = 34; lookUp = isActor ? -0.15 : 0; break;
    case 'close': d = isActor ? 2.3 : 4.5; h = 0.1; fov = 30; lookUp = isActor ? 0.05 : -0.2; break;
    case 'aerial': d = Math.max(18, w * 1.2); h = d * 1.05; fov = 40; break;
    case 'low': d = 5; h = -T.y + 0.3; fov = 46; lookUp = 1.4; break;
    case 'insert': d = isActor ? 1.8 : Math.max(5, w * 0.9 + 2.5, T.y * 1.7); h = 0.3; fov = 30; lookUp = isActor ? 0 : -T.y * 0.55; break;
    case 'ots': d = 3.6; h = 0.45; fov = 36; break;
    case 'top': d = 6; h = Math.max(45, w * 0.75); fov = 50; break;
  }
  d *= push;
  const dir = V(Math.sin(az), 0, Math.cos(az));
  const pos = T.clone().add(dir.multiplyScalar(d)).add(V(0, h, 0));
  if (cam.type === 'ots') pos.add(V(Math.cos(az) * 0.8, 0, -Math.sin(az) * 0.8));
  pos.y = Math.max(0.25, pos.y);
  const look = T.clone().add(V(0, lookUp, 0));
  if (cam.type === 'top') return { pos, look, fov, roll: Math.PI / 2 + ((cam.roll ?? 0) * Math.PI) / 180 };  // battle line runs up the tall frame
  return { pos, look, fov, roll: ((cam.roll ?? 0) * Math.PI) / 180 * (0.6 + 0.4 * k) };
}
function camAt(plan: Plan, idx: number, f: number, prop: { h: number; w: number; x: number; z: number }): Cam {
  const shot = plan.shots[idx]; let c = camFor(plan, idx, f, prop);
  const G = 24;
  if (shot.camera.glide && idx > 0 && f - shot.from < G) {
    const prev = camFor(plan, idx - 1, plan.shots[idx - 1].to - 1, prop);
    const s = smoother((f - shot.from) / G);
    c = { pos: prev.pos.clone().lerp(c.pos, s), look: prev.look.clone().lerp(c.look, s), fov: prev.fov + (c.fov - prev.fov) * s, roll: prev.roll + (c.roll - prev.roll) * s };
  }
  for (const fx of shot.fx ?? []) if (fx.kind === 'shake' && f >= fx.at && f < fx.at + 8) {
    const kk = f - fx.at; const amp = Math.sin(kk * 1.9) * (1 - kk / 8) ** 2 * 0.06 * c.pos.distanceTo(c.look) ** 0.7;  // smooth decaying shake
    c.pos.add(V(amp, amp * 0.6, 0)); c.look.add(V(amp * 0.5, amp * 0.3, 0)); c.roll += amp * 0.05;
  }
  return c;
}

// ---------- three components ----------
const skyMat = (top: string, hor: string) => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(hor) } },
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ',
  fragmentShader: 'uniform vec3 uTop; uniform vec3 uHor; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y*1.6,0.0,1.0); gl_FragColor = linearToOutputTexel(vec4(mix(uHor,uTop,pow(h,0.7)),1.0));} ',
});

// Who is talking on this frame (set by the scene each frame before actors render) and how open their mouth is.
let TALK: { id: string; open: number } | null = null;
function talkAt(plan: Plan, f: number) {
  const seg = plan.talk?.find(([, a, b]) => f >= a && f < b);
  if (!seg) return null;
  const amp = plan.amp ?? []; const a = (amp[f] ?? 0) * 0.6 + (amp[f - 1] ?? 0) * 0.4;  // light smoothing, no flicker
  return { id: seg[0], open: Math.min(1, Math.max(0, (a - 0.12) * 1.6)) };
}

// Painted AI backdrop: a far cylinder around the camera showing the distant horizon + sky (mirrored twice around).
const bdCache = new Map<string, THREE.Texture>();
const Backdrop: React.FC<{ file: string; at: THREE.Vector3 }> = ({ file, at }) => {
  const [tex, setTex] = React.useState<THREE.Texture | null>(bdCache.get(file) ?? null);
  const [handle] = React.useState(() => (bdCache.has(file) ? null : delayRender('backdrop ' + file)));
  React.useEffect(() => {
    if (tex) return;
    new THREE.TextureLoader().load(staticFile(file), (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 8;
      bdCache.set(file, t); setTex(t); if (handle !== null) continueRender(handle);
    }, undefined, () => { if (handle !== null) continueRender(handle); });
  }, []);
  if (!tex) return null;
  const R = 420, img = tex.image as HTMLImageElement, H = (Math.PI * R / 2) / ((img.width || 2048) / (img.height || 750));
  return (
    <mesh position={[at.x, H * 0.1, at.z]}>
      <cylinderGeometry args={[R, R, H, 64, 1, true]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} toneMapped={false} />
    </mesh>
  );
};

const Actor3D: React.FC<{ an: ActorNow; f: number; cam: Cam; tint: THREE.Color; ink: number; resY: number }> = ({ an, f, cam, tint, ink, resY }) => {
  const camYaw = Math.atan2(cam.pos.x - an.pos.x, cam.pos.z - an.pos.z);
  const moving = !!SPEED[an.action];
  const dirYaw = (an.facingWorld >= 0 ? 1 : -1) * Math.PI / 2;
  let dlt = dirYaw - camYaw; while (dlt > Math.PI) dlt -= 2 * Math.PI; while (dlt < -Math.PI) dlt += 2 * Math.PI;
  const yaw = camYaw + dlt * (moving ? 0.75 : 0.18);
  const hsh = hash(an.m.id); const period = Math.round(30 * (0.6 + hsh * 1.7));
  const blink = (f + Math.round(hsh * 97)) % period < 4;
  return (
    <group position={an.pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial color="#1a1420" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <BlockyActor m={an.m} t={an.t} action={an.action} face={an.face} blink={blink} yaw={yaw} ink={ink} resY={resY} tint={tint}
        mouth={TALK && TALK.id === an.m.id ? TALK.open : -1} />
    </group>
  );
};

const ActorCard: React.FC<{ an: ActorNow; f: number; cam: Cam; tint: THREE.Color; small?: boolean; ink?: number; resY?: number }> = ({ an, f, cam, tint, small, ink, resY }) => {
  if (an.m.style === 'blocky') return <Actor3D an={an} f={f} cam={cam} tint={tint} ink={ink ?? 2} resY={resY ?? 1920} />;
  const { canvas, tex } = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = small ? 300 : 600; cv.height = small ? 500 : 1000;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { canvas: cv, tex: t };
  }, [small]);
  const yaw = Math.atan2(cam.pos.x - an.pos.x, cam.pos.z - an.pos.z);
  const rightX = Math.cos(yaw), rightZ = -Math.sin(yaw);
  const screenFacing = Math.sign(an.facingWorld * rightX + 0.0001 * rightZ) || 1;
  const hsh = hash(an.m.id); const period = Math.round(30 * (0.6 + hsh * 1.7));
  const blink = (f + Math.round(hsh * 97)) % period < 4;
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(small ? 0.5 : 1, 0, 0, small ? 0.5 : 1, 0, 0);
  drawCharacter(ctx, an.m, { t: an.t, action: an.action, face: an.face, blink, facing: screenFacing });
  tex.needsUpdate = true;
  const H = (an.m.height ?? 1.7) * (CH / (SOLE - 30)), W = H * (CW / CH);
  const fallRot = an.action === 'fall' ? -Math.min(1, (an.t % 100) * 0 + 1) * 0 : 0;
  return (
    <group position={an.pos}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial color="#1a1420" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group rotation={[0, yaw, fallRot]}>
        <mesh position={[0, H / 2 - (1 - SOLE / CH) * H, 0]}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial map={tex} transparent alphaTest={0.4} color={tint} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

const FxSprite: React.FC<{ kind: any; pos: THREE.Vector3; age: number; size: number }> = ({ kind, pos, age, size }) => {
  const life = 1.3; if (age < 0 || age > life) return null;
  const pop = age < 0.15 ? smoother(age / 0.15) * 1.15 : 1.15 - Math.min(0.15, (age - 0.15) * 1.5);
  const op = age > life - 0.3 ? (life - age) / 0.3 : 1;
  const rise = kind === 'smoke' || kind === 'zzz' || kind === 'hearts' ? age * 1.2 : kind === 'sweat' ? -age * 0.6 : 0;
  return (
    <sprite position={[pos.x, pos.y + rise, pos.z]} scale={[size * pop, size * pop, 1]}>
      <spriteMaterial map={fxTexture(kind)} transparent opacity={op} depthTest={false} />
    </sprite>
  );
};

const Scene: React.FC<{ plan: Plan; f: number }> = ({ plan, f }) => {
  const { camera, scene } = useThree();
  const idx = shotAt(plan, f); const shot = plan.shots[idx];
  TALK = talkAt(plan, f);
  const setting = shot.setting ?? plan.setting, light = shot.light ?? plan.light, L = LOOK[light];
  const world = useMemo(() => buildWorld(setting, plan.seed), [setting, plan.seed]);
  const water = world.water;
  const pk = plan.prop.kind;
  const propDef = useMemo(() => buildProp(pk, plan.prop.color, plan.prop.color2), [pk, plan.prop.color, plan.prop.color2]);
  const ps = plan.prop.scale ?? 1;
  const naval = pk === 'ship' || pk === 'boat';
  const tall = ['tower', 'clock_tower', 'lighthouse', 'statue', 'windmill', 'rocket', 'giant_tree'].includes(pk);
  const prop = { x: plan.prop.x ?? 0, z: plan.prop.z ?? (naval && water ? -8 : tall ? -3 : 0), h: propDef.h * ps, w: propDef.w * ps };
  const bd = plan.backdrops?.[`${setting}_${light}`];
  const sky = useMemo(() => skyMat(bd?.sky ?? L.skyTop, bd?.sky ?? L.skyHor), [L.skyTop, L.skyHor, bd?.sky]);  // painting's own sky colour above it
  const c = camAt(plan, idx, f, prop);
  const pc = camera as THREE.PerspectiveCamera;
  pc.position.copy(c.pos); pc.fov = c.fov; pc.near = 0.1; pc.far = 900;
  const fwd = c.look.clone().sub(c.pos).normalize();
  const up = V(0, 1, 0).applyAxisAngle(fwd, c.roll);
  pc.up.copy(up); pc.lookAt(c.look); pc.updateProjectionMatrix();
  { const far = shot.camera.type === 'aerial' || shot.camera.type === 'top' ? 3.5 : plan.armies?.length ? 1.8 : 1;
    scene.fog = bd ? new THREE.Fog(bd.fog, 40 * far, 270 * far) : new THREE.Fog(L.skyHor, L.fogNear * far, L.fogFar * far); }
  scene.background = new THREE.Color(L.skyHor);

  const az = Math.atan2(c.pos.x - c.look.x, c.pos.z - c.look.z);
  const sd = V(...L.sunDir).applyAxisAngle(V(0, 1, 0), az).normalize();
  const sunPos = c.look.clone().setY(0).add(sd.clone().multiplyScalar(40));
  const tint = new THREE.Color(light === 'day' ? '#ffffff' : light === 'golden' ? '#ffe2c4' : '#8f9cc8');
  const ink = 2.6 * (plan.height / 1920);

  const ps2 = propState(plan, idx, f);
  const center = V(0, propDef.h, 0);
  let gRot: [number, number, number] = [0, plan.prop.rot ?? 0, 0], gPos: [number, number, number] = [prop.x, naval && water ? -0.7 : 0, prop.z], gScale = ps, glow = 0;
  const t = ps2.t;
  switch (ps2.state) {
    case 'wobble': gRot = [0, plan.prop.rot ?? 0, Math.sin(t * 9) * 0.05 * Math.min(1, t * 2)]; break;
    case 'launch': gPos = [gPos[0], gPos[1] + 3 * t * t, gPos[2]]; gRot = [0, plan.prop.rot ?? 0, Math.sin(t * 30) * 0.01]; break;
    case 'sink': gPos = [gPos[0], gPos[1] - Math.min(t * 0.9, propDef.h * 2.5), gPos[2]]; gRot = [0, plan.prop.rot ?? 0, Math.min(t * 0.12, 0.5)]; break;
    case 'spin': gRot = [0, t * 2.5, 0]; break;
    case 'grow': gScale = ps * (1 + smoother(t / 1.5) * 0.6); break;
    case 'glow': glow = Math.min(1, t) * 0.7; break;
  }

  const actors = actorsNow(plan, shot, f);
  // crowd extras
  const crowd = useMemo(() => {
    const r = rng(plan.seed + 99); const n = Math.min(21, shot.crowd ?? 0); const arr: ActorInShot[] = []; const ms: CastMember[] = [];
    const shirts = ['#c0503e', '#3f6fb0', '#e0b13a', '#5d9a5a', '#8a5aa8', '#e07b39', '#7c8b99'];
    for (let i = 0; i < n; i++) {
      const id = 'x' + i;
      ms.push({ id, skin: ['#f2c9a0', '#d9a77c', '#a8714a', '#7a4b2e'][Math.floor(r() * 4)], shirt: shirts[Math.floor(r() * shirts.length)], pants: '#3b3346', hair: ['#3a2a1e', '#7a4a22', '#1d1b22', '#c9a050'][Math.floor(r() * 4)], hat: (['none', 'cap', 'bowler', 'top', 'none'] as const)[Math.floor(r() * 5)], hatColor: shirts[Math.floor(r() * shirts.length)], height: 1.55 + r() * 0.3 });
      if (plan.extras?.length) { ms[ms.length - 1] = { ...plan.extras[i % plan.extras.length], id }; } else
      if (plan.cast[0]?.style === 'blocky') Object.assign(ms[ms.length - 1], {
        style: 'blocky', outfit: (['plain', 'stripes', 'trim', 'jacket', 'twotone', 'plaid'] as const)[Math.floor(r() * 6)],
        shirt2: ['#2b2b6e', '#e8e8e8', '#1d1d24', '#c9d3e0', '#f3c623'][Math.floor(r() * 5)],
        hairStyle: (['messy', 'swoop', 'long', 'slick', 'spiky', 'curly'] as const)[Math.floor(r() * 6)], hat: (['none', 'none', 'none', 'cap', 'hood'] as const)[Math.floor(r() * 5)],
        pants: ['#2b2f3a', '#3f5f8a', '#5a4a3a', '#1d1d24'][Math.floor(r() * 4)], height: 1.6 + r() * 0.2 });
      arr.push({ id, x: (i % 7 - 3) * 1.3 + (r() - 0.5) * 0.5, z: -2.5 - Math.floor(i / 7) * 1.6 - r() * 0.4, action: 'idle', face: 'neutral' });
    }
    return { arr, ms };
  }, [shot.crowd, plan.seed, plan.extras]);
  const lead = actors[0]?.action;
  const crowdAction: Action = lead === 'march' || lead === 'walk' ? lead : lead === 'cheer' || lead === 'panic' || lead === 'shiver' ? lead : 'idle';
  const crowdNow: ActorNow[] = crowd.arr.map((a, i) => {
    const sp = SPEED[crowdAction] ?? 0; const dx = sp * (f - shot.from) / plan.fps;
    const base = actors[0]?.pos ?? V();
    const fw = actors[0]?.facingWorld ?? 1; void dx;
    const pos = sp ? V(base.x - fw * (1.4 + Math.floor(i / 2) * 1.1), 0, base.z + ((i % 2) - 0.5) * 1.3) : V(base.x + a.x, 0, base.z + a.z);
    placeOnGround(plan, pos);
    return { a, m: crowd.ms[i], pos, facingWorld: fw, t: f / plan.fps + i * 0.37, face: lead === 'panic' ? 'scared' : lead === 'cheer' ? 'happy' : 'neutral', action: crowdAction } as ActorNow;
  });

  const fxNow = (shot.fx ?? []).filter((x) => x.kind !== 'shake' && x.kind !== 'flash').map((x, i) => {
    let p = V(prop.x, prop.h * 1.6, prop.z), size = Math.max(1.2, prop.w * 0.25);
    const tg = x.target ?? '';
    if (tg.startsWith('cast:')) { const a = actors.find((q) => q.a.id === tg.slice(5)); if (a) { p = a.pos.clone().add(V(0.35, 2.15 * ((a.m.height ?? 1.7) / 1.7), 0)); size = 0.75; } }
    if (x.kind === 'dust' || x.kind === 'splash') { p.y = 0.6; size *= 1.6; }
    return <FxSprite key={i} kind={x.kind} pos={p} age={(f - x.at) / plan.fps} size={size} />;
  });
  const autoDust = (ps2.state === 'collapse' || ps2.state === 'explode') && ps2.t < 1.4 ? [0, 1, 2].map((i) => (
    <FxSprite key={'d' + i} kind={ps2.state === 'explode' ? 'bang' : 'dust'} pos={V(prop.x + (i - 1) * prop.w * 0.35, 0.8, prop.z + 1.5)} age={ps2.t - i * 0.12} size={Math.min(3, prop.w * 0.2)} />)) : null;
  const launchSmoke = ps2.state === 'launch' ? [0, 1, 2, 3].map((i) => <FxSprite key={'s' + i} kind="smoke" pos={V(prop.x + (i - 1.5) * 1.2, 0.8, prop.z + 1)} age={((ps2.t + i * 0.3) % 1.2)} size={2.6} />) : null;

  return (
    <>
      <mesh material={sky}><sphereGeometry args={[600, 32, 16]} /></mesh>
      {bd ? <Backdrop file={bd.file} at={c.pos} /> : null}
      {world.stars || light === 'night' ? <Stars seed={plan.seed} /> : null}
      <hemisphereLight args={[L.amb, L.hemiG, L.ambI]} />
      <directionalLight position={sunPos} target-position={[c.look.x, 0, c.look.z]} color={L.sun} intensity={L.sunI} castShadow
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={120} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, water ? 0.03 : 0, water ? 151 + 1 : 0]}>
        <planeGeometry args={[600, water ? 300 : 600]} />
        <meshToonMaterial color={world.ground} map={groundTex(90)} />
      </mesh>
      {water ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -149]}><planeGeometry args={[600, 300]} /><meshToonMaterial color={water} /></mesh> : null}
      {water ? [0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[((i * 37 + f * 0.04) % 60) - 30, 0.02, -6 - i * 7]}><planeGeometry args={[3 + i, 0.18]} /><meshBasicMaterial color="#d6efff" /></mesh>) : null}
      {pk === 'bridge' ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[prop.x, 0.04, prop.z]}><planeGeometry args={[12 * ps, 400]} /><meshToonMaterial color="#3f86b8" /></mesh> : null}
      {world.parts.map((p, i) => <PartMesh key={i} part={p} ink={ink} resY={plan.height} />)}
      <group position={gPos} rotation={gRot} scale={gScale}>
        {propDef.parts.map((p, i) => <PartMesh key={i} part={glow ? { ...p, e: Math.max(p.e ?? 0, glow) } : p} xf={partXf(ps2.state, ps2.t, p, i, plan.seed, center)} ink={ink} resY={plan.height} />)}
      </group>
      {crowdNow.map((an) => <ActorCard key={an.a.id} an={an} f={f} cam={c} tint={tint} small ink={ink} resY={plan.height} />)}
      {plan.armies?.map((a, i) => <Army key={'army' + i} spec={a} f={f} fps={plan.fps} seed={plan.seed + i} />)}
      {actors.map((an) => <ActorCard key={an.a.id} an={an} f={f} cam={c} tint={tint} ink={ink} resY={plan.height} />)}
      {fxNow}{autoDust}{launchSmoke}
    </>
  );
};

const Stars: React.FC<{ seed: number }> = ({ seed }) => {
  const geom = useMemo(() => { const r = rng(seed + 5); const a: number[] = []; for (let i = 0; i < 700; i++) { const th = r() * Math.PI * 2, ph = r() * 1.2 + 0.15; a.push(Math.cos(th) * Math.cos(ph) * 500, Math.sin(ph) * 500, Math.sin(th) * Math.cos(ph) * 500); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); return g; }, [seed]);
  return <points geometry={geom}><pointsMaterial color="#ffffff" size={2.2} sizeAttenuation={false} fog={false} /></points>;
};

// "In this town.." hook title (thumbnail style): white "In this", red "town..", pops in and fades out.
const TownTitle: React.FC<{ f: number; height: number }> = ({ f, height }) => {
  const k = Math.min(1, f / 6), sc = f < 6 ? 0.6 + 0.5 * k : f < 10 ? 1.1 - 0.1 * ((f - 6) / 4) : 1;
  const op = f > 44 ? (54 - f) / 10 : 1, px = height * 0.085;
  const st: React.CSSProperties = { fontFamily: 'Montserrat, "Arial Black", "DejaVu Sans", sans-serif', fontWeight: 900, fontSize: px, lineHeight: 1.05,
    WebkitTextStroke: `${px * 0.07}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${px * 0.06}px 0 #000` };
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'flex-start', padding: `${height * 0.08}px ${height * 0.035}px`, opacity: op }}>
      <div style={{ transform: `scale(${sc})`, transformOrigin: 'left top' }}>
        <div style={{ ...st, color: '#fff' }}>In this</div>
        <div style={{ ...st, color: '#e8231f' }}>town..</div>
      </div>
    </AbsoluteFill>
  );
};

export const Short: React.FC<{ plan: Plan }> = ({ plan }) => {
  const f = useCurrentFrame(); const { width, height } = useVideoConfig();
  const idx = shotAt(plan, f); const shot = plan.shots[idx];
  let flash = 0;
  for (const fx of shot.fx ?? []) if (fx.kind === 'flash' && f >= fx.at && f < fx.at + 10) flash = Math.max(flash, 1 - (f - fx.at) / 10);
  // cut flash on scene change after hook
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <AbsoluteFill style={{ filter: 'saturate(1.2) contrast(1.07) brightness(1.03)' }}>
        <ThreeCanvas width={width} height={height} shadows dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true }}
          onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.type = THREE.PCFSoftShadowMap; }}>
          <Scene plan={plan} f={f} />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 62%, rgba(20,10,30,0.28) 100%)' }} />
      {plan.captions?.length ? <Captions caps={plan.captions} height={height} /> : null}
      {(plan as any).town && f < 54 ? <TownTitle f={f} height={height} /> : null}
      {flash > 0 ? <AbsoluteFill style={{ backgroundColor: '#fff', opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};
