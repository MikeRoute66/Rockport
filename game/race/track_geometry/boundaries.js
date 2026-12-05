import { segmentsIntersect, pointToSegmentDistanceSquared } from "./segments.js";
import { ensureMaskLoaded, isMaskDrivable } from "./mask.js";

export function touchesBoundary(state, track, wheelOffsets) {
  if (!track?.customTrack || !track.customGeometry) return false;
  const boundaries = track.customGeometry.boundarySegments ?? [];
  const mask = track.customMask;
  if (mask?.dataUrl && !mask.ready) void ensureMaskLoaded(track);
  const corners = ["fl", "fr", "br", "bl"].map(key => ({
    x: state.x + wheelOffsets[key].x,
    y: state.y + wheelOffsets[key].y,
  }));
  const edges = corners.map((corner, index) => [corner, corners[(index + 1) % corners.length]]);
  if (mask?.dataUrl && mask.ready) {
    const midpoints = [...edges, [corners[0], corners[2]]].map(([a, b]) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    }));
    if ([...corners, ...midpoints].some(point => !isMaskDrivable(track, point.x, point.y))) return true;
  }
  return boundaries.some(({ p1, p2 }) => {
    return edges.some(([a, b]) => segmentsIntersect(a, b, p1, p2))
      || corners.some(point => pointToSegmentDistanceSquared(point, p1, p2) <= 9);
  });
}
