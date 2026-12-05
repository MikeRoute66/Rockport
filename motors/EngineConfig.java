/**
 * Shared configuration model for engine simulations.
 *
 * This is intentionally "data only" for now: the current simulation still runs on {@link EngineParameters}.
 * Future steps will migrate presets + custom engines to build an {@link EngineConfig} and have EngineModel
 * consume it directly.
 */
record EngineConfig(
        EngineKind kind,
        EngineQualityTier qualityTier,
        EngineGeometry geometry,
        EngineLimits limits,
        EngineDynamics dynamics,
        Fuel fuel,
        Material material,
        TurboSystemConfig turboSystem,
        IntercoolerConfig intercooler,
        IntakeConfig intake,
        FuelSystemConfig fuelSystem,
        IgnitionConfig ignition,
        ExhaustConfig exhaust,
        CoolingConfig cooling,
        StrengthConfig strength
) {
    EngineConfig withTurboSystem(TurboSystemConfig turboSystem) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withIntercooler(IntercoolerConfig intercooler) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withIntake(IntakeConfig intake) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withFuelSystem(FuelSystemConfig fuelSystem) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withIgnition(IgnitionConfig ignition) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withExhaust(ExhaustConfig exhaust) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withCooling(CoolingConfig cooling) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withStrength(StrengthConfig strength) {
        return new EngineConfig(kind, qualityTier, geometry, limits, dynamics, fuel, material,
                turboSystem, intercooler, intake, fuelSystem, ignition, exhaust, cooling, strength);
    }

    EngineConfig withQualityTier(EngineQualityTier tier) {
        if (tier == null || tier == qualityTier) return this;
        // Recompute tier-dependent defaults while preserving parameters-derived values.
        return new EngineConfig(
                kind,
                tier,
                geometry,
                limits,
                dynamics,
                fuel,
                material,
                turboSystem,
                intercooler,
                IntakeConfig.defaultFor(geometry, tier),
                FuelSystemConfig.defaultFor(geometry, fuel, tier),
                IgnitionConfig.defaultFor(geometry, fuel, tier),
                ExhaustConfig.defaultFor(geometry, tier),
                CoolingConfig.defaultFor(geometry, tier),
                StrengthConfig.defaultFor(geometry, tier)
        );
    }

    static EngineConfig fromParameters(EngineParameters p) {
        EngineQualityTier tier = EngineQualityTier.forKind(p.kind());
        EngineGeometry geometry = new EngineGeometry(
                p.cylinderCount(),
                p.displacementM3(),
                p.boreM(),
                p.strokeM(),
                p.compressionRatio(),
                p.aspiration()
        );
        EngineLimits limits = new EngineLimits(
                p.idleRpmTarget(),
                p.redlineRpm(),
                p.limiterRpm(),
                p.revLimiterEnabled()
        );
        EngineDynamics dynamics = new EngineDynamics(
                p.momentOfInertiaKgM2(),
                p.engineViscousDragCoeff(),
                p.mechFrictionCoeff(),
                p.ambientTempK()
        );

        TurboSystemConfig turboSystem = TurboSystemConfig.fromInduction(p.induction());
        IntercoolerConfig intercooler = IntercoolerConfig.fromInduction(p.induction(), geometry, tier);

        return new EngineConfig(
                p.kind(),
                tier,
                geometry,
                limits,
                dynamics,
                p.fuel(),
                p.material(),
                turboSystem,
                intercooler,
                IntakeConfig.defaultFor(geometry, tier),
                FuelSystemConfig.defaultFor(geometry, p.fuel(), tier),
                IgnitionConfig.defaultFor(geometry, p.fuel(), tier),
                ExhaustConfig.defaultFor(geometry, tier),
                CoolingConfig.defaultFor(geometry, tier),
                StrengthConfig.defaultFor(geometry, tier)
        );
    }

    String summary() {
        StringBuilder sb = new StringBuilder();
        sb.append("EngineConfig: ").append(kind).append('\n');
        sb.append("  Tier: ").append(qualityTier).append('\n');
        sb.append(String.format("  Geometry: %d cyl, %.2f L total, bore=%.1f mm, stroke=%.1f mm, CR=%.2f, asp=%s%n",
                geometry.cylinderCount(),
                geometry.totalDisplacementLiters(),
                geometry.boreM() * 1000.0,
                geometry.strokeM() * 1000.0,
                geometry.compressionRatio(),
                geometry.aspiration()
        ));
        sb.append(String.format("  Limits: idle=%.0f rpm, redline=%.0f rpm, limiter=%.0f rpm, limiterEnabled=%s%n",
                limits.idleRpmTarget(),
                limits.redlineRpm(),
                limits.limiterRpm(),
                limits.revLimiterEnabled()
        ));
        sb.append(String.format("  Dynamics: J=%.3f kg*m^2, viscDrag=%.5f, mechFric=%.3f, ambient=%.0f K%n",
                dynamics.momentOfInertiaKgM2(),
                dynamics.viscousDragCoeff(),
                dynamics.mechFrictionCoeff(),
                dynamics.ambientTempK()
        ));
        sb.append(String.format("  Fuel: %s (stoich=%.2f AFR)%n", fuel.name(), fuel.stoichAFR()));
        sb.append(String.format("  Material: %s (maxSafe=%.0f K)%n", material.name(), material.maxSafeTempK()));
        sb.append(String.format("  Turbo: enabled=%s, type=%s, count=%d, maxBoost=%.2f bar(g)%n",
                turboSystem.enabled(), turboSystem.type(), turboSystem.turboCount(), turboSystem.maxBoostBarGauge()));
        sb.append(String.format("    layout=%s, spoolTau=%.2f s, driveLoss=%.2f Nm/cyl%n",
                turboSystem.layout(), turboSystem.spoolTimeSeconds(), turboSystem.driveLossNmPerCylinder()));
        sb.append(String.format("  Intercooler: enabled=%s, eff=%.2f, ua=%.0f W/K%n",
                intercooler.enabled(), intercooler.effectiveness(), intercooler.uaWPerK()));
        sb.append(String.format("  Intake: throttleFlow~%.3f kg/s, plenum=%.4f m^3%n",
                intake.throttleFlowKgsAtFullOpen(), intake.plenumVolumeM3()));
        sb.append(String.format("  FuelSystem: rail=%.0f bar, pumpMax=%.3f kg/s, injMax=%.3f kg/s, dutyMax=%.2f%n",
                fuelSystem.railPressureBar(), fuelSystem.pumpMaxFlowKgPerSec(), fuelSystem.injectorMaxFuelKgPerSec(), fuelSystem.maxInjectorDuty()));
        sb.append(String.format("  Ignition: baseEnergy=%.2f, blowoutBoost@redline=%.2f bar(g)%n",
                ignition.baseSparkEnergy(), ignition.blowoutBoostBarAtRedline()));
        sb.append(String.format("  Exhaust: baseBackpressure=%.2f bar, restriction=%.2f bar/(kg/s)%n",
                exhaust.baseBackpressureBar(), exhaust.restrictionBarAt1KgPerSec()));
        sb.append(String.format("  Cooling: coolant=%.1f kg, oil=%.1f kg, radUA=%.0f W/K, fanScale=%.2f%n",
                cooling.coolantCapacityKg(), cooling.oilCapacityKg(), cooling.radiatorUaWPerK(), cooling.fanAirflowScale()));
        sb.append(String.format("    Thermostats: coolant=%.0fK (±%.0fK), oil=%.0fK (±%.0fK), oilUA=%.0f W/K%n",
                cooling.thermostatSetpointK(),
                cooling.thermostatHysteresisK() / 2.0,
                cooling.oilThermostatSetpointK(),
                cooling.oilThermostatHysteresisK() / 2.0,
                cooling.oilCoolerUaWPerK()
        ));
        sb.append(String.format("  Strength: baseFailP=%.0f MPa, fatigue=%s%n",
                strength.baseFailurePressurePa() / 1_000_000.0, strength.useFatigue()));
        return sb.toString();
    }
}

record EngineGeometry(
        int cylinderCount,
        double displacementPerCylinderM3,
        double boreM,
        double strokeM,
        double compressionRatio,
        Aspiration aspiration
) {
    double totalDisplacementLiters() {
        return displacementPerCylinderM3 * cylinderCount * 1000.0;
    }
}

record EngineLimits(
        double idleRpmTarget,
        double redlineRpm,
        double limiterRpm,
        boolean revLimiterEnabled
) {}

record EngineDynamics(
        double momentOfInertiaKgM2,
        double viscousDragCoeff,
        double mechFrictionCoeff,
        double ambientTempK
) {}

record TurboSystemConfig(
        boolean enabled,
        InductionType type,
        int turboCount,
        double maxBoostBarGauge,
        double spoolTimeSeconds,
        double driveLossNmPerCylinder,
        double wastegateTimeSeconds,
        TurboLayout layout
) {
    static TurboSystemConfig disabled() {
        return new TurboSystemConfig(false, InductionType.NA, 0, 0.0, 0.0, 0.0, 0.0, TurboLayout.SINGLE);
    }

    static TurboSystemConfig fromInduction(Induction induction) {
        if (induction == null || induction.type() == InductionType.NA) return disabled();
        // Current simulation uses one aggregated induction device; start by mapping it 1:1.
        return new TurboSystemConfig(
                true,
                induction.type(),
                1,
                Math.max(0.0, induction.maxBoostBar()),
                Math.max(0.05, induction.spoolTimeSeconds()),
                Math.max(0.0, induction.driveLossNmPerCylinder()),
                0.04,
                TurboLayout.SINGLE
        );
    }
}

enum TurboLayout {
    SINGLE,
    PARALLEL,
    SEQUENTIAL,
    STAGED
}

record IntercoolerConfig(
        boolean enabled,
        double effectiveness,
        double pressureDropKpaAt1KgPerSec,
        double thermalMassJPerK,
        double uaWPerK,
        double coolTauSeconds
) {
    static IntercoolerConfig disabled() {
        return new IntercoolerConfig(false, 0.0, 0.0, 0.0, 0.0, 0.0);
    }

    static IntercoolerConfig fromInduction(Induction induction) {
        return fromInduction(induction, null, null);
    }

    static IntercoolerConfig fromInduction(Induction induction, EngineGeometry geometry, EngineQualityTier tier) {
        if (induction == null) return disabled();
        boolean enabled = induction.type() != InductionType.NA;
        if (!enabled) return disabled();
        // Reasonable defaults: scale capacity with displacement + boost, and add a tier multiplier.
        double dispL = geometry != null ? Math.max(0.2, geometry.totalDisplacementLiters()) : 2.0;
        double boostBar = Math.max(0.0, induction.maxBoostBar());
        double tierMult = switch (tier != null ? tier : EngineQualityTier.SPORT) {
            case BASIC -> 0.85;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 1.10;
            case HYPERCAR -> 1.55;
        };
        double pressureDropKpaAt1KgPerSec = (tier == EngineQualityTier.HYPERCAR ? 6.0 : 9.0);
        double thermalMassJPerK = (10_000.0 + 4_500.0 * dispL) * (1.0 + 0.40 * boostBar) * tierMult;
        double uaWPerK = (900.0 + 650.0 * dispL) * (1.0 + 0.55 * boostBar) * tierMult;
        double coolTauSeconds = 8.0 + 2.0 * Math.min(10.0, dispL) + 2.0 * boostBar;
        return new IntercoolerConfig(true, induction.intercoolerEffectiveness(), pressureDropKpaAt1KgPerSec, thermalMassJPerK, uaWPerK, coolTauSeconds);
    }
}

record IntakeConfig(
        double throttleFlowKgsAtFullOpen,
        double plenumVolumeM3
) {
    static IntakeConfig defaultFor(EngineGeometry geometry, EngineQualityTier tier) {
        // Placeholder: will be replaced by an orifice + manifold dynamics model later.
        // Still try to size the throttle for a plausible peak airflow.
        double dispL = Math.max(0.2, geometry.totalDisplacementLiters());
        double flowMult = switch (tier) {
            case BASIC -> 0.85;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 0.95;
            case HYPERCAR -> 1.25;
        };
        double powerDensityKwPerL = switch (geometry.aspiration()) {
            case NATURALLY_ASPIRATED -> 75.0;
            case LOW_BOOST -> 115.0;
            case HIGH_BOOST -> 165.0;
        };
        powerDensityKwPerL *= switch (tier) {
            case BASIC -> 0.85;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 0.95;
            case HYPERCAR -> 1.55;
        };
        double estPeakPowerKw = powerDensityKwPerL * dispL;
        double lhvJPerKg = 44e6;
        double eta = 0.30;
        double stoichAfr = 14.7;
        double lambdaWot = 0.85;
        double fuelFlowKgPerSec = (estPeakPowerKw * 1000.0) / Math.max(1e-9, lhvJPerKg * eta);
        double airFlowKgPerSec = fuelFlowKgPerSec * stoichAfr * lambdaWot;
        double throttleFlow = airFlowKgPerSec * 1.35 * flowMult;

        double plenumMult = tier == EngineQualityTier.HYPERCAR ? 1.4 : 1.0;
        return new IntakeConfig(throttleFlow, 0.0008 * dispL * plenumMult);
    }
}

record FuelSystemConfig(
        double railPressureBar,
        double pumpMaxFlowKgPerSec,
        double injectorMaxFuelKgPerSec,
        double maxInjectorDuty
) {
    static FuelSystemConfig defaultFor(EngineGeometry geometry, Fuel fuel, EngineQualityTier tier) {
        double dispL = Math.max(0.2, geometry.totalDisplacementLiters());
        boolean diesel = fuel != null && fuel.name().contains("Diesel");
        double lhvJPerKg = fuel != null ? fuel.energyDensityJPerKg() : 44e6;
        double eta = diesel ? 0.38 : 0.30;

        double powerDensityKwPerL = switch (geometry.aspiration()) {
            case NATURALLY_ASPIRATED -> 75.0;
            case LOW_BOOST -> 115.0;
            case HIGH_BOOST -> 165.0;
        };
        powerDensityKwPerL *= switch (tier) {
            case BASIC -> 0.85;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 0.95;
            case HYPERCAR -> 1.55;
        };
        double estPeakPowerKw = powerDensityKwPerL * dispL;
        double reqFuelKgPerSec = (estPeakPowerKw * 1000.0) / Math.max(1e-9, lhvJPerKg * eta);

        double rail = diesel ? 1600.0 : 200.0;
        if (!diesel) {
            rail = switch (tier) {
                case BASIC -> 160.0;
                case SPORT -> 220.0;
                case HEAVY_DUTY -> 200.0;
                case HYPERCAR -> 350.0;
            };
        }

        double headroom = switch (tier) {
            case BASIC -> 1.20;
            case SPORT -> 1.30;
            case HEAVY_DUTY -> 1.35;
            case HYPERCAR -> 1.55;
        };
        double maxDuty = diesel ? 0.85 : 0.90;

        // Treat these as “total system” capacities for now; later steps will break down per-pump/per-injector.
        double pumpMax = reqFuelKgPerSec * headroom;
        double injMax = reqFuelKgPerSec * headroom / Math.max(1e-9, maxDuty);
        return new FuelSystemConfig(rail, pumpMax, injMax, maxDuty);
    }

    double pumpMaxFlowKgPerSecAtRpm(double rpm, double redlineRpm) {
        double x = clamp(rpm / Math.max(1e-9, redlineRpm), 0.0, 1.0);
        // Low-pressure supply + HP pump typically scales with RPM; keep a non-zero idle capability.
        return pumpMaxFlowKgPerSec * (0.35 + 0.65 * x);
    }

    double injectorMaxFuelKgPerSecAtRpm(double rpm, double redlineRpm) {
        double x = clamp(rpm / Math.max(1e-9, redlineRpm), 0.0, 1.0);
        // Injectors don’t “flow less” with RPM, but usable flow effectively reduces due to duty-cycle/time.
        return injectorMaxFuelKgPerSec * (0.55 + 0.45 * x);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}

record IgnitionConfig(
        double baseSparkEnergy,
        double blowoutBoostBarAtRedline,
        double maxTimingRetardFraction
) {
    static IgnitionConfig defaultFor(EngineGeometry geometry, Fuel fuel, EngineQualityTier tier) {
        boolean diesel = fuel != null && fuel.name().contains("Diesel");
        if (diesel) {
            return new IgnitionConfig(0.0, 0.0, 0.0);
        }
        return switch (tier) {
            case BASIC -> new IgnitionConfig(0.90, 1.2, 0.32);
            case SPORT -> new IgnitionConfig(1.00, 1.8, 0.30);
            case HEAVY_DUTY -> new IgnitionConfig(0.95, 1.5, 0.30);
            case HYPERCAR -> new IgnitionConfig(1.15, 2.4, 0.28);
        };
    }
}

record ExhaustConfig(
        double baseBackpressureBar,
        double restrictionBarAt1KgPerSec
) {
    static ExhaustConfig defaultFor(EngineGeometry geometry, EngineQualityTier tier) {
        return switch (tier) {
            case BASIC -> new ExhaustConfig(0.14, 0.16);
            case SPORT -> new ExhaustConfig(0.10, 0.10);
            case HEAVY_DUTY -> new ExhaustConfig(0.12, 0.12);
            case HYPERCAR -> new ExhaustConfig(0.08, 0.07);
        };
    }
}

record CoolingConfig(
        double coolantCapacityKg,
        double oilCapacityKg,
        double radiatorUaWPerK,
        double fanAirflowScale,
        double thermostatSetpointK,
        double thermostatHysteresisK,
        double oilCoolerUaWPerK,
        double oilThermostatSetpointK,
        double oilThermostatHysteresisK
) {
    static CoolingConfig defaultFor(EngineGeometry geometry, EngineQualityTier tier) {
        double dispL = Math.max(0.2, geometry.totalDisplacementLiters());
        double uaMult = switch (tier) {
            case BASIC -> 0.85;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 1.15;
            case HYPERCAR -> 1.50;
        };
        double thermostat = switch (tier) {
            case BASIC -> 366.0;
            case SPORT -> 364.0;
            case HEAVY_DUTY -> 370.0;
            case HYPERCAR -> 362.0;
        };
        double thermostatHyst = 6.0;
        double oilThermostat = switch (tier) {
            case BASIC -> 383.0;
            case SPORT -> 381.0;
            case HEAVY_DUTY -> 388.0;
            case HYPERCAR -> 379.0;
        };
        double oilHyst = 8.0;
        double radUa = (700.0 + 250.0 * dispL) * uaMult;
        double oilCoolerUa = (260.0 + 130.0 * dispL) * uaMult;
        return new CoolingConfig(4.0 + 1.2 * dispL, 3.5 + 0.8 * dispL, radUa, 1.0, thermostat, thermostatHyst, oilCoolerUa, oilThermostat, oilHyst);
    }
}

record StrengthConfig(
        double baseFailurePressurePa,
        double rodForceMultiplier,
        double pistonThermalMultiplier,
        double reciprocatingMassMultiplier,
        boolean useFatigue
) {
    static StrengthConfig defaultFor(EngineGeometry geometry, EngineQualityTier tier) {
        // Mirrors current “instant failure” behavior; later steps will split this into crank/rod/piston limits.
        double basePressurePa = switch (tier) {
            case BASIC -> 14_000_000.0;
            case SPORT -> 16_000_000.0;
            case HEAVY_DUTY -> 18_000_000.0;
            case HYPERCAR -> 22_000_000.0;
        };
        double aspMult = switch (geometry.aspiration()) {
            case NATURALLY_ASPIRATED -> 1.00;
            case LOW_BOOST -> 1.10;
            case HIGH_BOOST -> 1.25;
        };
        double rodMult = switch (tier) {
            case BASIC -> 0.95;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 1.05;
            case HYPERCAR -> 1.15;
        };
        double pistonMult = switch (tier) {
            case BASIC -> 0.95;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 1.05;
            case HYPERCAR -> 1.10;
        };
        double recipMassMult = switch (tier) {
            case BASIC -> 1.05;
            case SPORT -> 1.00;
            case HEAVY_DUTY -> 1.12;
            case HYPERCAR -> 0.92;
        };
        return new StrengthConfig(basePressurePa * aspMult, rodMult, pistonMult, recipMassMult, false);
    }
}
