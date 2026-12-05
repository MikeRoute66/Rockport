import { numericRules, requiredSections } from "./rules.js";

const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const lower = value => String(value ?? "").trim().toLowerCase();

function number(value) {
  if (typeof value === "string" && !/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i.test(value.trim())) return null;
  if (!["number", "string", "boolean"].includes(typeof value)) return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function getPath(object, path) {
  return path.split(".").reduce(
    (current, key) => isObject(current) && Object.hasOwn(current, key) ? current[key] : undefined,
    object,
  );
}

const motorTypes = new Set(["electric", "piston", "rotary", "steam"]);
const driveTargets = new Set(["front", "rear", "all", "front-left", "front-right", "rear-left", "rear-right"]);
const evGeometry = new Set(["motorOuterDiameterMm", "motorStackLengthMm", "motorEfficiency01", "baseRpm", "maxRpm", "regenTorqueNm"]);
const treadGeometry = new Set(["treadWidthMm", "treadThicknessMm", "bogieCountPerSide"]);
const electricModes = new Set(["ev", "electric", "electric-only"]);

function validatePowerUnits(units, errors) {
  if (units == null) return;
  if (!Array.isArray(units)) {
    errors.push("engine.powerUnits must be an array");
    return;
  }
  units.forEach((unit, index) => {
    const path = `engine.powerUnits[${index}]`;
    if (!isObject(unit)) {
      errors.push(`${path} must be an object`);
      return;
    }
    if (!motorTypes.has(lower(unit.type))) {
      errors.push(`${path}.type must be one of ['electric', 'piston', 'rotary', 'steam']`);
    }
    const wheels = number(unit.drivenWheels);
    // Match the original round-to-even behavior at half-integers.
    const rounded = wheels === null ? null : Math.round(wheels);
    const evenRounded = wheels !== null && rounded - wheels === 0.5 && rounded % 2 !== 0
      ? rounded - 1 : rounded;
    if (![1, 2, 4].includes(evenRounded)) errors.push(`${path}.drivenWheels must be 1, 2, or 4`);
    const target = lower(unit.driveTarget);
    if (target && !driveTargets.has(target)) errors.push(`${path}.driveTarget is invalid`);
  });
}

export function validateModel(payload) {
  const errors = [];
  const warnings = [];
  const result = () => ({ ok: errors.length === 0, errors, warnings });
  if (!isObject(payload)) {
    errors.push("spec payload must be an object");
    return result();
  }
  if (typeof payload.model_name !== "string" || !payload.model_name.trim()) errors.push("model_name is required");
  const spec = payload.spec;
  if (!isObject(spec)) {
    errors.push("spec is required and must be an object");
    return result();
  }
  for (const section of requiredSections) {
    if (!isObject(spec[section])) errors.push(`spec.${section} is required and must be an object`);
  }
  const get = path => getPath(spec, path);
  const getNumber = path => number(get(path));
  const idle = getNumber("engine.idleRpm");
  const redline = getNumber("engine.redlineRpm");
  const limiter = getNumber("engine.limiterRpm");
  if (idle !== null && redline !== null && idle >= redline) errors.push("idle RPM must be lower than redline RPM");
  if (redline !== null && limiter !== null && limiter < redline) errors.push("limiter RPM must be >= redline RPM");

  const torqueStart = getNumber("engine.powerTorque.peakTorqueRpmStart");
  const torqueEnd = getNumber("engine.powerTorque.peakTorqueRpmEnd");
  if (torqueStart !== null && torqueEnd !== null && torqueStart > torqueEnd) errors.push("torque start RPM must be <= torque end RPM");
  const evBase = getNumber("engine.ev.baseRpm");
  const evMax = getNumber("engine.ev.maxRpm");
  if (evBase !== null && evMax !== null && evMax < evBase) errors.push("EV max RPM must be >= EV base RPM");

  const front = getNumber("chassisGeometry.weightDistributionFrontRear.frontFrac");
  const rear = getNumber("chassisGeometry.weightDistributionFrontRear.rearFrac");
  if (front !== null && rear !== null && Math.abs(front + rear - 1) > 0.12) {
    warnings.push("front+rear weight fraction is far from 1.0");
  }
  const bore = getNumber("engine.boreMm");
  const stroke = getNumber("engine.strokeMm");
  if (bore !== null && stroke !== null && stroke > 1e-9 && (bore / stroke < 0.65 || bore / stroke > 1.6)) {
    warnings.push("bore/stroke ratio is unusual");
  }
  if (get("engine.ev.peakMotorTorqueNm") != null || get("engine.ev.peakMotorPowerKw") != null) {
    warnings.push("engine.ev.peakMotorPowerKw/peakMotorTorqueNm are ignored; EV limits are derived from battery size and motor geometry/material");
  }

  const unitCount = getNumber("engine.powerUnitCount");
  if (unitCount !== null && unitCount < 1) errors.push("engine.powerUnitCount must be >= 1");
  const units = get("engine.powerUnits");
  validatePowerUnits(units, errors);

  const layout = lower(get("engine.configuration.layout"));
  const motorType = lower(get("engine.motorType"));
  const induction = lower(get("engine.induction.type"));
  const evMode = lower(get("engine.ev.powertrainMode"));
  const contact = lower(get("tiresWheels.contactType"));
  const hasTreads = contact.includes("tread") || contact.includes("track");
  const hasElectricUnit = Array.isArray(units) && units.some(unit => /elec|ev|motor/.test(lower(unit?.type)));
  const hasElectricHardware = getNumber("engine.ev.batteryCapacityKWh") > 0.01
    || getNumber("engine.ev.dcBusVoltageV") > 1 || hasElectricUnit || motorType === "electric";
  const checkEvGeometry = motorType === "electric" || ((evMode === "hybrid" || electricModes.has(evMode)) && hasElectricHardware);
  const electricLayout = layout.includes("electric") || induction === "electric" || electricModes.has(evMode);

  for (const [path, min, max, range] of numericRules) {
    const field = path.split(".").at(-1);
    if (!hasTreads && path.startsWith("simulationExtended.treadDrive.") && treadGeometry.has(field)) continue;
    if (!checkEvGeometry && path.startsWith("engine.ev.") && evGeometry.has(field)) continue;
    if (electricLayout && path === "engine.displacementL") continue;
    const raw = get(path);
    if (raw == null || raw === "") continue;
    const value = number(raw);
    if (value === null) errors.push(`${path} must be a finite number`);
    else if ((min !== null && value < min) || (max !== null && value > max)) errors.push(`${path} out of range [${range}]`);
  }
  return result();
}
