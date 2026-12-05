import { finiteNumber } from "./numbers.js";

export async function ensureMaskLoaded(track) {
  const mask = track?.customMask;
  if (!mask?.dataUrl || mask.ready || mask.loading) return;
  mask.loading = true;
  try {
    const image = await new Promise((resolve, reject) => {
      const source = new Image();
      source.onload = () => resolve(source);
      source.onerror = reject;
      source.src = mask.dataUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, image.naturalWidth || image.width || 1);
    canvas.height = Math.max(1, image.naturalHeight || image.height || 1);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Mask context unavailable.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    Object.assign(mask, { image, canvas, width: canvas.width, height: canvas.height, pixels, ready: true });
  } catch {
    mask.ready = false;
  } finally {
    mask.loading = false;
  }
}

export function isMaskDrivable(track, x, y) {
  const mask = track?.customMask;
  if (!mask?.dataUrl || !mask.ready || !mask.pixels || !mask.width || !mask.height) return true;
  const width = Math.max(1, finiteNumber(track.width, mask.width));
  const height = Math.max(1, finiteNumber(track.height, mask.height));
  if (x < 0 || y < 0 || x >= width || y >= height) return false;
  const pixelX = Math.floor(x / width * mask.width);
  const pixelY = Math.floor(y / height * mask.height);
  const index = (pixelY * mask.width + pixelX) * 4;
  const brightness = (mask.pixels[index] + mask.pixels[index + 1] + mask.pixels[index + 2]) / 3;
  return mask.pixels[index + 3] > 8 && brightness >= finiteNumber(mask.threshold, 140);
}
