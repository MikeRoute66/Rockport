import { deriveAero } from "./aero.js";
import { deriveElectric } from "./electric.js";
import { deriveEngineLayout, derivePowerUnits } from "./power_units.js";
import { deriveSteam } from "./steam.js";
import { isRecord, numeric } from "./values.js";

function normalizeValues(value) {
  if (Array.isArray(value)) return value.map(normalizeValues);
  if (isRecord(value)) return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalizeValues(value[key])]));
  if (typeof value === "number") return Number.isFinite(value) ? Number(value.toFixed(9)) : null;
  return value;
}

export function normalizeSpec(input) {
  const spec = structuredClone(input);
  for (const key of ["model_id", "version_created_at", "author_name", "author", "author_notes", "created_at", "updated_at"]) {
    delete spec[key];
  }
  spec.schema_version = Math.trunc(numeric(spec.schema_version || 1, 1));
  const engine = spec.engine;
  if (isRecord(engine)) {
    deriveEngineLayout(engine);
    derivePowerUnits(spec, engine);
  }
  deriveAero(spec);
  if (isRecord(engine)) {
    deriveElectric(engine);
    deriveSteam(engine);
  }
  return normalizeValues(spec);
}

export async function modelId(spec) {
  const bytes = new TextEncoder().encode(JSON.stringify(spec));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
