export const replayFormat = "ptrial_replay_v1";
export const maxFrames = 36_000;
export const maxFileBytes = 32 * 1024 * 1024;

export function parseReplay(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2 || lines.length > maxFrames + 1) throw new Error("Unsupported replay length.");
  const [meta, ...frames] = lines.map(line => JSON.parse(line));
  if (meta?.type !== "meta" || meta.format !== replayFormat || typeof meta.car !== "string") {
    throw new Error("Unsupported replay format.");
  }
  let previous = -Infinity;
  for (const frame of frames) {
    if (frame?.type !== "frame" || !Number.isFinite(frame.t) || frame.t < previous
        || !Number.isFinite(frame.out?.speed_mps) || !Number.isFinite(frame.out?.rpm)) {
      throw new Error("Invalid replay frame.");
    }
    previous = frame.t;
  }
  return { meta, frames };
}

export function serializeReplay({ meta, frames }) {
  return [meta, ...frames].map(record => JSON.stringify(record)).join("\n") + "\n";
}
