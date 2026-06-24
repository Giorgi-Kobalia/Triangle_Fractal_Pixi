import { Container, Graphics, Text } from "pixi.js";
import type { Ticker } from "pixi.js";
import { midpoint } from "../functions";
import { Point } from "../types";
import {
  TRIANGLE_VERTICES,
  BUTTON_POSITION,
  AMOUNT_POSITION,
  MAX_DOTS,
  DOT_RADIUS,
  DOT_COLOR,
} from "../config";

export class Layout {
  public container = new Container();

  private dots = new Graphics();
  private button = new Text({
    text: "START",
    style: { fontSize: 48, fill: "gold" },
  });
  private amount = new Text({
    text: "",
    style: { fontSize: 30, fill: "gold" },
  });

  private ticker?: Ticker;
  private readonly vertices: Point[] = [
    TRIANGLE_VERTICES.A,
    TRIANGLE_VERTICES.B,
    TRIANGLE_VERTICES.C,
  ];

  private currentPoint: Point = TRIANGLE_VERTICES.A;
  private currentDots = 0;
  private running = false;

  init(ticker: Ticker) {
    this.ticker = ticker;
    this.container.addChild(this.dots, this.button, this.amount);

    this.setupButton();
    this.setupAmountText();
    this.reset();

    this.ticker.add(this.tick, this);
  }

  destroy() {
    this.ticker?.remove(this.tick, this);
    this.container.destroy({ children: true });
  }

  private setupButton() {
    this.button.position.set(BUTTON_POSITION.x, BUTTON_POSITION.y);
    this.button.anchor.set(0.5);
    this.button.resolution = 2;
    this.button.interactive = true;
    this.button.cursor = "pointer";
    this.button.on("pointerdown", () => this.handleButtonClick());
  }

  private setupAmountText() {
    this.amount.position.set(AMOUNT_POSITION.x, AMOUNT_POSITION.y);
    this.amount.anchor.set(0.5);
    this.amount.resolution = 2;
  }

  private handleButtonClick() {
    if (this.running) {
      this.reset();
    } else {
      this.running = true;
      this.button.text = "RESET";
    }
  }

  private reset() {
    this.running = false;
    this.currentDots = 0;
    this.currentPoint = this.vertices[0];

    this.dots.clear();
    this.vertices.forEach((vertex) => this.drawDot(vertex));

    this.button.text = "START";
    this.updateAmountText();
  }

  private tick() {
    if (!this.running) {
      return;
    }

    if (this.currentDots >= MAX_DOTS) {
      this.running = false;
      return;
    }

    const target = this.pickRandomVertex();
    this.currentPoint = midpoint(this.currentPoint, target);
    this.drawDot(this.currentPoint);

    this.currentDots++;
    this.updateAmountText();
  }

  private pickRandomVertex(): Point {
    return this.vertices[Math.floor(Math.random() * this.vertices.length)];
  }

  private drawDot(point: Point) {
    this.dots.circle(point.x, point.y, DOT_RADIUS).fill(DOT_COLOR);
  }

  private updateAmountText() {
    this.amount.text = `${this.currentDots}/${MAX_DOTS}`;
  }
}
