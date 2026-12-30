# Credits

Some shader functions in `src/engine` follow published work by other people:

| What | Where | Source | License |
| --- | --- | --- | --- |
| Wave function of the ocean (`wv`) | `fx-nature.js` | "Very fast procedural ocean" by afl_ext | MIT |
| Distance to the borders of Voronoi cells (lava, ice, stained glass) | `fx-nature.js`, `fx-party.js` | Articles by Inigo Quilez, iquilezles.org | MIT |
| Ray and box test (`bxh`) | `fx-party.js` | Articles by Inigo Quilez, iquilezles.org | MIT |
| Smooth minimum (`sm`), 3D noise from a 2D texture (`tn`) | `engine.js` | Articles by Inigo Quilez, iquilezles.org | MIT |
| Random numbers on the graphics card (`pcg`) | `engine.js` | "Hash Functions for GPU Rendering", Mark Jarzynski and Marc Olano, 2020 | Paper |
| Tone curve (`tone`) | `engine.js` | "ACES Filmic Tone Mapping Curve", Krzysztof Narkowicz, 2016 | Blog article |

The page loads the font Space Grotesk (SIL Open Font License) from Google Fonts.

Programs that are not part of this repository: yt-dlp and imageio-ffmpeg (optional, for video links) and Puppeteer (for the tests).

The pictures, videos and the song in `tests/files` were made by a computer for the tests. The pictures in `thumbs` are drawn by the effects in this repository.

## MIT License text for the parts marked MIT

Copyright (c) afl_ext, Copyright (c) Inigo Quilez

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
