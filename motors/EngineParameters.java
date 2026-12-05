enum Aspiration {
    NATURALLY_ASPIRATED,
    LOW_BOOST,
    HIGH_BOOST
}

enum InductionType {
    NA,
    TURBO,
    SUPERCHARGER
}

record Fuel(String name, double energyDensityJPerKg, double burnSpeedFactor,
            double stoichAFR, double adiabaticFlameTempK) {}

record Material(String name, double densityKgPerM3, double thermalConductivity,
                double maxSafeTempK, double frictionFactor) {}

record EngineSpec(EngineKind kind,
                  Aspiration aspiration,
                  int cylinderCount,
                  double displacementPerCylinderM3,
                  Induction induction) {}

record Induction(InductionType type,
                 double maxBoostBar,
                 double spoolTimeSeconds,
                 double driveLossNmPerCylinder,
                 double intercoolerEffectiveness) {
    static Induction na() {
        return new Induction(InductionType.NA, 0.0, 0.3, 0.0, 0.0);
    }

    static Induction turbo(double maxBoostBar) {
        return new Induction(InductionType.TURBO, maxBoostBar, 0.35, 0.1, 0.6);
    }

    static Induction turbo(double maxBoostBar, double spoolTimeSeconds, double driveLossNmPerCylinder, double intercoolerEffectiveness) {
        return new Induction(InductionType.TURBO, maxBoostBar, spoolTimeSeconds, driveLossNmPerCylinder, intercoolerEffectiveness);
    }

    static Induction supercharger(double maxBoostBar, double driveLossNmPerCylinder) {
        return new Induction(InductionType.SUPERCHARGER, maxBoostBar, 0.05, driveLossNmPerCylinder, 0.4);
    }

    static Induction supercharger(double maxBoostBar, double spoolTimeSeconds, double driveLossNmPerCylinder, double intercoolerEffectiveness) {
        return new Induction(InductionType.SUPERCHARGER, maxBoostBar, spoolTimeSeconds, driveLossNmPerCylinder, intercoolerEffectiveness);
    }
}

record EngineParameters(EngineKind kind,
                        double displacementM3,
                        double boreM,
                        double strokeM,
                        double compressionRatio,
                        double rpm,
                        double idleRpmTarget,
                        double redlineRpm,
                        double limiterRpm,
                        boolean revLimiterEnabled,
                        double momentOfInertiaKgM2,
                        double engineViscousDragCoeff,
                        double ambientTempK,
                        double load, // 0..1
                        double mechFrictionCoeff,
                        int cylinderCount,
                        Aspiration aspiration,
                        Induction induction,
                        Fuel fuel,
                        Material material) {}

record EngineTargets(double peakTorqueNm,
                     double torquePeakRpm,
                     double peakPowerHp,
                     double powerPeakRpm,
                     double vePeak,
                     double vePeakRpm,
                     double veSigmaRpm,
                     double plateauTorqueNm,
                     double plateauStartRpm,
                     double plateauEndRpm) {
    EngineTargets(double peakTorqueNm,
                  double torquePeakRpm,
                  double peakPowerHp,
                  double powerPeakRpm,
                  double vePeak,
                  double vePeakRpm,
                  double veSigmaRpm) {
        this(peakTorqueNm, torquePeakRpm, peakPowerHp, powerPeakRpm, vePeak, vePeakRpm, veSigmaRpm,
                Double.NaN, Double.NaN, Double.NaN);
    }

    double targetTorqueNm(double rpm, double idleRpmTarget, double maxRpm) {
        // Anchor points:
        // - torque peak (Nm @ rpm)
        // - power peak (hp @ rpm) -> torque at power peak
        double rpm0 = Math.max(600.0, idleRpmTarget);
        double t0 = 0.20 * peakTorqueNm;
        boolean usePlateau = Double.isFinite(plateauTorqueNm) && plateauTorqueNm > 0.0
                && Double.isFinite(plateauStartRpm) && Double.isFinite(plateauEndRpm)
                && plateauEndRpm > plateauStartRpm;
        double rpm1 = Math.max(rpm0 + 200.0, usePlateau ? plateauStartRpm : torquePeakRpm);
        double t1 = usePlateau ? plateauTorqueNm : peakTorqueNm;
        double rpm2 = Math.max(rpm1 + 200.0, powerPeakRpm);
        double t2 = peakPowerHp * 7127.0 / Math.max(1e-9, rpm2);
        double rpm3 = Math.max(rpm2 + 200.0, maxRpm);
        double t3 = Math.max(0.15 * t2, 0.0);
        double rpmPlateauEnd = usePlateau ? clamp(plateauEndRpm, rpm1, rpm2 - 50.0) : rpm1;
        double tPlateau = usePlateau ? plateauTorqueNm : t1;

        if (rpm <= rpm0) return t0;
        if (rpm <= rpm1) return lerpSmooth(rpm, rpm0, rpm1, t0, t1);
        if (usePlateau && rpm <= rpmPlateauEnd) return tPlateau;
        if (rpm <= rpm2) {
            double x0 = usePlateau ? rpmPlateauEnd : rpm1;
            double y0 = usePlateau ? tPlateau : t1;
            return lerpSmooth(rpm, x0, rpm2, y0, t2);
        }
        if (rpm <= rpm3) return lerpSmooth(rpm, rpm2, rpm3, t2, t3);
        return 0.0;
    }

    private static double lerpSmooth(double x, double x0, double x1, double y0, double y1) {
        double t = (x - x0) / Math.max(1e-9, x1 - x0);
        t = Math.max(0.0, Math.min(1.0, t));
        // smoothstep
        t = t * t * (3.0 - 2.0 * t);
        return y0 + (y1 - y0) * t;
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}

record EngineTuning(double knockResistance,
                    double richLambdaMin,
                    double richLambdaBoostBarForMin,
                    double failurePressureMultiplier,
                    double maxChargeScale,
                    double adaptTauSeconds) {}

record EnginePresetCalibration(EngineTargets targets, EngineTuning tuning) {}

final class EngineCalibrations {
    static EnginePresetCalibration forKind(EngineKind kind) {
        if (kind == null) return null;
        return switch (kind) {
            // Approximate published figures; refine with official sources as needed.
            case HONDA_K20 -> new EnginePresetCalibration(
                    new EngineTargets(
                            193.0, 4000.0, 200.0, 7400.0,
                            0.84, 6500.0, 2200.0),
                    new EngineTuning(
                            1.0, 0.88, 1.0, 1.0,
                            1.35, 1.8));
            case TOYOTA_M20A_FKS -> new EnginePresetCalibration(
                    new EngineTargets(
                            205.0, 4400.0, 169.0, 6600.0,
                            0.88, 4300.0, 2100.0),
                    new EngineTuning(
                            1.00, 0.92, 1.0, 1.0,
                            1.12, 2.1));
            case FORD_COYOTE_V8 -> new EnginePresetCalibration(
                    new EngineTargets(
                            569.0, 4600.0, 460.0, 7000.0,
                            0.93, 5200.0, 2500.0),
                    new EngineTuning(
                            1.0, 0.88, 1.0, 1.0,
                            1.35, 1.6));
            case GM_LT1_V8 -> new EnginePresetCalibration(
                    new EngineTargets(
                            617.0, 4400.0, 455.0, 6000.0,
                            0.85, 4600.0, 2300.0),
                    new EngineTuning(
                            1.0, 0.88, 1.0, 1.0,
                            1.35, 1.6));
            case LAMBORGHINI_HURACAN_V10 -> new EnginePresetCalibration(
                    new EngineTargets(
                            600.0, 6500.0, 631.0, 8000.0,
                            0.99, 7100.0, 2000.0),
                    new EngineTuning(
                            1.10, 0.90, 1.0, 1.0,
                            1.45, 1.5));
            case VW_20T -> new EnginePresetCalibration(
                    new EngineTargets(
                            370.0, 2500.0, 241.0, 5800.0,
                            0.96, 3600.0, 2000.0),
                    new EngineTuning(
                            1.10, 0.82, 1.2, 1.08,
                            2.0, 1.2));
            case CUMMINS_67 -> new EnginePresetCalibration(
                    new EngineTargets(
                            895.0, 1600.0, 315.0, 2600.0,
                            0.78, 1600.0, 1200.0),
                    new EngineTuning(
                            1.0, 1.0, 1.0, 1.25,
                            2.2, 1.4));
            case BUGATTI_CHIRON_W16 -> new EnginePresetCalibration(
                    new EngineTargets(
                            1600.0, 2000.0, 1479.0, 6700.0,
                            1.03, 5200.0, 2600.0,
                            1600.0, 2000.0, 6000.0),
                    new EngineTuning(
                            1.35, 0.78, 1.7, 1.35,
                            3.5, 1.4));
            default -> null;
        };
    }

    private EngineCalibrations() {}
}
