record VehicleSpecSheet(
        VehicleKind kind,
        String name,
        // Mass + geometry
        double massKg,
        double staticFrontWeightFrac, // 0..1
        double wheelbaseM,
        double trackWidthM,
        double cgHeightM,
        // Wheels/tires
        double wheelRadiusM,
        double wheelInertiaKgM2,
        double tireMuPeak, // dry peak µ (simplified)
        double tireStiffness,
        double surfaceMuScale,
        String tireSizeSpec,
        String tireModel,
        // Drivetrain (spec-level, optional)
        String drivetrainType,
        String diffType,
        String gearRatios,
        double finalDrive,
        double shiftTimeSeconds,
        double clutchCapacityNm,
        // Road/aero
        double rollingResistanceCoeff,
        double dragCdA,
        double downforceCdA,
        double activeAeroSpeedMps,
        double activeAeroMultiplier,
        double airDensityKgPerM3,
        // Driveline/brakes
        double drivetrainEfficiency01,
        double brakeMaxN,
        double brakeBiasFront,
        boolean absEnabled,
        double yawInertiaKgM2,
        double frontalAreaM2,
        double speedReferenceRadiusM,
        // Sources
        String sources
) {}
