import java.util.Locale;

final class PhysicsVehicleFactory {
    private PhysicsVehicleFactory() {}

    static VehicleConfig vehicleForDisplayName(String displayName, EngineKind engineKind) {
        VehicleSpecSheet sheet = sheetForDisplayName(displayName);
        if (sheet != null) return vehicleConfigFrom(sheet);
        return DrivetrainDefaults.vehicleFor(engineKind);
    }

    static DrivetrainConfig drivetrainForDisplayName(String displayName, EngineKind engineKind, EngineParameters params) {
        VehicleSpecSheet sheet = sheetForDisplayName(displayName);
        DrivetrainConfig fromSheet = drivetrainConfigFrom(sheet);
        if (fromSheet != null) return fromSheet;
        return DrivetrainDefaults.drivetrainFor(engineKind, params);
    }

    private static VehicleSpecSheet sheetForDisplayName(String displayName) {
        if (displayName == null) return null;
        String v = displayName.toLowerCase(Locale.ROOT);
        // Explicit per-roster mapping (assumption-backed where exact spec sheets are still pending).
        if (v.contains("ferrari") && v.contains("f1")) return VehicleSpecSheets.forKind(VehicleKind.PERFORMANCE_RWD);
        if (v.contains("bugatti") || v.contains("chiron")) return VehicleSpecSheets.forKind(VehicleKind.BUGATTI_CHIRON);
        if (v.contains("corolla")) return VehicleSpecSheets.forKind(VehicleKind.TOYOTA_COROLLA);
        if (v.contains("red bull") || v.contains("x2010")) return VehicleSpecSheets.forKind(VehicleKind.AWD_SUPERCAR);
        if (v.contains("lamborghini") || v.contains("huracan")) return VehicleSpecSheets.forKind(VehicleKind.LAMBORGHINI_HURACAN);
        if (v.contains("7-series") || v.contains("bmw")) return VehicleSpecSheets.forKind(VehicleKind.AVERAGE_SEDAN);
        if (v.contains("porsche") || v.contains("919")) return VehicleSpecSheets.forKind(VehicleKind.AWD_SUPERCAR);
        if (v.contains("vantage") || v.contains("aston")) return VehicleSpecSheets.forKind(VehicleKind.PERFORMANCE_RWD);
        return null;
    }

    private static VehicleConfig vehicleConfigFrom(VehicleSpecSheet sheet) {
        if (sheet == null) return VehicleConfig.defaultCar();
        DriveType drive = DriveType.FWD;
        String dt = sheet.drivetrainType();
        if (dt != null) {
            String dtu = dt.trim().toUpperCase(Locale.ROOT);
            if (dtu.contains("RWD")) drive = DriveType.RWD;
            else if (dtu.contains("AWD") || dtu.contains("4WD")) drive = DriveType.AWD;
            else if (dtu.contains("FWD")) drive = DriveType.FWD;
        }
        return new VehicleConfig(
                sheet.massKg(),
                sheet.wheelRadiusM(),
                sheet.rollingResistanceCoeff(),
                sheet.dragCdA(),
                sheet.airDensityKgPerM3(),
                sheet.drivetrainEfficiency01(),
                sheet.tireMuPeak(),
                sheet.tireStiffness(),
                sheet.surfaceMuScale(),
                sheet.wheelInertiaKgM2(),
                sheet.brakeMaxN(),
                sheet.yawInertiaKgM2(),
                sheet.downforceCdA(),
                sheet.activeAeroSpeedMps(),
                sheet.activeAeroMultiplier(),
                sheet.wheelbaseM(),
                sheet.cgHeightM(),
                sheet.staticFrontWeightFrac(),
                sheet.frontalAreaM2(),
                sheet.speedReferenceRadiusM(),
                drive
        );
    }

    private static DrivetrainConfig drivetrainConfigFrom(VehicleSpecSheet sheet) {
        if (sheet == null) return null;
        double[] gears = parseDoublesCsv(sheet.gearRatios());
        boolean corollaCvt = sheet.kind() == VehicleKind.TOYOTA_COROLLA;
        DriveType drive = DriveType.FWD;
        String dt = sheet.drivetrainType();
        if (dt != null) {
            String dtu = dt.trim().toUpperCase(Locale.ROOT);
            if (dtu.contains("RWD")) drive = DriveType.RWD;
            else if (dtu.contains("AWD") || dtu.contains("4WD")) drive = DriveType.AWD;
        }
        DrivetrainConfig base = drive == DriveType.AWD
                ? DrivetrainConfig.defaultDctSevenSpeedHighPower()
                : DrivetrainConfig.defaultSixSpeed();
        if (gears == null || gears.length == 0) gears = base.gearRatios();
        double finalDrive = Double.isFinite(sheet.finalDrive()) ? sheet.finalDrive() : base.finalDrive();
        double shiftTime = Double.isFinite(sheet.shiftTimeSeconds()) ? sheet.shiftTimeSeconds() : base.shiftTimeSeconds();
        double clutchNm = Double.isFinite(sheet.clutchCapacityNm()) ? sheet.clutchCapacityNm() : base.clutchCapacityNm();
        double loss = base.drivelineLossNmPerRadPerSec();
        DiffType diff = parseDiffType(sheet.diffType(), base.diffType());
        double awdBias = base.awdFrontBias();
        double awdActive = base.awdActiveCoupling();
        if (drive == DriveType.AWD) {
            awdBias = 0.30;   // default rear-biased AWD for stronger turn-in/rotation under throttle
            awdActive = 0.65; // active coupling helps stabilize without fully killing rotation
        }
        if (sheet.kind() == VehicleKind.LAMBORGHINI_HURACAN) {
            // Huracan EVO is rear-biased with very assertive active front coupling when slip/load demand rises.
            awdBias = 0.22;
            awdActive = 0.82;
            // The generic high-power DCT loss term is too high for Huracan and suppresses
            // high-gear acceleration unrealistically. Use a lower driveline viscous loss.
            loss = 0.9;
        }
        if (corollaCvt) {
            // Corolla-specific: use CVT/launch coupling path instead of manual clutch behavior.
            return new DrivetrainConfig(
                    gears,
                    finalDrive,
                    0.0,
                    Math.max(900.0, clutchNm),
                    8.0,
                    Math.max(1.0, loss),
                    diff,
                    true,
                    26.0,
                    2.2,
                    awdBias,
                    awdActive,
                    base.gearboxTorqueLimitNm()
            );
        }
        return new DrivetrainConfig(gears, finalDrive, shiftTime, clutchNm, base.clutchSlipK(), loss, diff,
                base.torqueConverterEnabled(), base.torqueConverterK(), base.torqueConverterStallRatio(),
                awdBias, awdActive, base.gearboxTorqueLimitNm());
    }

    private static double[] parseDoublesCsv(String csv) {
        if (csv == null || csv.isBlank()) return null;
        String[] parts = csv.split(",");
        double[] out = new double[parts.length];
        int n = 0;
        for (String p : parts) {
            if (p == null || p.isBlank()) continue;
            try {
                out[n++] = Double.parseDouble(p.trim());
            } catch (NumberFormatException ignored) {}
        }
        if (n == 0) return null;
        double[] trimmed = new double[n];
        System.arraycopy(out, 0, trimmed, 0, n);
        return trimmed;
    }

    private static DiffType parseDiffType(String raw, DiffType fallback) {
        if (raw == null || raw.isBlank()) return fallback;
        String v = raw.trim().toUpperCase(Locale.ROOT);
        if (v.startsWith("L")) return DiffType.LSD;
        if (v.startsWith("K")) return DiffType.LOCKED;
        if (v.startsWith("O")) return DiffType.OPEN;
        return fallback;
    }
}
