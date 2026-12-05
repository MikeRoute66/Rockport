final class DieselCombustion {
    private DieselCombustion() {}

    static double lambdaTarget(double effectiveThrottle) {
        return clamp(3.0 - 2.0 * effectiveThrottle, 1.2, 3.0);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
