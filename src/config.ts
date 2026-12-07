import type { FractalPreset, Point, PresetId } from "./types";

export const DESIGN_SIZE = 800;
export const STAGE_CENTER: Point = { x: DESIGN_SIZE / 2, y: DESIGN_SIZE / 2 };
export const POLYGON_RADIUS = 370;

export const VERTEX_PADDING = 32;
export const VERTEX_VISUAL_RADIUS = 7;
export const VERTEX_HIT_RADIUS = 24;

export const DOT_RADIUS = 1.15;
export const DOT_ALPHA = 0.92;

export const MAX_DOTS = 30_000;

export const DEFAULT_DOTS_PER_FRAME = 150;
export const MIN_DOTS_PER_FRAME = 1;
export const MAX_DOTS_PER_FRAME = 600;
export const TRACE_SPEED_THRESHOLD = 15;

export const FIT_PADDING = 0.96;
export const MIN_SCALE = 0.3;
export const MAX_SCALE = 2.5;

export const DEFAULT_PRESET_ID: PresetId = "triangle";

export const VERTEX_COLORS: readonly number[] = [
  0x38bdf8,
  0xf472b6,
  0xfbbf24,
  0xa78bfa,
  0x34d399,
  0xfb7185,
];

export const PRESETS: Record<PresetId, FractalPreset> = {
  triangle: {
    id: "triangle",
    label: "Triangle",
    sides: 3,
    ratio: 0.5,
    rule: "any",
    rotationDeg: -90,
    description: "Classic Sierpiński triangle (jump 1/2 toward any vertex)",
  },
  square: {
    id: "square",
    label: "Square",
    sides: 4,
    ratio: 0.5,
    rule: "no-repeat",
    rotationDeg: -45,
    description: "Restricted square (cannot pick the same vertex twice in a row)",
  },
  pentagon: {
    id: "pentagon",
    label: "Pentagon",
    sides: 5,
    ratio: 0.5,
    rule: "no-repeat",
    rotationDeg: -90,
    description: "5-fold pentagon fractal (no consecutive duplicate vertex)",
  },
  hexagon: {
    id: "hexagon",
    label: "Hexagon",
    sides: 6,
    ratio: 2 / 3,
    rule: "any",
    rotationDeg: -90,
    description: "Sierpiński hexagon flake (jump 2/3 toward any vertex)",
  },
};

export const PRESET_LIST: readonly FractalPreset[] = [
  PRESETS.triangle,
  PRESETS.square,
  PRESETS.pentagon,
  PRESETS.hexagon,
];
