import { ReplayRecorder } from "../replays/recorder.js";

export class PhysicsConnection extends EventTarget {
  readyState = 0;
  #replay = new ReplayRecorder();
  #pendingControls = null;
  #controlsInFlight = false;
  #supportsRaceControls = false;
  #worker = new Worker(new URL("./worker.js?v=race-controls-2", import.meta.url), { type: "module" });
  #visibility = () => this.#worker.postMessage({ type: "visibility", hidden: document.hidden });

  constructor() {
    super();
    document.addEventListener("visibilitychange", this.#visibility);
    this.#worker.onmessage = ({ data }) => {
      if (data.type === "ready" && this.readyState === 0) {
        this.#supportsRaceControls = data.raceControls === true;
        this.readyState = 1;
        this.#visibility();
        this.onopen?.();
        this.dispatchEvent(new Event("open"));
      } else if (data.type === "controls-applied" && this.readyState === 1) {
        this.#controlsInFlight = false;
        this.#flushControls();
      } else if (data.type === "state" && this.readyState === 1) {
        const state = JSON.parse(data.json);
        this.#replay.record(state);
        const event = new MessageEvent("message", { data: data.json });
        this.onmessage?.(event);
        this.dispatchEvent(event);
      } else if (data.type === "error") {
        this.#fail(data.message);
      }
    };
    this.#worker.onerror = event => this.#fail(event.message);
  }

  send(json) {
    if (this.readyState !== 1) return;
    const message = JSON.parse(json);
    if (message.type === "init") this.#replay.begin(message);
    if (message.type === "init" || message.type === "reset") this.#pendingControls = null;
    if (message.type === "replay_lap_result") {
      this.#replay.finish(message).catch(error => console.warn("Could not save replay", error));
      return;
    }
    this.#worker.postMessage({ type: "input", json });
  }

  sendRaceControls(controls) {
    if (this.readyState !== 1) return;
    if (!this.#supportsRaceControls) {
      // A browser may still have the previous worker cached during a Pages update.
      this.send(JSON.stringify(controls));
      return;
    }
    // Replace unsent snapshots so catch-up work cannot queue old accelerator or steering values.
    this.#pendingControls = controls;
    this.#flushControls();
  }

  #flushControls() {
    if (this.#controlsInFlight || !this.#pendingControls) return;
    const json = JSON.stringify(this.#pendingControls);
    this.#pendingControls = null;
    this.#controlsInFlight = true;
    this.#worker.postMessage({ type: "race-controls", json });
  }

  close() {
    if (this.readyState === 3) return;
    this.readyState = 3;
    this.#pendingControls = null;
    document.removeEventListener("visibilitychange", this.#visibility);
    this.#worker.terminate();
    this.onclose?.();
    this.dispatchEvent(new Event("close"));
  }

  #fail(message) {
    console.error("Rockport physics:", message);
    this.onerror?.(new Error(message));
    this.dispatchEvent(new ErrorEvent("error", { message }));
    this.close();
  }
}
