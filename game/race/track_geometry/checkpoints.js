import { segmentsIntersect } from "./segments.js";

const lapProgress = new WeakMap();

export function resetCheckpoints(state, track) {
  const checkpoints = track?.customGeometry?.checkpointSegments ?? [];
  lapProgress.set(state, { track, crossed: new Set() });
  state.checkpoint2 = checkpoints.length === 0;
}

export function updateCheckpoints(state, track, from, to) {
  if (lapProgress.get(state)?.track !== track) resetCheckpoints(state, track);
  const checkpoints = track?.customGeometry?.checkpointSegments ?? [];
  if (state.checkpoint2 || (from.x === to.x && from.y === to.y)) return;
  const { crossed } = lapProgress.get(state);
  for (const [index, segment] of checkpoints.entries()) {
    if (!crossed.has(index) && segmentsIntersect(from, to, segment.p1, segment.p2)) crossed.add(index);
  }
  state.checkpoint2 = crossed.size === checkpoints.length;
}

export function crossedFinishLine(track, from, to) {
  const finish = track?.customGeometry?.startFinishSegment;
  return Boolean(finish && (from.x !== to.x || from.y !== to.y)
    && segmentsIntersect(from, to, finish.p1, finish.p2));
}
