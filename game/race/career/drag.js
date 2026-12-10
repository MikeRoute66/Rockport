export const careerStage = { x: 287, y: 790, heading: 0 };
const worldUnitsPerMeter = 9;
const launchLine = .05 * worldUnitsPerMeter;

export function updateCareerDrag(run, state) {
  const { timing, event } = run;
  if (timing.finished || ![state.t, state.x, state.y].every(Number.isFinite)) return null;
  const distance = state.x - careerStage.x;
  const prev = timing.previous ?? { distance: 0, t: 0 };
  if (state.t <= prev.t) return null;
  timing.previous = { distance, t: state.t };
  if (distance < -worldUnitsPerMeter || Math.abs(state.y - careerStage.y) > 90) {
    timing.finished = true;
    return { invalid: true };
  }
  const crossing = line => prev.t + (state.t - prev.t) * (line - prev.distance) / (distance - prev.distance);
  if (timing.start === undefined && distance >= launchLine) timing.start = crossing(launchLine);
  if (timing.start !== undefined) timing.elapsed = (state.t - timing.start) * 1000;
  const finish = event.meters * worldUnitsPerMeter + launchLine;
  if (distance < finish) return null;
  timing.finished = true;
  timing.elapsed = (crossing(finish) - timing.start) * 1000;
  return { timeMs: Math.round(timing.elapsed) };
}
