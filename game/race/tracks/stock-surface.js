const MAX_CACHED_TILES = 16;

/** Samples the same four stock-track pixels as the tire-grip and track-limit checks. */
export class StockSurfacePixels {
  constructor(tiles, columns, rows, tileWidth, tileHeight) {
    this.tiles = tiles;
    this.columns = columns;
    this.rows = rows;
    this.tileWidth = tileWidth;
    this.tileHeight = tileHeight;
    this.pixels = new Map();
    const scratch = document.createElement("canvas");
    this.context = scratch.getContext("2d", { willReadFrequently: true });
  }

  sample(x, y) {
    if (!this.context) return null;
    // The stock tile renderer offsets the source by one pixel for its seam padding.
    const originX = x + 1;
    const originY = y + 1;
    const firstColumn = Math.max(0, Math.floor((x - this.tileWidth / 2) / this.tileWidth));
    const lastColumn = Math.min(this.columns - 1, Math.ceil((x + this.tileWidth / 2) / this.tileWidth) - 1);
    const firstRow = Math.max(0, Math.floor((y - this.tileHeight / 2) / this.tileHeight));
    const lastRow = Math.min(this.rows - 1, Math.ceil((y + this.tileHeight / 2) / this.tileHeight) - 1);
    if (firstColumn > lastColumn || firstRow > lastRow) return null;

    const grip = (offsetX, offsetY) => {
      const worldX = originX + offsetX;
      const worldY = originY + offsetY;
      // Draw order gives the last overlapping tile priority at a seam.
      const column = Math.min(lastColumn, Math.floor((worldX + 0.5) / this.tileWidth));
      const row = Math.min(lastRow, Math.floor((worldY + 0.5) / this.tileHeight));
      if (column < firstColumn || row < firstRow) return 0.8;
      return this.gripAtTile(row * this.columns + column,
        worldX - column * this.tileWidth, worldY - row * this.tileHeight);
    };
    return { rl: grip(6, 2), rr: grip(6, 18), fr: grip(36, 2), fl: grip(36, 18) };
  }

  gripAtTile(index, x, y) {
    const tile = this.tiles[index];
    if (!tile || x < -0.5 || y < -0.5 || x >= tile.width - 0.5 || y >= tile.height - 0.5) return 0.8;
    let pixels = this.pixels.get(index);
    if (!pixels) {
      const { context } = this;
      context.canvas.width = tile.width;
      context.canvas.height = tile.height;
      context.drawImage(tile, 0, 0);
      pixels = context.getImageData(0, 0, tile.width, tile.height).data;
    } else {
      this.pixels.delete(index);
    }
    this.pixels.set(index, pixels);
    if (this.pixels.size > MAX_CACHED_TILES) {
      this.pixels.delete(this.pixels.keys().next().value);
    }

    const left = Math.max(0, Math.floor(x));
    const top = Math.max(0, Math.floor(y));
    const right = Math.min(tile.width - 1, left + 1);
    const bottom = Math.min(tile.height - 1, top + 1);
    const blendX = Math.max(0, x - left);
    const blendY = Math.max(0, y - top);
    const topLeft = (top * tile.width + left) * 4;
    const topRight = (top * tile.width + right) * 4;
    const bottomLeft = (bottom * tile.width + left) * 4;
    const bottomRight = (bottom * tile.width + right) * 4;
    const color = channel => Math.round(
      (pixels[topLeft + channel] * (1 - blendX) + pixels[topRight + channel] * blendX) * (1 - blendY)
      + (pixels[bottomLeft + channel] * (1 - blendX) + pixels[bottomRight + channel] * blendX) * blendY);
    return Math.abs(color(0) - 129) < 10 && Math.abs(color(1) - 130) < 10 && Math.abs(color(2) - 134) < 10 ? 1 : 0.8;
  }
}
