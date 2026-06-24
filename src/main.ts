import { Application } from "pixi.js";
import { Layout } from "./classes";
import { DESIGN_SIZE, FIT_PADDING, MIN_SCALE, MAX_SCALE } from "./config";

const gameScene = document.getElementById("app");

const app = new Application();
const layout = new Layout();

function fitLayoutToScreen() {
  const rawScale =
    Math.min(window.innerWidth / DESIGN_SIZE, window.innerHeight / DESIGN_SIZE) *
    FIT_PADDING;
  const scale = Math.min(Math.max(rawScale, MIN_SCALE), MAX_SCALE);

  layout.container.pivot.set(DESIGN_SIZE / 2, DESIGN_SIZE / 2);
  layout.container.scale.set(scale);
  layout.container.position.set(window.innerWidth / 2, window.innerHeight / 2);
}

async function init() {
  await app.init({
    resizeTo: window,
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.max(window.devicePixelRatio, 1),
    autoDensity: true,
  });

  gameScene?.appendChild(app.canvas);

  if (import.meta.env.DEV) {
    (globalThis as typeof globalThis & { __PIXI_APP__?: Application }).__PIXI_APP__ = app;
  }

  layout.init(app.ticker);
  app.stage.addChild(layout.container);

  fitLayoutToScreen();
  window.addEventListener("resize", fitLayoutToScreen);
}

init();
