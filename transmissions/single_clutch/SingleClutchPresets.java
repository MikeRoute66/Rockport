final class SingleClutchPresets {
    private SingleClutchPresets() {}

    static DrivetrainConfig defaultFiveSpeed() {
        return new DrivetrainConfig(
                new double[] { 0.0, 3.35, 1.99, 1.33, 1.00, 0.80 },
                3.90,
                0.22,
                520.0,
                20.0,
                1.8,
                DiffType.OPEN,
                false,
                0.0,
                1.0,
                0.5,
                0.0,
                45_000.0
        );
    }

    static DrivetrainConfig defaultSixSpeed() {
        return new DrivetrainConfig(
                new double[] { 0.0, 3.40, 2.10, 1.45, 1.10, 0.88, 0.72 },
                3.55,
                0.18,
                650.0,
                22.0,
                2.0,
                DiffType.OPEN,
                false,
                0.0,
                1.0,
                0.5,
                0.0,
                50_000.0
        );
    }
}
