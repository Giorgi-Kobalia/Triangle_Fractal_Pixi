import type { Point } from "../types";

export const lerpPoint = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

export const midpoint = (a: Point, b: Point): Point => lerpPoint(a, b, 0.5);

export const lerpColor = (colorA: number, colorB: number, t: number): number => {
  const rA = (colorA >> 16) & 0xff;
  const gA = (colorA >> 8) & 0xff;
  const bA = colorA & 0xff;

  const rB = (colorB >> 16) & 0xff;
  const gB = (colorB >> 8) & 0xff;
  const bB = colorB & 0xff;

  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const b = Math.round(bA + (bB - bA) * t);

  return (r << 16) | (g << 8) | b;
};

export const clampPoint = (point: Point, min: number, max: number): Point => ({
  x: Math.min(Math.max(point.x, min), max),
  y: Math.min(Math.max(point.y, min), max),
});

export const createRegularPolygon = (
  sides: number,
  radius: number,
  center: Point,
  rotationDeg = -90
): Point[] => {
  const baseRad = (rotationDeg * Math.PI) / 180;
  const step = (Math.PI * 2) / sides;

  const raw: Point[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < sides; i++) {
    const angle = baseRad + i * step;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    raw.push({ x, y });
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  // Optically center the polygon's bounding box around `center`
  const offsetX = center.x - (minX + maxX) / 2;
  const offsetY = center.y - (minY + maxY) / 2;

  return raw.map((p) => ({
    x: p.x + offsetX,
    y: p.y + offsetY,
  }));
};
