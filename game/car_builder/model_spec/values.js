export const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
export const asRecord = value => isRecord(value) ? value : {};
export const lower = value => String(value || "").trim().toLowerCase();
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function numeric(value, fallback) {
  if (!["number", "string", "boolean"].includes(typeof value)) return fallback;
  if (typeof value === "string" && !/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i.test(value.trim())) return fallback;
  const result = Number(value);
  return Number.isFinite(result) ? result : fallback;
}

export function roundEven(value) {
  const rounded = Math.round(value);
  return rounded - value === 0.5 && rounded % 2 !== 0 ? rounded - 1 : rounded;
}

export const round3 = value => Number(value.toFixed(3));
