import { Point } from "./types";

export const DESIGN_SIZE = 800;

export const TRIANGLE_VERTICES: { A: Point; B: Point; C: Point } = {
  A: { x: 100, y: 630 },
  B: { x: 400, y: 30 },
  C: { x: 700, y: 630 },
};

export const BUTTON_POSITION: Point = { x: 400, y: 710 };
export const AMOUNT_POSITION: Point = { x: 400, y: 760 };

export const MAX_DOTS = 20000;
export const DOT_RADIUS = 1;
export const DOT_COLOR = "gold";

export const FIT_PADDING = 0.9;
export const MIN_SCALE = 0.4;
export const MAX_SCALE = 2.5;
