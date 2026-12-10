import static rockport.simulation.json.JsonFields.extractIntArrayField;
import static rockport.simulation.json.JsonFields.extractDoubleField;

/** The fitted career parts sent at race initialization. Ordinary sessions use no setup. */
record CareerSetup(double mass, double torque, double gearing, double grip,
                   double springs, double brakes, int damage) {
    static CareerSetup from(String json) {
        int[] setup = extractIntArrayField(json, "career_setup", 6);
        if (setup == null || setup.length != 6) return null;
        return new CareerSetup(scale(setup[0]), scale(setup[1]), scale(setup[2]),
                scale(setup[3]), scale(setup[4]), scale(setup[5]),
                (int) extractDoubleField(json, "career_damage", 0));
    }

    private static double scale(int percent) {
        return Math.max(0.65, Math.min(1.75, percent / 100.0));
    }

    VehicleConfig apply(VehicleConfig v) {
        return new VehicleConfig(v.massKg() * mass, v.wheelRadiusM(), v.rollingResistanceCoeff(),
                v.cdA(), v.airDensityKgPerM3(), v.drivetrainEfficiency(), v.tractionMu() * grip,
                v.tireStiffness(), v.surfaceMuScale(), v.drivelineInertiaKgM2(),
                v.brakeMaxForceN() * brakes, v.yawInertiaKgM2() * mass, v.downforceCdA(),
                v.activeAeroSpeedMps(), v.activeAeroMultiplier(), v.wheelbaseM(), v.cgHeightM(),
                v.staticFrontWeightFrac(), v.frontalAreaM2(), v.speedReferenceRadiusM(), v.driveType());
    }

    DrivetrainConfig apply(DrivetrainConfig d) {
        return new DrivetrainConfig(d.gearRatios(), d.finalDrive() * gearing,
                d.shiftTimeSeconds() / gearing, d.clutchCapacityNm(), d.clutchSlipK(),
                d.drivelineLossNmPerRadPerSec(), d.diffType(), d.torqueConverterEnabled(),
                d.torqueConverterK(), d.torqueConverterStallRatio(), d.awdFrontBias(),
                d.awdActiveCoupling(), d.gearboxTorqueLimitNm(), d.driveTorqueDistribution());
    }
}
