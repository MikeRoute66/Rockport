import { FixedStepClock } from "./fixed-step-clock.js";
import { getModel } from "../storage/models.js";
import { addCarData, start, send, tick } from "./engine.js?v=career-drag-2";

let hidden = false;
let initialized = false;
let timer;
const clock = new FixedStepClock(60);
let commands = Promise.resolve();

self.onmessage = ({ data }) => {
  if (data.type === "visibility") {
    if (hidden === data.hidden) return;
    hidden = data.hidden;
    clearTimeout(timer);
    if (initialized && !hidden) restartClock();
    return;
  }
  const raceControls = data.type === "race-controls";
  if (!raceControls && data.type !== "input") return;
  commands = commands.then(async () => {
    const command = JSON.parse(data.json);
    const beginsSession = command.type === "init" || command.type === "dyno_init";
    if (beginsSession && command.custom_model_id) {
      const model = await getModel(command.custom_model_id);
      if (model) {
        command.custom_model_id = model.model_id;
        addCarData("custom_models/" + model.model_id + ".json", JSON.stringify(model));
      }
    }
    send(beginsSession ? JSON.stringify(command) : data.json);
    if (raceControls) self.postMessage({ type: "controls-applied" });
    if (beginsSession || command.type === "reset") {
      initialized = true;
      if (!hidden) restartClock();
    } else if (command.type === "input" && initialized && !hidden && clock.delay(performance.now()) <= 0) {
      // Foreground input can wake overdue physics even when worker timers are delayed.
      runTicks();
    }
  }).catch(fail);
};

function restartClock() {
  clearTimeout(timer);
  clock.reset(performance.now());
  scheduleTick();
}

function scheduleTick() {
  // Round up to avoid an early callback when the browser truncates fractional delays.
  timer = setTimeout(runTicks, Math.ceil(clock.delay(performance.now())));
}

function runTicks() {
  if (hidden || !initialized) return;
  clearTimeout(timer);
  try {
    const started = performance.now();
    // Yield between slow physics steps so input messages can get a turn during catch-up.
    for (let i = 0; i < 6; i++) {
      if (clock.take(started, 1) === 0) break;
      self.postMessage({ type: "state", json: tick() });
      if (performance.now() - started >= 8) break;
    }
    scheduleTick();
  } catch (error) {
    fail(error);
  }
}

function fail(error) {
  initialized = false;
  clearTimeout(timer);
  self.postMessage({ type: "error", message: error?.stack || String(error) });
}

try {
  const response = await fetch(new URL("../data/car_presets.json", import.meta.url));
  if (!response.ok) throw new Error("Car presets failed to load.");
  addCarData("car_presets.json", await response.text());
  start();
  self.postMessage({ type: "ready", raceControls: true });
} catch (error) {
  fail(error);
}
