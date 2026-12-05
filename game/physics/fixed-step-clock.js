/** Counts whole fixed steps due on a monotonic clock, retaining short scheduling delays. */
export class FixedStepClock {
  #origin;
  #steps = 0;
  #rateHz;

  constructor(rateHz) {
    this.#rateHz = rateHz;
  }

  reset(now) {
    this.#origin = now;
    this.#steps = 0;
  }

  take(now, limit) {
    if (this.#origin === undefined) this.reset(now);
    const due = Math.floor((now - this.#origin) * this.#rateHz / 1000) - this.#steps;
    const count = Math.max(0, Math.min(due, limit));
    this.#steps += count;
    return count;
  }

  delay(now) {
    return Math.max(0, this.#origin + (this.#steps + 1) * 1000 / this.#rateHz - now);
  }
}
