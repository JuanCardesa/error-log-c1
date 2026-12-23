import './fonts';
import { Composition, registerRoot } from 'remotion';
import { Launch } from './Launch';

const base = { component: Launch, width: 1920, height: 1080, fps: 60, durationInFrames: 1560 };

function Root() {
  return (
    <>
      <Composition id="LaunchEN" {...base} defaultProps={{ lang: 'en' }} />
      <Composition id="LaunchES" {...base} defaultProps={{ lang: 'es' }} />
    </>
  );
}

registerRoot(Root);
