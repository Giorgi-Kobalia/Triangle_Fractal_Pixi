import {
  DEFAULT_DOTS_PER_FRAME,
  DEFAULT_PRESET_ID,
  DESIGN_SIZE,
  MAX_DOTS,
  MAX_DOTS_PER_FRAME,
  MIN_DOTS_PER_FRAME,
  POLYGON_RADIUS,
  PRESETS,
  STAGE_CENTER,
  VERTEX_COLORS,
  VERTEX_PADDING,
} from "../config";
import { clampPoint, createRegularPolygon, lerpColor, lerpPoint } from "../functions";
import type {
  EngineSnapshot,
  FractalPreset,
  PlotDot,
  Point,
  PresetId,
  SimulationStatus,
  StepTrace,
} from "../types";

const WARMUP_STEPS = 15;

export class ChaosEngine {
  private preset: FractalPreset = PRESETS[DEFAULT_PRESET_ID];

  private vertices: Point[] = [];
  private verticesModified = false;

  private status: SimulationStatus = "idle";
  private dotsPerFrame = DEFAULT_DOTS_PER_FRAME;
  private dotCount = 0;

  private currentPoint: Point = { ...STAGE_CENTER };
  private currentColor = VERTEX_COLORS[0];
  private lastVertexIndex = -1;
  private lastTrace: StepTrace | null = null;

  constructor() {
    this.buildDefaultVertices();
    this.resetSimulationState();
  }

  public getPreset(): FractalPreset {
    return this.preset;
  }

  public getVertices(): readonly Point[] {
    return this.vertices;
  }

  public getVertexColor(index: number): number {
    return VERTEX_COLORS[index % VERTEX_COLORS.length];
  }

  public getLastTrace(): StepTrace | null {
    return this.lastTrace;
  }

  public getSnapshot(): EngineSnapshot {
    return {
      status: this.status,
      dotCount: this.dotCount,
      maxDots: MAX_DOTS,
      dotsPerFrame: this.dotsPerFrame,
      presetId: this.preset.id,
      verticesModified: this.verticesModified,
    };
  }

  public start(): void {
    if (this.status === "completed") {
      this.resetSimulationState();
    }
    this.status = "running";
  }

  public pause(): void {
    if (this.status === "running") {
      this.status = "paused";
    }
  }

  public togglePlayPause(): { restarted: boolean } {
    if (this.status === "running") {
      this.status = "paused";
      return { restarted: false };
    }
    const restarted = this.status === "completed";
    if (restarted) {
      this.resetSimulationState();
    }
    this.status = "running";
    return { restarted };
  }

  public reset(): void {
    this.resetSimulationState();
  }

  public setPreset(presetId: PresetId): void {
    if (this.preset.id === presetId) return;
    this.preset = PRESETS[presetId];
    this.buildDefaultVertices();
    this.resetSimulationState();
  }

  public setDotsPerFrame(speed: number): void {
    this.dotsPerFrame = Math.min(
      Math.max(Math.round(speed), MIN_DOTS_PER_FRAME),
      MAX_DOTS_PER_FRAME
    );
  }

  public updateVertex(index: number, position: Point): void {
    if (index < 0 || index >= this.vertices.length) return;
    this.vertices[index] = clampPoint(
      position,
      VERTEX_PADDING,
      DESIGN_SIZE - VERTEX_PADDING
    );
    this.verticesModified = true;
    this.resetSimulationState();
  }

  public generateExact(count: number, nextStatus: SimulationStatus): PlotDot[] {
    this.resetSimulationState();
    const clamped = Math.min(Math.max(0, Math.round(count)), MAX_DOTS);
    const dots = clamped > 0 ? this.generateDots(clamped) : [];
    this.lastTrace = null;
    this.status =
      this.dotCount >= MAX_DOTS
        ? "completed"
        : this.dotCount === 0 && nextStatus === "paused"
          ? "idle"
          : nextStatus;
    return dots;
  }

  public resetVertices(): void {
    this.buildDefaultVertices();
    this.resetSimulationState();
  }

  public stepBatch(count = this.dotsPerFrame): PlotDot[] {
    if (this.status !== "running") {
      return [];
    }

    const remaining = Math.max(0, MAX_DOTS - this.dotCount);
    const toGenerate = Math.min(count, remaining);
    if (toGenerate <= 0) {
      this.status = "completed";
      return [];
    }

    const batch = this.generateDots(toGenerate);

    if (this.dotCount >= MAX_DOTS) {
      this.status = "completed";
    }

    return batch;
  }

  public generateInstant(): { restarted: boolean; dots: PlotDot[] } {
    const restarted = this.status === "completed";
    if (restarted) {
      this.resetSimulationState();
    }

    const count = Math.max(0, MAX_DOTS - this.dotCount);
    const dots = this.generateDots(count);
    this.lastTrace = null;
    this.status = "completed";

    return { restarted, dots };
  }

  private buildDefaultVertices(): void {
    this.vertices = createRegularPolygon(
      this.preset.sides,
      POLYGON_RADIUS,
      STAGE_CENTER,
      this.preset.rotationDeg
    );
    this.verticesModified = false;
  }

  private resetSimulationState(): void {
    this.status = "idle";
    this.dotCount = 0;
    this.lastVertexIndex = -1;
    this.lastTrace = null;
    this.currentPoint =
      this.vertices.length > 0 ? { ...this.vertices[0] } : { ...STAGE_CENTER };
    this.currentColor = this.getVertexColor(0);
    this.runWarmup(WARMUP_STEPS);
  }

  private runWarmup(steps: number): void {
    if (this.vertices.length === 0) return;
    const ratio = this.preset.ratio;

    for (let i = 0; i < steps; i++) {
      const targetIndex = this.pickVertexIndex();
      const target = this.vertices[targetIndex];
      this.currentPoint = lerpPoint(this.currentPoint, target, ratio);
      this.currentColor = lerpColor(
        this.currentColor,
        this.getVertexColor(targetIndex),
        0.55
      );
      this.lastVertexIndex = targetIndex;
    }
  }

  private pickVertexIndex(): number {
    const len = this.vertices.length;
    if (this.preset.rule === "no-repeat" && this.lastVertexIndex >= 0 && len > 1) {
      const offset = 1 + Math.floor(Math.random() * (len - 1));
      return (this.lastVertexIndex + offset) % len;
    }
    return Math.floor(Math.random() * len);
  }

  private generateDots(count: number): PlotDot[] {
    const batch: PlotDot[] = new Array(count);
    const ratio = this.preset.ratio;

    for (let i = 0; i < count; i++) {
      const targetIndex = this.pickVertexIndex();
      const target = this.vertices[targetIndex];
      const from = this.currentPoint;
      const next = lerpPoint(from, target, ratio);
      const vertexColor = this.getVertexColor(targetIndex);
      const nextColor = lerpColor(this.currentColor, vertexColor, 0.55);

      this.currentPoint = next;
      this.currentColor = nextColor;
      this.lastVertexIndex = targetIndex;
      this.dotCount++;

      batch[i] = { x: next.x, y: next.y, color: nextColor };

      if (i === count - 1) {
        this.lastTrace = {
          from,
          to: next,
          targetVertexIndex: targetIndex,
          targetVertex: target,
          color: vertexColor,
        };
      }
    }

    return batch;
  }
}
