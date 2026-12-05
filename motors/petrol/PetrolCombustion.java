final class PetrolCombustion {
    private PetrolCombustion() {}

    static double lambdaTarget(EngineParameters params, EngineTuning tuning,
                               double effectiveThrottle, double boostBarGaugeRaw) {
        double calBoostRef = (tuning != null ? Math.max(0.2, tuning.richLambdaBoostBarForMin()) : 1.5);
        double boostFactor = clamp(boostBarGaugeRaw / calBoostRef, 0.0, 1.0);
        double richLambdaMin = tuning != null ? tuning.richLambdaMin() : (params.aspiration() == Aspiration.HIGH_BOOST ? 0.78 : 0.82);
        double baseRich = 0.90;
        double richLambda = baseRich - (baseRich - richLambdaMin) * boostFactor;
        double loadFactor = clamp((effectiveThrottle - 0.20) / 0.80, 0.0, 1.0);
        return 1.0 - (1.0 - richLambda) * loadFactor;
    }

    static double mbtAdvanceDeg(double rpm, double throttle, double boostBarGaugeRaw, double lambdaTarget) {
        double r = clamp(rpm, 500.0, 9000.0);
        double load = clamp((throttle - 0.05) / 0.95, 0.0, 1.0);
        double boost = clamp(boostBarGaugeRaw, 0.0, 3.0);
        double rich = clamp((1.0 - lambdaTarget) / 0.25, 0.0, 1.0);

        // Generic gasoline MBT-ish map:
        // - More advance at light load / higher RPM
        // - Less advance under boost
        // - Slightly more advance when richer (faster burn)
        double rpmTerm = clamp((r - 1500.0) / 5500.0, 0.0, 1.0);
        double base = 10.0 + 18.0 * rpmTerm;
        double loadRetard = 6.0 * load;
        double boostRetard = 9.0 * (boost / 2.0);
        double richBonus = 2.0 * rich;
        return clamp(base - loadRetard - boostRetard + richBonus, 4.0, 28.0);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
