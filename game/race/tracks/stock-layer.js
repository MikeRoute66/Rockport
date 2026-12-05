/** Positions cached stock track tiles behind the driving canvas. */
export class StockTrackLayer {
  #root;
  #visible = new Set();

  constructor(canvas) {
    if (!canvas.parentElement) return;
    const root = document.createElement("div");
    root.setAttribute("aria-hidden", "true");
    root.className = "stock-track-layer";
    Object.assign(root.style, {
      position: "absolute",
      top: "0",
      left: "0",
      pointerEvents: "none",
      willChange: "transform",
    });
    canvas.before(root);
    this.#root = root;
  }

  draw(track, x, y, width, height) {
    if (!this.#root || !track.loaded || track.isCustom) {
      this.clear();
      return false;
    }

    const firstColumn = Math.max(0, Math.floor((x - width / 2) / width));
    const lastColumn = Math.min(track.tileCols, Math.ceil((x + width / 2) / width));
    const firstRow = Math.max(0, Math.floor((y - height / 2) / height));
    const lastRow = Math.min(track.tileRows, Math.ceil((y + height / 2) / height));

    // Moving the existing layer means the canvas only paints the car and instruments.
    const left = width / 2 - x - 1;
    const top = height / 2 - y - 1;
    const transform = `translate3d(${left}px, ${top}px, 0)`;
    if (this.#root.style.transform !== transform) this.#root.style.transform = transform;
    const visible = new Set();
    for (let row = firstRow; row < lastRow; row++) {
      for (let column = firstColumn; column < lastColumn; column++) {
        const tile = track.tiles[row * track.tileCols + column];
        visible.add(tile);
        if (this.#visible.has(tile)) continue;
        Object.assign(tile.style, {
          display: "block",
          left: `${column * width}px`,
          top: `${row * height}px`,
        });
        this.#root.append(tile);
      }
    }
    for (const tile of this.#visible) {
      if (!visible.has(tile)) tile.remove();
    }
    this.#visible = visible;
    return true;
  }

  clear() {
    if (!this.#visible.size) return;
    this.#root.replaceChildren();
    this.#visible.clear();
  }
}
