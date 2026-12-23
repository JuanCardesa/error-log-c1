# Launch video

A 26-second 3D motion piece for Error Log C1, made with [Remotion](https://www.remotion.dev/)
(free for individuals; see its licence for companies) and three.js. It is separate from the
app and has its own dependencies.

```sh
npm install
npm run music       # needs Python 3 with numpy; writes public/music.wav
npm run studio      # preview; set shutter to 1 in the props panel to go faster
npm run plate       # the 3D layer with motion blur, once for both languages (slow)
npm run render:en   # out/launch-en.mp4
npm run render:es   # out/launch-es.mp4
```

Changing words only needs the last step. Changing anything in `world.js` or `Stage.jsx`
needs `plate` again.

- `src/copy.js`: all on-screen text, in English and Spanish.
- `src/world.js`: the 3D scene and camera, as pure functions of the frame.
- `src/Stage.jsx`: motion blur and bloom.
- `src/Overlay.jsx`: headlines, labels and the logo.
- `music.py`: original soundtrack, synced to the same frames (60 fps; one beat is 30).
  Replace `public/music.wav` to use another track.

Set `REMOTION_BROWSER` to use an installed Chrome instead of downloading one.

The finished videos live in `docs/media/`: `launch-en.mp4`, `launch-es.mp4` and a poster for
each. They are kept under 10 MB, GitHub's limit for a video in a README. After a new render:

```sh
ffmpeg -y -i out/launch-en.mp4 -c:v libx264 -preset slow -crf 26.5 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart ../docs/media/launch-en.mp4
```

`docs/media/launch.webp` is the silent animated preview in the main README: the English
video at 15 fps and 880 px wide, saved with Pillow at quality 62.
