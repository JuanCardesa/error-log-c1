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

## Publishing

The main README shows GitHub's own player, which only works with a `user-attachments` link on
a line of its own. Uploads are limited to 10 MB on free plans, so encode a copy in two passes:

```sh
ffmpeg -y -i out/launch-en.mp4 -c:v libx264 -preset slower -b:v 2780k -aq-mode 3 -aq-strength 0.9 \
  -pix_fmt yuv420p -pass 1 -an -f null -
ffmpeg -y -i out/launch-en.mp4 -c:v libx264 -preset slower -b:v 2780k -aq-mode 3 -aq-strength 0.9 \
  -pix_fmt yuv420p -pass 2 -c:a aac -b:a 128k -movflags +faststart out/launch-en-github.mp4
```

Drag the file into a GitHub comment box and copy the link it creates into the README.
`docs/media/` keeps a lighter copy of both videos and their posters.
