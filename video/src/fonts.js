import { continueRender, delayRender } from 'remotion';
import serif400 from '../../src/app/fonts/source-serif-4-latin-400-normal.woff2';
import serif600 from '../../src/app/fonts/source-serif-4-latin-600-normal.woff2';
import sans500 from '../../src/app/fonts/ibm-plex-sans-latin-500-normal.woff2';
import sans600 from '../../src/app/fonts/ibm-plex-sans-latin-600-normal.woff2';
import mono500 from '../../src/app/fonts/ibm-plex-mono-latin-500-normal.woff2';

const faces = [
  ['Launch Serif', serif400, '400'],
  ['Launch Serif', serif600, '600'],
  ['Launch Sans', sans500, '500'],
  ['Launch Sans', sans600, '600'],
  ['Launch Mono', mono500, '500'],
];

const handle = delayRender('fonts');
export const fontsReady = Promise.all(
  faces.map(async ([family, url, weight]) => {
    document.fonts.add(await new FontFace(family, `url(${url})`, { weight }).load());
  }),
);
fontsReady.then(() => continueRender(handle));
