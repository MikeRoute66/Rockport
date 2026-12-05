enum DriveType {
    FWD,
    RWD,
    AWD
}

public record VehicleConfig(
        double massKg,
        double wheelRadiusM,
        double rollingResistanceCoeff,
        double cdA,
        double airDensityKgPerM3,
        double drivetrainEfficiency,
        double tractionMu,
        double tireStiffness,
        double surfaceMuScale,
        double drivelineInertiaKgM2,
        double brakeMaxForceN,
        double yawInertiaKgM2,
        double downforceCdA,
        double activeAeroSpeedMps,
        double activeAeroMultiplier,
        double wheelbaseM,
        double cgHeightM,
        double staticFrontWeightFrac,
        double frontalAreaM2,
        double speedReferenceRadiusM,
        DriveType driveType
) {
    public VehicleConfig {
        if (!Double.isFinite(massKg) || massKg <= 0.0) massKg = 1400.0;
        if (!Double.isFinite(wheelRadiusM) || wheelRadiusM <= 0.0) wheelRadiusM = 0.33;
        if (!Double.isFinite(rollingResistanceCoeff) || rollingResistanceCoeff < 0.0) rollingResistanceCoeff = 0.012;
        if (!Double.isFinite(cdA) || cdA <= 0.0) cdA = 0.65;
        if (!Double.isFinite(airDensityKgPerM3) || airDensityKgPerM3 <= 0.0) airDensityKgPerM3 = 1.225;
        if (!Double.isFinite(drivetrainEfficiency) || drivetrainEfficiency <= 0.0) drivetrainEfficiency = 0.90;
        if (!Double.isFinite(tractionMu) || tractionMu <= 0.0) tractionMu = 1.0;
        if (!Double.isFinite(tireStiffness) || tireStiffness <= 0.0) tireStiffness = 12.0;
        if (!Double.isFinite(surfaceMuScale) || surfaceMuScale <= 0.0) surfaceMuScale = 1.0;
        if (!Double.isFinite(drivelineInertiaKgM2) || drivelineInertiaKgM2 < 0.0) drivelineInertiaKgM2 = 2.2;
        if (!Double.isFinite(brakeMaxForceN) || brakeMaxForceN < 0.0) brakeMaxForceN = 9000.0;
        if (!Double.isFinite(yawInertiaKgM2) || yawInertiaKgM2 <= 0.0) yawInertiaKgM2 = 0.0;
        if (!Double.isFinite(downforceCdA)) downforceCdA = 0.0;
        if (!Double.isFinite(activeAeroSpeedMps) || activeAeroSpeedMps < 0.0) activeAeroSpeedMps = 0.0;
        if (!Double.isFinite(activeAeroMultiplier) || activeAeroMultiplier <= 0.0) activeAeroMultiplier = 1.0;
        if (!Double.isFinite(wheelbaseM) || wheelbaseM <= 0.0) wheelbaseM = 2.7;
        if (!Double.isFinite(cgHeightM) || cgHeightM <= 0.0) cgHeightM = 0.55;
        if (!Double.isFinite(staticFrontWeightFrac) || staticFrontWeightFrac <= 0.0) staticFrontWeightFrac = 0.58;
        if (!Double.isFinite(frontalAreaM2) || frontalAreaM2 <= 0.0) frontalAreaM2 = Double.NaN;
        if (!Double.isFinite(speedReferenceRadiusM) || speedReferenceRadiusM <= 0.0) speedReferenceRadiusM = wheelRadiusM;
        if (driveType == null) driveType = DriveType.FWD;
        drivetrainEfficiency = clamp(drivetrainEfficiency, 0.50, 1.0);
        tractionMu = clamp(tractionMu, 0.2, 2.0);
        tireStiffness = clamp(tireStiffness, 6.0, 25.0);
        surfaceMuScale = clamp(surfaceMuScale, 0.3, 2.0);
        rollingResistanceCoeff = clamp(rollingResistanceCoeff, 0.0, 0.05);
        cdA = clamp(cdA, 0.10, 2.5);
        wheelRadiusM = clamp(wheelRadiusM, 0.20, 0.60);
        massKg = clamp(massKg, 200.0, 20_000.0);
        drivelineInertiaKgM2 = clamp(drivelineInertiaKgM2, 0.0, 120.0);
        brakeMaxForceN = clamp(brakeMaxForceN, 0.0, 200_000.0);
        yawInertiaKgM2 = clamp(yawInertiaKgM2, 100.0, 200_000.0);
        downforceCdA = clamp(downforceCdA, -3.0, 6.0);
        activeAeroSpeedMps = clamp(activeAeroSpeedMps, 0.0, 200.0);
        activeAeroMultiplier = clamp(activeAeroMultiplier, 1.0, 3.0);
        wheelbaseM = clamp(wheelbaseM, 1.6, 6.0);
        cgHeightM = clamp(cgHeightM, 0.25, 1.8);
        staticFrontWeightFrac = clamp(staticFrontWeightFrac, 0.35, 0.75);
    }

    static VehicleConfig defaultCar() {
        return new VehicleConfig(
                1450.0,
                0.33,
                0.012,
                0.65,
                1.225,
                0.90,
                1.05,
                12.0,
                1.0,
                2.2,
                9000.0,
                1700.0,
                0.0,
                0.0,
                1.0,
                2.75,
                0.55,
                0.58,
                Double.NaN,
                0.33,
                DriveType.FWD
        );
    }

    static VehicleConfig defaultHypercar() {
        return new VehicleConfig(
                2000.0,
                0.34,
                0.013,
                0.70,
                1.225,
                0.88,
                1.25,
                16.0,
                1.0,
                3.2,
                12_000.0,
                3200.0,
                2.0,
                33.0,
                1.5,
                2.71,
                0.48,
                0.44,
                Double.NaN,
                0.34,
                DriveType.AWD
        );
    }

    static VehicleConfig defaultTruck() {
        return new VehicleConfig(
                6000.0,
                0.48,
                0.020,
                2.8,
                1.225,
                0.86,
                0.95,
                10.0,
                0.85,
                14.0,
                28_000.0,
                18_000.0,
                0.0,
                0.0,
                1.0,
                4.10,
                0.95,
                0.60,
                Double.NaN,
                0.48,
                DriveType.RWD
        );
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    public boolean hasFrontalArea() {
        return Double.isFinite(frontalAreaM2) && frontalAreaM2 > 0.0;
    }

    public double dragCoefficient() {
        if (!hasFrontalArea()) return Double.NaN;
        return cdA / frontalAreaM2;
    }
}
