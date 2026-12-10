export const slots = {
  chassis: { label: "Chassis", mask: 1 },
  engine: { label: "Engine", mask: 2 },
  transmission: { label: "Drivetrain", mask: 0x3fc },
  tires: { label: "Tires", mask: 0x3c00 },
  suspension: { label: "Suspension", mask: 0xc000 },
  brakes: { label: "Brakes", mask: 0x30000 },
};

export const parts = {
  "steel-shell": { slot: "chassis", name: "Steel compact shell", price: 180, value: 1, description: "Standard weight" },
  "light-shell": { slot: "chassis", name: "Lightened compact shell", price: 610, value: .74, description: "26% less vehicle mass" },
  "stock-engine": { slot: "engine", name: "Stock 2.0 L engine", price: 160, value: 1, description: "Standard torque" },
  "sport-engine": { slot: "engine", name: "Sport 2.0 L engine", price: 410, value: 1.31, description: "+31% shaft torque" },
  "race-engine": { slot: "engine", name: "Race 2.0 L engine", price: 780, value: 1.63, description: "+63% shaft torque" },
  "road-drive": { slot: "transmission", name: "Road drivetrain", price: 140, value: 1, description: "Standard gearing" },
  "short-drive": { slot: "transmission", name: "Short-ratio drivetrain", price: 350, value: 1.17, description: "17% shorter final drive and quicker shifts" },
  "road-tires": { slot: "tires", name: "Road tire set", price: 85, value: 1, description: "Standard grip" },
  "drag-tires": { slot: "tires", name: "Drag radial set", price: 235, value: 1.30, description: "+30% base grip" },
  "road-suspension": { slot: "suspension", name: "Road suspension kit", price: 95, value: 1, description: "Standard spring rates" },
  "sport-suspension": { slot: "suspension", name: "Sport suspension kit", price: 265, value: 1.35, description: "35% stiffer springs" },
  "road-brakes": { slot: "brakes", name: "Road brake kit", price: 80, value: 1, description: "Standard brake force" },
  "sport-brakes": { slot: "brakes", name: "Sport brake kit", price: 245, value: 1.20, description: "+20% brake force" },
};

export const starterParts = ["steel-shell", "stock-engine", "road-drive", "road-tires", "road-suspension", "road-brakes"];

export function resaleValue(item) {
  return item.reclaimed || item.damage ? 0 : Math.floor(parts[item.part].price / 2);
}

export function installedPart(progress, slot) {
  return progress.inventory.find(item => item.id === progress.fitted[slot]);
}

function addPart(progress, part, reclaimed = false) {
  const item = { id: progress.nextId++, part, damage: 0, reclaimed };
  progress.inventory.push(item);
  progress.fitted[parts[part].slot] ??= item.id;
}

export function garageAction(progress, action, value) {
  if (action === "buy" || action === "reclaim") {
    const part = Object.hasOwn(parts, value) ? parts[value] : null;
    if (!part) return false;
    if (action === "buy") {
      if (progress.credits < part.price) return false;
      progress.credits -= part.price;
    } else if (!canReclaim(progress, value)) return false;
    addPart(progress, value, action === "reclaim");
    return true;
  }
  const index = progress.inventory.findIndex(item => item.id === value);
  if (index < 0) return false;
  const item = progress.inventory[index];
  const slot = parts[item.part].slot;
  if (action === "fit") progress.fitted[slot] = item.id;
  else if (action === "sell") {
    progress.credits += resaleValue(item);
    progress.inventory.splice(index, 1);
    if (progress.fitted[slot] === item.id) delete progress.fitted[slot];
  } else return false;
  return true;
}

export function canReclaim(progress, partId) {
  if (!starterParts.includes(partId)) return false;
  const slot = parts[partId].slot;
  return !progress.inventory.some(item => parts[item.part].slot === slot && !item.damage);
}

export function buildForRace(progress) {
  const items = Object.keys(slots).map(slot => installedPart(progress, slot));
  if (items.some(item => !item)) return null;
  return {
    ids: items.map(item => item.id),
    setup: items.map(item => parts[item.part].value),
    damage: items.reduce((mask, item) => mask | item.damage, 0),
  };
}

export function applyRaceDamage(progress, build, mask) {
  let changed = false;
  for (const id of build.ids) {
    const item = progress.inventory.find(part => part.id === id);
    if (!item) continue;
    const damage = item.damage | (mask & slots[parts[item.part].slot].mask);
    if (damage !== item.damage) {
      item.damage = damage;
      changed = true;
    }
  }
  return changed;
}

export function newGarage(credits) {
  const progress = { credits, inventory: [], fitted: {}, nextId: 1, best: {} };
  for (const part of starterParts) addPart(progress, part, true);
  return progress;
}
