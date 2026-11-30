import React from 'react';
import { Composition } from 'remotion';
import { Short } from './Short';
import sample from './sample-plan.json';
import type { Plan } from './types';

export const Root: React.FC = () => (
  <Composition
    id="Short"
    component={Short as any}
    defaultProps={{ plan: sample as unknown as Plan }}
    fps={30}
    width={1080}
    height={1920}
    durationInFrames={300}
    calculateMetadata={({ props }) => {
      const p = (props as any).plan as Plan;
      return { durationInFrames: p.durationInFrames, fps: p.fps, width: p.width, height: p.height };
    }}
  />
);
