export function resetLapClock(state) {
  state.__pistonTimerResetPending = true;
  state.__pistonTimerBaseSimMs = NaN;
  state.__pistonTimerBaseLapMs = NaN;
  state.__pistonTimerSeq = NaN;
}

export function advanceLapClock(state, telemetry, fallbackStepMs = 0) {
  if (state.pause) return;
  if (!Number.isFinite(telemetry?.t) || !Number.isFinite(telemetry?.init_seq)) {
    state.timermili += fallbackStepMs;
    return;
  }
  const sequence = telemetry.init_seq | 0;
  const simulationMs = Math.max(0, telemetry.t * 1000);
  if (state.__pistonTimerSeq !== sequence || state.__pistonTimerResetPending
      || !Number.isFinite(state.__pistonTimerBaseSimMs) || !Number.isFinite(state.__pistonTimerBaseLapMs)) {
    state.__pistonTimerSeq = sequence;
    state.__pistonTimerBaseSimMs = simulationMs;
    state.__pistonTimerBaseLapMs = Number.isFinite(state.timermili) ? state.timermili : 0;
    state.__pistonTimerResetPending = false;
  }
  const elapsed = Math.max(0, simulationMs - state.__pistonTimerBaseSimMs);
  state.timermili = state.__pistonTimerBaseLapMs + elapsed;
}

export function formatLapTime(milliseconds, compact = true) {
  const number = Number(milliseconds);
  const time = Number.isFinite(number) ? Math.max(0, Math.round(number)) : 0;
  const minutes = Math.floor(time / 60_000);
  const seconds = String(Math.floor(time / 1000) % 60).padStart(2, "0");
  const fraction = String(time % 1000).padStart(3, "0");
  return `${minutes}:${seconds}:${compact ? fraction[0] : fraction}`;
}

export function formatLapResult(milliseconds, invalid) {
  return formatLapTime(milliseconds, false) + (invalid ? "!" : "");
}
