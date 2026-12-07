import {
  Application,
  Circle,
  Container,
  FederatedPointerEvent,
  Graphics,
  Particle,
  ParticleContainer,
  RenderTexture,
  Sprite,
  Text,
  Texture,
} from "pixi.js";
import {
  DESIGN_SIZE,
  DOT_ALPHA,
  DOT_RADIUS,
  FIT_PADDING,
  MAX_SCALE,
  MIN_SCALE,
  STAGE_CENTER,
  VERTEX_HIT_RADIUS,
  VERTEX_VISUAL_RADIUS,
} from "../config";
import type { PlotDot, Point, StepTrace } from "../types";

const VERTEX_LABELS = ["A", "B", "C", "D", "E", "F"];
const RENDER_CHUNK_SIZE = 5000;
const DOT_TEXTURE_SIZE = 16;

interface VertexHandle {
  index: number;
  container: Container;
  ring: Graphics;
  label: Text;
}

export interface FractalSceneCallbacks {
  onVertexDragStart?: (index: number) => void;
  onVertexDrag: (index: number, position: Point) => void;
  onVertexDragEnd?: () => void;
}

function createSoftDotTexture(): Texture {
  const size = DOT_TEXTURE_SIZE;
  const half = size / 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
    gradient.addColorStop(0.68, "rgba(255, 255, 255, 0.96)");
    gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  return Texture.from(canvas);
}

export class FractalScene {
  public readonly root = new Container();

  private readonly app: Application;
  private readonly callbacks: FractalSceneCallbacks;

  private readonly renderTexture: RenderTexture;
  private readonly fractalSprite: Sprite;
  private readonly emptyContainer = new Container();

  private readonly dotTexture: Texture;
  private readonly batchContainer: ParticleContainer;
  private readonly particlePool: Particle[];

  private readonly guideGraphics = new Graphics();
  private readonly traceGraphics = new Graphics();
  private readonly verticesLayer = new Container();

  private vertexHandles: VertexHandle[] = [];
  private draggingIndex: number | null = null;
  private currentColors: readonly number[] = [];
  private currentScale = 1;

  constructor(app: Application, callbacks: FractalSceneCallbacks) {
    this.app = app;
    this.callbacks = callbacks;

    const textureResolution = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    this.renderTexture = RenderTexture.create({
      width: DESIGN_SIZE,
      height: DESIGN_SIZE,
      resolution: textureResolution,
    });

    this.fractalSprite = new Sprite(this.renderTexture);

    this.dotTexture = createSoftDotTexture();
    const dotScale = (DOT_RADIUS * 2.4) / DOT_TEXTURE_SIZE;

    this.particlePool = new Array<Particle>(RENDER_CHUNK_SIZE);
    for (let i = 0; i < RENDER_CHUNK_SIZE; i++) {
      this.particlePool[i] = new Particle({
        texture: this.dotTexture,
        anchorX: 0.5,
        anchorY: 0.5,
        scaleX: dotScale,
        scaleY: dotScale,
        alpha: DOT_ALPHA,
      });
    }

    this.batchContainer = new ParticleContainer({
      texture: this.dotTexture,
      dynamicProperties: {
        position: true,
        color: true,
        rotation: false,
        vertex: false,
        uvs: false,
      },
    });

    this.root.pivot.set(DESIGN_SIZE / 2, DESIGN_SIZE / 2);
    this.root.addChild(
      this.guideGraphics,
      this.fractalSprite,
      this.traceGraphics,
      this.verticesLayer
    );

    this.app.stage.eventMode = "static";
    this.app.stage.hitArea = this.app.screen;
    this.app.stage.addChild(this.root);

    this.app.stage.on("pointermove", this.handleStagePointerMove);
    this.app.stage.on("pointerup", this.handleStagePointerUp);
    this.app.stage.on("pointerupoutside", this.handleStagePointerUp);
    this.app.renderer.on("resize", this.handleResize);
    window.visualViewport?.addEventListener("resize", this.handleResize);

    this.fitToScreen();
    requestAnimationFrame(this.handleResize);
  }

  public clearDots(): void {
    this.app.renderer.render({
      container: this.emptyContainer,
      target: this.renderTexture,
      clear: true,
      clearColor: [0, 0, 0, 0],
    });
    this.clearTrace();
  }

  public plotDots(dots: readonly PlotDot[]): void {
    const total = dots.length;
    if (total === 0) return;

    const children = this.batchContainer.particleChildren;

    for (let offset = 0; offset < total; offset += RENDER_CHUNK_SIZE) {
      const chunkLen = Math.min(RENDER_CHUNK_SIZE, total - offset);
      children.length = chunkLen;

      for (let i = 0; i < chunkLen; i++) {
        const dot = dots[offset + i];
        const particle = this.particlePool[i];
        particle.x = dot.x;
        particle.y = dot.y;
        particle.tint = dot.color;
        children[i] = particle;
      }

      this.batchContainer.update();
      this.app.renderer.render({
        container: this.batchContainer,
        target: this.renderTexture,
        clear: false,
      });
    }
  }

  public renderTrace(trace: StepTrace | null): void {
    this.traceGraphics.clear();
    if (!trace) return;

    // Guide line from previous point to chosen target vertex
    this.traceGraphics
      .moveTo(trace.from.x, trace.from.y)
      .lineTo(trace.targetVertex.x, trace.targetVertex.y)
      .stroke({ width: 1.25, color: trace.color, alpha: 0.28 });

    // Highlighted jump segment to the new plotted point
    this.traceGraphics
      .moveTo(trace.from.x, trace.from.y)
      .lineTo(trace.to.x, trace.to.y)
      .stroke({ width: 2, color: trace.color, alpha: 0.8 });

    // Target vertex pulse ring
    this.traceGraphics
      .circle(trace.targetVertex.x, trace.targetVertex.y, VERTEX_VISUAL_RADIUS + 8)
      .stroke({ width: 1.75, color: trace.color, alpha: 0.65 });

    // Active plotted point halo
    this.traceGraphics
      .circle(trace.to.x, trace.to.y, 6)
      .fill({ color: trace.color, alpha: 0.25 })
      .circle(trace.to.x, trace.to.y, 2.5)
      .fill({ color: 0xffffff, alpha: 0.95 });
  }

  public clearTrace(): void {
    this.traceGraphics.clear();
  }

  public syncVertices(vertices: readonly Point[], colors: readonly number[]): void {
    this.currentColors = colors;

    if (this.vertexHandles.length !== vertices.length) {
      this.rebuildVertexHandles(vertices, colors);
    } else {
      for (let i = 0; i < vertices.length; i++) {
        const handle = this.vertexHandles[i];
        const point = vertices[i];
        const color = colors[i % colors.length];
        handle.container.position.set(point.x, point.y);
        this.drawVertexHandle(handle.ring, color, this.draggingIndex === i);
        this.positionVertexLabel(handle.label, point);
      }
    }

    this.drawGuides(vertices, colors);
  }

  public async exportPng(filename: string): Promise<void> {
    const rawCanvas = this.app.renderer.extract.canvas(this.renderTexture);
    const width = rawCanvas.width;
    const height = rawCanvas.height;

    const outCanvas = document.createElement("canvas");
    outCanvas.width = width;
    outCanvas.height = height;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) return;

    const gradient = ctx.createRadialGradient(
      width / 2,
      height / 2,
      width * 0.05,
      width / 2,
      height / 2,
      width * 0.72
    );
    gradient.addColorStop(0, "#0e1528");
    gradient.addColorStop(1, "#05070d");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(rawCanvas as CanvasImageSource, 0, 0);

    const dataUrl = outCanvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = filename;
    link.click();
  }

  public fitToScreen(): void {
    const screenW = this.app.screen.width;
    const screenH = this.app.screen.height;
    this.app.stage.hitArea = this.app.screen;

    const isNarrow = screenW <= 640;
    const isShortLandscape = screenH <= 520 && screenW > screenH;

    const topEl = document.querySelector(".hud-top");
    const bottomEl = document.querySelector(".hud-bottom");
    const topRect = topEl?.getBoundingClientRect();
    const bottomRect = bottomEl?.getBoundingClientRect();

    // Only reserve full top bar height on narrow/short screens where it sits above the fractal
    const topMargin =
      (isNarrow || isShortLandscape) && topRect
        ? Math.max(topRect.bottom + 8, 52)
        : 24;

    const bottomMargin = bottomRect
      ? Math.max(screenH - bottomRect.top + 10, 72)
      : isNarrow
        ? 164
        : 92;

    const horizontalPad = isNarrow ? 12 : 16;
    const availableW = Math.max(180, screenW - horizontalPad * 2);
    const availableH = Math.max(180, screenH - topMargin - bottomMargin);

    const rawScale =
      Math.min(availableW / DESIGN_SIZE, availableH / DESIGN_SIZE) * FIT_PADDING;
    const scale = Math.min(Math.max(rawScale, MIN_SCALE), MAX_SCALE);

    this.currentScale = scale;
    const centerY = topMargin + availableH / 2;
    this.root.scale.set(scale);
    this.root.position.set(screenW / 2, centerY);

    this.updateVertexHandleMetrics();
  }

  public destroy(): void {
    this.app.stage.off("pointermove", this.handleStagePointerMove);
    this.app.stage.off("pointerup", this.handleStagePointerUp);
    this.app.stage.off("pointerupoutside", this.handleStagePointerUp);
    this.app.renderer.off("resize", this.handleResize);
    window.visualViewport?.removeEventListener("resize", this.handleResize);

    this.batchContainer.destroy({ texture: true, textureSource: true });
    this.emptyContainer.destroy();
    this.renderTexture.destroy(true);
    this.root.destroy({ children: true });
  }

  private updateVertexHandleMetrics(): void {
    // Keep handles legible and comfortably tappable (~64px screen-space diameter) on phones
    const visualScale = Math.min(Math.max(0.75 / this.currentScale, 1), 1.45);
    const screenTouchRadius = 32;
    const hitRadius = Math.max(
      VERTEX_HIT_RADIUS,
      screenTouchRadius / (this.currentScale * visualScale)
    );

    for (const handle of this.vertexHandles) {
      handle.container.scale.set(visualScale);
      handle.container.hitArea = new Circle(0, 0, hitRadius);
    }
  }

  private handleResize = (): void => {
    this.fitToScreen();
  };

  private rebuildVertexHandles(vertices: readonly Point[], colors: readonly number[]): void {
    for (const handle of this.vertexHandles) {
      handle.container.destroy({ children: true });
    }
    this.vertexHandles = [];

    vertices.forEach((point, index) => {
      const color = colors[index % colors.length];
      const container = new Container();
      container.position.set(point.x, point.y);
      container.eventMode = "static";
      container.cursor = "grab";
      container.hitArea = new Circle(0, 0, VERTEX_HIT_RADIUS);

      const ring = new Graphics();
      this.drawVertexHandle(ring, color, false);

      const label = new Text({
        text: VERTEX_LABELS[index] ?? String(index + 1),
        style: {
          fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          fontSize: 13,
          fontWeight: "600",
          fill: "#cbd5e1",
        },
        resolution: 2,
      });
      label.anchor.set(0.5);
      this.positionVertexLabel(label, point);

      container.addChild(ring, label);

      container.on("pointerover", () => {
        if (this.draggingIndex === null) {
          ring.scale.set(1.22);
        }
      });

      container.on("pointerout", () => {
        if (this.draggingIndex !== index) {
          ring.scale.set(1);
        }
      });

      container.on("pointerdown", (event: FederatedPointerEvent) => {
        event.stopPropagation();
        this.draggingIndex = index;
        container.cursor = "grabbing";
        ring.scale.set(1.28);
        this.drawVertexHandle(
          ring,
          this.currentColors[index % this.currentColors.length],
          true
        );
        this.callbacks.onVertexDragStart?.(index);
      });

      this.verticesLayer.addChild(container);
      this.vertexHandles.push({ index, container, ring, label });
    });

    this.updateVertexHandleMetrics();
  }

  private drawVertexHandle(graphics: Graphics, color: number, active: boolean): void {
    graphics.clear();

    // Soft outer halo
    graphics
      .circle(0, 0, VERTEX_VISUAL_RADIUS + (active ? 9 : 6))
      .fill({ color, alpha: active ? 0.28 : 0.16 });

    // Outer crisp ring
    graphics
      .circle(0, 0, VERTEX_VISUAL_RADIUS)
      .fill({ color: 0x0b1020, alpha: 0.92 })
      .stroke({ width: 2, color, alpha: 0.95 });

    // Bright center core
    graphics.circle(0, 0, 2.6).fill({ color: 0xffffff, alpha: 0.95 });
  }

  private positionVertexLabel(label: Text, point: Point): void {
    const dx = point.x - STAGE_CENTER.x;
    const dy = point.y - STAGE_CENTER.y;
    const length = Math.hypot(dx, dy) || 1;
    const offset = 22;
    label.position.set((dx / length) * offset, (dy / length) * offset);
  }

  private drawGuides(vertices: readonly Point[], colors: readonly number[]): void {
    this.guideGraphics.clear();
    if (vertices.length < 2) return;

    this.guideGraphics.moveTo(vertices[0].x, vertices[0].y);
    for (let i = 1; i < vertices.length; i++) {
      this.guideGraphics.lineTo(vertices[i].x, vertices[i].y);
    }
    this.guideGraphics.closePath();
    this.guideGraphics.stroke({
      width: 1.25,
      color: colors[0] ?? 0x94a3b8,
      alpha: 0.16,
    });
  }

  private handleStagePointerMove = (event: FederatedPointerEvent): void => {
    if (this.draggingIndex === null) return;
    const localPoint = this.root.toLocal(event.global);
    this.callbacks.onVertexDrag(this.draggingIndex, {
      x: localPoint.x,
      y: localPoint.y,
    });
  };

  private handleStagePointerUp = (): void => {
    if (this.draggingIndex === null) return;
    const idx = this.draggingIndex;
    this.draggingIndex = null;

    const handle = this.vertexHandles[idx];
    if (handle) {
      handle.container.cursor = "grab";
      handle.ring.scale.set(1);
      const color = this.currentColors[idx % this.currentColors.length] ?? 0xffffff;
      this.drawVertexHandle(handle.ring, color, false);
    }
    this.callbacks.onVertexDragEnd?.();
  };
}
