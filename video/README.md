# Launch video

A 26-second motion piece for Error Log C1, made with [Remotion](https://www.remotion.dev/)
(free for individuals; see its licence for companies). It is separate from the app and has
its own dependencies.

```sh
npm install
npm run music       # needs Python 3 with numpy; writes public/music.wav
npm run studio      # preview and scrub
npm run render:en   # out/launch-en.mp4
npm run render:es   # out/launch-es.mp4
```

- `src/copy.js`: all on-screen text, in English and Spanish.
- `src/scenes/`: Hook, Marks, Review and Resolve, in order. Timings are frames at 60 fps;
  one beat is 30 frames.
- `music.py`: original soundtrack, synced to those frames. Replace `public/music.wav` to use another track.

Set `REMOTION_BROWSER` to use an installed Chrome instead of downloading one.
