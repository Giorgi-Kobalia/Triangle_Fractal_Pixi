# Triangle Fractal (Pixi.js)

An interactive visualization of the **Sierpiński triangle**, generated with the [chaos game](https://en.wikipedia.org/wiki/Chaos_game) algorithm and rendered with [Pixi.js](https://pixijs.com/).

🔗 Live demo: https://giorgi-kobalia.github.io/Triangle_Fractal_Pixi/

## How it works

The chaos game generates the fractal point by point:

1. Start at one vertex of the triangle.
2. On every animation frame, pick one of the triangle's three vertices at random.
3. Move to the midpoint between the current point and the chosen vertex, and plot a dot there.
4. Repeat — after enough iterations, the dots trace out the Sierpiński triangle.

Press **START** to begin plotting dots; the counter below shows progress out of the configured maximum. Press **RESET** at any time to clear the canvas and start over.

## Tech stack

- [Pixi.js](https://pixijs.com/) 8 — WebGL/WebGPU 2D rendering
- [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vitejs.dev/) — dev server and build tooling

## Project structure

```
src/
├── classes/
│   └── layout.class.ts      # Scene setup, UI (button/counter), and the chaos-game tick loop
├── functions/
│   └── midpoint.function.ts # Midpoint calculation between two points
├── types/
│   └── point.type.ts        # Point interface
├── config.ts                 # Triangle vertices, dot/UI settings, scaling limits
├── main.ts                    # Pixi app bootstrap and responsive scaling
└── style.css
```

The fractal's appearance and behavior can be tuned in [src/config.ts](src/config.ts):

| Constant | Description |
| --- | --- |
| `DESIGN_SIZE` | Base width/height of the design canvas (px) |
| `TRIANGLE_VERTICES` | Coordinates of the triangle's three corners |
| `BUTTON_POSITION` / `AMOUNT_POSITION` | Positions of the start/reset button and the dot counter |
| `MAX_DOTS` | Number of dots plotted before the animation stops |
| `DOT_RADIUS` / `DOT_COLOR` | Appearance of each plotted dot |
| `FIT_PADDING`, `MIN_SCALE`, `MAX_SCALE` | Control how the layout scales to fit the browser window |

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
