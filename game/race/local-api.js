import { getModel, listModels } from "../storage/models.js";

const activeModelKey = "rockport.activeModel";
const localLeaderboardKey = "local_leaderboard";

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export async function localRaceApi(endpoint, data, method) {
  if (endpoint.startsWith("specs/") && method === "GET") {
    const model = await getModel(decodeURIComponent(endpoint.slice("specs/".length)));
    if (!model) throw new Error("Model not found.");
    return model;
  }
  switch (endpoint) {
    case "playlist":
      return { tracks: [] };
    case "specs":
      return { models: (await listModels()).map(({ spec, ...summary }) => summary) };
    case "active-model":
      if (method === "POST") {
        localStorage.setItem(activeModelKey, JSON.stringify(data.model_id ?? ""));
      }
      return { model_id: read(activeModelKey, "") };
    case "local-leaderboard":
      // The race UI already writes its local leaderboard before mirroring it to the API.
      return read(localLeaderboardKey, {});
    case "local-leaderboard/clear":
    case "model-leaderboard/clear":
      return { ok: true };
    default:
      throw new Error("This feature is unavailable in the local alpha.");
  }
}
