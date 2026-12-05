import { maxFileBytes, parseReplay, serializeReplay } from "./format.js";
import { listBestReplays } from "./storage.js";

const byId = id => document.getElementById(id);
const timeline = byId("timeline");
const status = byId("status");
const play = byId("play");
let replay;
let animation;

function pause() {
  cancelAnimationFrame(animation);
  animation = undefined;
  play.textContent = "Play";
}

function renderFrame() {
  const frame = replay.frames[Number(timeline.value)];
  const seconds = frame.t - replay.frames[0].t;
  byId("telemetry").textContent =
    `${seconds.toFixed(2)} s ? ${(frame.out.speed_mps * 3.6).toFixed(1)} km/h ? ${Math.round(frame.out.rpm)} RPM`;
}

function openReplay(value) {
  pause();
  replay = value;
  timeline.max = replay.frames.length - 1;
  timeline.value = 0;
  status.textContent = replay.meta.car;
  byId("controls").hidden = false;
  renderFrame();
}

timeline.addEventListener("input", () => {
  pause();
  renderFrame();
});

play.addEventListener("click", () => {
  if (animation !== undefined) return pause();
  let index = Number(timeline.value);
  if (index === replay.frames.length - 1) index = 0;
  const startTime = performance.now();
  const startFrameTime = replay.frames[index].t;
  play.textContent = "Pause";
  function advance(now) {
    const time = startFrameTime + (now - startTime) / 1000;
    while (index + 1 < replay.frames.length && replay.frames[index + 1].t <= time) index++;
    timeline.value = index;
    renderFrame();
    if (index + 1 < replay.frames.length) animation = requestAnimationFrame(advance);
    else pause();
  }
  animation = requestAnimationFrame(advance);
});

byId("download").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([serializeReplay(replay)], { type: "application/x-ndjson" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "rockport-replay.jsonl";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

byId("import").addEventListener("change", async ({ target }) => {
  const file = target.files[0];
  if (!file) return;
  try {
    if (file.size > maxFileBytes) throw new Error("Replay exceeds the 32 MB import limit.");
    openReplay(parseReplay(await file.text()));
  } catch (error) {
    status.textContent = `Could not open replay. ${error.message}`;
  } finally {
    target.value = "";
  }
});

try {
  const saved = await listBestReplays();
  const select = byId("saved");
  for (const [index, item] of saved.entries()) {
    const track = item.meta.track_name || `Track ${item.meta.track_id}`;
    select.add(new Option(`${item.meta.car} ? ${track} ? ${(item.meta.lap_time_ms / 1000).toFixed(2)} s`, index));
  }
  select.addEventListener("change", () => {
    if (select.value !== "") openReplay(saved[Number(select.value)]);
  });
} catch (error) {
  status.textContent = "Saved replays are unavailable. You can still import a file.";
}
