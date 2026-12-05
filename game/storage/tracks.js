const trackStorageKey = "ptr_custom_tracks_v1";

export function readTracks() {
  try {
    const tracks = JSON.parse(localStorage.getItem(trackStorageKey) || "[]");
    return Array.isArray(tracks) ? tracks : [];
  } catch {
    return [];
  }
}

export function writeTracks(tracks) {
  localStorage.setItem(trackStorageKey, JSON.stringify(Array.isArray(tracks) ? tracks : []));
}
