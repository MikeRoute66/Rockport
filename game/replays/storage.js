function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("rockport-replays", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("best", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(mode, operation) {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("best", mode);
      const request = operation(transaction.objectStore("best"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export function saveBestReplay(replay) {
  return withStore("readwrite", store => store.put(replay));
}

export function listBestReplays() {
  return withStore("readonly", store => store.getAll());
}
