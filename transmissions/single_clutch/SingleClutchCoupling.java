final class SingleClutchCoupling {
    private SingleClutchCoupling() {}

    static double step(double clutchEngagement01, double target, double dtSeconds) {
        double engageRatePerSec = 2.4;
        double releaseRatePerSec = 8.0;
        double delta = target - clutchEngagement01;
        double maxDelta = (delta >= 0.0 ? engageRatePerSec : releaseRatePerSec) * dtSeconds;
        if (Math.abs(delta) <= maxDelta) {
            clutchEngagement01 = target;
        } else {
            clutchEngagement01 += Math.signum(delta) * maxDelta;
        }
        return Math.max(0.0, Math.min(1.0, clutchEngagement01));
    }
}
