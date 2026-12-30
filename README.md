# Wall mapper

Projection mapping in the browser. Point a projector at a wall, line up shapes with the door, the window or the clock, and light effects play on them and around them. It is for people who have a normal home projector and no mapping software.

**[Try it in your browser](https://2xdeveloper.github.io/wall-mapper/)**: click "Around my door" and pick an effect. No projector is needed to look around. Only the phone remote and the video links need the server from "Run it".

![The editor: a door, a window, a clock and a speaker are mapped, and fire burns around them](docs/editor.jpg)

The room in these pictures is a computer drawing, not a real photo.

## What it does

- Maps a picture onto real things with 5 tools: 4 corners, bent sides, a grid of points, a free outline, and moving the picture inside its shape.
- Has 80 effects that run live on the graphics card. In 9 of them the shapes on the wall are solid: snow piles up on the door, sparks bounce off it and fire burns around it.
- Lines up shapes from a photo. The projector shows white, you take a photo of the wall, and the page finds the lit area by itself. Tap a thing in the photo and it gets its outline.
- Turns a phone into the remote control. Scan the QR code and drag corners while you stand at the wall.
- Plays your own videos, photos and a live camera, with 16 filters, 11 kinds of edge light and words in 6 fonts.
- Reacts to music from a song, a video or the microphone.
- Has scenes with fades, auto-play, 19 ready-made shows, undo, and recording to a video file.

| Photo step: the corners are found by the page | The same wall on a phone |
| --- | --- |
| ![Photo step with four corners found](docs/photo.jpg) | ![The phone page](docs/phone.jpg) |

## How it works

- [`src/engine`](src/engine) draws the effects with WebGL2. Every effect is drawn into its own texture first.
- [`src/app`](src/app) is the editor. It opens the projector picture as a second window and wraps the textures onto the shapes there.
- [`server.py`](server.py) is a small web server that uses only the Python standard library. It gives the page to this computer and to the phone, and passes changes between them.
- [`build.py`](build.py) joins the scripts, the styles and the effect pictures into one HTML file.

Some parts that were interesting to build:

- **Mapping math.** Four corners become a homography. Bent sides are Bezier curves and the point grid is a Catmull-Rom surface, both on top of the same corners. See [`src/app/core.js`](src/app/core.js).
- **Simulations that know the wall.** Fire and smoke are a fluid simulation on the graphics card, candy is ball physics with a collision grid, and snow is a height map. Shapes that are marked as solid block all of them. See [`src/engine/simulations.js`](src/engine/simulations.js).
- **Finding things in a photo.** The page looks for the biggest bright area, reduces its outline to 4 sides and fits a line to each side. For a tapped thing it grows an area from that spot and keeps the size that stays the same for the longest time. See [`src/app/photo.js`](src/app/photo.js).
- **Phone and computer in sync.** Every part of the wall has its own change number, so a device asks only for what is new. The phone needs a private code that is part of its link. See [`src/app/sync.js`](src/app/sync.js) and [`server.py`](server.py).

![30 of the 80 effects](docs/effects.jpg)

## Run it

You need Python 3.10 or newer and Google Chrome.

```
python build.py
python server.py
```

Open the address that it prints (http://127.0.0.1:8766/). On a Mac or Linux the command may be `python3`. Press **Open projector**, drag the new window onto the projector and press **Fill the screen**.

- Phone: put it on the same wifi, press the three dots, then **Control it from my phone**. Your firewall may ask if Python may use the network.
- Video links are optional: `pip install -r requirements.txt`. Only use videos that you are allowed to use.
- Tests (needs Node.js): `npm install`, then `npm test`. They open the page in a hidden Chrome and use real mouse moves. The videos, the song and the room photos in [`tests/files`](tests/files) were made by a computer for the tests.
- Effect sheet with drawing times: `npm run effects -- lava,fire`.

## Built with

JavaScript, WebGL2 and GLSL, Web Audio, IndexedDB, Python, Puppeteer for the tests. Shader sources are named in [`CREDITS.md`](CREDITS.md).

## Status

Working prototype, December 2026. Tested with Chrome.
