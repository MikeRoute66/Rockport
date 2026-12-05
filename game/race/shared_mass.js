(function () {
  function toNum(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function getPath(obj, path) {
    return String(path || "").split(".").reduce((acc, key) => (acc == null ? undefined : acc[key]), obj);
  }

  const MATERIAL_DENSITY = {
    "mild steel": 7850,
    "high-strength steel": 7800,
    "stamped steel": 7800,
    steel: 7850,
    "cast iron": 7200,
    "high-nickel cast iron": 7300,
    "high-carbon iron": 7250,
    "compacted graphite iron": 7100,
    "cast steel": 7750,
    "forged steel": 7850,
    "billet steel": 7850,
    "chromoly steel": 7850,
    "case-hardened steel": 7850,
    "tool steel": 7850,
    "hardened steel": 7850,
    "powdered metal steel": 7600,
    "aluminum alloy": 2700,
    "cast aluminum": 2700,
    "forged aluminum": 2720,
    "hypereutectic aluminum": 2680,
    "magnesium alloy": 1800,
    "titanium alloy": 4500,
    titanium: 4500,
    "carbon fiber composite": 1600,
    "carbon composite": 1650,
    "glass fiber composite": 1900,
    "carbon-carbon": 1750,
    "carbon-ceramic": 2350,
    aramid: 1440,
    kevlar: 1440,
    nylon: 1140,
    plastic: 1050,
    thermoplastic: 1150,
    polyester: 1380,
    ceramic: 3900,
    "full ceramic": 3900,
    "hybrid ceramic": 6200,
    "silicon steel + ndfeb": 7600,
    "silicon steel + ferrite": 7450,
    "amorphous steel + ndfeb": 7520,
    "steel + copper (induction)": 8000
  };

  function densityForMaterial(name, fallback) {
    const s = String(name || "").trim().toLowerCase();
    if (!s) return Number.isFinite(fallback) ? fallback : 2700;
    if (Object.prototype.hasOwnProperty.call(MATERIAL_DENSITY, s)) return MATERIAL_DENSITY[s];
    if (s.includes("thermoplastic")) return 1150;
    if (s.includes("plastic")) return 1050;
    if (s.includes("nylon")) return 1140;
    if (s.includes("kevlar") || s.includes("aramid")) return 1440;
    if (s.includes("compacted graphite")) return 7100;
    if (s.includes("cast iron") || s.includes(" iron")) return 7200;
    if (s.includes("carbon")) return 1600;
    if (s.includes("aluminum") || s.includes("aluminium")) return 2700;
    if (s.includes("magnesium")) return 1800;
    if (s.includes("titanium")) return 4500;
    if (s.includes("powdered metal")) return 7600;
    if (s.includes("steel")) return 7800;
    if (s.includes("ferrite")) return 5200;
    if (s.includes("ndfeb")) return 7500;
    if (s.includes("copper")) return 8960;
    return Number.isFinite(fallback) ? fallback : 2700;
  }

  function engineCompositeDensityKgPerM3(engineObj, fallbackCfg) {
    const e = engineObj || {};
    const fb = fallbackCfg || {};
    const blockDensity = densityForMaterial(
      getPath(e, "materials.block") || getPath(e, "materials.primary"),
      densityForMaterial(getPath(fb, "materials.block") || getPath(fb, "materials.primary"), 3200)
    );
    const headDensity = densityForMaterial(
      getPath(e, "materials.head"),
      densityForMaterial(getPath(fb, "materials.head"), 2700)
    );
    const pistonDensity = densityForMaterial(
      getPath(e, "materials.pistons"),
      densityForMaterial(getPath(fb, "materials.pistons"), 2700)
    );
    const rodDensity = densityForMaterial(
      getPath(e, "materials.connectingRods"),
      densityForMaterial(getPath(fb, "materials.connectingRods"), 7600)
    );
    const crankDensity = densityForMaterial(
      getPath(e, "materials.crankshaft"),
      densityForMaterial(getPath(fb, "materials.crankshaft"), 7800)
    );
    const camDensity = densityForMaterial(
      getPath(e, "materials.camshaft"),
      densityForMaterial(getPath(fb, "materials.camshaft"), crankDensity)
    );
    const primaryDensity = densityForMaterial(
      getPath(e, "materials.primary"),
      densityForMaterial(getPath(fb, "materials.primary"), 3200)
    );
    // Weighted by approximate mass share of major engine subassemblies.
    return (
      0.39 * blockDensity +
      0.16 * headDensity +
      0.09 * pistonDensity +
      0.12 * rodDensity +
      0.13 * crankDensity +
      0.07 * camDensity +
      0.04 * primaryDensity
    );
  }

  function combustionArchitectureFactor(layoutLocal, type, workingCount) {
    const layout = String(layoutLocal || "").toLowerCase();
    const count = Math.max(1, Number(workingCount) || 1);
    let factor = 1.0;
    if (type.includes("rot")) factor *= 0.72 + 0.06 * Math.min(6, count);
    else if (layout.includes("w")) factor *= 1.10;
    else if (layout.includes("v")) factor *= 1.04;
    else if (layout.includes("flat") || layout.includes("boxer")) factor *= 1.02;
    else if (layout.includes("i")) factor *= 1.00;
    return factor;
  }

  function inductionHardwareMassKg(engineObj, fallbackCfg, dispLocal) {
    const e = engineObj || {};
    const fb = fallbackCfg || {};
    const unitIndType = String(getPath(e, "induction.type") || "").toLowerCase();
    const globalIndType = String(getPath(fb, "induction.type") || "").toLowerCase();
    const inductionType = (unitIndType && unitIndType !== "na") ? unitIndType : globalIndType;
    const turboCountRaw = toNum(getPath(e, "induction.turboCount"))
      ?? toNum(getPath(fb, "induction.turboCount"))
      ?? ((Array.isArray(getPath(e, "induction.turbos")) && getPath(e, "induction.turbos").length) ? getPath(e, "induction.turbos").length : null)
      ?? ((Array.isArray(getPath(fb, "induction.turbos")) && getPath(fb, "induction.turbos").length) ? getPath(fb, "induction.turbos").length : null)
      ?? 1;
    const turboCount = Math.max(1, Math.round(turboCountRaw));
    const accessoryScale = Math.max(0.3, Math.min(2.0,
      toNum(getPath(e, "massModel.accessoryMassScale01"))
      ?? toNum(getPath(fb, "massModel.accessoryMassScale01"))
      ?? 1.0
    ));
    const turboMassFromObj = (obj, indObj, fallbackMaterial) => {
      const wheelMm = Math.max(20.0, toNum(getPath(obj, "wheelDiameterMm")) ?? toNum(getPath(indObj, "wheelDiameterMm")) ?? 58.0);
      const housingMm = Math.max(1.0, toNum(getPath(obj, "housingThicknessMm")) ?? toNum(getPath(indObj, "housingThicknessMm")) ?? 4.0);
      const shaftMm = Math.max(2.0, toNum(getPath(obj, "shaftDiameterMm")) ?? toNum(getPath(indObj, "shaftDiameterMm")) ?? 9.0);
      const mat = String(getPath(obj, "material") || getPath(indObj, "material") || fallbackMaterial || "high-nickel cast iron");
      const rho = densityForMaterial(mat, 7200);
      const rM = 0.5 * wheelMm / 1000.0;
      const tM = housingMm / 1000.0;
      const housingWidthM = Math.max(0.03, 0.70 * wheelMm / 1000.0);
      const housingVolM3 = Math.PI * (Math.pow(rM + tM, 2) - Math.pow(rM, 2)) * housingWidthM * 1.85;
      const housingMassKg = housingVolM3 * rho * 0.72;
      const shaftRadiusM = 0.5 * shaftMm / 1000.0;
      const shaftLengthM = Math.max(0.03, 0.95 * wheelMm / 1000.0);
      const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
      const hubM = 0.32 * rM;
      const wheelThickM = Math.max(0.002, 0.09 * wheelMm / 1000.0);
      const wheelVolM3 = 2.0 * Math.PI * Math.max(0.0, rM * rM - hubM * hubM) * wheelThickM;
      const wheelMassKg = wheelVolM3 * rho * 0.64;
      return Math.max(2.5, housingMassKg + shaftMassKg + wheelMassKg);
    };
    if (inductionType.includes("super")) {
      const superObj = (getPath(e, "induction.supercharger") && typeof getPath(e, "induction.supercharger") === "object")
        ? getPath(e, "induction.supercharger")
        : ((getPath(fb, "induction.supercharger") && typeof getPath(fb, "induction.supercharger") === "object")
          ? getPath(fb, "induction.supercharger")
          : {});
      const casingMm = Math.max(1.0, toNum(getPath(superObj, "casingThicknessMm")) ?? 5.0);
      const shaftMm = Math.max(2.0, toNum(getPath(superObj, "shaftDiameterMm")) ?? 12.0);
      const rotorMm = Math.max(20.0, toNum(getPath(superObj, "rotorDiameterMm")) ?? 78.0);
      const driveRatio = Math.max(0.3, toNum(getPath(superObj, "driveRatio")) ?? 1.8);
      const dispPerRevL = Math.max(0.05, toNum(getPath(superObj, "displacementPerRevL")) ?? Math.max(0.2, 0.34 * Math.max(0.2, dispLocal)));
      const mat = String(getPath(superObj, "material") || getPath(e, "induction.material") || getPath(fb, "induction.material") || "forged aluminum");
      const rho = densityForMaterial(mat, 2700);
      const rotorRadiusM = 0.5 * rotorMm / 1000.0;
      const rotorActiveRadiusM = Math.max(0.002, 0.78 * rotorRadiusM);
      const dispPerRevM3 = dispPerRevL / 1000.0;
      const rotorLengthM = Math.max(0.04, dispPerRevM3 / Math.max(1e-6, Math.PI * rotorActiveRadiusM * rotorActiveRadiusM));
      const casingInnerR = Math.max(rotorRadiusM * 1.03, rotorRadiusM);
      const casingOuterR = casingInnerR + casingMm / 1000.0;
      const casingVolM3 = Math.PI * (casingOuterR * casingOuterR - casingInnerR * casingInnerR) * rotorLengthM * 1.25;
      const rotorVolM3 = 2.0 * Math.PI * rotorActiveRadiusM * rotorActiveRadiusM * rotorLengthM * 0.55;
      const shaftRadiusM = 0.5 * shaftMm / 1000.0;
      const shaftLengthM = Math.max(0.04, 1.3 * rotorLengthM);
      const shaftMassKg = Math.PI * shaftRadiusM * shaftRadiusM * shaftLengthM * rho;
      const driveHardwareKg = 1.8 + 1.2 * driveRatio + 1.2 * Math.max(0.0, dispLocal);
      const superMassKg = casingVolM3 * rho * 0.78 + rotorVolM3 * rho * 0.58 + shaftMassKg + driveHardwareKg;
      return Math.max(6.0, superMassKg * accessoryScale);
    }
    if (inductionType.includes("turbo")) {
      const indObj = (getPath(e, "induction") && typeof getPath(e, "induction") === "object")
        ? getPath(e, "induction")
        : ((getPath(fb, "induction") && typeof getPath(fb, "induction") === "object")
          ? getPath(fb, "induction")
          : {});
      const turboArr = Array.isArray(getPath(e, "induction.turbos"))
        ? getPath(e, "induction.turbos")
        : (Array.isArray(getPath(fb, "induction.turbos")) ? getPath(fb, "induction.turbos") : []);
      let turboHardwareKg = 0.0;
      if (turboArr.length > 0) {
        for (const t of turboArr) turboHardwareKg += turboMassFromObj(t || {}, indObj, "high-nickel cast iron");
      } else {
        for (let i = 0; i < turboCount; i++) turboHardwareKg += turboMassFromObj(indObj, indObj, "high-nickel cast iron");
      }
      const icEff = Math.max(0.0, Math.min(1.0, toNum(getPath(indObj, "intercoolerEffectiveness")) ?? 0.72));
      const plumbingKg = 2.2 + 1.0 * turboCount + 1.0 * Math.max(0.1, dispLocal);
      const intercoolerKg = (1.8 + 0.8 * Math.max(0.1, dispLocal)) * (0.35 + 0.95 * icEff);
      return Math.max(3.0, (turboHardwareKg + plumbingKg + intercoolerKg) * accessoryScale);
    }
    return 0.0;
  }

  function exhaustHardwareMassKg(engineObj, fallbackCfg, dispLocal) {
    const e = engineObj || {};
    const fb = fallbackCfg || {};
    const ex = (getPath(e, "exhaust") && typeof getPath(e, "exhaust") === "object")
      ? getPath(e, "exhaust")
      : ((getPath(fb, "exhaust") && typeof getPath(fb, "exhaust") === "object") ? getPath(fb, "exhaust") : {});
    const mat = String(getPath(ex, "material") || "steel");
    const rho = densityForMaterial(mat, 7800);
    const layout = String(getPath(e, "configuration.layout") || getPath(fb, "configuration.layout") || "").toLowerCase();
    const cyl = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) || toNum(getPath(fb, "configuration.cylinders")) || 4));
    const defaultPipeCount = (layout.includes("v") || layout.includes("w") || layout.includes("flat") || layout.includes("boxer")) ? 2 : 1;
    const pipeCount = Math.max(1, Math.round(toNum(getPath(ex, "pipeCount")) || (cyl > 6 ? defaultPipeCount : 1)));
    const outerMm = Math.max(10.0, toNum(getPath(ex, "pipeOuterDiameterMm")) || (42.0 + 6.0 * Math.pow(Math.max(0.4, dispLocal), 0.45)));
    const wallMm = Math.max(0.5, toNum(getPath(ex, "wallThicknessMm")) || 1.6);
    const lenM = Math.max(0.1, toNum(getPath(ex, "totalLengthM")) || Math.max(1.2, 1.7 + 0.10 * Math.max(0.4, dispLocal)));
    const mufflerVolL = Math.max(0.0, toNum(getPath(ex, "mufflerVolumeL")) || Math.max(2.0, 2.6 * Math.max(0.4, dispLocal)));
    const ro = 0.5 * outerMm / 1000.0;
    const ri = Math.max(1e-5, ro - wallMm / 1000.0);
    const pipeMass = Math.PI * Math.max(0.0, ro * ro - ri * ri) * lenM * rho * pipeCount;
    const mufflerMass = Math.max(0.2, (mufflerVolL / 1000.0) * rho * 0.22);
    const catsMass = Math.max(0.0, 0.35 * pipeCount * Math.sqrt(Math.max(0.25, dispLocal)));
    return Math.max(0.3, pipeMass + mufflerMass + catsMass);
  }

  function combustionStructuralMassKg(dispLocal, workingCount, layoutLocal, type, engineObj, fallbackCfg) {
    const disp = Math.max(0.001, Number(dispLocal) || 0.001);
    const count = Math.max(1, Math.round(Number(workingCount) || 1));
    const arch = combustionArchitectureFactor(layoutLocal, type, count);
    const structureScale = Math.max(0.3, Math.min(2.0,
      toNum(getPath(engineObj || {}, "massModel.structureMassScale01"))
      ?? toNum(getPath(fallbackCfg || {}, "massModel.structureMassScale01"))
      ?? 1.0
    ));
    const accessoryScale = Math.max(0.3, Math.min(2.0,
      toNum(getPath(engineObj || {}, "massModel.accessoryMassScale01"))
      ?? toNum(getPath(fallbackCfg || {}, "massModel.accessoryMassScale01"))
      ?? 1.0
    ));
    if (type.includes("rot")) {
      const core = 24.0 + 24.0 * disp + 6.8 * count + 7.0 * Math.pow(disp, 1.08);
      const ancillaries = 5.0 + 0.5 * disp;
        return Math.max(12.0, core * arch * structureScale + ancillaries * accessoryScale + inductionHardwareMassKg(engineObj, fallbackCfg, disp) + exhaustHardwareMassKg(engineObj, fallbackCfg, disp));
      }
      const core = 30.0 + 18.0 * disp + 5.4 * count + 4.2 * Math.sqrt(Math.max(0.0, disp * count));
      const ancillaries = 19.0 + 1.4 * disp + 0.7 * count;
      let out = core * arch * structureScale + ancillaries * accessoryScale + inductionHardwareMassKg(engineObj, fallbackCfg, disp) + exhaustHardwareMassKg(engineObj, fallbackCfg, disp);
    if (count <= 2 && disp <= 1.2) {
      const smallDisp01 = Math.max(0.0, Math.min(1.0, disp / 1.2));
      const smallEngineScale = 0.24 + 0.76 * Math.pow(smallDisp01, 0.62);
      out *= smallEngineScale;
    }
    return Math.max(8.0, out);
  }

  function estimateCombustionMassKg(engineObj, explicitType, fallbackCfg) {
    const e = engineObj || {};
    const cfg = (e.configuration && typeof e.configuration === "object") ? e.configuration : (fallbackCfg || {});
    const layoutLocal = String(getPath(e, "configuration.layout") || "").toLowerCase();
    const type = String(explicitType || (layoutLocal.includes("rotary") ? "rotary" : "piston")).toLowerCase();
    const dispLocal = Math.max(0.001, toNum(getPath(e, "displacementL")) ?? (toNum(getPath(fallbackCfg, "displacementL")) ?? 2.0));
    const cylLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.cylinders")) ?? (toNum(getPath(cfg, "cylinders")) ?? 4)));
    const rotorLocal = Math.max(1, Math.round(toNum(getPath(e, "configuration.rotorCount")) ?? cylLocal));
    const compositeDensity = engineCompositeDensityKgPerM3(e, fallbackCfg);
    const densityRatio = compositeDensity / 5000.0;
    const densityAdjustLocal = 0.82 + 0.13 * densityRatio;
    const baseKg = combustionStructuralMassKg(
      dispLocal,
      type.includes("rot") ? rotorLocal : cylLocal,
      layoutLocal,
      type,
      e,
      fallbackCfg
    );
    return baseKg * Math.max(0.78, Math.min(1.18, densityAdjustLocal));
  }

  function estimateUnitMass(spec, u) {
    const eng = (spec && spec.engine) ? spec.engine : {};
    const unitEngineRaw = (u && typeof u.unitEngine === "object") ? u.unitEngine : {};
    const mode = String(getPath(eng, "builderUiMode") || "standard").toLowerCase();
    const unitCount = Array.isArray(eng.powerUnits) ? eng.powerUnits.length : 0;
    const preferGlobalEngineMaterials = mode !== "multi-motor" && unitCount <= 1;
    const ue = preferGlobalEngineMaterials
      ? Object.assign({}, unitEngineRaw, {
          materials: Object.assign({}, unitEngineRaw.materials || {}, eng.materials || {})
        })
      : unitEngineRaw;
    const type = String((u && u.type) || "piston").toLowerCase();
    if (type === "electric" || type === "ev" || type === "motor") {
      const evDiaMm = Math.max(1, toNum(getPath(ue, "ev.motorOuterDiameterMm")) || toNum(getPath(eng, "ev.motorOuterDiameterMm")) || 280);
      const evLenMm = Math.max(1, toNum(getPath(ue, "ev.motorStackLengthMm")) || toNum(getPath(eng, "ev.motorStackLengthMm")) || 180);
      const evMotorMaterial = String(getPath(ue, "ev.motorMaterial") || getPath(eng, "ev.motorMaterial") || "silicon steel + NdFeB");
      const evDensity = densityForMaterial(evMotorMaterial, 7600);
      const evRadiusM = 0.5 * evDiaMm / 1000;
      const evVolM3 = Math.PI * evRadiusM * evRadiusM * (evLenMm / 1000);
      return Math.max(8, evVolM3 * evDensity * 1.2 + 14);
    }
    if (type.includes("steam")) {
      const combustionBaseKg = estimateCombustionMassKg(ue, "piston", eng);
      const boilerVolumeL = Math.max(4.0, toNum(getPath(ue, "steam.boilerVolumeL")) || toNum(getPath(eng, "steam.boilerVolumeL")) || 40.0);
      const boilerPressureBar = Math.max(1.0, toNum(getPath(ue, "steam.boilerPressureBar")) || toNum(getPath(eng, "steam.boilerPressureBar")) || 16.0);
      const waterMassKg = Math.max(5.0, toNum(getPath(ue, "steam.waterMassKg")) || toNum(getPath(eng, "steam.waterMassKg")) || 60.0);
      const boilerShellKg = 28.0 + 1.65 * boilerVolumeL + 0.30 * boilerPressureBar;
      return Math.max(35.0, combustionBaseKg * 0.74 + boilerShellKg + 0.45 * waterMassKg);
    }
    return estimateCombustionMassKg(ue, type, eng);
  }

  function estimateEngineMassKg(spec) {
    const s = spec || {};
    const eng = s.engine || {};
    const units = Array.isArray(eng.powerUnits) ? eng.powerUnits : [];
    const outRows = [];
    if (!units.length) {
      const layoutLc = String(getPath(eng, "configuration.layout") || "").toLowerCase();
      const fallbackType = layoutLc.includes("rotary") ? "rotary" : (layoutLc.includes("steam") ? "steam" : "piston");
      const kg = estimateUnitMass(s, { type: fallbackType, unitEngine: eng });
      const fallbackTag = fallbackType === "steam" ? "Steam" : (fallbackType === "rotary" ? "Rotary" : "ICE");
      outRows.push({ key: `Motor 1 (${fallbackTag})`, kg: Math.round(kg * 10) / 10 });
      return { totalKg: kg, firstUnitKg: kg, unitRows: outRows };
    }
    let totalKg = 0;
    let firstUnitKg = 0;
    let idx = 0;
    for (const u of units) {
      if (!u || typeof u !== "object") continue;
      idx++;
      const c = Math.max(1, Math.round(toNum(u.count) || 1));
      const type = String(u.type || "piston").toLowerCase();
      const perUnitKg = estimateUnitMass(s, u);
      if (firstUnitKg <= 0) firstUnitKg = perUnitKg;
      totalKg += perUnitKg * c;
      const typeTag = type === "electric" || type === "ev" || type === "motor"
        ? "EV"
        : (type === "rotary" ? "Rotary" : (type.includes("steam") ? "Steam" : "ICE"));
      outRows.push({ key: `Motor ${idx} (${typeTag})`, kg: Math.round(perUnitKg * 10) / 10, count: c });
    }
    return { totalKg: totalKg, firstUnitKg: firstUnitKg > 0 ? firstUnitKg : totalKg, unitRows: outRows };
  }

  function deriveDisplayMassKg(spec) {
    const s = spec || {};
    const mass = ((s.chassisGeometry || {}).mass) || {};
    const curbKg = toNum(mass.curbMassKg);
    if (Number.isFinite(curbKg) && curbKg > 0) return Math.max(0, Math.round(curbKg * 10) / 10);
    const dinKg = toNum(mass.dinEmptyKg);
    if (Number.isFinite(dinKg) && dinKg > 0) return Math.max(0, Math.round(dinKg * 10) / 10);
    const dryKg = toNum(mass.dryMassKg);
    if (Number.isFinite(dryKg) && dryKg > 0) return Math.max(0, Math.round(dryKg * 10) / 10);
    // Fallback only when no stored mass exists.
    const eng = estimateEngineMassKg(s);
    return Math.max(0, Math.round((Number(eng && eng.totalKg) || 0) * 10) / 10);
  }

  window.__pttmSharedMass = {
    estimateEngineMassKg,
    deriveDisplayMassKg
  };
})();
