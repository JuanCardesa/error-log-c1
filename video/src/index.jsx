import { Composition, registerRoot } from 'remotion';
import { Launch, Plate } from './Launch';

const base = { component: Launch, width: 1920, height: 1080, fps: 60, durationInFrames: 1560 };

function Root() {
  return (
    <>
      <Composition id="Plate" {...base} component={Plate} defaultProps={{ shutter: 3 }} />
      <Composition id="LaunchEN" {...base} defaultProps={{ lang: 'en', shutter: 3, plate: false }} />
      <Composition id="LaunchES" {...base} defaultProps={{ lang: 'es', shutter: 3, plate: false }} />
    </>
  );
}

registerRoot(Root);
