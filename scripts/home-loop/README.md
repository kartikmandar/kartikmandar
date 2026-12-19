# Home and story sky

From the repository root on a Metal Mac with Swift, the project dependencies and an H.264-enabled FFmpeg, run

```sh
bash scripts/home-loop/render.sh
```

An optional output directory lets you inspect a new render before updating the site. The script uses the Animation Studio FFmpeg if `anim` is installed. Site builds only need the finished media.

| Asset | Frame | Use |
| --- | --- | --- |
| `blackhole-loop.mp4` | 1920 × 1080 | Landscape |
| `blackhole-loop-portrait.mp4` | 864 × 1536 | Portrait |
| `blackhole-poster*.avif` | Same as corresponding video | First paint, reduced motion, data saver and playback failure |
| `star-sky*.webp` | 3584 × 1792 or 1792 × 896 | Distant background for the story |

Both loops contain 480 frames at 60 fps. Frame zero also supplies each poster. The camera centres in `trace` match the object positions in `HeroLoop.tsx`. Change them together. The old capture, blend and encoding utilities belong to the previous WebGL loop.

## What the image represents

The lens model uses a distant observer and a non-spinning black hole. In units of GM/c², each ray follows the Schwarzschild null orbit equation `u'' = 3u² − u`, where `u = 1/r`. The renderer records the first two disk-plane crossings and the direction toward the procedural sky. This lookup is independent of time. Four subpixel rays contribute to each pixel.

Emission comes from a thin disk between 6 and 50 GM/c². Its angular speed varies as r⁻³ᐟ² and the temperature proxy as r⁻³ᐟ⁴. Two overlapping noise fields hide the reset of each rotating pattern. An approximate frequency shift brightens the approaching side. The unresolved ring, scattering, colours, turbulence and eight-second timescale are artistic choices. The render illustrates lensing and orbital motion. It does not reconstruct a particular observation of Cygnus X-1.

## Story stills

After changing the WebGL scenes, build and serve the site locally. Capture with hardware-accelerated Chrome and review the PNGs before encoding.

```sh
node scripts/capture-posters.mjs /path/to/frames --origin=http://localhost:3000
node scripts/encode-posters.mjs /path/to/frames
```

The encoder also derives the loader from the night sky and the share image from the Cygnus X-1 chapter. Pass specific scene IDs after the origin to capture only the affected scenes.
