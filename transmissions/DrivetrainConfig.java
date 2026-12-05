public record DrivetrainConfig(
        double[] gearRatios,
        double finalDrive,
        double shiftTimeSeconds,
        double clutchCapacityNm,
        double clutchSlipK,
        double drivelineLossNmPerRadPerSec,
        DiffType diffType,
        boolean torqueConverterEnabled,
        double torqueConverterK,
        double torqueConverterStallRatio,
        double awdFrontBias,
        double awdActiveCoupling,
        double gearboxTorqueLimitNm,
        double[] driveTorqueDistribution
) {
    public DrivetrainConfig(
            double[] gearRatios,
            double finalDrive,
            double shiftTimeSeconds,
            double clutchCapacityNm,
            double clutchSlipK,
            double drivelineLossNmPerRadPerSec,
            DiffType diffType,
            boolean torqueConverterEnabled,
            double torqueConverterK,
            double torqueConverterStallRatio,
            double awdFrontBias,
            double awdActiveCoupling,
            double gearboxTorqueLimitNm
    ) {
        this(
                gearRatios,
                finalDrive,
                shiftTimeSeconds,
                clutchCapacityNm,
                clutchSlipK,
                drivelineLossNmPerRadPerSec,
                diffType,
                torqueConverterEnabled,
                torqueConverterK,
                torqueConverterStallRatio,
                awdFrontBias,
                awdActiveCoupling,
                gearboxTorqueLimitNm,
                null
        );
    }

    public DrivetrainConfig {
        if (gearRatios == null || gearRatios.length == 0) {
            gearRatios = new double[] { 0.0, 3.40, 2.10, 1.45, 1.10, 0.88, 0.72 };
        }
        if (!Double.isFinite(finalDrive) || finalDrive <= 0.0) finalDrive = 3.55;
        if (!Double.isFinite(shiftTimeSeconds) || shiftTimeSeconds < 0.0) shiftTimeSeconds = 0.18;
        if (!Double.isFinite(clutchCapacityNm) || clutchCapacityNm <= 0.0) clutchCapacityNm = 600.0;
        if (!Double.isFinite(clutchSlipK) || clutchSlipK <= 0.0) clutchSlipK = 22.0;
        if (!Double.isFinite(drivelineLossNmPerRadPerSec) || drivelineLossNmPerRadPerSec < 0.0) drivelineLossNmPerRadPerSec = 2.0;
        if (diffType == null) diffType = DiffType.OPEN;
        if (!Double.isFinite(torqueConverterK) || torqueConverterK < 0.0) torqueConverterK = 0.0;
        if (!Double.isFinite(torqueConverterStallRatio) || torqueConverterStallRatio <= 0.0) torqueConverterStallRatio = 1.0;
        if (!Double.isFinite(awdFrontBias)) awdFrontBias = 0.5;
        if (!Double.isFinite(awdActiveCoupling) || awdActiveCoupling < 0.0) awdActiveCoupling = 0.0;
        if (!Double.isFinite(gearboxTorqueLimitNm) || gearboxTorqueLimitNm <= 0.0) gearboxTorqueLimitNm = 50_000.0;
        finalDrive = clamp(finalDrive, 1.5, 8.0);
        shiftTimeSeconds = clamp(shiftTimeSeconds, 0.0, 1.0);
        clutchCapacityNm = clamp(clutchCapacityNm, 50.0, 50_000.0);
        clutchSlipK = clamp(clutchSlipK, 0.5, 500.0);
        drivelineLossNmPerRadPerSec = clamp(drivelineLossNmPerRadPerSec, 0.0, 200.0);
        torqueConverterK = clamp(torqueConverterK, 0.0, 200.0);
        torqueConverterStallRatio = clamp(torqueConverterStallRatio, 1.0, 3.0);
        awdFrontBias = clamp(awdFrontBias, 0.1, 0.9);
        awdActiveCoupling = clamp(awdActiveCoupling, 0.0, 1.0);
        gearboxTorqueLimitNm = clamp(gearboxTorqueLimitNm, 500.0, 200_000.0);
        if (driveTorqueDistribution != null) {
            double[] d = driveTorqueDistribution.length >= 4
                    ? new double[] { driveTorqueDistribution[0], driveTorqueDistribution[1], driveTorqueDistribution[2], driveTorqueDistribution[3] }
                    : new double[] { 0.0, 0.0, 0.0, 0.0 };
            for (int i = 0; i < 4; i++) {
                if (!Double.isFinite(d[i])) d[i] = 0.0;
                d[i] = Math.max(0.0, d[i]);
            }
            double sum = d[0] + d[1] + d[2] + d[3];
            if (sum > 1e-9) {
                d[0] /= sum;
                d[1] /= sum;
                d[2] /= sum;
                d[3] /= sum;
                driveTorqueDistribution = d;
            } else {
                driveTorqueDistribution = null;
            }
        }
    }

    int maxGear() {
        return gearRatios.length - 1;
    }

    double totalRatioForGear(int gear) {
        if (gear <= 0) return 0.0;
        if (gear >= gearRatios.length) gear = gearRatios.length - 1;
        return gearRatios[gear] * finalDrive;
    }

    static DrivetrainConfig defaultSixSpeed() {
        return SingleClutchPresets.defaultSixSpeed();
    }

    static DrivetrainConfig defaultFiveSpeed() {
        return SingleClutchPresets.defaultFiveSpeed();
    }

    static DrivetrainConfig defaultDctSevenSpeedHighPower() {
        return DualClutchTransmission.defaultDctSevenSpeedHighPower();
    }

    static DrivetrainConfig defaultTruckSixSpeed() {
        return AutomaticPresets.defaultTruckSixSpeed();
    }

    static DrivetrainConfig defaultAutoSixSpeed() {
        return AutomaticPresets.defaultAutoSixSpeed();
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
