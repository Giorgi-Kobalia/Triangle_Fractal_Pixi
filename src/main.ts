import { Application } from "pixi.js";
import { ChaosEngine, FractalScene } from "./classes";
import { MAX_DOTS, TRACE_SPEED_THRESHOLD, VERTEX_COLORS } from "./config";
import { ControlsUI } from "./ui/controls";

const LIVE_MORPH_PREVIEW_DOTS = 4_500;
const MAX_DELTA_FRAME_RATIO = 3;

interface DragContext {
  hadDots: boolean;
  targetCount: number;
  wasRunning: boolean;
  wasCompleted: boolean;
}

async function bootstrap(): Promise<void> {
  const canvasHost = document.getElementById("app");
  const hudHost = document.getElementById("hud");

  if (!canvasHost || !hudHost) {
    throw new Error("Required mount containers (#app, #hud) not found.");
  }

  const app = new Application();
  await app.init({
    resizeTo: window,
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(Math.max(window.devicePixelRatio || 1, 1), 2),
    autoDensity: true,
  });

  canvasHost.appendChild(app.canvas);

  if (import.meta.env.DEV) {
    (globalThis as typeof globalThis & { __PIXI_APP__?: Application }).__PIXI_APP__ =
      app;
  }

  const engine = new ChaosEngine();
  let dragContext: DragContext | null = null;
  let dotAccumulator = 0;

  const syncAll = () => {
    scene.syncVertices(engine.getVertices(), VERTEX_COLORS);
    ui.sync(engine.getSnapshot());
  };

  const scene = new FractalScene(app, {
    onVertexDragStart: () => {
      const snap = engine.getSnapshot();
      dragContext = {
        hadDots: snap.dotCount > 0,
        targetCount: snap.dotCount,
        wasRunning: snap.status === "running",
        wasCompleted: snap.status === "completed",
      };
      if (snap.status === "running") {
        engine.pause();
      }
      dotAccumulator = 0;
    },

    onVertexDrag: (index, position) => {
      engine.updateVertex(index, position);
      scene.clearDots();

      if (dragContext?.hadDots) {
        const previewCount = Math.min(
          dragContext.targetCount,
          LIVE_MORPH_PREVIEW_DOTS
        );
        const previewDots = engine.generateExact(previewCount, "paused");
        scene.plotDots(previewDots);
      }

      syncAll();
    },

    onVertexDragEnd: () => {
      if (dragContext?.hadDots) {
        const finalCount = dragContext.wasCompleted
          ? MAX_DOTS
          : dragContext.targetCount;
        const nextStatus = dragContext.wasRunning
          ? "running"
          : dragContext.wasCompleted
            ? "completed"
            : "paused";

        scene.clearDots();
        const dots = engine.generateExact(finalCount, nextStatus);
        scene.plotDots(dots);
        dotAccumulator = 0;
        syncAll();
      }
      dragContext = null;
    },
  });

  const ui = new ControlsUI(hudHost, {
    onTogglePlayPause: () => {
      const { restarted } = engine.togglePlayPause();
      if (restarted) {
        scene.clearDots();
      }
      dotAccumulator = 0;
      ui.sync(engine.getSnapshot());
    },

    onReset: () => {
      engine.reset();
      scene.clearDots();
      dotAccumulator = 0;
      ui.sync(engine.getSnapshot());
    },

    onInstantFill: () => {
      const { restarted, dots } = engine.generateInstant();
      if (restarted) {
        scene.clearDots();
      }
      scene.plotDots(dots);
      scene.clearTrace();
      dotAccumulator = 0;
      ui.sync(engine.getSnapshot());
    },

    onSpeedChange: (dotsPerFrame) => {
      engine.setDotsPerFrame(dotsPerFrame);
      if (dotsPerFrame > TRACE_SPEED_THRESHOLD) {
        scene.clearTrace();
      }
      ui.sync(engine.getSnapshot());
    },

    onPresetChange: (presetId) => {
      const wasRunning = engine.getSnapshot().status === "running";
      engine.setPreset(presetId);
      scene.clearDots();
      dotAccumulator = 0;
      if (wasRunning) {
        engine.start();
      }
      syncAll();
    },

    onResetVertices: () => {
      const snap = engine.getSnapshot();
      engine.resetVertices();
      scene.clearDots();
      dotAccumulator = 0;

      if (snap.dotCount > 0) {
        const dots = engine.generateExact(snap.dotCount, snap.status);
        scene.plotDots(dots);
      }
      syncAll();
    },

    onExportPng: () => {
      const preset = engine.getPreset().id;
      const dots = engine.getSnapshot().dotCount;
      void scene.exportPng(`chaos-game-${preset}-${dots}.png`);
    },
  });

  scene.clearDots();
  syncAll();

  app.ticker.add((ticker) => {
    const snapshot = engine.getSnapshot();
    if (snapshot.status !== "running") {
      return;
    }

    // Normalize generation speed to 60 FPS so 120/144/240 Hz monitors match 60 Hz
    const clampedDelta = Math.min(ticker.deltaTime, MAX_DELTA_FRAME_RATIO);
    dotAccumulator += snapshot.dotsPerFrame * clampedDelta;
    const toGenerate = Math.floor(dotAccumulator);
    if (toGenerate <= 0) {
      return;
    }
    dotAccumulator -= toGenerate;

    const batch = engine.stepBatch(toGenerate);
    if (batch.length > 0) {
      scene.plotDots(batch);

      if (snapshot.dotsPerFrame <= TRACE_SPEED_THRESHOLD) {
        scene.renderTrace(engine.getLastTrace());
      } else {
        scene.clearTrace();
      }
    }

    const updated = engine.getSnapshot();
    if (updated.status === "completed") {
      scene.clearTrace();
      dotAccumulator = 0;
    }
    ui.sync(updated);
  });

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      ui.destroy();
      scene.destroy();
      app.destroy(true);
    });
  }
}

bootstrap().catch((error) => {
  console.error("Failed to initialize Chaos Game application:", error);
});
