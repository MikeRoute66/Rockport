function database() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("rockport-vehicles", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("models", { keyPath: "model_id" });
      request.result.createObjectStore("drafts", { keyPath: "model_id" });
      request.result.createObjectStore("templates", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore(name, mode, action) {
  const db = await database();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(name, mode);
      const request = action(transaction.objectStore(name));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export const listModels = () => withStore("models", "readonly", store => store.getAll());
export const saveModel = model => withStore("models", "readwrite", store => store.add(model));
export const saveDraft = model => withStore("drafts", "readwrite", store => store.put(model));
export const deleteModel = id => withStore("models", "readwrite", store => store.delete(id));
export const saveTemplate = template => withStore("templates", "readwrite", store => store.put(template));
export const readTemplates = () => withStore("templates", "readonly", store => store.getAll());

export async function getModel(id) {
  const key = String(id).replace(/^custom:/, "");
  return await withStore("models", "readonly", store => store.get(key))
    ?? await withStore("drafts", "readonly", store => store.get(key));
}
