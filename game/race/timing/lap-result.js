export function finishLap(state, user, { recordBest = true } = {}) {
  if (state.timeshow !== "" && !state.timeshow.startsWith("drag")) return null;
  if (!state.properStartCheck) {
    state.resetTimer(true, false);
    return null;
  }

  state.save();
  const valid = !state.touched && Boolean(state.checkpoint2);
  const lapTimeMs = Math.max(0, Math.round(Number(state.timermili) || 0));
  const trackId = Number.isFinite(Number(state.activeTrack)) ? state.activeTrack | 0 : 0;
  let personalBest = false;
  if (valid) {
    const lap = state.currentLap();
    const best = user.getBestLap(state);
    personalBest = recordBest && ((lap.time < best.time && lap.invalid === best.invalid)
      || (!lap.invalid && best.invalid));
    if (personalBest) {
      user.setBestLap(state, lap);
      state.bestLap = user.getBestLap(state);
      user.saveBestArrays();
    }
    state.resetTimer(true, true);
    state.previousLap = lap;
  } else {
    state.resetTimer(true, true);
    state.previousLap.invalid = true;
  }
  return { valid, trackId, lapTimeMs, personalBest };
}
