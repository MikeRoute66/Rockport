import { asRecord, isRecord, lower, numeric, roundEven } from "./values.js";

const motorTypes = new Set(["piston", "electric", "rotary", "steam"]);
const driveTargets = new Set(["front", "rear", "all", "front-left", "front-right", "rear-left", "rear-right"]);

export function deriveEngineLayout(engine) {
  if (!isRecord(engine.configuration)) return;
  const config = engine.configuration;
  const layout = lower(config.layout);
  if (layout.includes("electric")) {
    engine.induction = asRecord(engine.induction);
    engine.induction.type = "electric";
    if (numeric(config.cylinders, 0) < 1) config.cylinders = 1;
  }
  if (layout.includes("steam")) {
    engine.induction = asRecord(engine.induction);
    engine.induction.type = "NA";
    engine.ev = asRecord(engine.ev);
    engine.ev.powertrainMode = "combustion";
    engine.fuel = asRecord(engine.fuel);
    if (!String(engine.fuel.type || "").trim()) engine.fuel.type = "fuel oil";
    if (numeric(config.cylinders, 0) < 1) config.cylinders = 2;
  }
  if (layout.includes("rotary")) {
    const cylinders = numeric(config.cylinders, 0);
    const rotor = numeric(config.rotorCount, 0);
    config.rotorCount = Math.max(1, roundEven(rotor >= 1 ? rotor : roundEven(cylinders >= 1 ? cylinders : 2)));
    if (cylinders < 1) config.cylinders = config.rotorCount;
  }
}

function fillMissing(destination, defaults) {
  for (const [key, value] of Object.entries(defaults)) {
    if (!Object.hasOwn(destination, key) || destination[key] == null) {
      Object.defineProperty(destination, key, { value: structuredClone(value), enumerable: true, configurable: true, writable: true });
    } else if (isRecord(destination[key]) && isRecord(value)) {
      fillMissing(destination[key], value);
    }
  }
}

function resolveType(value, fallback) {
  const type = lower(value || fallback);
  if (motorTypes.has(type)) return type;
  if (type.includes("rot")) return "rotary";
  if (type.includes("steam")) return "steam";
  if (/elec|ev|motor/.test(type)) return "electric";
  return "piston";
}

export function derivePowerUnits(spec, engine) {
  const layout = lower(engine.configuration?.layout);
  const defaultType = layout.includes("steam") ? "steam"
    : layout.includes("electric") || lower(engine.ev?.powertrainMode) === "electric" ? "electric"
    : layout.includes("rotary") ? "rotary" : "piston";
  const units = Array.isArray(engine.powerUnits) ? engine.powerUnits : [];
  const count = Math.max(1, roundEven(numeric(engine.powerUnitCount, units.length || 1)));
  if (count > 128) throw new Error("Power-unit count exceeds the supported limit of 128.");
  const engineDefaults = { ...engine };
  for (const key of ["powerUnits", "powerUnitCount", "builderUiMode"]) delete engineDefaults[key];
  const transmissionDefaults = asRecord(spec.transmissionDriveline);

  engine.powerUnitCount = count;
  engine.powerUnits = Array.from({ length: count }, (_, index) => {
    const unit = asRecord(units[index]);
    const type = resolveType(unit.type, defaultType);
    const wheels = numeric(unit.drivenWheels, 2);
    const drivenWheels = wheels <= 1 ? 1 : wheels >= 4 ? 4 : 2;
    const defaultTarget = type === "electric" ? "front" : "rear";
    let driveTarget = lower(unit.driveTarget || defaultTarget);
    if (!driveTargets.has(driveTarget)) driveTarget = defaultTarget;
    if (drivenWheels === 4) driveTarget = "all";
    if (drivenWheels === 2 && (driveTarget.includes("-") || driveTarget === "all")) driveTarget = defaultTarget;
    if (drivenWheels === 1 && !driveTarget.includes("-")) driveTarget = driveTarget === "front" ? "front-left" : "rear-left";
    const unitEngine = asRecord(unit.unitEngine);
    const unitTransmission = asRecord(unit.unitTransmission);
    fillMissing(unitEngine, engineDefaults);
    fillMissing(unitTransmission, transmissionDefaults);
    return { ...unit, type, drivenWheels, driveTarget, unitEngine, unitTransmission };
  });
  if (!Object.keys(transmissionDefaults).length && Object.keys(engine.powerUnits[0].unitTransmission).length) {
    spec.transmissionDriveline = structuredClone(engine.powerUnits[0].unitTransmission);
  }
}
