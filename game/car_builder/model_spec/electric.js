import { clamp, isRecord, numeric, round3 } from "./values.js";

export function deriveElectric(engine) {
  if (!isRecord(engine.ev)) return;
  const ev = engine.ev;
  const batteryKwh = Math.max(0, numeric(ev.batteryCapacityKWh, 90));
  const voltage = Math.max(1, numeric(ev.dcBusVoltageV, 800));
  const diameter = Math.max(0.1, numeric(ev.motorOuterDiameterMm, 280));
  const length = Math.max(0.1, numeric(ev.motorStackLengthMm, 180));
  const efficiency = clamp(numeric(ev.motorEfficiency01, 0.93), 0, 1);
  const current = batteryKwh * 1000 * 8 / voltage;
  const radius = diameter / 1000 * 0.5;
  const volume = Math.PI * radius * radius * (length / 1000) * 1000;
  const type = ev.motorType || "PMSM";
  const [torqueDensity, powerDensity] = type === "Induction" ? [28, 18]
    : type === "Switched Reluctance" ? [24, 16] : [40, 24];
  const material = new Map([
    ["amorphous steel + NdFeB", 1.12],
    ["silicon steel + ferrite", 0.82],
    ["steel + copper (induction)", 0.88],
  ]).get(ev.motorMaterial) ?? 1;
  const torquePerAmp = 0.0018 * diameter * material * (type === "PMSM" ? 1 : 0.85);
  const torque = Math.min(current * torquePerAmp, volume * torqueDensity * material);
  const power = Math.min(voltage * current * efficiency / 1000, volume * powerDensity * material);
  ev.derivedBatteryCurrentA = round3(current);
  ev.derivedPeakMotorPowerKw = round3(power);
  ev.derivedPeakMotorTorqueNm = round3(torque);
  ev.baseRpm = round3((power * 1000 / Math.max(1, torque)) * 60 / (2 * Math.PI));
  for (const field of ["peakMotorTorqueNm", "peakMotorPowerKw", "inverterCurrentLimitA",
    "motorTorqueConstantNmPerA", "thermalLimit01", "magneticLimit01"]) delete ev[field];
}
