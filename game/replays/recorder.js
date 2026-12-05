import { maxFrames, replayFormat } from "./format.js";
import { saveBestReplay } from "./storage.js";

export class ReplayRecorder {
  #current;
  #lastTime = -Infinity;
  #overflow = false;

  begin({ car, track_id = 0, track_key, track_name, init_seq, custom_model_id }) {
    this.#current = {
      id: JSON.stringify([custom_model_id || car, track_key || track_id]),
      meta: { type: "meta", format: replayFormat, car, track_id, track_key, track_name, init_seq, created: new Date().toISOString() },
      frames: [],
    };
    this.#lastTime = -Infinity;
    this.#overflow = false;
  }

  record(state) {
    const replay = this.#current;
    if (!replay || state.init_seq !== replay.meta.init_seq || state.t <= this.#lastTime) return;
    if (replay.frames.length >= maxFrames) {
      this.#overflow = true;
      return;
    }
    this.#lastTime = state.t;
    replay.frames.push({
      type: "frame", t: state.t, stamp: state.stamp, car: state.car,
      in: { throttle: state.throttle_in, brake: state.brake_in, steer: state.steer, gear: state.gear },
      out: { rpm: state.rpm, speed_mps: state.speed_mps, torque_nm: state.torque_nm, slip_ratio: state.slip_ratio },
      pose: { x: state.x, y: state.y, heading: state.heading },
    });
  }

  async finish({ track_id, personal_best, lap_time_ms }) {
    const replay = this.#current;
    if (!replay || replay.meta.track_id !== track_id) return;
    const save = personal_best && replay.frames.length > 0 && !this.#overflow;
    replay.meta.lap_time_ms = lap_time_ms;
    this.#current = { ...replay, meta: { ...replay.meta, created: new Date().toISOString() }, frames: [] };
    this.#overflow = false;
    if (save) await saveBestReplay(replay);
  }
}
