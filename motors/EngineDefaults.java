final class EngineDefaults {
    static EngineSpec defaultSpec(EngineKind kind) {
        return switch (kind) {
            case COMMUTER_SINGLE -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 1, 0.00025, Induction.na());
            case SPORT_SINGLE -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 1, 0.0005, Induction.na());
            case TORQUE_SINGLE -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 1, 0.00045, Induction.na());
            case SMALL_DIESEL -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 1, 0.0005, Induction.na());
            case HONDA_K20 -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 4, 0.0005, Induction.na());
            case TOYOTA_M20A_FKS -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 4, 0.00049675, Induction.na());
            case FORD_COYOTE_V8 -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 8, 0.0006175, Induction.na());
            case GM_LT1_V8 -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 8, 0.000616, Induction.na());
            case LAMBORGHINI_HURACAN_V10 -> new EngineSpec(kind, Aspiration.NATURALLY_ASPIRATED, 10, 0.00052, Induction.na());
            case VW_20T -> new EngineSpec(kind, Aspiration.LOW_BOOST, 4, 0.0005, Induction.turbo(0.8, 0.25, 0.12, 0.70));
            case CUMMINS_67 -> new EngineSpec(kind, Aspiration.LOW_BOOST, 6, 0.001116, Induction.turbo(1.2, 0.45, 0.18, 0.75));
            case BUGATTI_CHIRON_W16 -> new EngineSpec(kind, Aspiration.HIGH_BOOST, 16, 0.0005, Induction.turbo(1.7, 0.55, 0.25, 0.85));
        };
    }

    static EngineParameters defaultsFor(EngineSpec spec, double throttle) {
        return defaultsFor(spec, throttle, true);
    }

    static EngineParameters defaultsFor(EngineSpec spec, double throttle, boolean revLimiter) {
        EngineBase base = baseForKind(spec.kind());
        double ambientTemp = 298.0;

        double boreM = boreFrom(spec.displacementPerCylinderM3(), base.boreStrokeRatio());
        double strokeM = boreM / base.boreStrokeRatio();
        // For real-world presets, treat baseForKind RPM values as authoritative (do not apply fuel scaling).
        double redlineRpm = base.maxRpm();
        double limiterRpm;
        if (!revLimiter) {
            limiterRpm = redlineRpm;
        } else if (base.limiterRpm() > 0.0) {
            limiterRpm = base.limiterRpm();
        } else {
            limiterRpm = defaultLimiterRpm(redlineRpm, base.fuel());
        }
        double idleRpmTarget = base.baseRpm() * idleFuelScale(base.fuel());

        return new EngineParameters(
                spec.kind(),
                spec.displacementPerCylinderM3(),
                boreM,
                strokeM,
                base.compression(),
                base.baseRpm(),
                idleRpmTarget,
                redlineRpm,
                limiterRpm,
                revLimiter,
                base.inertiaKgM2(),
                base.viscousDragCoeff(),
                ambientTemp,
                throttle,
                base.mechFriction(),
                spec.cylinderCount(),
                spec.aspiration(),
                spec.induction(),
                base.fuel(),
                base.material()
        );
    }

    static EngineConfig defaultConfig(EngineKind kind, double throttle, boolean revLimiter) {
        EngineSpec spec = defaultSpec(kind);
        EngineParameters params = defaultsFor(spec, throttle, revLimiter);
        EngineConfig cfg = EngineConfig.fromParameters(params);
        return applyPresetOverrides(cfg);
    }

    static EngineParameters buildCustom(EngineSpec spec,
                                        double boreStrokeRatio,
                                        double compression,
                                        double baseRpm,
                                        double mechFriction,
                                        double ambientTemp,
                                        double load,
                                        boolean revLimiter) {
        EngineBase base = baseForKind(spec.kind());
        Fuel fuel = base.fuel();
        Material material = base.material();
        double boreM = boreFrom(spec.displacementPerCylinderM3(), boreStrokeRatio);
        double strokeM = boreM / boreStrokeRatio;
        double idleRpmTarget = Math.max(550.0, baseRpm) * idleFuelScale(fuel);

        // Default rev limit from mean piston speed (simple heuristic).
        double pistonSpeedLimitMps = fuel.name().contains("Diesel") ? 16.0 : 22.0;
        pistonSpeedLimitMps *= switch (spec.aspiration()) {
            case NATURALLY_ASPIRATED -> 1.0;
            case LOW_BOOST -> 0.95;
            case HIGH_BOOST -> 0.9;
        };
        double maxRpmFromPistonSpeed = pistonSpeedLimitMps * 60.0 / Math.max(1e-6, 2.0 * strokeM);
        double redlineRpm = clampValue(maxRpmFromPistonSpeed * rpmFuelScale(fuel), 2000.0, 9500.0);
        double limiterRpm = revLimiter ? defaultLimiterRpm(redlineRpm, fuel) : redlineRpm;

        // Default inertia/drag from displacement (simple heuristic).
        double dispTotalL = spec.displacementPerCylinderM3() * spec.cylinderCount() * 1000.0;
        double inertia = clampValue(0.02 + 0.06 * dispTotalL, 0.03, 0.70);
        double viscousDrag = clampValue(0.0003 + 0.0002 * dispTotalL, 0.0003, 0.006);

        return new EngineParameters(
                spec.kind(),
                spec.displacementPerCylinderM3(),
                boreM,
                strokeM,
                compression,
                baseRpm,
                idleRpmTarget,
                redlineRpm,
                limiterRpm,
                revLimiter,
                inertia,
                viscousDrag,
                ambientTemp,
                load,
                mechFriction,
                spec.cylinderCount(),
                spec.aspiration(),
                spec.induction(),
                fuel,
                material
        );
    }

    static EngineConfig buildCustomConfig(EngineSpec spec,
                                         double boreStrokeRatio,
                                         double compression,
                                         double baseRpm,
                                         double mechFriction,
                                         double ambientTemp,
                                         double load,
                                         boolean revLimiter) {
        EngineParameters params = buildCustom(spec, boreStrokeRatio, compression, baseRpm, mechFriction, ambientTemp, load, revLimiter);
        return EngineConfig.fromParameters(params);
    }

    static EngineParameters withRpmLimits(EngineParameters p, double redlineRpm, double limiterRpm) {
        double redline = Math.max(300.0, redlineRpm);
        double limiter = p.revLimiterEnabled() ? Math.max(redline, limiterRpm) : redline;
        return new EngineParameters(
                p.kind(),
                p.displacementM3(),
                p.boreM(),
                p.strokeM(),
                p.compressionRatio(),
                p.rpm(),
                p.idleRpmTarget(),
                redline,
                limiter,
                p.revLimiterEnabled(),
                p.momentOfInertiaKgM2(),
                p.engineViscousDragCoeff(),
                p.ambientTempK(),
                p.load(),
                p.mechFrictionCoeff(),
                p.cylinderCount(),
                p.aspiration(),
                p.induction(),
                p.fuel(),
                p.material()
        );
    }

    static double boreFrom(double displacementM3, double boreStrokeRatio) {
        // Uses: displacement = (pi/4) * bore^3 / ratio  => bore = cbrt(disp * 4 * ratio / pi)
        return Math.cbrt(displacementM3 * 4.0 * boreStrokeRatio / Math.PI);
    }

    static EngineBase baseForKind(EngineKind kind) {
        return switch (kind) {
            case COMMUTER_SINGLE -> new EngineBase(0.95, 10.5, 800.0, 6500.0, 0.0, 0.11,
                    0.08, 0.0006,
                    new Fuel("Gasoline (regular)", 43e6, 0.50, 14.7, 2_250.0),
                    new Material("Cast Aluminum", 2_700.0, 160.0, 570.0, 0.16));
            case SPORT_SINGLE -> new EngineBase(1.1, 12.5, 900.0, 7000.0, 0.0, 0.10,
                    0.09, 0.0007,
                    new Fuel("Gasoline (RON95)", 44e6, 0.55, 13.2, 2_300.0),
                    new Material("Forged Aluminum", 2_700.0, 180.0, 590.0, 0.15));
            case TORQUE_SINGLE -> new EngineBase(0.98, 11.5, 800.0, 6200.0, 0.0, 0.105,
                    0.10, 0.00075,
                    new Fuel("Gasoline (premium)", 44e6, 0.52, 13.5, 2_280.0),
                    new Material("Forged Aluminum", 2_700.0, 175.0, 585.0, 0.155));
            case SMALL_DIESEL -> new EngineBase(0.9, 17.5, 750.0, 4500.0, 0.0, 0.14,
                    0.12, 0.0009,
                    new Fuel("Diesel", 43e6, 0.45, 14.5, 2_200.0),
                    new Material("Steel Liner", 7_800.0, 50.0, 800.0, 0.20));
            case HONDA_K20 -> new EngineBase(0.95, 11.0, 800.0, 7800.0, 0.0, 0.11,
                    0.22, 0.0012,
                    new Fuel("Gasoline (premium)", 44e6, 0.55, 13.2, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 170.0, 590.0, 0.15));
            case TOYOTA_M20A_FKS -> new EngineBase(0.824, 13.0, 750.0, 6700.0, 6800.0, 0.11,
                    0.19, 0.0011,
                    new Fuel("Gasoline (regular)", 43e6, 0.50, 14.7, 2_250.0),
                    new Material("Aluminum Block", 2_700.0, 170.0, 590.0, 0.15));
            case FORD_COYOTE_V8 -> new EngineBase(1.05, 12.0, 750.0, 7500.0, 7500.0, 0.12,
                    0.38, 0.0016,
                    new Fuel("Gasoline (premium)", 44e6, 0.55, 13.0, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 170.0, 590.0, 0.15));
            case GM_LT1_V8 -> new EngineBase(1.04, 11.5, 700.0, 6600.0, 6600.0, 0.12,
                    0.40, 0.0017,
                    new Fuel("Gasoline (premium)", 44e6, 0.55, 12.8, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 170.0, 590.0, 0.15));
            case LAMBORGHINI_HURACAN_V10 -> new EngineBase(1.08, 12.7, 900.0, 8500.0, 8500.0, 0.12,
                    0.52, 0.0021,
                    new Fuel("Gasoline (RON98)", 44e6, 0.58, 12.8, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 175.0, 595.0, 0.15));
            case VW_20T -> new EngineBase(0.88, 10.3, 800.0, 6500.0, 0.0, 0.11,
                    0.20, 0.0010,
                    new Fuel("Gasoline (RON95)", 44e6, 0.55, 13.0, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 165.0, 585.0, 0.15));
            case CUMMINS_67 -> new EngineBase(0.82, 17.0, 750.0, 2600.0, 2600.0, 0.16,
                    0.65, 0.0025,
                    new Fuel("Diesel", 43e6, 0.45, 14.5, 2_200.0),
                    new Material("Iron Block", 7_200.0, 55.0, 800.0, 0.20));
            case BUGATTI_CHIRON_W16 -> new EngineBase(1.0, 8.6, 900.0, 6700.0, 6700.0, 0.15,
                    0.75, 0.0028,
                    new Fuel("Gasoline (RON98)", 44e6, 0.60, 12.5, 2_300.0),
                    new Material("Aluminum Block", 2_700.0, 180.0, 600.0, 0.16));
        };
    }

    record EngineBase(double boreStrokeRatio,
                      double compression,
                      double baseRpm,
                      double maxRpm,
                      double limiterRpm,
                      double mechFriction,
                      double inertiaKgM2,
                      double viscousDragCoeff,
                      Fuel fuel,
                      Material material) {}

    private static double clampValue(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private static double rpmFuelScale(Fuel fuel) {
        if (fuel.name().contains("Diesel")) return 0.75; // slower combustion, lower redline
        return 1.0;
    }

    private static double idleFuelScale(Fuel fuel) {
        if (fuel.name().contains("Diesel")) return 0.9; // slight reduction vs spark idle target
        return 1.0;
    }

    private static double defaultLimiterRpm(double redlineRpm, Fuel fuel) {
        double overshoot = fuel.name().contains("Diesel") ? 150.0 : 250.0;
        return clampValue(redlineRpm + overshoot, 1500.0, 12_000.0);
    }

    static EngineConfig applyPresetOverrides(EngineConfig cfg) {
        // Map real-world / special presets onto the shared subsystem schema.
        // This does not change current simulation behavior yet; it just makes config explicit for later steps.
        return switch (cfg.kind()) {
            case BUGATTI_CHIRON_W16 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.HYPERCAR);
                // Quad-turbo layout (future: 4 distinct turbos; for now, expose that intent in the config).
                out = out.withTurboSystem(new TurboSystemConfig(
                        true,
                        InductionType.TURBO,
                        4,
                        1.70,
                        0.35,
                        0.25,
                        0.04,
                        TurboLayout.STAGED
                ));
                // High-capacity intercoolers (future: energy-consistent + pressure drop).
                out = out.withIntercooler(new IntercoolerConfig(
                        true,
                        0.90,
                        0.0,
                        45_000.0,
                        4200.0,
                        12.0
                ));
                // Large intake capacity/plenum.
                out = out.withIntake(new IntakeConfig(4.0, 0.0100));
                // High fuel capacity (HP pumps + injectors), gasoline direct-injection-like pressure.
                out = out.withFuelSystem(new FuelSystemConfig(350.0, 0.30, 0.30, 0.90));
                // Strong ignition margin under boost.
                out = out.withIgnition(new IgnitionConfig(1.25, 2.6, 0.28));
                // Low restriction exhaust.
                out = out.withExhaust(new ExhaustConfig(0.07, 0.06));
                // Aggressive cooling capacity.
                out = out.withCooling(new CoolingConfig(18.0, 13.0, 5200.0, 1.25, 362.0, 6.0, 2600.0, 379.0, 8.0));
                // Strong forged rotating assembly (placeholder; later split crank/rod/piston).
                out = out.withStrength(new StrengthConfig(24_000_000.0, 1.20, 1.10, 0.90, false));
                yield out;
            }
            case CUMMINS_67 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.HEAVY_DUTY);
                // Single turbo, moderate boost, strong cooling and durability.
                out = out.withTurboSystem(new TurboSystemConfig(
                        true,
                        InductionType.TURBO,
                        1,
                        Math.max(0.0, cfg.turboSystem().maxBoostBarGauge()),
                        Math.max(0.05, cfg.turboSystem().spoolTimeSeconds()),
                        Math.max(0.0, cfg.turboSystem().driveLossNmPerCylinder()),
                        cfg.turboSystem().wastegateTimeSeconds(),
                        TurboLayout.SINGLE
                ));
                out = out.withIntercooler(new IntercoolerConfig(true, 0.78, 0.0, 28_000.0, 2600.0, 14.0));
                // Diesel fueling capacity + high rail pressure (placeholder; becomes limiting later).
                out = out.withFuelSystem(new FuelSystemConfig(1600.0, 0.22, 0.22, 0.85));
                // Heavy-duty cooling.
                out = out.withCooling(new CoolingConfig(20.0, 16.0, 4800.0, 1.10, 370.0, 8.0, 2400.0, 388.0, 10.0));
                // Stronger structure.
                out = out.withStrength(new StrengthConfig(22_000_000.0, 1.10, 1.10, 0.95, false));
                yield out;
            }
            case VW_20T -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.SPORT);
                // Modern turbo DI I4: good intercooling, higher rail pressure than generic gasoline.
                out = out.withIntercooler(new IntercoolerConfig(true, 0.80, 0.0, 18_000.0, 1400.0, 10.0));
                out = out.withFuelSystem(new FuelSystemConfig(250.0, 0.08, 0.08, 0.90));
                yield out;
            }
            case HONDA_K20 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.SPORT);
                // High-rev NA: intake flow and ignition margin.
                out = out.withIntake(new IntakeConfig(0.90, 0.0022));
                out = out.withIgnition(new IgnitionConfig(1.05, 0.0, 0.28));
                yield out;
            }
            case TOYOTA_M20A_FKS -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.SPORT);
                // Street NA 2.0L: moderate intake flow and conservative ignition margin.
                out = out.withIntake(new IntakeConfig(0.88, 0.0020));
                out = out.withIgnition(new IgnitionConfig(1.03, 0.0, 0.28));
                yield out;
            }
            case FORD_COYOTE_V8 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.SPORT);
                out = out.withIntake(new IntakeConfig(2.10, 0.0060));
                out = out.withCooling(new CoolingConfig(
                        out.cooling().coolantCapacityKg(),
                        out.cooling().oilCapacityKg(),
                        out.cooling().radiatorUaWPerK() * 1.05,
                        out.cooling().fanAirflowScale(),
                        out.cooling().thermostatSetpointK(),
                        out.cooling().thermostatHysteresisK(),
                        out.cooling().oilCoolerUaWPerK(),
                        out.cooling().oilThermostatSetpointK(),
                        out.cooling().oilThermostatHysteresisK()
                ));
                yield out;
            }
            case GM_LT1_V8 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.SPORT);
                out = out.withIntake(new IntakeConfig(2.30, 0.0065));
                out = out.withCooling(new CoolingConfig(
                        out.cooling().coolantCapacityKg(),
                        out.cooling().oilCapacityKg(),
                        out.cooling().radiatorUaWPerK() * 1.05,
                        out.cooling().fanAirflowScale(),
                        out.cooling().thermostatSetpointK(),
                        out.cooling().thermostatHysteresisK(),
                        out.cooling().oilCoolerUaWPerK(),
                        out.cooling().oilThermostatSetpointK(),
                        out.cooling().oilThermostatHysteresisK()
                ));
                yield out;
            }
            case LAMBORGHINI_HURACAN_V10 -> {
                EngineConfig out = cfg.withQualityTier(EngineQualityTier.HYPERCAR);
                out = out.withIntake(new IntakeConfig(2.70, 0.0080));
                out = out.withExhaust(new ExhaustConfig(0.09, 0.08));
                out = out.withIgnition(new IgnitionConfig(1.18, 0.0, 0.26));
                out = out.withCooling(new CoolingConfig(
                        out.cooling().coolantCapacityKg(),
                        out.cooling().oilCapacityKg(),
                        out.cooling().radiatorUaWPerK() * 1.10,
                        out.cooling().fanAirflowScale(),
                        out.cooling().thermostatSetpointK(),
                        out.cooling().thermostatHysteresisK(),
                        out.cooling().oilCoolerUaWPerK() * 1.10,
                        out.cooling().oilThermostatSetpointK(),
                        out.cooling().oilThermostatHysteresisK()
                ));
                yield out;
            }
            default -> cfg;
        };
    }

    private EngineDefaults() {}
}
