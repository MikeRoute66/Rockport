import java.util.function.DoubleSupplier;

/** Misfire probability and combustion variation at the start of a petrol power stroke. */
final class SparkStability {
    record Result(double factor, boolean misfire, double probability) {}

    private SparkStability() {}

    static Result evaluate(double idleRpmTarget, double rpm, double throttle, double lambdaCmd,
                           double ignitionMargin01, double blowoutRisk01, DoubleSupplier random) {
        double idle = Math.max(500.0, idleRpmTarget);
        double lowRpm = clamp((idle * 0.85 - rpm) / (idle * 0.55), 0.0, 1.0);
        double lowThrottle = clamp((0.12 - throttle) / 0.12, 0.0, 1.0);
        double instability = lowRpm * (0.35 + 0.65 * lowThrottle);
        double ignitionLoss = Math.pow(clamp(1.0 - ignitionMargin01, 0.0, 1.0), 1.35);
        double lean = clamp((lambdaCmd - 1.0) / 0.6, 0.0, 1.5);
        double blowout = Math.pow(clamp(blowoutRisk01, 0.0, 1.0), 1.25);
        double probability = clamp(0.10 * instability + 0.38 * ignitionLoss
                + 0.22 * blowout + 0.08 * lean, 0.0, 0.65);
        if (random.getAsDouble() < probability) return new Result(0.0, true, probability);

        double mean = 1.0 - 0.18 * instability - 0.10 * ignitionLoss - 0.06 * blowout;
        double jitter = (random.getAsDouble() - 0.5) * (0.14 * instability + 0.06 * ignitionLoss);
        double factor = (mean + jitter) * (0.92 + 0.08 * clamp(ignitionMargin01, 0.0, 1.0));
        return new Result(clamp(factor, 0.60, 1.05), false, probability);
    }

    private static double clamp(double value, double min, double max) {
        return Math.max(min, Math.min(max, value));
    }
}
