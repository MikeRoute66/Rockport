export const dragStripTrackIndex = 5;
const startSpeedMps = .05;
const mphToMps = .44704;
const splitTargets = {
  mph60: 60 * mphToMps,
  mph100: 100 * mphToMps,
  kph100: 100 / 3.6,
  kph200: 200 / 3.6,
  quarterM: 402.336,
  halfM: 804.672,
  kmM: 1000
};

function newSplitState(race, telemetry) {
  return {
    track: Number.isFinite(Number(race && race.activeTrack)) ? race.activeTrack | 0 : -1,
    seq: Number.isFinite(Number(telemetry && telemetry.init_seq)) ? telemetry.init_seq | 0 : -1,
    started: !1,
    startT: NaN,
    prevT: NaN,
    prevSpeedMps: 0,
    distanceM: 0,
    prevDistanceM: 0,
    mph60Ms: NaN,
    mph100Ms: NaN,
    kph100T: NaN,
    kph200T: NaN,
    kph100to200Ms: NaN,
    quarterMs: NaN,
    halfMs: NaN,
    kmMs: NaN
  }
}

export function formatDragSplit(e) {
  return Number.isFinite(e) ? (e / 1e3).toFixed(2) + "s" : "--"
}

function interpolateCrossing(e, t, n, r, i) {
  if (!Number.isFinite(e) || !Number.isFinite(t) || !Number.isFinite(n) || !Number.isFinite(r)) return NaN;
  if (t >= i || r < i || r <= t) return NaN;
  return e + (n - e) * ((i - t) / (r - t))
}

export function updateDragSplits(race, telemetry) {
  if (!race || !telemetry || (race.activeTrack | 0) !== dragStripTrackIndex) {
    race && (race.__dragStripSplits = null);
    return
  }
  const sequence = Number.isFinite(Number(telemetry.init_seq)) ? telemetry.init_seq | 0 : -1,
    time = Math.max(0, Number(telemetry.t));
  if (!Number.isFinite(time)) return;
  let split = race.__dragStripSplits;
  if (!split || split.track !== (race.activeTrack | 0) || split.seq !== sequence || race.__pistonTimerResetPending) {
    split = race.__dragStripSplits = newSplitState(race, telemetry)
  }
  const speed = Math.max(0, Number.isFinite(Number(telemetry.speed_mps)) ? Number(telemetry.speed_mps) : Number(race.__pistonSpeedMps) || 0);
  if (!Number.isFinite(split.prevT)) {
    if (speed > startSpeedMps) {
      split.started = !0;
      split.startT = time;
      split.distanceM = 0;
      split.prevDistanceM = 0
    }
    split.prevT = time;
    split.prevSpeedMps = speed;
    return
  }
  if (time <= split.prevT) {
    split.prevT = time;
    split.prevSpeedMps = speed;
    return
  }
  if (!split.started) {
    if (split.prevSpeedMps <= startSpeedMps && speed > startSpeedMps || split.prevSpeedMps > startSpeedMps && speed > startSpeedMps) {
      const crossing = split.prevSpeedMps <= startSpeedMps
        ? interpolateCrossing(split.prevT, split.prevSpeedMps, time, speed, startSpeedMps)
        : split.prevT;
      split.started = !0;
      split.startT = Number.isFinite(crossing) ? crossing : time;
      split.distanceM = 0;
      split.prevDistanceM = 0;
      const elapsed = Math.max(0, time - split.startT),
        initialSpeed = split.prevSpeedMps > startSpeedMps ? split.prevSpeedMps : startSpeedMps;
      split.distanceM += .5 * (initialSpeed + speed) * elapsed
    }
    split.prevT = time;
    split.prevSpeedMps = speed;
    return
  }
  const previousSpeed = split.prevSpeedMps,
    previousTime = split.prevT,
    previousDistance = split.distanceM;
  split.prevDistanceM = previousDistance;
  split.distanceM += .5 * (Math.max(0, previousSpeed) + Math.max(0, speed)) * Math.max(0, time - previousTime);
  if (!Number.isFinite(split.mph60Ms)) {
    const crossing = interpolateCrossing(previousTime, previousSpeed, time, speed, splitTargets.mph60);
    Number.isFinite(crossing) && (split.mph60Ms = 1e3 * Math.max(0, crossing - split.startT))
  }
  if (!Number.isFinite(split.mph100Ms)) {
    const crossing = interpolateCrossing(previousTime, previousSpeed, time, speed, splitTargets.mph100);
    Number.isFinite(crossing) && (split.mph100Ms = 1e3 * Math.max(0, crossing - split.startT))
  }
  if (!Number.isFinite(split.kph100T)) {
    const crossing = interpolateCrossing(previousTime, previousSpeed, time, speed, splitTargets.kph100);
    Number.isFinite(crossing) && (split.kph100T = crossing)
  }
  if (!Number.isFinite(split.kph200T)) {
    const crossing = interpolateCrossing(previousTime, previousSpeed, time, speed, splitTargets.kph200);
    Number.isFinite(crossing) && (split.kph200T = crossing, Number.isFinite(split.kph100T) && (split.kph100to200Ms = 1e3 * Math.max(0, split.kph200T - split.kph100T)))
  }
  if (!Number.isFinite(split.quarterMs)) {
    const crossing = interpolateCrossing(previousTime, previousDistance, time, split.distanceM, splitTargets.quarterM);
    Number.isFinite(crossing) && (split.quarterMs = 1e3 * Math.max(0, crossing - split.startT))
  }
  if (!Number.isFinite(split.halfMs)) {
    const crossing = interpolateCrossing(previousTime, previousDistance, time, split.distanceM, splitTargets.halfM);
    Number.isFinite(crossing) && (split.halfMs = 1e3 * Math.max(0, crossing - split.startT))
  }
  if (!Number.isFinite(split.kmMs)) {
    const crossing = interpolateCrossing(previousTime, previousDistance, time, split.distanceM, splitTargets.kmM);
    Number.isFinite(crossing) && (split.kmMs = 1e3 * Math.max(0, crossing - split.startT))
  }
  split.prevT = time;
  split.prevSpeedMps = speed
}

