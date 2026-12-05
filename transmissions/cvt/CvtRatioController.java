final class CvtRatioController {
    private double cvtTotalRatioState;
    private boolean cvtRatioInitialized;
    private int normalizedGear;

    int normalizedGear() { return normalizedGear; }

    double currentRatioOr(double fallback) {
        return cvtRatioInitialized && Double.isFinite(cvtTotalRatioState) && cvtTotalRatioState > 1e-9
                ? cvtTotalRatioState : fallback;
    }

    double step(DrivetrainConfig drivetrain, int gear, double dtSeconds, double wheelOmegaRadPerSec,
                double engineRedlineRpmTarget, double engineIdleRpmTarget, double driverThrottle01,
                double brakePedal01) {
        normalizedGear = gear;
        double[] gears = drivetrain.gearRatios();
        if (gears == null || gears.length <= 1) return Math.max(1e-6, drivetrain.totalRatioForGear(Math.max(1, gear)));
        double minG = Double.POSITIVE_INFINITY;
        double maxG = 0.0;
        for (int i = 1; i < gears.length; i++) {
            double g = gears[i];
            if (!Double.isFinite(g) || g <= 0.0) continue;
            minG = Math.min(minG, g);
            maxG = Math.max(maxG, g);
        }
        if (!Double.isFinite(minG) || !Double.isFinite(maxG) || maxG <= 0.0) {
            return Math.max(1e-6, drivetrain.totalRatioForGear(Math.max(1, gear)));
        }
        double minTotal = Math.max(0.1, minG * drivetrain.finalDrive());
        double maxTotal = Math.max(minTotal, maxG * drivetrain.finalDrive());

        if (!cvtRatioInitialized) {
            cvtTotalRatioState = maxTotal;
            cvtRatioInitialized = true;
        }

        double wheelOmega = Math.abs(finiteOr(wheelOmegaRadPerSec, 0.0));
        double redlineRpm = Math.max(1200.0, finiteOr(engineRedlineRpmTarget, 6700.0));
        double targetRpmDrive = 0.90 * redlineRpm;
        boolean driveDemand = driverThrottle01 > 0.05 && brakePedal01 < 0.12 && gear > 0;
        // Off-throttle/braking: allow CVT to relax toward lower RPM for realistic cruise/decel.
        double targetRpm = driveDemand
                ? targetRpmDrive
                : clamp(Math.max(engineIdleRpmTarget + 200.0, 0.34 * redlineRpm), 900.0, 3200.0);

        double targetOmega = targetRpm * (2.0 * Math.PI) / 60.0;
        double ratioForTarget = targetOmega / Math.max(6.0, wheelOmega);
        double target = clamp(ratioForTarget, minTotal, maxTotal);

        // Continuous CVT slew: gradually increase/decrease ratio toward target.
        double riseRatePerSec = driveDemand ? 3.8 : 5.0;   // numeric-ratio increase (shorter)
        double fallRatePerSec = driveDemand ? 3.2 : 4.2;   // numeric-ratio decrease (taller)
        double delta = target - cvtTotalRatioState;
        double maxDelta = (delta >= 0.0 ? riseRatePerSec : fallRatePerSec) * Math.max(0.0, dtSeconds);
        if (Math.abs(delta) <= maxDelta) cvtTotalRatioState = target;
        else cvtTotalRatioState += Math.signum(delta) * maxDelta;
        cvtTotalRatioState = clamp(cvtTotalRatioState, minTotal, maxTotal);

        // Keep CVT in a continuous ratio state; do not quantize into virtual stepped gears.
        normalizedGear = Math.min(gear, 1);
        return cvtTotalRatioState;
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static double finiteOr(double v, double fallback) {
        return Double.isFinite(v) ? v : fallback;
    }
}
