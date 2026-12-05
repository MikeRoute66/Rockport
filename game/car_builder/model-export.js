export function downloadModel(payload) {
  const name = String(payload.model_name || "rockport-model").trim()
    .replace(/[^a-z0-9_-]+/gi, "-").slice(0, 80) || "rockport-model";
  const blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
