final class DurabilityModel {
    private final double rodLimitN;
    private final double pistonLimitN;
    private final double crankLimitNm;
    private final boolean useFatigue;
    private final double pistonThermalFailK;
    private final double oilThermalFailK;
    private final double coolantThermalFailK;
    private boolean blown;
    private String blownPart = "NONE";
    private double lastForceExceeded;
    private double rodStress01;
    private double pistonStress01;
    private double crankStress01;
    private double damage01;
    private double lastDamageRatePerSec;
    private double lastTelemetryRpm;
    private double lastTelemetryBoostBar;
    private double lastTelemetryEgtK;
    private double lastTelemetryOilK;
    private double lastTelemetryCoolantK;
    private double lastTelemetryCrownK;

    DurabilityModel(double rodLimitN,
                    double pistonLimitN,
                    double crankLimitNm,
                    boolean useFatigue,
                    double pistonThermalFailK,
                    double oilThermalFailK,
                    double coolantThermalFailK) {
        this.rodLimitN = Math.max(1.0, rodLimitN);
        this.pistonLimitN = Math.max(1.0, pistonLimitN);
        this.crankLimitNm = Math.max(1.0, crankLimitNm);
        this.useFatigue = useFatigue;
        this.pistonThermalFailK = Math.max(400.0, pistonThermalFailK);
        this.oilThermalFailK = Math.max(350.0, oilThermalFailK);
        this.coolantThermalFailK = Math.max(350.0, coolantThermalFailK);
    }

    boolean isBlown() {
        return blown;
    }

    void restoreCareerFailure() {
        blown = true;
        blownPart = "PREVIOUS_FAILURE";
    }

    double failureForceN() {
        return rodLimitN;
    }

    double rodLimitN() {
        return rodLimitN;
    }

    double pistonLimitN() {
        return pistonLimitN;
    }

    double crankLimitNm() {
        return crankLimitNm;
    }

    double rodStress01() {
        return rodStress01;
    }

    double pistonStress01() {
        return pistonStress01;
    }

    double crankStress01() {
        return crankStress01;
    }

    String blownPart() {
        return blownPart;
    }

    boolean useFatigue() {
        return useFatigue;
    }

    double damage01() {
        return damage01;
    }

    double lastDamageRatePerSec() {
        return lastDamageRatePerSec;
    }

    double lastTelemetryRpm() {
        return lastTelemetryRpm;
    }

    double lastTelemetryBoostBar() {
        return lastTelemetryBoostBar;
    }

    double lastTelemetryEgtK() {
        return lastTelemetryEgtK;
    }

    double lastTelemetryOilK() {
        return lastTelemetryOilK;
    }

    double lastTelemetryCoolantK() {
        return lastTelemetryCoolantK;
    }

    double lastTelemetryCrownK() {
        return lastTelemetryCrownK;
    }

    double lastForceExceeded() {
        return lastForceExceeded;
    }

    void reset() {
        blown = false;
        lastForceExceeded = 0.0;
        blownPart = "NONE";
        rodStress01 = 0.0;
        pistonStress01 = 0.0;
        crankStress01 = 0.0;
        damage01 = 0.0;
        lastDamageRatePerSec = 0.0;
    }

    void updateTelemetry(double rpm,
                         double boostBarGauge,
                         double egtK,
                         double oilTempK,
                         double coolantTempK,
                         double crownTempK) {
        lastTelemetryRpm = Math.max(0.0, rpm);
        lastTelemetryBoostBar = boostBarGauge;
        lastTelemetryEgtK = egtK;
        lastTelemetryOilK = oilTempK;
        lastTelemetryCoolantK = coolantTempK;
        lastTelemetryCrownK = crownTempK;
    }

    void checkRodLoad(double rodLoadN, double dtSeconds) {
        if (blown) return;
        rodStress01 = rodLoadN / rodLimitN;
        if (!useFatigue) {
            if (rodLoadN > rodLimitN) {
                lastForceExceeded = rodLoadN;
                blown = true;
                blownPart = "ROD";
            }
            return;
        }
        applyMechanicalFatigue("ROD", rodStress01, dtSeconds);
    }

    void checkCycleLoads(double pistonStressN, double crankTorsionNm, double cycleSeconds) {
        if (blown) return;
        pistonStress01 = pistonStressN / pistonLimitN;
        crankStress01 = crankTorsionNm / crankLimitNm;

        if (!useFatigue) {
            if (pistonStressN > pistonLimitN) {
                lastForceExceeded = pistonStressN;
                blown = true;
                blownPart = "PISTON";
                return;
            }
            if (crankTorsionNm > crankLimitNm) {
                lastForceExceeded = crankTorsionNm;
                blown = true;
                blownPart = "CRANK";
            }
            return;
        }

        applyMechanicalFatigue("PISTON", pistonStress01, cycleSeconds);
        applyMechanicalFatigue("CRANK", crankStress01, cycleSeconds);
    }

    void stepThermalDamage(double pistonCrownTempK, double coolantTempK, double oilTempK, double dtSeconds) {
        if (blown) return;
        if (!useFatigue) {
            // Instant thermal failure only at extreme values.
            if (pistonCrownTempK > pistonThermalFailK) {
                lastForceExceeded = pistonCrownTempK;
                blown = true;
                blownPart = "THERMAL_PISTON";
            } else if (oilTempK > oilThermalFailK || coolantTempK > coolantThermalFailK) {
                lastForceExceeded = Math.max(oilTempK, coolantTempK);
                blown = true;
                blownPart = "THERMAL_FLUIDS";
            }
            return;
        }

        double crownStartK = 0.82 * pistonThermalFailK;
        double crownRangeK = Math.max(25.0, pistonThermalFailK - crownStartK);
        double oilStartK = 0.88 * oilThermalFailK;
        double oilRangeK = Math.max(15.0, oilThermalFailK - oilStartK);
        double coolantStartK = 0.88 * coolantThermalFailK;
        double coolantRangeK = Math.max(15.0, coolantThermalFailK - coolantStartK);
        double crownK = clamp((pistonCrownTempK - crownStartK) / crownRangeK, 0.0, 2.0);
        double oilK = clamp((oilTempK - oilStartK) / oilRangeK, 0.0, 2.0);
        double coolantK = clamp((coolantTempK - coolantStartK) / coolantRangeK, 0.0, 2.0);
        double severity = Math.max(crownK, Math.max(oilK, coolantK));
        if (severity <= 1e-9) {
            lastDamageRatePerSec = 0.0;
            return;
        }
        double tau = 14.0; // seconds to go from 0->1 at severity=1 (squared)
        double rate = Math.pow(clamp(severity, 0.0, 1.5), 2.0) / tau;
        lastDamageRatePerSec = rate;
        damage01 += rate * dtSeconds;
        if (damage01 >= 1.0) {
            lastForceExceeded = Math.max(pistonCrownTempK, Math.max(oilTempK, coolantTempK));
            blown = true;
            blownPart = crownK >= oilK && crownK >= coolantK ? "THERMAL_PISTON" : "THERMAL_FLUIDS";
        }
    }

    private void applyMechanicalFatigue(String part, double stress01, double dtSeconds) {
        if (blown) return;
        if (stress01 <= 1.0) return;
        double exceed = stress01 - 1.0;
        // Keep mechanical exceedance "fast": large overshoots should end the engine quickly.
        double tau = 1.8;
        double rate = (exceed * exceed) / tau;
        lastDamageRatePerSec = Math.max(lastDamageRatePerSec, rate);
        damage01 += rate * dtSeconds;
        if (damage01 >= 1.0) {
            blown = true;
            blownPart = part;
            lastForceExceeded = stress01;
        }
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
