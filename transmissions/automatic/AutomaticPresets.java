final class AutomaticPresets {
    private AutomaticPresets() {}

    static DrivetrainConfig defaultTruckSixSpeed() {
        return new DrivetrainConfig(
                new double[] { 0.0, 5.79, 3.31, 1.91, 1.42, 1.00, 0.74 },
                4.10,
                0.25,
                2500.0,
                18.0,
                6.0,
                DiffType.LOCKED,
                true,
                18.0,
                2.0,
                0.4,
                0.2,
                120_000.0
        );
    }

    static DrivetrainConfig defaultAutoSixSpeed() {
        return new DrivetrainConfig(
                new double[] { 0.0, 4.17, 2.34, 1.52, 1.14, 0.87, 0.69 },
                3.27,
                0.40,
                800.0,
                16.0,
                2.5,
                DiffType.OPEN,
                true,
                16.0,
                2.2,
                0.55,
                0.2,
                60_000.0
        );
    }
}
