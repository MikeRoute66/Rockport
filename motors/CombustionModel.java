import java.util.function.DoubleSupplier;

final class CombustionModel {
    private final EngineParameters params;
    private final EngineConfig config;
    private final EngineTuning tuning;
    private final ThermalsModel thermals;
    private final ExhaustPathModel exhaust;

    private double combustionEnergyJ;
    private double lastBurnFraction;
    private boolean lastPowerStroke;
    private double cycleCombustionFactor = 1.0;
    private double sparkEffState = 1.0;
    private double knockIndexState;
    private double sparkAdvanceDegState = 12.0;
    private double knockRetardDegState;
    private double lastMbtAdvanceDeg = 12.0;
    private double sparkEnergy01State = 1.0;
    private double blowoutRiskState;
    private double lastMisfireProb;
    private boolean lastMisfire;
    private double knockLearnRetardDeg;
    private final double[] knockLearnRetardBinsDeg = new double[12];
    private double railPressureBar;
    private double injectorDuty;
    private String lastFuelLimitReason = "NONE";
    private double lastActualLambda = 1.0;
    private double lambdaTrim = 1.0;
    private final DoubleSupplier random;

    CombustionModel(EngineParameters params, EngineConfig config, EngineTuning tuning, ThermalsModel thermals,
                    ExhaustPathModel exhaust, DoubleSupplier random) {
        this.params = params;
        this.config = config;
        this.tuning = tuning;
        this.thermals = thermals;
        this.exhaust = exhaust;
        this.random = random;
    }

    double combustionEnergyJ() {
        return combustionEnergyJ;
    }

    double railPressureBar() {
        return railPressureBar;
    }

    double injectorDuty() {
        return injectorDuty;
    }

    String lastFuelLimitReason() {
        return lastFuelLimitReason;
    }

    double lastActualLambda() {
        return lastActualLambda;
    }

    double lambdaTrim() {
        return lambdaTrim;
    }

    double sparkAdvanceDeg() {
        return sparkAdvanceDegState;
    }

    double knockRetardDeg() {
        return knockRetardDegState;
    }

    double mbtAdvanceDeg() {
        return lastMbtAdvanceDeg;
    }

    double sparkEnergy01() {
        return sparkEnergy01State;
    }

    double blowoutRisk01() {
        return blowoutRiskState;
    }

    double misfireProb01() {
        return lastMisfireProb;
    }

    boolean lastMisfire() {
        return lastMisfire;
    }

    double knockLearnRetardDeg() {
        return knockLearnRetardDeg;
    }

    CombustionResult step(double rpm,
                          double effectiveThrottle,
                          boolean powerStroke,
                          double theta,
                          double dtSeconds,
                          double boostBarGaugeRaw,
                          double chargeTempK,
                          double ambientTempK,
                          boolean decelFuelCut,
                          double limiter,
                          boolean cranking,
                          double trappedAirMassKg,
                          double airMassKg,
                          double coolantTempK,
                          double fuelQuality01) {
        boolean cycleStart = powerStroke && !lastPowerStroke;
        if (cycleStart) {
            combustionEnergyJ = 0.0;
            lastBurnFraction = 0.0;
            cycleCombustionFactor = 1.0;
        } else if (!powerStroke) {
            combustionEnergyJ = 0.0;
            lastBurnFraction = 0.0;
        }
        lastPowerStroke = powerStroke;

        double burnFraction = powerStroke ? combustionFraction(theta, params.fuel(), effectiveThrottle) : 0.0;
        double burnDelta = Math.max(0.0, burnFraction - lastBurnFraction);
        lastBurnFraction = burnFraction;

        double lambdaTarget = lambdaTarget(effectiveThrottle, boostBarGaugeRaw);
        // Closed-loop fueling (simple): adjust a trim so actual lambda tracks lambda target.
        if (params.fuel().name().contains("Diesel")) {
            lambdaTrim += (1.0 - lambdaTrim) * (dtSeconds / 0.20);
        } else {
            double err = (lastActualLambda > 1e-6) ? (lambdaTarget / lastActualLambda) : 1.0;
            double alpha = dtSeconds / 0.12;
            lambdaTrim *= Math.pow(clamp(err, 0.85, 1.15), alpha);
            lambdaTrim = clamp(lambdaTrim, 0.75, 1.25);
        }
        double lambdaCmd = clamp(lambdaTarget * lambdaTrim, 0.65, 5.0);

        double sparkEff = 1.0;
        if (!params.fuel().name().contains("Diesel")) {
            // Spark energy / dwell proxy:
            // - At higher RPM, available dwell time per event drops.
            // - At higher cylinder pressure (proxied by boost + RPM), spark blowout risk increases.
            double sparkEnergyFactor = 1.0;
            IgnitionConfig ignition = config != null ? config.ignition() : null;
            if (ignition != null) {
                double redline = Math.max(1000.0, params.redlineRpm());
                double rpm01 = clamp(rpm / redline, 0.0, 1.25);
                double dwellFactor = clamp(1.0 - 0.55 * Math.pow(rpm01, 1.35), 0.25, 1.0);
                double boostRef = Math.max(0.2, ignition.blowoutBoostBarAtRedline());
                double boost01 = clamp(boostBarGaugeRaw / boostRef, 0.0, 2.5);
                double pressureFactor = clamp(1.0 - 0.70 * Math.pow(boost01 * clamp(rpm01, 0.0, 1.0), 1.15), 0.20, 1.0);
                double base = clamp(ignition.baseSparkEnergy(), 0.0, 1.5);
                double targetSparkEnergy01 = clamp(base * dwellFactor * pressureFactor, 0.0, 1.0);
                double tau = 0.06;
                sparkEnergy01State += (targetSparkEnergy01 - sparkEnergy01State) * (dtSeconds / tau);
                sparkEnergy01State = clamp(sparkEnergy01State, 0.0, 1.0);
                sparkEnergyFactor = 0.55 + 0.45 * sparkEnergy01State;
            } else {
                sparkEnergy01State += (1.0 - sparkEnergy01State) * (dtSeconds / 0.20);
                sparkEnergyFactor = 0.70 + 0.30 * sparkEnergy01State;
            }

            // Spark blowout risk model (explicit):
            // Increase risk with boost + RPM + lean mixture, decrease risk with higher spark energy.
            // This is used later to drive misfire probability and can also de-rate spark effectiveness slightly.
            double redline = Math.max(1000.0, params.redlineRpm());
            double rpm01 = clamp(rpm / redline, 0.0, 1.25);
            double boost01 = clamp(boostBarGaugeRaw / 2.2, 0.0, 2.5);
            double lean01 = clamp((lambdaCmd - 1.0) / 0.50, 0.0, 2.0);
            double blowoutTarget = 0.0;
            blowoutTarget += 0.85 * Math.pow(clamp(boost01, 0.0, 1.5), 1.30) * Math.pow(clamp(rpm01, 0.0, 1.2), 1.15);
            blowoutTarget += 0.65 * Math.pow(clamp(lean01, 0.0, 1.5), 1.10);
            blowoutTarget -= 0.75 * sparkEnergy01State;
            blowoutTarget = clamp(blowoutTarget, 0.0, 1.0);
            double blowTau = 0.08;
            blowoutRiskState += (blowoutTarget - blowoutRiskState) * (dtSeconds / blowTau);
            blowoutRiskState = clamp(blowoutRiskState, 0.0, 1.0);

            // Combustion/misfire stability: once per power stroke cycle, decide if we had a misfire.
            // This replaces the prior "low-RPM only" misfire logic with one driven by ignition margin.
            if (cycleStart) {
                double ignitionMargin01 = ignitionMargin01(sparkEnergy01State, blowoutRiskState);
                lastMisfire = false;
                lastMisfireProb = 0.0;
                cycleCombustionFactor = 1.0;
                if (!cranking && !params.fuel().name().contains("Diesel")) {
                    var stability = SparkStability.evaluate(params.idleRpmTarget(), rpm, effectiveThrottle,
                            lambdaCmd, ignitionMargin01, blowoutRiskState, random);
                    cycleCombustionFactor = stability.factor();
                    lastMisfire = stability.misfire();
                    lastMisfireProb = stability.probability();
                }
            }

            // Knock model improvements:
            // Use a simple "end gas" proxy derived from charge pressure/temperature + compression ratio + AFR.
            // This isn't a full cycle model, but it makes knock response scale more realistically with boost and CR.
            double cr = Math.max(6.5, params.compressionRatio());
            double p1Pa = EngineConstants.AMBIENT_PRESSURE + boostBarGaugeRaw * 100_000.0;
            double gamma = EngineConstants.GAMMA;
            double pTdcPa = p1Pa * Math.pow(cr, gamma);
            double tTdcK = chargeTempK * Math.pow(cr, gamma - 1.0);
            double pTdcBar = pTdcPa / 100_000.0;

            double rpm01Knock = clamp(rpm / Math.max(1000.0, params.redlineRpm()), 0.0, 1.25);
            double timeFactor = clamp(1.20 - 0.55 * clamp(rpm01Knock, 0.0, 1.0), 0.55, 1.20);

            double pK = clamp((pTdcBar - 22.0) / 55.0, 0.0, 2.5);
            double tK = clamp((tTdcK - 680.0) / 220.0, 0.0, 2.5);
            double crK = clamp((cr - 9.0) / 4.0, 0.0, 2.0);
            double leanK = clamp((lambdaCmd - 0.88) / 0.28, 0.0, 2.5);
            double richBenefit = clamp((0.90 - lambdaCmd) / 0.18, 0.0, 1.2);
            double coolantHotK = clamp((coolantTempK - ambientTempK) / 140.0, 0.0, 2.5);

            double knockIndex = timeFactor * (0.70 * pK + 0.55 * tK + 0.22 * crK + 0.34 * leanK + 0.18 * coolantHotK
                    - 0.60 * richBenefit);
            double knockResistance = tuning != null ? tuning.knockResistance() : 1.0;
            knockResistance *= clamp(fuelQuality01, 0.70, 1.25);
            knockIndex /= knockResistance;
            knockIndex = Math.max(0.0, knockIndex - 0.10);
            double knockTau = 0.08;
            knockIndexState += (knockIndex - knockIndexState) * (dtSeconds / knockTau);

            // Spark control:
            // - First target MBT timing (feed-forward map)
            // - Then apply knock-limited retard
            double mbtDeg = PetrolCombustion.mbtAdvanceDeg(rpm, effectiveThrottle, boostBarGaugeRaw, lambdaTarget);
            lastMbtAdvanceDeg = mbtDeg;
            // Adaptive knock trim per-RPM bin (slow learning).
            int bins = knockLearnRetardBinsDeg.length;
            int idx = bins <= 1 ? 0 : (int) Math.round(clamp(rpm01Knock, 0.0, 1.0) * (bins - 1));
            idx = Math.max(0, Math.min(bins - 1, idx));
            double learned = knockLearnRetardBinsDeg[idx];

            double knockSeverity = clamp((knockIndexState - 1.0) / 0.8, 0.0, 1.0);
            double learnUpRate = 3.5;   // deg/sec at severity=1
            double learnDownRate = 0.25; // deg/sec
            if (knockSeverity > 0.08 && effectiveThrottle > 0.15 && !cranking) {
                learned += knockSeverity * learnUpRate * dtSeconds;
            } else {
                learned -= learnDownRate * dtSeconds;
            }
            learned = clamp(learned, 0.0, 10.0);
            knockLearnRetardBinsDeg[idx] = learned;
            knockLearnRetardDeg = learned;

            double sparkTargetDeg = mbtDeg - learned;
            double mbtTau = 0.18;
            sparkAdvanceDegState += (sparkTargetDeg - sparkAdvanceDegState) * (dtSeconds / mbtTau);

            double maxRetardDeg = tuning != null ? 18.0 : 16.0;
            double desiredRetard = maxRetardDeg * knockSeverity;
            double retardTau = 0.10;
            knockRetardDegState += (desiredRetard - knockRetardDegState) * (dtSeconds / retardTau);
            knockRetardDegState = clamp(knockRetardDegState, 0.0, maxRetardDeg);

            double sparkFinalDeg = sparkAdvanceDegState - knockRetardDegState;
            double retardFromMbt = Math.max(0.0, mbtDeg - sparkFinalDeg);
            double retardFrac = clamp(retardFromMbt / Math.max(1e-9, maxRetardDeg), 0.0, 1.0);

            double desiredSparkEff = 1.0 - 0.28 * retardFrac;
            sparkEffState += (desiredSparkEff - sparkEffState) * (dtSeconds / 0.12);
            sparkEffState = clamp(sparkEffState, 0.65, 1.0);
            sparkEff = sparkEffState;

            sparkEff *= sparkEnergyFactor;
            sparkEff *= (1.0 - 0.25 * blowoutRiskState);
        } else {
            sparkEffState += (1.0 - sparkEffState) * (dtSeconds / 0.20);
            knockIndexState += (0.0 - knockIndexState) * (dtSeconds / 0.20);
            sparkAdvanceDegState += (0.0 - sparkAdvanceDegState) * (dtSeconds / 0.20);
            knockRetardDegState += (0.0 - knockRetardDegState) * (dtSeconds / 0.20);
            sparkEnergy01State += (1.0 - sparkEnergy01State) * (dtSeconds / 0.20);
            blowoutRiskState += (0.0 - blowoutRiskState) * (dtSeconds / 0.20);
        }

        // Fuel system limits (rail pressure + pump/injector capacity). Start simple but explicit.
        EngineConfig cfg = config != null ? config : EngineDefaults.applyPresetOverrides(EngineConfig.fromParameters(params));
        FuelSystemConfig fuelSystem = cfg.fuelSystem();

        // Target rail pressure (bar) with a simple first-order response.
        double railTarget = Math.max(1.0, fuelSystem.railPressureBar());
        if (railPressureBar <= 1e-6) railPressureBar = railTarget;
        double railTau = 0.15;
        railPressureBar += (railTarget - railPressureBar) * (dtSeconds / railTau);
        railPressureBar = clamp(railPressureBar, 1.0, railTarget);

        double desiredFuelMass = trappedAirMassKg / (params.fuel().stoichAFR() * Math.max(1e-6, lambdaCmd));

        double fuelEnable = (decelFuelCut ? 0.0 : 1.0) * limiter;
        boolean fuelCut = fuelEnable < 0.5;
        lastFuelLimitReason = fuelCut ? (decelFuelCut ? "OVERRUN" : "LIMITER") : "NONE";

        // Convert system capacities (kg/s) to per-cylinder per-cycle fuel mass limits.
        double cyclesPerSecPerCyl = Math.max(1e-6, rpm / 120.0);
        double pumpMaxKgPerSec = fuelSystem.pumpMaxFlowKgPerSecAtRpm(rpm, params.redlineRpm());
        double injMaxKgPerSec = fuelSystem.injectorMaxFuelKgPerSecAtRpm(rpm, params.redlineRpm());

        double perCylPumpMax = pumpMaxKgPerSec / Math.max(1, params.cylinderCount());
        double perCylInjMax = injMaxKgPerSec / Math.max(1, params.cylinderCount());
        double maxFuelPerCycleFromPump = perCylPumpMax / cyclesPerSecPerCyl;
        double maxFuelPerCycleFromInj = perCylInjMax / cyclesPerSecPerCyl;
        double maxFuelPerCycle = Math.min(maxFuelPerCycleFromPump, maxFuelPerCycleFromInj);

        double fuelMass = desiredFuelMass * fuelEnable;
        injectorDuty = 0.0;
        if (!fuelCut) {
            if (fuelMass > maxFuelPerCycle) {
                fuelMass = maxFuelPerCycle;
                lastFuelLimitReason = maxFuelPerCycleFromPump <= maxFuelPerCycleFromInj ? "PUMP_SAT" : "INJ_SAT";
            }
            injectorDuty = clamp(desiredFuelMass / Math.max(1e-9, maxFuelPerCycleFromInj), 0.0, 2.0);
        }

        // If fueling is limited, mixture goes lean (lambda rises). Add simple “ECU response”:
        // - reduce spark efficiency via a crude EGT/knock protection proxy
        // - optionally taper boost request (handled in AirPath later; for now, just de-rate combustion slightly)
        double desiredFuelNoEnable = trappedAirMassKg / (params.fuel().stoichAFR() * Math.max(1e-6, lambdaCmd));
        double actualLambda = lambdaCmd;
        if (!fuelCut && fuelMass > 1e-12) {
            actualLambda = lambdaCmd * (desiredFuelNoEnable / fuelMass);
        } else if (!fuelCut && desiredFuelNoEnable > 1e-12 && fuelMass <= 1e-12) {
            actualLambda = 5.0;
        }
        lastActualLambda = clamp(actualLambda, 0.6, 5.0);
        if ("PUMP_SAT".equals(lastFuelLimitReason) || "INJ_SAT".equals(lastFuelLimitReason)) {
            double leanSeverity = clamp((lastActualLambda - 1.0) / 0.6, 0.0, 1.0);
            sparkEff *= (1.0 - 0.15 * leanSeverity);
        }
        double combustionEffFuel = 0.75 + 0.25 * params.fuel().burnSpeedFactor();
        double combustionEff = Math.max(0.65, Math.min(0.92, combustionEffFuel + 0.05 * effectiveThrottle)) * sparkEff;

        double releasedEnergy = powerStroke
                ? (fuelMass * params.fuel().energyDensityJPerKg() * burnDelta * combustionEff * cycleCombustionFactor)
                : 0.0;
        combustionEnergyJ += releasedEnergy;

        // Exhaust model expects total engine exhaust power; scale the single-cylinder released energy.
        // (The exhaust power state is low-pass filtered, so this is a stable approximation despite per-cylinder phasing.)
        double totalReleasedEnergyJ = releasedEnergy * Math.max(1, params.cylinderCount());
        // Exhaust mass flow (kg/s): approximate as air + fuel.
        double cyclesPerSecPerCylForFlow = Math.max(1e-6, rpm / 120.0);
        double exhaustMassFlowKgPerSec = (trappedAirMassKg + fuelMass) * Math.max(1, params.cylinderCount()) * cyclesPerSecPerCylForFlow;
        // Split exhaust energy across banks (simplified first pass).
        double bankAFraction = 0.50;
        exhaust.stepBanked(
                totalReleasedEnergyJ,
                powerStroke,
                dtSeconds,
                params.induction().type() == InductionType.TURBO,
                bankAFraction,
                exhaustMassFlowKgPerSec,
                lastActualLambda
        );

        return new CombustionResult(lambdaTarget, fuelCut, airMassKg, releasedEnergy, lastActualLambda);
    }

    private double lambdaTarget(double effectiveThrottle, double boostBarGaugeRaw) {
        if (params.fuel().name().contains("Diesel")) {
            return DieselCombustion.lambdaTarget(effectiveThrottle);
        }
        return PetrolCombustion.lambdaTarget(params, tuning, effectiveThrottle, boostBarGaugeRaw);
    }

    private double combustionFraction(double theta, Fuel fuel, double load) {
        double start;
        double end;
        if (fuel.name().contains("Diesel")) {
            start = Math.PI / 8.0;
            end = Math.PI * 0.85;
        } else {
            start = Math.PI / 6.0;
            end = Math.PI * 0.75;
        }
        if (theta < start || theta > end) {
            return 0.0;
        }
        double span = end - start;
        double x = (theta - start) / span;
        double shaping = 1.0 / (1.0 + Math.exp(-10.0 * (x - 0.35)));
        double burn = Math.pow(shaping, fuel.burnSpeedFactor() * 1.5);
        double loadFactor = fuel.name().contains("Diesel") ? (0.5 + 0.7 * load) : (0.6 + 0.6 * load);
        return Math.min(1.0, burn * loadFactor);
    }

    private static double ignitionMargin01(double sparkEnergy01, double blowoutRisk01) {
        double margin = sparkEnergy01 * (1.0 - 0.85 * blowoutRisk01);
        return clamp(margin, 0.0, 1.0);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}

record CombustionResult(
        double lambdaTarget,
        boolean fuelCut,
        double airMassKg,
        double releasedEnergyJ,
        double actualLambda
) {}
