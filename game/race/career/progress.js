import { getProfileStorageItem, setProfileStorageItem } from "../../storage/profile.js";
import { loadCareer } from "./campaign.js?v=drag-garage";

const key = "career_v2";
// Trade-in credit for the previous career's whole-car purchases.
const legacyTradeIn = { 5: 450, 4: 600, 6: 975, 1: 1100 };

export function readCareerProgress(fallback) {
  try {
    const saved = getProfileStorageItem(key);
    if (saved) return loadCareer(saved);
    if (fallback) return fallback;
    const previous = JSON.parse(getProfileStorageItem("career_v1"));
    const balance = Number.isSafeInteger(previous?.credits) && previous.credits >= 0 ? previous.credits : 150;
    const owned = Array.isArray(previous?.owned) ? previous.owned : [];
    const credits = Object.entries(legacyTradeIn).reduce(
      (total, [model, value]) => total + (owned.includes(Number(model)) ? value : 0), balance);
    return loadCareer(null, credits);
  } catch {
    return fallback ?? loadCareer(null);
  }
}

export function saveCareerProgress(progress) {
  try {
    setProfileStorageItem(key, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}
