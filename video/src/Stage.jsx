import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from 'remotion';
import { fontsReady } from './fonts';
import { createWorld } from './world';

/**
 * Draws the 3D world and adds a soft bloom on top. `shutter` is the number of sub-frames
 * averaged into each frame: 3 gives motion blur, 1 is a fast preview.
 */
export function Stage({ shutter }) {
  const f = useCurrentFrame();
  const view = useRef(null);
  const bloom = useRef(null);
  const [stage, setStage] = useState(null);
  const [handle] = useState(() => delayRender('3D world'));

  useEffect(() => {
    fontsReady.then(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      setStage({ canvas, world: createWorld(canvas) });
    });
  }, []);

  useLayoutEffect(() => {
    if (!stage) return;
    const g = view.current.getContext('2d');
    g.globalCompositeOperation = 'copy';
    for (let i = 0; i < shutter; i++) {
      stage.world.draw(f + (i / shutter) * 0.6);
      g.globalAlpha = 1 / shutter;
      g.drawImage(stage.canvas, 0, 0);
      g.globalCompositeOperation = 'lighter';
    }
    const b = bloom.current.getContext('2d');
    b.globalCompositeOperation = 'copy';
    b.filter = 'brightness(0.85) contrast(1.5) blur(18px)';
    b.drawImage(view.current, 0, 0, 960, 540);
    continueRender(handle);
  }, [f, stage, handle, shutter]);

  return (
    <AbsoluteFill>
      <canvas ref={view} width={1920} height={1080} style={{ position: 'absolute' }} />
      <canvas ref={bloom} width={960} height={540} style={{ position: 'absolute', width: 1920, height: 1080, mixBlendMode: 'screen', opacity: 0.7 }} />
    </AbsoluteFill>
  );
}
