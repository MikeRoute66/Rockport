import { asRecord, clamp, isRecord, lower, numeric, round3 } from "./values.js";

const styles = new Map(Object.entries({
  "city hatchback": [0.31, 0.006, 1.98, 0.14],
  sedan: [0.29, 0.007, 2.18, 0.18],
  coupe: [0.30, 0.007, 2.05, 0.14],
  wagon: [0.32, 0.008, 2.28, 0.19],
  suv: [0.36, 0.010, 2.55, 0.24],
  pickup: [0.39, 0.010, 2.70, 0.24],
  van: [0.41, 0.011, 2.95, 0.25],
  "sports car": [0.31, 0.007, 2.00, 0.13],
  supercar: [0.34, 0.009, 2.04, 0.14],
  racecar: [0.37, 0.011, 1.95, 0.12],
}));

export function deriveAero(spec) {
  if (!isRecord(spec.aero)) return;
  const aero = spec.aero;
  const requested = lower(aero.styleCategory);
  const style = styles.has(requested) ? requested : "sedan";
  const [baseCd, cdSlope, baseArea, areaSlope] = styles.get(style);
  const wheelbaseDelta = Math.max(0.01, numeric(asRecord(spec.chassisGeometry).wheelbaseM, 2.7)) - 2.7;
  const cd = Math.max(0, baseCd + cdSlope * wheelbaseDelta);
  const area = Math.max(0.001, baseArea + areaSlope * wheelbaseDelta);
  aero.styleCategory = style;
  aero.dragCoefficientCd = round3(cd);
  aero.frontalAreaM2 = round3(area);
  aero.cdA = round3(cd * area);
  for (const field of ["frontDragFraction", "frontDownforceFraction"]) {
    const fraction = numeric(aero[field], null);
    if (fraction !== null) aero[field] = round3(clamp(fraction, 0, 1));
  }
}
