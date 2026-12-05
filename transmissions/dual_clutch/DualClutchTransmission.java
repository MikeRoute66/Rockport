final class DualClutchTransmission {
    private DualClutchTransmission() {}

    static DrivetrainConfig defaultDctSevenSpeedHighPower() {
        return new DrivetrainConfig(
                new double[] { 0.0, 2.97, 2.07, 1.43, 1.12, 0.90, 0.76, 0.62 },
                2.90,
                0.12,
                2000.0,
                28.0,
                2.8,
                DiffType.LSD,
                false,
                0.0,
                1.0,
                0.45,
                0.4,
                80_000.0
        );
    }

    static double shiftEngagement(double progress) {
        double dip = 4.0 * progress * (1.0 - progress);
        return clamp(1.0 - 0.70 * dip, 0.30, 1.0);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
