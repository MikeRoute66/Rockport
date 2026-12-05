final class ExhaustPathModel {
    private static final double PA_PER_BAR = 100_000.0;
    private static final double EXHAUST_GAMMA = 1.33;
    private static final double EXHAUST_CP = 1100.0; // J/(kg*K) crude

    private EngineConfig config;
    private EngineParameters params;
    private double ambientPressurePa = EngineConstants.AMBIENT_PRESSURE;
    private double ambientTempK = 298.0;

    private double exhaustPowerWState;
    private double exhaustPowerBankAState;
    private double exhaustPowerBankBState;
    private double exhaustMassFlowKgPerSecState;
    private double egtKState = 700.0;
    private double exhaustBackpressurePaState;
    private double turbineExtractedPowerWState;
    private double turbineDrivePrState = 1.0;
    private double wastegateDutyState;
    private double turboSpool01State;
    private double pulseFactorState = 1.0;
    private double rpmState;

    void configure(EngineConfig config, EngineParameters params) {
        this.config = config;
        this.params = params;
        this.ambientPressurePa = EngineConstants.AMBIENT_PRESSURE;
        this.ambientTempK = params != null ? params.ambientTempK() : 298.0;
    }

    void setAmbient(double ambientTempK, double ambientPressurePa) {
        this.ambientTempK = Math.max(1.0, ambientTempK);
        this.ambientPressurePa = Math.max(1.0, ambientPressurePa);
    }

    void setTurboControl(double turboSpool01, double wastegateDuty) {
        turboSpool01State = clamp(turboSpool01, 0.0, 1.0);
        wastegateDutyState = clamp(wastegateDuty, 0.0, 1.0);
    }

    void setOperatingPoint(double rpm) {
        rpmState = Math.max(0.0, rpm);
    }

    double exhaustPowerWState() {
        return exhaustPowerWState;
    }

    double exhaustPowerBankAState() {
        return exhaustPowerBankAState;
    }

    double exhaustPowerBankBState() {
        return exhaustPowerBankBState;
    }

    double egtKState() {
        return egtKState;
    }

    double exhaustBackpressurePaState() {
        return exhaustBackpressurePaState;
    }

    double turbineDrivePrState() {
        return turbineDrivePrState;
    }

    double turbineExtractedPowerWState() {
        return turbineExtractedPowerWState;
    }

    double pulseFactorState() {
        return pulseFactorState;
    }

    void step(double releasedEnergyJ, boolean powerStroke, double dtSeconds, boolean turboEnabled) {
        stepBanked(releasedEnergyJ, powerStroke, dtSeconds, turboEnabled, 1.0, 0.0, 1.0);
    }

    void stepBanked(double releasedEnergyJ,
                    boolean powerStroke,
                    double dtSeconds,
                    boolean turboEnabled,
                    double bankAFraction,
                    double exhaustMassFlowKgPerSec,
                    double lambda) {
        if (turboEnabled) {
            double instExhaustPowerW = powerStroke ? (releasedEnergyJ / Math.max(1e-9, dtSeconds)) * 0.35 : 0.0;
            double exhaustTau = 0.06;
            exhaustPowerWState += (instExhaustPowerW - exhaustPowerWState) * (dtSeconds / exhaustTau);

            double a = clamp(bankAFraction, 0.0, 1.0);
            double instA = instExhaustPowerW * a;
            double instB = instExhaustPowerW * (1.0 - a);
            exhaustPowerBankAState += (instA - exhaustPowerBankAState) * (dtSeconds / exhaustTau);
            exhaustPowerBankBState += (instB - exhaustPowerBankBState) * (dtSeconds / exhaustTau);
        } else {
            exhaustPowerWState += (0.0 - exhaustPowerWState) * (dtSeconds / 0.10);
            exhaustPowerBankAState += (0.0 - exhaustPowerBankAState) * (dtSeconds / 0.10);
            exhaustPowerBankBState += (0.0 - exhaustPowerBankBState) * (dtSeconds / 0.10);
        }

        // Mass flow state (kg/s) and EGT estimate.
        double mDot = Math.max(0.0, exhaustMassFlowKgPerSec);
        double flowTau = 0.06;
        exhaustMassFlowKgPerSecState += (mDot - exhaustMassFlowKgPerSecState) * (dtSeconds / flowTau);

        double ambientK = ambientTempK;
        double lambdaClamped = clamp(lambda, 0.6, 5.0);
        double rich = clamp((1.0 - lambdaClamped) / 0.20, 0.0, 1.5);
        double lean = clamp((lambdaClamped - 1.0) / 0.50, 0.0, 2.0);

        double effectiveFlow = Math.max(0.05, exhaustMassFlowKgPerSecState);
        double enthalpyDeltaK = exhaustPowerWState / (effectiveFlow * EXHAUST_CP);
        double mixtureFactor = (1.0 - 0.15 * rich) * (1.0 + 0.10 * lean);
        double targetEgt = ambientK + 350.0 + 0.55 * enthalpyDeltaK * mixtureFactor;
        targetEgt = clamp(targetEgt, ambientK + 200.0, 1350.0);
        double egtTau = 0.12;
        egtKState += (targetEgt - egtKState) * (dtSeconds / egtTau);
        egtKState = clamp(egtKState, ambientK + 100.0, 1500.0);

        // Exhaust backpressure model:
        // - post-turbine restriction (mufflers/cats) as pressure drop vs mass flow
        // - turbine drive pressure estimated from extracted turbine power and mass flow
        ExhaustConfig exCfg = config != null ? config.exhaust() : null;
        double baseDpBar = exCfg != null ? Math.max(0.0, exCfg.baseBackpressureBar()) : 0.10;
        double restrictionBarPerKgPerSec = exCfg != null ? Math.max(0.0, exCfg.restrictionBarAt1KgPerSec()) : 0.10;
        double dpPostBar = baseDpBar + restrictionBarPerKgPerSec * effectiveFlow;
        double postAbsPa = ambientPressurePa + dpPostBar * PA_PER_BAR;
        postAbsPa = Math.max(ambientPressurePa * 0.7, postAbsPa);

        boolean isTurbo = params != null && params.induction().type() == InductionType.TURBO;
        if (!isTurbo || !turboEnabled) {
            turbineDrivePrState = 1.0;
            turbineExtractedPowerWState += (0.0 - turbineExtractedPowerWState) * (dtSeconds / 0.12);
            pulseFactorState += (1.0 - pulseFactorState) * (dtSeconds / 0.20);
            exhaustBackpressurePaState += ((postAbsPa - ambientPressurePa) - exhaustBackpressurePaState) * (dtSeconds / 0.08);
            return;
        }

        // Pulse/twin-scroll effect proxy: mild low-RPM improvement in turbine effectiveness.
        double redline = Math.max(1500.0, params.redlineRpm());
        double rpm01 = clamp(rpmState / redline, 0.0, 1.0);
        double pulseTarget = 1.0 + 0.10 * (1.0 - rpm01) * (1.0 - 0.85 * wastegateDutyState);
        pulseFactorState += (pulseTarget - pulseFactorState) * (dtSeconds / 0.10);
        pulseFactorState = clamp(pulseFactorState, 1.0, 1.12);

        double extractFrac = (1.0 - 0.92 * wastegateDutyState) * (0.55 + 0.35 * turboSpool01State);
        extractFrac *= pulseFactorState;
        extractFrac = clamp(extractFrac, 0.0, 0.90);
        double targetExtractedW = exhaustPowerWState * extractFrac;
        turbineExtractedPowerWState += (targetExtractedW - turbineExtractedPowerWState) * (dtSeconds / 0.08);
        turbineExtractedPowerWState = Math.max(0.0, turbineExtractedPowerWState);

        double etaTurb = 0.60 * pulseFactorState;
        etaTurb = clamp(etaTurb, 0.35, 0.80);
        turbineDrivePrState = turbineDrivePressureRatio(ambientPressurePa, postAbsPa, turbineExtractedPowerWState, effectiveFlow, egtKState, etaTurb);

        double driveAbsPa = postAbsPa * turbineDrivePrState;
        driveAbsPa = Math.min(driveAbsPa, ambientPressurePa + 4.0 * PA_PER_BAR);
        double targetBackpressurePa = Math.max(0.0, driveAbsPa - ambientPressurePa);
        double bpTau = 0.05;
        exhaustBackpressurePaState += (targetBackpressurePa - exhaustBackpressurePaState) * (dtSeconds / bpTau);
        exhaustBackpressurePaState = clamp(exhaustBackpressurePaState, 0.0, 5.0 * PA_PER_BAR);
    }

    private static double turbineDrivePressureRatio(double ambientPressurePa,
                                                    double postTurbineAbsPa,
                                                    double turbinePowerW,
                                                    double exhaustMassFlowKgPerSec,
                                                    double egtK,
                                                    double etaTurbine) {
        double mDot = Math.max(1e-6, exhaustMassFlowKgPerSec);
        double t = Math.max(300.0, egtK);
        double pOut = Math.max(1_000.0, postTurbineAbsPa);
        double wSpec = turbinePowerW / mDot; // J/kg
        double denom = Math.max(1e-9, etaTurbine * EXHAUST_CP * t);
        double frac = clamp(wSpec / denom, 0.0, 0.90);
        double pr = 1.0 / Math.pow(Math.max(1e-6, 1.0 - frac), EXHAUST_GAMMA / (EXHAUST_GAMMA - 1.0));
        // Guard rails: no silly PR at tiny flows.
        pr = clamp(pr, 1.0, 3.8);
        // Also cap absolute drive pressure to keep the sim stable.
        double pIn = pOut * pr;
        if (pIn > ambientPressurePa + 4.0 * PA_PER_BAR) {
            pr = (ambientPressurePa + 4.0 * PA_PER_BAR) / pOut;
        }
        return clamp(pr, 1.0, 4.5);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
