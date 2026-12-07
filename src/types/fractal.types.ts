import type { Point } from "./point.type";

export type SimulationStatus = "idle" | "running" | "paused" | "completed";

export type VertexRule = "any" | "no-repeat";

export type PresetId = "triangle" | "square" | "pentagon" | "hexagon";

export interface FractalPreset {
  id: PresetId;
  label: string;
  sides: number;
  ratio: number;
  rule: VertexRule;
  rotationDeg: number;
  description: string;
}

export interface PlotDot {
  x: number;
  y: number;
  color: number;
}

export interface StepTrace {
  from: Point;
  to: Point;
  targetVertexIndex: number;
  targetVertex: Point;
  color: number;
}

export interface EngineSnapshot {
  status: SimulationStatus;
  dotCount: number;
  maxDots: number;
  dotsPerFrame: number;
  presetId: PresetId;
  verticesModified: boolean;
}
