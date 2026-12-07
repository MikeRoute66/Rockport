export const careerEvents = [
  { id: "track-5", track: 4, tier: 0, targetMs: 76_000, purse: 500 },
  { id: "track-1", track: 0, tier: 0, targetMs: 75_000, purse: 600 },
  { id: "track-4", track: 3, tier: 1, targetMs: 110_000, purse: 1050 },
  { id: "track-3", track: 2, tier: 1, targetMs: 108_000, purse: 1200 },
  { id: "track-2", track: 1, tier: 2, targetMs: 90_000, purse: 950 },
  { id: "eboladrome", track: 6, tier: 2, targetMs: 70_000, purse: 1150 },
  { id: "spa", track: 7, tier: 2, targetMs: 115_000, purse: 1500 },
];

export const careerCars = [
  { model: 2, tier: 0, price: 0 },
  { model: 5, tier: 1, price: 900 },
  { model: 4, tier: 1, price: 1200 },
  { model: 6, tier: 2, price: 1950 },
  { model: 1, tier: 2, price: 2200 },
];

export function eventUnlocked(progress, event) {
  return careerEvents.every(previous => previous.tier >= event.tier || progress.best[previous.id] < previous.targetMs);
}

export function canEnter(progress, event, car) {
  return eventUnlocked(progress, event) && car.tier === event.tier && progress.owned.includes(car.model);
}

export function careerComplete(progress) {
  return careerEvents.every(event => progress.best[event.id] < event.targetMs);
}

export function careerCarOffer(progress, car) {
  if (progress.owned.includes(car.model)) return "Owned";
  if (!careerEvents.some(event => event.tier === car.tier && eventUnlocked(progress, event))) return "Locked";
  if (!careerComplete(progress) && careerCars.some(other => other.tier === car.tier && progress.owned.includes(other.model))) {
    return "Available after the final event";
  }
  if (progress.credits < car.price) return "Insufficient credits";
  return "";
}

export function buyCareerCar(progress, car) {
  if (careerCarOffer(progress, car)) return false;
  progress.credits -= car.price;
  progress.owned.push(car.model);
  return true;
}

export function recordCareerLap(progress, event, car, result) {
  const time = result.lapTimeMs;
  if (!result.valid || result.trackId !== event.track || !Number.isSafeInteger(time) || time <= 0
      || !canEnter(progress, event, car) || time >= (progress.best[event.id] ?? Infinity)) return 0;
  const earned = time < event.targetMs && !(progress.best[event.id] < event.targetMs) ? event.purse : 0;
  progress.best[event.id] = time;
  progress.credits += earned;
  return earned;
}

export function loadCareer(serialized) {
  const fresh = { credits: 150, owned: [2], best: {} };
  try {
    const saved = JSON.parse(serialized);
    if (!Number.isSafeInteger(saved?.credits) || saved.credits < 0) return fresh;
    fresh.credits = saved.credits;
    fresh.owned.push(...careerCars.filter(car => car.price && saved.owned?.includes(car.model)).map(car => car.model));
    for (const event of careerEvents) {
      const time = saved.best?.[event.id];
      if (Number.isSafeInteger(time) && time > 0) fresh.best[event.id] = time;
    }
  } catch {
    return fresh;
  }
  return fresh;
}
