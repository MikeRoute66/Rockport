export function getProfileStorageKey(base) {
  const name = (localStorage.getItem("username") || "LocalPlayer").trim()
    .toLowerCase().replace(/[^a-z0-9_.-]+/g, "_");
  return base + "__" + (name || "localplayer");
}

export function getProfileStorageItem(base) {
  return localStorage.getItem(getProfileStorageKey(base));
}

export function setProfileStorageItem(base, value) {
  localStorage.setItem(getProfileStorageKey(base), value);
}
