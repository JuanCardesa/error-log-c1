import { Config } from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
// Software WebGL: slower, but it needs no GPU and looks the same everywhere.
Config.setChromiumOpenGlRenderer('swangle');
// Set REMOTION_BROWSER to use an installed Chrome instead of the one Remotion downloads.
if (process.env.REMOTION_BROWSER) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER);
  Config.setChromeMode('chrome-for-testing');
}
