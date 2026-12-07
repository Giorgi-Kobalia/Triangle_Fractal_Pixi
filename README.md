# Triangle Fractal (Pixi.js)

An interactive **Chaos Game** fractal explorer built with **Pixi.js 8**, **TypeScript**, and **Vite** — featuring the classic **Sierpiński triangle** along with multi-vertex polygon fractals, real-time vertex dragging, slow-motion jump tracing, color blending, and PNG export.

🔗 Live demo: https://giorgi-kobalia.github.io/Triangle_Fractal_Pixi/

## How it works

The chaos game generates self-similar fractals iteratively:

1. Start from an initial point and pick one of the polygon's vertices at random (subject to the preset's selection rule).
2. Move a fixed fraction (`ratio`) of the distance from the current point toward the chosen vertex, blend the point's color toward the vertex color, and plot a dot.
3. Repeat — thousands of random jumps converge onto a crisp fractal attractor.

## Features

- **O(1) GPU-accelerated incremental rendering**: Uses a high-DPI Pixi.js 8 `RenderTexture` with chunked batch rendering, effortlessly plotting 100,000+ dots at 60 FPS.
- **Interactive draggable vertices**: Grab and drag any vertex directly on the canvas to deform the attractor in real time.
- **Chaos Game presets**:
  - **Triangle** — Classic Sierpiński triangle (`ratio = 1/2`, any vertex)
  - **Square** — Restricted chaos square (`ratio = 1/2`, no consecutive duplicate vertex)
  - **Pentagon** — 5-fold pentagon fractal (`ratio = 1/2`, no consecutive duplicate vertex)
  - **Hexagon** — Sierpiński hexagon flake (`ratio = 2/3`, any vertex)
- **Logarithmic speed control & trace mode**: Adjust speed smoothly from `1` to `600` dots/frame (default `150/f`). At slow speeds (`≤ 15` dots/frame), an animated trace line highlights each jump from the previous point toward the chosen vertex.
- **Playback, Instant Fill & PNG Export**: Full Start / Pause / Resume / Replay / Reset lifecycle (30,000 dots), one-click Instant Fill (`⚡`), and PNG export.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause / Resume / Replay |
| `R` | Reset canvas |
| `F` | Instant fill |

## Project structure

```
src/
├── classes/
│   ├── chaos-engine.class.ts   # Pure Chaos Game state machine & generator
│   └── fractal-scene.class.ts  # Pixi.js 8 RenderTexture renderer & draggable vertices
├── functions/
│   └── geometry.ts             # Point/color interpolation & regular polygon builder
├── types/
│   ├── point.type.ts           # Point interface
│   └── fractal.types.ts        # Presets, palettes, trace, and engine snapshot types
├── ui/
│   └── controls.ts             # Glassmorphic HUD & keyboard shortcuts
├── config.ts                   # Presets, palettes, speed/dot limits, canvas sizing
├── main.ts                     # Pixi app bootstrap & wiring
└── style.css
```

## Getting started

Requires [Node.js](https://nodejs.org/).

```bash
# install dependencies
npm install

# start the dev server
npm run dev

# type-check and build for production
npm run build

# preview the production build locally
npm run preview
```

## Deployment

Pushes to `main` automatically build the project and deploy `dist/` to GitHub Pages via [.github/workflows/static.yml](.github/workflows/static.yml).
