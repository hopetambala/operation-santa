import type {Season} from './model';
import type {Point} from './roads/network';
import {mapProjection} from './ui';
import {placeMarkers, type Assignment, type Position} from './assignment-map';

// The canvas, road overlay and paper markers must all use exactly the same bounds.
export function assignmentLayout(
  s: Season,
  rows: Assignment[],
  w: number,
  h: number,
  size: number,
  selected?: Assignment
) {
  const mapped = rows.filter((r) => r.center);
  const points = selected?.line ?? mapped.map((r) => r.center!);
  let {lat: north, lon: east} = s.settings,
    south = north,
    west = east;
  for (const p of points) {
    north = Math.max(north, p.lat);
    south = Math.min(south, p.lat);
    east = Math.max(east, p.lon);
    west = Math.min(west, p.lon);
  }
  const proj = mapProjection(s, [
    {lat: north, lon: west},
    {lat: south, lon: east},
  ]);
  const [left, top] = proj.xy(north, west),
    [right, bottom] = proj.xy(south, east);
  const metre = proj.scale / (40075016 * Math.cos((s.settings.lat * Math.PI) / 180));
  const unit = Math.max((right - left) / (w - 76), (bottom - top) / (h - 76), (metre * 600) / Math.min(w, h));
  const area = {x: (left + right - w * unit) / 2, y: (top + bottom - h * unit) / 2, w: w * unit, h: h * unit};
  function pixel(p: Point): Position {
    const [x, y] = proj.xy(p.lat, p.lon);
    return [(x - area.x) / unit, (y - area.y) / unit];
  }
  const depot = pixel(s.settings);
  const centers = selected ? [] : mapped.map((r) => pixel(r.center!));
  const pins = placeMarkers(centers, depot, w, h, size).map((at, i) => ({
    at,
    center: centers[i],
    route: mapped[i],
  }));
  return {proj, area, depot, pins, pixel};
}
