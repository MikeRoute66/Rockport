import { newGarage, parts, slots } from "../../car_builder/career/parts.js";

export const careerEvents = [
  { id: "club-eighth", name: "Club ⅛ mile", meters: 201.168, targetMs: 12_800, purse: 290, repeatPurse: 25 },
  { id: "club-quarter", name: "Club ¼ mile", meters: 402.336, targetMs: 19_700, purse: 320 },
  { id: "sport-eighth", name: "Sport ⅛ mile", meters: 201.168, targetMs: 11_700, purse: 390 },
  { id: "sport-quarter", name: "Sport ¼ mile", meters: 402.336, targetMs: 17_400, purse: 450 },
  { id: "pro-quarter", name: "Pro ¼ mile", meters: 402.336, targetMs: 16_800, purse: 600 },
];

export function eventUnlocked(progress, event) {
  const index = careerEvents.indexOf(event);
  return index >= 0 && (index === 0 || cleared(progress, careerEvents[index - 1]));
}

export function cleared(progress, event) {
  return progress.best[event.id] < event.targetMs;
}

export function recordDragResult(progress, event, timeMs) {
  if (!eventUnlocked(progress, event) || !Number.isSafeInteger(timeMs) || timeMs <= 0) return 0;
  const purse = timeMs < event.targetMs ? (cleared(progress, event) ? event.repeatPurse ?? 0 : event.purse) : 0;
  if (timeMs < (progress.best[event.id] ?? Infinity)) progress.best[event.id] = timeMs;
  progress.credits += purse;
  return purse;
}

export function loadCareer(serialized, legacyCredits = 150) {
  let saved;
  try {
    saved = JSON.parse(serialized);
  } catch {
    return newGarage(legacyCredits);
  }
  if (!Number.isSafeInteger(saved?.credits) || saved.credits < 0 || !Array.isArray(saved.inventory)) {
    return newGarage(legacyCredits);
  }
  const progress = { credits: saved.credits, inventory: [], fitted: {}, nextId: 1, best: {} };
  const ids = new Set();
  for (const item of saved.inventory) {
    if (!item || !Object.hasOwn(parts, item.part) || !Number.isSafeInteger(item.id)
        || item.id < 1 || ids.has(item.id)) continue;
    ids.add(item.id);
    const { slot } = parts[item.part];
    progress.inventory.push({ id: item.id, part: item.part, damage: item.damage & slots[slot].mask, reclaimed: item.reclaimed === true });
    if (saved.fitted?.[slot] === item.id) progress.fitted[slot] = item.id;
    progress.nextId = Math.max(progress.nextId, item.id + 1);
  }
  if (Number.isSafeInteger(saved.nextId)) progress.nextId = Math.max(progress.nextId, saved.nextId);
  for (const event of careerEvents) {
    const time = saved.best?.[event.id];
    if (Number.isSafeInteger(time) && time > 0) progress.best[event.id] = time;
  }
  return progress;
}
