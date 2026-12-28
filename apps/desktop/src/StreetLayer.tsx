import React, { useRef, useEffect } from 'react';
import type { Projection, Box } from './ui';
import { roads } from './roads/network';
import land from './roads/land.json';

// This layer has no family records or network access. The foreground SVG
// and this canvas share a projection (including letterboxing on resize).
type Layer = 'park' | 'water' | 'river' | 'campus';
const areas = (land as [Layer, number[][][]][]).map(([kind, rings]) => {
  const xs = rings[0].map((p) => p[0]),
    ys = rings[0].map((p) => p[1]);
  return { kind, rings, w: Math.min(...xs), e: Math.max(...xs), s: Math.min(...ys), n: Math.max(...ys) };
});
const short: Record<string, string> = {
  North: 'N',
  South: 'S',
  East: 'E',
  West: 'W',
  Avenue: 'Ave',
  Boulevard: 'Blvd',
  Street: 'St',
  Drive: 'Dr',
  Road: 'Rd',
  Lane: 'Ln',
  Place: 'Pl',
};
const paper:Record<string,string>={land:'#efeee9',road:'#fff',park:'#bbe7ce',campus:'#f6ead4',
  freeway:'#95aac8',edge:'#d2dadd',text:'#445463',water:'#8ed1ee'};
export function drawStreets(canvas: HTMLCanvasElement, proj: Projection, area: Box, print?:{w:number;h:number}) {
  const c = canvas.getContext('2d'),
    w = print?.w ?? canvas.clientWidth,
    h = print?.h ?? canvas.clientHeight;
  if (!c || !w || !h) {
    if(print) throw Error('Unable to draw the street map.');
    return;
  }
  const ratio = print ? 2 : Math.min(2, window.devicePixelRatio || 1, 4096/Math.max(w,h));
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  c.scale(ratio, ratio);
  const px = w / area.w;
  function at(lat: number, lon: number): [number, number] {
    const [x, y] = proj.xy(lat, lon);
    return [(x - area.x) * px, (y - area.y) * px];
  }
  const nw = proj.latLon(area.x, area.y),
    se = proj.latLon(area.x + area.w, area.y + area.h);
  const theme = print ? null : getComputedStyle(canvas);
  const color = (name: string) => theme?.getPropertyValue('--street-' + name).trim() ?? paper[name];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.fillStyle = color('land');
  c.fillRect(0, 0, w, h);
  for (const a of areas) {
    if (a.w > se.lon * 1e6 || a.e < nw.lon * 1e6 || a.s > nw.lat * 1e6 || a.n < se.lat * 1e6) continue;
    c.beginPath();
    for (const ring of a.rings) {
      ring.forEach(([x, y], i) => {
        const p = at(y / 1e6, x / 1e6);
        if (i) c.lineTo(...p);
        else c.moveTo(...p);
      });
    }
    if (a.kind === 'river') {
      c.lineWidth = 4;
      c.strokeStyle = color('water');
      c.stroke();
    } else {
      c.fillStyle = color(a.kind);
      c.fill('evenodd');
    }
  }
  const metres = ((nw.lat - se.lat) * 111200) / h;
  const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const labels = new Map<string, { x: number; y: number; angle: number; score: number }>();
  roads().drawStreets(se.lat, nw.lat, nw.lon, se.lon, (a, b, name, speed) => {
    const rank = speed > 15 ? 3 : speed > 9 ? 2 : name ? 1 : 0;
    if ((rank === 0 && metres > 4) || (rank < 2 && metres > 18)) return;
    const [x, y] = at(a.lat, a.lon),
      [u, v] = at(b.lat, b.lon);
    paths[rank].moveTo(x, y);
    paths[rank].lineTo(u, v);
    if (!name || rank === 3 || (rank === 1 && metres > 8)) return;
    const mx = Math.min(w - 10, Math.max(10, (x + u) / 2)),
      my = Math.min(h - 10, Math.max(10, (y + v) / 2));
    // A long block may extend past both edges at house level.
    const dx = u - x,
      dy = v - y,
      len = Math.hypot(dx, dy);
    if (!len) return;
    const t = Math.min(1, Math.max(0, ((mx - x) * dx + (my - y) * dy) / (len * len)));
    const score = rank * 100 + Math.min(90, len);
    if ((labels.get(name)?.score ?? 0) >= score) return;
    labels.set(name, { x: x + t * dx, y: y + t * dy, angle: Math.atan(dy / (dx || 0.00001)), score });
  });
  const factor = Math.max(0.6, Math.min(3, Math.sqrt(4 / metres)));
  for (const outline of [true, false])
    paths.forEach((path, i) => {
      c.strokeStyle = color(outline ? 'edge' : i === 3 ? 'freeway' : 'road');
      c.lineWidth = [2, 4, 7, 8][i] * factor + (outline ? 1.6 : 0);
      c.stroke(path);
    });
  const taken: number[][] = [];
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '500 12px -apple-system, system-ui, sans-serif';
  c.fillStyle = color('text');
  c.strokeStyle = color('road');
  c.lineWidth = 3;
  for (const [name, { x, y, angle }] of [...labels].sort((a, b) => b[1].score - a[1].score)) {
    const text = name.replace(/\b\w+\b/g, (word) => short[word] ?? word);
    const length = c.measureText(text).width;
    const rx = 9 + (Math.abs(Math.cos(angle)) * length) / 2,
      ry = 9 + (Math.abs(Math.sin(angle)) * length) / 2;
    if (
      x < rx ||
      y < ry ||
      x > w - rx ||
      y > h - ry ||
      taken.some(([a, b, u, v]) => Math.abs(x - a) < rx + u + 8 && Math.abs(y - b) < ry + v + 8)
    )
      continue;
    taken.push([x, y, rx, ry]);
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.strokeText(text, 0, 0);
    c.fillText(text, 0, 0);
    c.restore();
  }
}
export function StreetLayer({ proj, area }: { proj: Projection; area: Box }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { scale, mx0, my0, ox, oy } = proj;
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const paint = () => {
      if (canvas.current) drawStreets(canvas.current, proj, area);
    };
    const ro = new ResizeObserver(paint);
    ro.observe(canvas.current!);
    mq.addEventListener('change', paint);
    return () => {
      ro.disconnect();
      mq.removeEventListener('change', paint);
    };
  }, [scale, mx0, my0, ox, oy, area.x, area.y, area.w, area.h]);
  return <canvas ref={canvas} className="street-layer" aria-hidden="true" />;
}
