public final class DrivetrainDefaults {
    private DrivetrainDefaults() {}

    public static VehicleConfig vehicleFor(EngineKind kind) {
        if (kind == null) return VehicleConfig.defaultCar();
        return switch (kind) {
            case CUMMINS_67, SMALL_DIESEL -> VehicleConfig.defaultTruck();
            case BUGATTI_CHIRON_W16, LAMBORGHINI_HURACAN_V10 -> VehicleConfig.defaultHypercar();
            default -> VehicleConfig.defaultCar();
        };
    }

    public static DrivetrainConfig drivetrainFor(EngineKind kind, EngineParameters params) {
        if (kind == null) return DrivetrainConfig.defaultSixSpeed();
        return switch (kind) {
            case CUMMINS_67, SMALL_DIESEL -> {
                double cap = estimateClutchCapacity(params, 2.0);
                yield new DrivetrainConfig(
                        DrivetrainConfig.defaultTruckSixSpeed().gearRatios(),
                        DrivetrainConfig.defaultTruckSixSpeed().finalDrive(),
                        DrivetrainConfig.defaultTruckSixSpeed().shiftTimeSeconds(),
                        cap,
                        DrivetrainConfig.defaultTruckSixSpeed().clutchSlipK(),
                        DrivetrainConfig.defaultTruckSixSpeed().drivelineLossNmPerRadPerSec(),
                        DrivetrainConfig.defaultTruckSixSpeed().diffType(),
                        DrivetrainConfig.defaultTruckSixSpeed().torqueConverterEnabled(),
                        DrivetrainConfig.defaultTruckSixSpeed().torqueConverterK(),
                        DrivetrainConfig.defaultTruckSixSpeed().torqueConverterStallRatio(),
                        DrivetrainConfig.defaultTruckSixSpeed().awdFrontBias(),
                        DrivetrainConfig.defaultTruckSixSpeed().awdActiveCoupling(),
                        DrivetrainConfig.defaultTruckSixSpeed().gearboxTorqueLimitNm()
                );
            }
            case BUGATTI_CHIRON_W16 -> {
                double cap = estimateClutchCapacity(params, 2.5);
                DrivetrainConfig base = DrivetrainConfig.defaultDctSevenSpeedHighPower();
                yield new DrivetrainConfig(base.gearRatios(), base.finalDrive(), base.shiftTimeSeconds(), cap, base.clutchSlipK(), base.drivelineLossNmPerRadPerSec(),
                        base.diffType(), base.torqueConverterEnabled(), base.torqueConverterK(), base.torqueConverterStallRatio(),
                        base.awdFrontBias(), base.awdActiveCoupling(), base.gearboxTorqueLimitNm());
            }
            case LAMBORGHINI_HURACAN_V10 -> {
                double cap = estimateClutchCapacity(params, 2.2);
                DrivetrainConfig base = DrivetrainConfig.defaultDctSevenSpeedHighPower();
                yield new DrivetrainConfig(base.gearRatios(), base.finalDrive(), base.shiftTimeSeconds(), cap, base.clutchSlipK(), base.drivelineLossNmPerRadPerSec(),
                        base.diffType(), base.torqueConverterEnabled(), base.torqueConverterK(), base.torqueConverterStallRatio(),
                        base.awdFrontBias(), base.awdActiveCoupling(), base.gearboxTorqueLimitNm());
            }
            default -> {
                double cap = estimateClutchCapacity(params, 1.6);
                DrivetrainConfig base = DrivetrainConfig.defaultSixSpeed();
                yield new DrivetrainConfig(base.gearRatios(), base.finalDrive(), base.shiftTimeSeconds(), cap, base.clutchSlipK(), base.drivelineLossNmPerRadPerSec(),
                        base.diffType(), base.torqueConverterEnabled(), base.torqueConverterK(), base.torqueConverterStallRatio(),
                        base.awdFrontBias(), base.awdActiveCoupling(), base.gearboxTorqueLimitNm());
            }
        };
    }

    private static double estimateClutchCapacity(EngineParameters params, double margin) {
        if (params == null) return 800.0;
        double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
        double perL = switch (params.aspiration()) {
            case NATURALLY_ASPIRATED -> 140.0;
            case LOW_BOOST -> 220.0;
            case HIGH_BOOST -> 320.0;
        };
        double estPeak = perL * Math.max(0.2, dispL);
        return Math.max(250.0, estPeak * Math.max(1.2, margin));
    }
}
