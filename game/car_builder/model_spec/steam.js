import { asRecord, clamp, isRecord, lower, numeric, round3 } from "./values.js";

const fuelTypes = new Set(["coal", "wood", "fuel oil", "natural gas", "biofuel", "electric heater"]);

function deriveSteamObject(holder, peakKw, peakTorque, redline) {
  const steam = asRecord(holder.steam);
  const fuel = lower(steam.fuelType);
  steam.fuelType = fuelTypes.has(fuel) ? fuel : "coal";
  const fields = {
    boilerPressureBar: [16, 0.5, 220], boilerVolumeL: [40, 1, 900],
    superheatC: [180, 0, 700], cutoff01: [0.45, 0.05, 0.95],
    expanderEfficiency01: [0.62, 0.1, 0.95], mechanicalEfficiency01: [0.86, 0.1, 0.98],
    condenserEfficiency01: [0.55, 0, 0.98], burnRate01: [1, 0.1, 2.5],
    waterMassKg: [60, 5, 1200], maxSteamTempC: [320, 100, 900],
  };
  const normalized = {};
  for (const [field, [fallback, min, max]] of Object.entries(fields)) {
    normalized[field] = clamp(numeric(steam[field], fallback), min, max);
    steam[field] = round3(normalized[field]);
  }
  const { boilerPressureBar: pressure, boilerVolumeL: volume, superheatC: superheat,
    cutoff01: cutoff, expanderEfficiency01: expander, mechanicalEfficiency01: mechanical,
    condenserEfficiency01: condenser, burnRate01: burn, maxSteamTempC: maxTemp } = normalized;
  const pressureFactor = Math.max(0.2236, (pressure / 16) ** 0.5);
  const storageFactor = Math.max(0.2, (volume / 40) ** 0.28);
  const efficiency = expander * mechanical * (0.72 + 0.28 * condenser);
  const flow = clamp((0.22 + 0.014 * pressure) * pressureFactor * storageFactor * burn * (0.62 + 0.38 * cutoff), 0.02, 18);
  const power = clamp(flow * ((120 + 3.6 * pressure + 0.38 * superheat) * efficiency), 1, 50_000);
  const torque = clamp(Math.max(20, peakTorque) * (0.66 + 0.34 * pressureFactor)
    * (0.82 + 0.36 * cutoff) * (0.86 + 0.28 * mechanical)
    * (1 + 0.25 * Math.max(0, (maxTemp - 300) / 300)), 10, 200_000);
  const limitingPower = Math.min(power, Math.max(1, peakKw) * 1.65);
  const rpmCap = Math.max(600, limitingPower * 9549 / Math.max(1, torque));
  steam.derivedSteamFlowKgPerS = round3(flow);
  steam.derivedPeakSteamPowerKw = round3(power);
  steam.derivedSteamTorqueNm = round3(torque);
  steam.derivedSteamTorqueScale = round3(clamp(torque / Math.max(20, peakTorque), 0.15, 4));
  steam.recommendedRedlineRpm = round3(clamp(0.65 * Math.max(300, redline) + 0.35 * rpmCap, 700, 7200));
  holder.steam = steam;
}

export function deriveSteam(engine) {
  const peakPower = numeric(engine.powerTorque?.peakPowerKw, 125);
  const peakTorque = numeric(engine.powerTorque?.peakTorqueNm, 210);
  const redline = numeric(engine.redlineRpm, 2800);
  deriveSteamObject(engine, peakPower, peakTorque, redline);
  for (const unit of engine.powerUnits) {
    if (!lower(unit.type).includes("steam") || !isRecord(unit.unitEngine)) continue;
    const motor = unit.unitEngine;
    deriveSteamObject(motor, numeric(motor.powerTorque?.peakPowerKw, peakPower),
      numeric(motor.powerTorque?.peakTorqueNm, peakTorque), numeric(motor.redlineRpm, redline));
  }
}
