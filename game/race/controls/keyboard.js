const keyNames = new Map([
  ["ArrowUp", "up"], ["ArrowDown", "down"], ["ArrowLeft", "left"], ["ArrowRight", "right"], [" ", "handbrake"],
]);

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function currentGear(state, telemetry) {
  if (Number.isFinite(telemetry?.gear)) return Math.round(telemetry.gear);
  return Number.isFinite(state.gear) ? Math.round(state.gear) : 1;
}

export class KeyboardControls {
  #keys = { up: false, down: false, left: false, right: false, handbrake: false };
  #steering = 0;
  #lastSteeringMs = 0;

  get steering() {
    return this.#steering;
  }

  setKey(key, pressed) {
    const name = keyNames.get(key);
    if (!name || this.#keys[name] === pressed) return false;
    this.#keys[name] = pressed;
    if (pressed && name === "left") this.#keys.right = false;
    if (pressed && name === "right") this.#keys.left = false;
    return true;
  }

  sync(state, telemetry) {
    const reverse = currentGear(state, telemetry) < 0;
    state.acceleratorPressed = Number(reverse ? this.#keys.down : this.#keys.up);
    state.brakePressed = reverse ? this.#keys.up : this.#keys.down;
    state.leftPressed = this.#keys.left;
    state.rightPressed = this.#keys.right;
    state.ebrakePressed = Number(this.#keys.handbrake);
  }

  release(state, telemetry) {
    for (const name of keyNames.values()) this.#keys[name] = false;
    this.#steering = 0;
    this.#lastSteeringMs = 0;
    this.sync(state, telemetry);
  }

  #steer(speedMps, nowMs) {
    const direction = Number(this.#keys.right) - Number(this.#keys.left);
    const dt = this.#lastSteeringMs ? clamp((nowMs - this.#lastSteeringMs) / 1000, 0.001, 0.08) : 1 / 60;
    this.#lastSteeringMs = nowMs;
    const speed = Math.abs(speedMps);
    const limit = clamp(1 / (1 + (2.2369362921 * speed / 18) ** 1.7), 0.07, 1);
    const speedFraction = clamp(speed / 58, 0, 1);
    const centering = direction === 0 || Math.sign(direction) !== Math.sign(this.#steering);
    const rate = centering ? 3.6 + 1.2 * speedFraction : 2.2 - 1.15 * speedFraction;
    this.#steering += clamp(direction * limit - this.#steering, -rate * dt, rate * dt);
    if (direction === 0 && Math.abs(this.#steering) < 0.01) this.#steering = 0;
    return clamp(this.#steering, -1, 1);
  }

  inputPayload(state, telemetry, tireGrip, nowMs = performance.now()) {
    this.sync(state, telemetry);
    const reverse = currentGear(state, telemetry) < 0;
    let throttle = state.acceleratorPressed;
    const brake = Number(state.brakePressed);
    let clutch = 1;
    const hasSignedSpeed = Number.isFinite(telemetry?.longitudinal_speed_mps);
    const speed = hasSignedSpeed ? telemetry.longitudinal_speed_mps
      : Number.isFinite(telemetry?.speed_mps) ? telemetry.speed_mps * (reverse ? -1 : 1)
      : Number.isFinite(state.v) ? state.v * (reverse ? -1 : 1) : 0;
    const coupledRpm = telemetry?.motor_states?.[0]?.wheel_coupled_rpm;
    const opposingSpeed = reverse ? speed > 0.5 : speed < -0.5;
    const opposingRpm = !hasSignedSpeed && Number.isFinite(coupledRpm)
      && (reverse ? coupledRpm > 80 : coupledRpm < -80);
    if (throttle > 0 && (opposingSpeed || opposingRpm)) {
      const opposition = Math.max(Math.abs(speed), Number.isFinite(coupledRpm) ? Math.abs(coupledRpm) / 120 : 0);
      clutch = opposition > 2.5 ? 0 : opposition > 1.2 ? 0.18 : 0.42;
      throttle = Math.min(throttle, 0.28);
    }
    const payload = {
      type: "input", race_active: true,
      throttle, brake, handbrake: state.ebrakePressed,
      steer: this.#steer(speed, nowMs), clutch,
      forward_cmd: this.#keys.up,
      reverse_cmd: this.#keys.down,
      autoshift: Boolean(state.autoshift),
      tire_mu_fl: tireGrip?.fl ?? 1, tire_mu_fr: tireGrip?.fr ?? 1,
      tire_mu_rl: tireGrip?.rl ?? 1, tire_mu_rr: tireGrip?.rr ?? 1,
    };
    if (Array.isArray(state.__pistonMotorGears) && state.__pistonMotorGears.length > 0) {
      payload.motor_gears = state.__pistonMotorGears.map(gear => Math.max(1, Math.round(Number(gear) || 1)));
    }
    return payload;
  }
}
