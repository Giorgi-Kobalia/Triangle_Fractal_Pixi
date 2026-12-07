import {
  MAX_DOTS_PER_FRAME,
  MIN_DOTS_PER_FRAME,
  PRESET_LIST,
  TRACE_SPEED_THRESHOLD,
} from "../config";
import type { EngineSnapshot, PresetId } from "../types";

export interface ControlsCallbacks {
  onTogglePlayPause: () => void;
  onReset: () => void;
  onInstantFill: () => void;
  onSpeedChange: (dotsPerFrame: number) => void;
  onPresetChange: (presetId: PresetId) => void;
  onResetVertices: () => void;
  onExportPng: () => void;
}

const ICONS = {
  play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  replay: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  reset: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
  bolt: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  shapeReset: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 21 19 3 19"/><circle cx="12" cy="3" r="2" fill="currentColor"/><circle cx="21" cy="19" r="2" fill="currentColor"/><circle cx="3" cy="19" r="2" fill="currentColor"/></svg>`,
  download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`,
};

const SLIDER_STEPS = 1000;
const numberFormatter = new Intl.NumberFormat("en-US");

function speedToSlider(speed: number): number {
  const clamped = Math.min(Math.max(speed, MIN_DOTS_PER_FRAME), MAX_DOTS_PER_FRAME);
  const ratio =
    Math.log(clamped / MIN_DOTS_PER_FRAME) /
    Math.log(MAX_DOTS_PER_FRAME / MIN_DOTS_PER_FRAME);
  return Math.round(ratio * SLIDER_STEPS);
}

function sliderToSpeed(sliderValue: number): number {
  const ratio = sliderValue / SLIDER_STEPS;
  const raw =
    MIN_DOTS_PER_FRAME * Math.pow(MAX_DOTS_PER_FRAME / MIN_DOTS_PER_FRAME, ratio);
  return Math.round(raw);
}

export class ControlsUI {
  private readonly root: HTMLElement;
  private readonly callbacks: ControlsCallbacks;

  private lastDotCount = -1;
  private lastStatus = "";
  private lastPresetId: PresetId | null = null;
  private lastSpeed = -1;
  private lastVerticesModified = false;

  private statusDotEl!: HTMLElement;
  private statusTextEl!: HTMLElement;
  private counterEl!: HTMLElement;
  private progressFillEl!: HTMLElement;

  private playBtn!: HTMLButtonElement;
  private resetBtn!: HTMLButtonElement;
  private instantBtn!: HTMLButtonElement;
  private resetVerticesBtn!: HTMLButtonElement;
  private exportBtn!: HTMLButtonElement;

  private speedSlider!: HTMLInputElement;
  private speedReadoutEl!: HTMLElement;

  private presetButtons = new Map<PresetId, HTMLButtonElement>();

  constructor(root: HTMLElement, callbacks: ControlsCallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.mount();
    window.addEventListener("keydown", this.handleKeyDown);
  }

  public sync(snapshot: EngineSnapshot): void {
    if (snapshot.presetId !== this.lastPresetId) {
      this.lastPresetId = snapshot.presetId;
      this.presetButtons.forEach((btn, id) => {
        btn.classList.toggle("is-active", id === snapshot.presetId);
      });
    }

    if (snapshot.status !== this.lastStatus) {
      this.lastStatus = snapshot.status;
      this.statusDotEl.dataset.status = snapshot.status;
      this.statusTextEl.textContent = snapshot.status;

      if (snapshot.status === "running") {
        this.playBtn.innerHTML = `${ICONS.pause}<span>Pause</span>`;
      } else if (snapshot.status === "paused") {
        this.playBtn.innerHTML = `${ICONS.play}<span>Resume</span>`;
      } else if (snapshot.status === "completed") {
        this.playBtn.innerHTML = `${ICONS.replay}<span>Replay</span>`;
      } else {
        this.playBtn.innerHTML = `${ICONS.play}<span>Start</span>`;
      }
    }

    if (snapshot.dotCount !== this.lastDotCount) {
      this.lastDotCount = snapshot.dotCount;

      const countStr = numberFormatter.format(snapshot.dotCount);
      const maxStr = numberFormatter.format(snapshot.maxDots);

      this.counterEl.innerHTML = `${countStr} <span>/ ${maxStr}</span>`;

      const pct = Math.min(100, (snapshot.dotCount / snapshot.maxDots) * 100);
      this.progressFillEl.style.width = `${pct.toFixed(1)}%`;

      this.resetBtn.disabled = snapshot.dotCount === 0 && snapshot.status === "idle";
    }

    if (snapshot.dotsPerFrame !== this.lastSpeed) {
      this.lastSpeed = snapshot.dotsPerFrame;
      this.speedSlider.value = String(speedToSlider(snapshot.dotsPerFrame));
      const traceHtml =
        snapshot.dotsPerFrame <= TRACE_SPEED_THRESHOLD
          ? `<span class="trace-tag">TRACE</span>`
          : "";
      this.speedReadoutEl.innerHTML = `${traceHtml}${snapshot.dotsPerFrame}/f`;
    }

    if (snapshot.verticesModified !== this.lastVerticesModified) {
      this.lastVerticesModified = snapshot.verticesModified;
      this.resetVerticesBtn.disabled = !snapshot.verticesModified;
      this.resetVerticesBtn.classList.toggle("is-active", snapshot.verticesModified);
    }
  }

  public destroy(): void {
    window.removeEventListener("keydown", this.handleKeyDown);
    this.root.innerHTML = "";
  }

  private mount(): void {
    const presetButtonsHtml = PRESET_LIST.map(
      (p) =>
        `<button type="button" class="seg-btn" data-preset="${p.id}" title="${p.description}">${p.label}</button>`
    ).join("");

    this.root.innerHTML = `
      <header class="hud-top">
        <div class="top-right">
          <div class="stats-card glass-panel">
            <div class="stats-row">
              <span class="status-pill">
                <i class="status-dot" data-el="status-dot" data-status="idle"></i>
                <span data-el="status-text">idle</span>
              </span>
              <span class="dot-counter" data-el="counter">0 <span>/ 30,000</span></span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" data-el="progress-fill"></div>
            </div>
          </div>

          <div class="icon-toolbar glass-panel">
            <button type="button" class="btn btn-icon" data-el="reset-vertices-btn" title="Reset dragged vertices to regular polygon" aria-label="Reset vertices" disabled>
              ${ICONS.shapeReset}
            </button>
            <button type="button" class="btn btn-icon" data-el="export-btn" title="Export fractal as PNG" aria-label="Export PNG">
              ${ICONS.download}
            </button>
          </div>
        </div>
      </header>

      <footer class="hud-bottom">
        <div class="dock glass-panel">
          <div class="dock-group dock-playback">
            <button type="button" class="btn btn-primary" data-el="play-btn">
              ${ICONS.play}<span>Start</span>
            </button>
            <button type="button" class="btn btn-icon" data-el="reset-btn" title="Reset canvas (R)" aria-label="Reset">
              ${ICONS.reset}
            </button>
            <button type="button" class="btn btn-icon" data-el="instant-btn" title="Instant fill (F)" aria-label="Instant fill">
              ${ICONS.bolt}
            </button>
          </div>

          <div class="dock-divider"></div>

          <div class="dock-group speed-control">
            <span class="control-label">Speed</span>
            <input
              type="range"
              class="speed-slider"
              data-el="speed-slider"
              min="0"
              max="${SLIDER_STEPS}"
              value="780"
              aria-label="Dots per frame"
            />
            <span class="speed-readout" data-el="speed-readout">150/f</span>
          </div>

          <div class="dock-divider"></div>

          <div class="dock-group dock-presets segmented" role="group" aria-label="Fractal preset">
            ${presetButtonsHtml}
          </div>
        </div>

        <p class="hint-bar">
          Drag vertices to reshape &nbsp;·&nbsp; <kbd>Space</kbd> Play/Pause &nbsp;·&nbsp; <kbd>R</kbd> Reset &nbsp;·&nbsp; <kbd>F</kbd> Instant Fill
        </p>
      </footer>
    `;

    this.statusDotEl = this.query('[data-el="status-dot"]');
    this.statusTextEl = this.query('[data-el="status-text"]');
    this.counterEl = this.query('[data-el="counter"]');
    this.progressFillEl = this.query('[data-el="progress-fill"]');

    this.playBtn = this.query('[data-el="play-btn"]');
    this.resetBtn = this.query('[data-el="reset-btn"]');
    this.instantBtn = this.query('[data-el="instant-btn"]');
    this.resetVerticesBtn = this.query('[data-el="reset-vertices-btn"]');
    this.exportBtn = this.query('[data-el="export-btn"]');

    this.speedSlider = this.query('[data-el="speed-slider"]');
    this.speedReadoutEl = this.query('[data-el="speed-readout"]');

    this.root
      .querySelectorAll<HTMLButtonElement>("[data-preset]")
      .forEach((btn) => {
        const id = btn.dataset.preset as PresetId;
        this.presetButtons.set(id, btn);
        btn.addEventListener("click", () => this.callbacks.onPresetChange(id));
      });

    this.playBtn.addEventListener("click", () => this.callbacks.onTogglePlayPause());
    this.resetBtn.addEventListener("click", () => this.callbacks.onReset());
    this.instantBtn.addEventListener("click", () => this.callbacks.onInstantFill());

    this.speedSlider.addEventListener("input", () => {
      const speed = sliderToSpeed(Number(this.speedSlider.value));
      this.callbacks.onSpeedChange(speed);
    });

    this.resetVerticesBtn.addEventListener("click", () =>
      this.callbacks.onResetVertices()
    );
    this.exportBtn.addEventListener("click", () => this.callbacks.onExportPng());
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    const target = event.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === "INPUT" ||
        target.tagName === "SELECT" ||
        target.tagName === "TEXTAREA")
    ) {
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      this.callbacks.onTogglePlayPause();
    } else if (event.key === "r" || event.key === "R") {
      this.callbacks.onReset();
    } else if (event.key === "f" || event.key === "F") {
      this.callbacks.onInstantFill();
    }
  };

  private query<T extends HTMLElement>(selector: string): T {
    const el = this.root.querySelector<T>(selector);
    if (!el) {
      throw new Error(`Missing HUD element: ${selector}`);
    }
    return el;
  }
}
