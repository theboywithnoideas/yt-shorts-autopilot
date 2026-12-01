export type Light = 'day' | 'golden' | 'night';
export type Setting = 'town' | 'countryside' | 'coast' | 'desert' | 'snow' | 'lab' | 'space' | 'castle';
export type Action = 'idle' | 'walk' | 'run' | 'jump' | 'cheer' | 'point' | 'fall' | 'shiver' | 'panic' | 'think' | 'march';
export type Face = 'neutral' | 'happy' | 'shocked' | 'sad' | 'angry' | 'smug' | 'scared' | 'confused' | 'determined' | 'laughing';
export type Hat = 'none' | 'top' | 'cap' | 'helmet' | 'crown' | 'bowler' | 'cowboy' | 'beanie' | 'chef' | 'military' | 'hood' | 'bun' | 'galea' | 'galea_centurion' | 'combat';
export type PropKind =
  | 'bridge' | 'tower' | 'ship' | 'balloon' | 'rocket' | 'car' | 'cannon' | 'statue' | 'windmill'
  | 'lighthouse' | 'pyramid' | 'crates' | 'giant_tree' | 'machine' | 'clock_tower' | 'boat' | 'wall' | 'telescope' | 'none';
export type PropState = 'intact' | 'wobble' | 'collapse' | 'explode' | 'launch' | 'sink' | 'spin' | 'grow' | 'glow';
export type CamType = 'wide' | 'medium' | 'close' | 'aerial' | 'low' | 'ots' | 'insert' | 'top';
export type FxKind = 'shake' | 'flash' | 'bang' | 'question' | 'exclaim' | 'stars' | 'dust' | 'sweat' | 'hearts' | 'zzz' | 'smoke' | 'splash' | 'lines';

export interface CastMember {
  id: string;
  skin: string; shirt: string; pants: string; hair: string;
  hat: Hat; hatColor?: string; height?: number; // meters, default 1.7
  beard?: boolean; glasses?: boolean; dress?: boolean;
  style?: 'bean' | 'blocky'; shirt2?: string;
  outfit?: 'plain' | 'stripes' | 'trim' | 'jacket' | 'twotone' | 'plaid' | 'floral' | 'robe' | 'hoodie' | 'overalls' | 'roman' | 'marpat';
  gear?: 'none' | 'scutum' | 'rifle' | 'gladius' | 'pilum'; vest?: boolean;
  sleeves?: 'long' | 'short'; shoes?: string; acc?: 'none' | 'shades' | 'crown' | 'bag' | 'headphones'; accColor?: string; name?: string; hairStyle?: 'messy' | 'swoop' | 'long' | 'slick' | 'spiky' | 'curly' | 'bald';
}
export interface ActorInShot {
  id: string; x: number; z: number; action: Action; face: Face;
  facing?: -1 | 1; toX?: number; toZ?: number; faceAt?: number; face2?: Face;
}
export interface FxEvent { kind: FxKind; at: number; target?: string; }
export interface Shot {
  from: number; to: number;
  setting?: Setting; light?: Light;
  camera: { type: CamType; target: string; side?: number; push?: number; roll?: number; glide?: boolean };
  actors: ActorInShot[];
  crowd?: number;
  prop?: { state: PropState; at: number };
  fx?: FxEvent[];
}
export interface Caption { t: string; from: number; to: number; hot?: boolean }
export interface Plan {
  extras?: CastMember[];
  armies?: import('./three/Army').ArmySpec[]; town?: boolean;
  captions?: Caption[];
  backdrops?: Record<string, { file: string; fog: string; sky?: string }>;  // painted AI horizons by '<setting>_<light>' (public/ path) + matching fog colour
  talk?: [string, number, number][]; amp?: number[];  // lip-sync: [speaker id, from frame, to frame], voice loudness per frame
  seed: number; fps: number; durationInFrames: number; width: number; height: number;
  setting: Setting; light: Light;
  cast: CastMember[];
  prop: { kind: PropKind; color: string; color2?: string; scale?: number; x?: number; z?: number; rot?: number };
  shots: Shot[];
}
