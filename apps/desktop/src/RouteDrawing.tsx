import React from 'react';
import type { Box } from './ui';
import type { MapMark } from './map-markers';

// Distances are in SVG units. Keep arrows and the drive estimate off stops,
// turns, the North Pole and the controls, even after a resize.
export function routeDecorations(line: number[][], marks: MapMark[], reserved: Box[], view: Box, k: number) {
  const arrows: string[] = [];
  const blocked = [
    ...reserved,
    ...marks.map(({ label: [x, y] }) => ({ x: x - 16 * k, y: y - 18 * k, w: 32 * k, h: 36 * k })),
  ];
  const clear = (x: number, y: number, w: number, h: number) =>
    x > view.x &&
    x + w < view.x + view.w &&
    y > view.y &&
    y + h < view.y + view.h &&
    blocked.every((b) => b.x >= x + w || b.y >= y + h || b.x + b.w <= x || b.y + b.h <= y);
  const candidates: number[][] = [];
  let advance = 35 * k;
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      dx = line[i][0] - x,
      dy = line[i][1] - y,
      len = Math.hypot(dx, dy);
    if (!len) continue;
    for (; advance < len; advance += 86 * k) {
      const a = x + (dx * advance) / len,
        b = y + (dy * advance) / len;
      if (!clear(a - 6 * k, b - 6 * k, 12 * k, 12 * k)) continue;
      arrows.push(
        'translate(' +
          a +
          ' ' +
          b +
          ') rotate(' +
          (Math.atan2(dy, dx) * 180) / Math.PI +
          ') scale(' +
          k +
          ')',
      );
      blocked.push({ x: a - 18 * k, y: b - 18 * k, w: 36 * k, h: 36 * k });
    }
    advance -= len;
    const a = x + dx / 2,
      b = y + dy / 2;
    if (clear(a - 76 * k, b - 78 * k, 152 * k, 70 * k)) candidates.push([a, b]);
  }
  const distance = ([x, y]: number[]) => Math.hypot(x - view.x - view.w * 0.58, y - view.y - view.h * 0.65);
  const card = candidates
    .sort((a, b) => distance(a) - distance(b))
    .find(([x, y]) =>
      line.every(([a, b], i) => {
        if (!i) return true;
        const [u, v] = line[i - 1];
        return (
          Math.max(a, u) < x - 76 * k ||
          Math.min(a, u) > x + 76 * k ||
          Math.max(b, v) < y - 78 * k ||
          Math.min(b, v) > y - 9 * k
        );
      }),
    );
  return { arrows, card };
}

export function RouteDrawing({
  line,
  marks,
  reserved,
  area,
  k,
  estimate,
}: {
  line: number[][];
  marks: MapMark[];
  reserved: Box[];
  area: Box;
  k: number;
  estimate?: { minutes: number; miles: number };
}) {
  const { arrows, card } = routeDecorations(line, marks, reserved, area, k);
  const points = line.map((p) => p.join(',')).join(' ');
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={'M' + points} stroke="var(--street-road)" strokeWidth={11 * k} />
      <path d={'M' + points} stroke="var(--route-rim)" strokeWidth={8 * k} />
      <polyline points={points} stroke="var(--route-ink)" strokeWidth={5.5 * k} />
      {arrows.map((t, i) => (
        <path key={i} transform={t} stroke="var(--tk-dlite-semantic-color-marker-paper)" strokeWidth={1.8} d="M-2 -3L1.5 0L-2 3" />
      ))}
      {estimate && card && (
        <g className="drive-time" transform={`translate(${card.join(' ')}) scale(${k})`} pointerEvents="none">
          <rect x="-68" y="-69" width="136" height="54" rx="8" fill="var(--tk-dlite-semantic-color-route-callout)" />
          <path d="M-8 -16H8L0 -7Z" fill="var(--tk-dlite-semantic-color-route-callout)" />
          <path
            transform="translate(-58 -54)"
            stroke="var(--tk-dlite-semantic-color-marker-paper)"
            strokeWidth="1.7"
            d="M4 10l2-6h12l2 6m-17 0h18v8H3zM5 18v3m14-3v3M6 14h2m8 0h2"
          />
          <text x="-28" y="-46" fontSize={14} fontWeight={650} fill="var(--tk-dlite-semantic-color-marker-paper)">
            {estimate.minutes} min drive
          </text>
          <text x="-28" y="-28" fontSize={12} fill="var(--tk-dlite-semantic-color-marker-paper)">
            {estimate.miles.toFixed(1)} miles
          </text>
        </g>
      )}
    </g>
  );
}
