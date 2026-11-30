import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Montserrat';
import type { Caption } from './types';

const { fontFamily } = loadFont('normal', { weights: ['900'], subsets: ['latin'] });

// Bold word-group captions, centre-low, pop in on each group.
export const Captions: React.FC<{ caps: Caption[]; height: number }> = ({ caps, height }) => {
  const f = useCurrentFrame();
  const c = caps.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const age = f - c.from;
  const pop = age < 4 ? 0.82 + (age / 4) * 0.23 : age < 7 ? 1.05 - ((age - 4) / 3) * 0.05 : 1;
  const px = height * 0.043;
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center', paddingTop: height * 0.6 }}>
      <div style={{
        fontFamily, fontWeight: 900, fontSize: px, color: c.hot ? '#ffe14d' : '#ffffff', textAlign: 'center',
        maxWidth: '82%', lineHeight: 1.1, transform: `scale(${pop})`,
        WebkitTextStroke: `${px * 0.16}px #000`, paintOrder: 'stroke fill',
        textShadow: `0 ${px * 0.08}px ${px * 0.12}px rgba(0,0,0,0.55)`,
      }}>{c.t}</div>
    </AbsoluteFill>
  );
};
