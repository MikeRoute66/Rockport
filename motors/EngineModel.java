import java.util.concurrent.ThreadLocalRandom;
import java.util.function.DoubleSupplier;

class EngineState {
    double angleRad;
    double position;
    double velocity;
    double temperature;
    double pressure;
    double volume;
    double torque;
    double cycleTime;
    double force;
    double rodLoad;
}

class EngineModel {
        private final EngineParameters params;
        private final EngineConfig config;
        private final EngineState s = new EngineState();
        private final double rodLengthM;
        private final double areaM2;
        private final double sweptVolumeM3;
        private final double clearanceVolumeM3;
        private double omegaRadPerSec;
        private double driverThrottle;
        private double rpm;
        private double rpmLag;
        private double engineTempK;
        private final double heatCapacityJ;
        private final double coolingTau;
        private double filteredTorque;
        private double filteredHp;
        private final double baseInertiaKgM2;
        private final double flywheelInertiaKgM2;
        private final double inertiaKgM2;
        private double idleIntegral;
        private double zeroRpmSeconds;
		        private boolean cranking;
		        private boolean revLimiting;
                private boolean softLimiting;
        private double revLimiterTimer;
		        private double externalLoadTorqueNm;
        private double throttleCommand;
        private double driverThrottleCommand;
        private double shaftTorqueAvailableCommand;
        private double lastMapPa = EngineConstants.AMBIENT_PRESSURE;
        private double lastBoostBarGauge;
        private double lastLambdaTarget = 1.0;
        private double lastEcuThrottle = 0.0;
        private double lastDriverTorqueRequestNm = 0.0;
        private boolean overboostProtect;
        private boolean overtempProtect;
        private boolean knockProtect;
        private String lastEcuStatus = "NONE";
        private double lastSafetyFactor = 1.0;
        private double lastSoftFactor = 1.0;
        private boolean lastFuelCut;
        private double cycleAngleRad;
        private double trappedAirMassKg;
        private double coolingAirflowScale = 1.0;
        private double ambientTempKOverride;
        private double ambientPressurePaOverride = EngineConstants.AMBIENT_PRESSURE;
        private double fuelQuality01 = 1.0;
        private final ExhaustPathModel exhaust = new ExhaustPathModel();
        private final ThermalsModel thermals;
        private final AirPathModel airPath = new AirPathModel();
        private final CombustionModel combustion;
        private final DurabilityModel durability;
			    private final EnginePresetCalibration presetCalibration;
			    private final EngineTargets targets;
			    private final EngineTuning tuning;
	        private final double[] wotScaleBins;
	        private final double wotMinRpm;
	        private final double wotMaxRpm;
        private double cyclePeakPressurePa;
        private double cyclePeakInertiaForceN;
        private double cyclePeakEngineTorqueNm;

	            EngineModel(EngineParameters params) {
            this(params, () -> ThreadLocalRandom.current().nextDouble());
        }

        EngineModel(EngineParameters params, DoubleSupplier random) {
            this.params = params;
            this.config = EngineDefaults.applyPresetOverrides(EngineConfig.fromParameters(params));
            this.areaM2 = Math.PI * Math.pow(params.boreM() / 2.0, 2);
            this.sweptVolumeM3 = areaM2 * params.strokeM();
            this.clearanceVolumeM3 = sweptVolumeM3 / (params.compressionRatio() - 1.0);
            this.rodLengthM = params.strokeM() * 2.0;
            this.rpm = params.rpm();
            this.omegaRadPerSec = rpmToRadPerSec(params.rpm());
            this.driverThrottle = clampLocal(params.load(), 0.0, 1.0);
            this.engineTempK = params.ambientTempK();
            this.ambientTempKOverride = params.ambientTempK();
            this.ambientPressurePaOverride = EngineConstants.AMBIENT_PRESSURE;
            this.lastMapPa = ambientPressurePaOverride;
            this.thermals = new ThermalsModel(params.ambientTempK());
            this.heatCapacityJ = 35.0 * 500.0; // ~35 kg * 500 J/kgK
            this.coolingTau = 8.0; // seconds
            this.baseInertiaKgM2 = Math.max(1e-5, params.momentOfInertiaKgM2());
            this.flywheelInertiaKgM2 = estimateFlywheelInertiaKgM2(params);
            this.inertiaKgM2 = this.baseInertiaKgM2 + this.flywheelInertiaKgM2;
            this.exhaust.configure(config, params);
		            this.presetCalibration = EngineCalibrations.forKind(params.kind());
	            this.targets = presetCalibration != null ? presetCalibration.targets() : null;
	            this.tuning = presetCalibration != null ? presetCalibration.tuning() : null;
	            if (this.targets != null) {
                int bins = 14;
                this.wotMinRpm = Math.max(700.0, params.idleRpmTarget() + 200.0);
                this.wotMaxRpm = Math.max(this.wotMinRpm + 500.0, params.redlineRpm());
                this.wotScaleBins = new double[bins];
                for (int i = 0; i < bins; i++) wotScaleBins[i] = 1.0;
            } else {
                this.wotMinRpm = 0.0;
                this.wotMaxRpm = 0.0;
                this.wotScaleBins = null;
            }
	            // Lower the burst threshold to make failure more attainable under extreme loads.
	            double baseFailurePressurePa = 16_000_000.0;
	            double boostScale = 1.0 + 0.5 * Math.max(0.0, params.induction().maxBoostBar());
	            double aspScale = switch (params.aspiration()) {
	                case NATURALLY_ASPIRATED -> 1.0;
	                case LOW_BOOST -> 1.15;
	                case HIGH_BOOST -> 1.30;
	            };
			            double failureMult = tuning != null ? tuning.failurePressureMultiplier() : 1.0;
			            double failurePressurePa = baseFailurePressurePa * boostScale * aspScale * failureMult;
                    StrengthConfig strength = config != null ? config.strength() : null;
                    double rodLimitN = failurePressurePa * areaM2 * (strength != null ? strength.rodForceMultiplier() : 1.0);
                    double pistonLimitN = failurePressurePa * areaM2 * (strength != null ? strength.pistonThermalMultiplier() : 1.0);
                    double crankLimitNm = failurePressurePa * areaM2 * (params.strokeM() / 2.0) * (0.90 * (strength != null ? strength.rodForceMultiplier() : 1.0));
                    double materialMaxSafeK = params.material() != null ? params.material().maxSafeTempK() : 590.0;
                    double thermalMult = strength != null ? strength.pistonThermalMultiplier() : 1.0;
                    double pistonThermalFailK = clampLocal(820.0 + 0.42 * materialMaxSafeK * thermalMult, 900.0, 1800.0);
                    double oilThermalFailK = clampLocal(385.0 + 0.08 * materialMaxSafeK * thermalMult, 420.0, 620.0);
                    double coolantThermalFailK = clampLocal(372.0 + 0.06 * materialMaxSafeK * thermalMult, 400.0, 590.0);
			            this.durability = new DurabilityModel(
                                rodLimitN,
                                pistonLimitN,
                                crankLimitNm,
                                strength != null && strength.useFatigue(),
                                pistonThermalFailK,
                                oilThermalFailK,
                                coolantThermalFailK
                        );
		            this.combustion = new CombustionModel(params, config, tuning, thermals, exhaust, random);
                    s.temperature = params.ambientTempK();
                    s.pressure = ambientPressurePaOverride;
	            }

        EngineState state() {
            return s;
        }

	        void setThrottle(double throttle) {
	            this.driverThrottle = clampLocal(throttle, 0.0, 1.0);
	        }

	        void setExternalLoadTorqueNm(double torqueNm) {
                if (!Double.isFinite(torqueNm)) torqueNm = 0.0;
	            // External load can be signed (e.g., vehicle drivetrain can back-drive the engine during engine braking).
	            this.externalLoadTorqueNm = clampLocal(torqueNm, -250_000.0, 250_000.0);
	        }

        double getExternalLoadTorqueNm() {
            return externalLoadTorqueNm;
        }

        void setCoolingAirflowScale(double airflowScale) {
            this.coolingAirflowScale = clampLocal(airflowScale, 0.0, 2.5);
        }

        double getCoolingAirflowScale() {
            return coolingAirflowScale;
        }

        void setAmbientTempK(double ambientTempK) {
            // Reasonable range for sim stability: -40C..+60C.
            ambientTempKOverride = clampLocal(ambientTempK, 233.0, 333.0);
        }

        double getAmbientTempK() {
            return ambientTempKOverride;
        }

        void setAmbientPressurePa(double ambientPressurePa) {
            // Reasonable range for sim stability: ~70..110 kPa.
            ambientPressurePaOverride = clampLocal(ambientPressurePa, 70_000.0, 110_000.0);
        }

        double getAmbientPressurePa() {
            return ambientPressurePaOverride;
        }

        void setFuelQuality01(double fuelQuality01) {
            this.fuelQuality01 = clampLocal(fuelQuality01, 0.70, 1.20);
        }

        double getFuelQuality01() {
            return fuelQuality01;
        }

        double getRpm() {
            return rpm;
        }

        void forceRpm(double rpmTarget) {
            double r = Double.isFinite(rpmTarget) ? Math.max(0.0, rpmTarget) : 0.0;
            rpm = r;
            omegaRadPerSec = rpmToRadPerSec(r);
            rpmLag = r;
        }

        double getThrottleCommand() {
            return throttleCommand;
        }

        double getDriverThrottleCommand() {
            return driverThrottleCommand;
        }

        double getEcuThrottle() {
            return lastEcuThrottle;
        }

        double getDriverTorqueRequestNm() {
            return lastDriverTorqueRequestNm;
        }

        double getMapPa() {
            return lastMapPa;
        }

        double getBoostBarGauge() {
            return lastBoostBarGauge;
        }

        double getLambdaTarget() {
            return lastLambdaTarget;
        }

        double getActualLambda() {
            return combustion.lastActualLambda();
        }

        boolean isFuelCut() {
            return lastFuelCut;
        }

	        boolean isRevLimiting() {
	            return revLimiting;
	        }

            double getCycleAngleRad() {
                return cycleAngleRad;
            }

            int getCylinderCount() {
                return Math.max(1, params.cylinderCount());
            }

            double getCylinderPhaseRad(int cylinderIndex) {
                int count = getCylinderCount();
                int index = Math.max(0, Math.min(count - 1, cylinderIndex));
                return 4.0 * Math.PI * index / count;
            }

            double getCylinderPistonPosition01(int cylinderIndex) {
                double crankR = params.strokeM() / 2.0;
                double theta = (cycleAngleRad + getCylinderPhaseRad(cylinderIndex)) % (2.0 * Math.PI);
                if (theta < 0.0) theta += 2.0 * Math.PI;
                return clampLocal(sliderPosition(theta, crankR) / Math.max(1e-9, params.strokeM()), 0.0, 1.0);
            }

            boolean isCylinderFiring(int cylinderIndex) {
                double phase = (cycleAngleRad + getCylinderPhaseRad(cylinderIndex)) % (4.0 * Math.PI);
                if (phase < 0.0) phase += 4.0 * Math.PI;
                return phase >= 2.0 * Math.PI && phase < 2.22 * Math.PI && !lastFuelCut;
            }

            boolean isSoftLimiting() {
                return softLimiting;
            }

            boolean isOverboostProtect() {
                return overboostProtect;
            }

            boolean isOvertempProtect() {
                return overtempProtect;
            }

            boolean isKnockProtect() {
                return knockProtect;
            }

            String getEcuStatus() {
                return lastEcuStatus;
            }

            double getSafetyFactor() {
                return lastSafetyFactor;
            }

            double getSoftFactor() {
                return lastSoftFactor;
            }

        double getTrappedAirMassKg() {
            return trappedAirMassKg;
        }

        double getCoolantTempK() {
            return thermals.coolantTempK();
        }

        double getOilTempK() {
            return thermals.oilTempK();
        }

        double getManifoldAirTempK() {
            return thermals.manifoldAirTempK();
        }

        double getIntercoolerSinkTempK() {
            return thermals.intercoolerSinkTempK();
        }

        double getTurboSpool() {
            return airPath.turboSpeedState();
        }

        double getExhaustPowerW() {
            return exhaust.exhaustPowerWState();
        }

        double getExhaustPowerBankAW() {
            return exhaust.exhaustPowerBankAState();
        }

        double getExhaustPowerBankBW() {
            return exhaust.exhaustPowerBankBState();
        }

        double getEgtK() {
            return exhaust.egtKState();
        }

        double getExhaustBackpressurePa() {
            return exhaust.exhaustBackpressurePaState();
        }

        double getTurbineDrivePr() {
            return exhaust.turbineDrivePrState();
        }

        double getTurbineExtractedPowerW() {
            return exhaust.turbineExtractedPowerWState();
        }

        double getExhaustPulseFactor() {
            return exhaust.pulseFactorState();
        }

        double getFuelRailPressureBar() {
            return combustion.railPressureBar();
        }

        double getInjectorDuty() {
            return combustion.injectorDuty();
        }

        String getFuelLimitReason() {
            return combustion.lastFuelLimitReason();
        }

        double getLambdaTrim() {
            return combustion.lambdaTrim();
        }

        double getSparkAdvanceDeg() {
            return combustion.sparkAdvanceDeg();
        }

        double getKnockRetardDeg() {
            return combustion.knockRetardDeg();
        }

        double getMbtAdvanceDeg() {
            return combustion.mbtAdvanceDeg();
        }

        double getSparkEnergy01() {
            return combustion.sparkEnergy01();
        }

        double getBlowoutRisk01() {
            return combustion.blowoutRisk01();
        }

        double getMisfireProb01() {
            return combustion.misfireProb01();
        }

        boolean lastMisfire() {
            return combustion.lastMisfire();
        }

        double getKnockLearnRetardDeg() {
            return combustion.knockLearnRetardDeg();
        }

        int getTurboCount() {
            return airPath.turboCount();
        }

        double getTurboSpool(int idx) {
            return airPath.turboSpeedState(idx);
        }

        double getTurboWastegateDuty(int idx) {
            return airPath.turboWastegateDuty(idx);
        }

        double getTurboPr(int idx) {
            return airPath.turboLastPr(idx);
        }

        double getTurboEfficiency(int idx) {
            return airPath.turboLastEff(idx);
        }

	        double getWotChargeScale() {
	            if (targets == null) return 1.0;
	            return wotChargeScaleAt(rpm);
	        }

	        double getWotChargeScaleAtRpm(double rpm) {
	            if (targets == null) return 1.0;
	            return wotChargeScaleAt(rpm);
	        }

        double getShaftTorqueAvailableNm() {
            return shaftTorqueAvailableCommand;
        }

        EngineParameters getParams() {
            return params;
        }

        double getFailureForce() {
            return durability.failureForceN();
        }

        double getRodStress01() {
            return durability.rodStress01();
        }

        double getPistonStress01() {
            return durability.pistonStress01();
        }

        double getCrankStress01() {
            return durability.crankStress01();
        }

        double getDamage01() {
            return durability.damage01();
        }

        String getBlownPart() {
            return durability.blownPart();
        }

        boolean isFatigueMode() {
            return durability.useFatigue();
        }

        double getPistonCrownTempK() {
            return thermals.pistonCrownTempK();
        }

        double getLastForceExceeded() {
            return durability.lastForceExceeded();
        }

        double getRodLoad() {
            return s.rodLoad;
        }

	        double getEffectiveRevLimit() {
	            return params.limiterRpm();
	        }

        boolean isBlown() {
            return durability.isBlown();
        }

        void restoreCareerFailure() {
            durability.restoreCareerFailure();
        }

	        void step(double dtSeconds) {
            if (durability.isBlown()) {
                s.torque = 0;
                s.pressure = 0;
                s.temperature = engineTempK;
                s.volume = clearanceVolumeM3;
                s.force = 0;
                throttleCommand = 0.0;
                driverThrottleCommand = 0.0;
                lastFuelCut = true;
                return;
            }

            // Guardrail: if RPM collapses to ~0 due to numerical instability (or an extreme load edge case),
            // re-seed the engine state so the starter/idle control can recover.
            // Note: this is not intended to "un-stall" an engine that is legitimately being held at 0 RPM by load.
            if (rpm <= 1.0) {
                zeroRpmSeconds += dtSeconds;
                if (zeroRpmSeconds >= 0.50) {
                    resetAfterZeroRpmCrash();
                    zeroRpmSeconds = 0.0;
                }
            } else {
                zeroRpmSeconds = 0.0;
            }

            // Starter model: if the engine stalls, apply starter torque until it can sustain idle.
            // This keeps negative torque realism (engine braking/pumping) while allowing restart.
            final double stallRpm = 250.0;
            final double starterCutoffRpm = 650.0;
            // Starter torque must overcome compression/pumping losses; scale with displacement and compression ratio
            // so large diesels can crank realistically.
            final double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
            final double cr = Math.max(6.0, params.compressionRatio());
            final double crMult = clampLocal(1.0 + 0.030 * Math.max(0.0, cr - 10.0), 1.0, 1.6);
            final double starterTorqueNm = (110.0 + 40.0 * Math.max(0.2, dispL)) * crMult;

            double remaining = dtSeconds;
            double timeAccum = 0.0;
	            double torqueIntegral = 0.0;
	            double shaftTorqueIntegral = 0.0;
	            double hpIntegral = 0.0;
            double forceIntegral = 0.0;
            double throttleIntegral = 0.0;
            double driverThrottleIntegral = 0.0;
            double crankR = params.strokeM() / 2.0;

		            while (remaining > 1e-9 && !durability.isBlown()) {
		                double subDt = Math.min(remaining, 1.0 / 4000.0); // keep crank steps small at high rpm
                    double ambientTempK = ambientTempKOverride;
                    double ambientPressurePa = ambientPressurePaOverride;
                    double limiterSenseTau = 0.18;
                    double limiterSenseA = 1.0 - Math.exp(-subDt / Math.max(1e-9, limiterSenseTau));
                    rpmLag += (rpm - rpmLag) * limiterSenseA;
                    double limiterSenseRpm = Math.max(rpmLag, rpm);

		                double revLimitRpm = params.revLimiterEnabled() ? getEffectiveRevLimit() : Double.POSITIVE_INFINITY;
                if (!params.revLimiterEnabled()) {
                    revLimiting = false;
                } else {
                    // Time-based fuel cut limiter:
                    // - The configured limiter RPM is treated as the "soft" limit (what we display / target).
                    // - A small hard-cut margin above the soft limit avoids cutting fuel exactly at the published
                    //   shift/redline point, and reduces "stuck at zero" behavior when a control loop hovers at the edge.
                    // - Resume once RPM falls slightly below the soft limit (small delta), avoiding large hysteresis.
                    double softLimitRpm = revLimitRpm;
                    double hardLimitRpm = revLimitRpm + 15.0;
                    double resumeDeltaRpm = 80.0;
                    double holdSeconds = 0.075;
                    double emergencyHardLimitRpm = revLimitRpm + 260.0;
                    if (limiterSenseRpm >= hardLimitRpm || rpm >= emergencyHardLimitRpm) {
                        revLimiterTimer = holdSeconds;
                        revLimiting = true;
                    } else {
                        revLimiterTimer = Math.max(0.0, revLimiterTimer - subDt);
                        if (revLimiterTimer <= 0.0 && limiterSenseRpm <= softLimitRpm - resumeDeltaRpm) {
                            revLimiting = false;
                        } else if (revLimiterTimer > 0.0) {
                            revLimiting = true;
                        }
                    }
                }

	                double limiter = 1.0;
		                if (revLimiting) {
		                    limiter = 0.0; // latched fuel cut
		                }

                    // Soft limiter: start closing throttle as we approach the limit to avoid bouncing on fuel cut.
                    softLimiting = false;
                    double softFactor = 1.0;
	                if (params.revLimiterEnabled() && !revLimiting && Double.isFinite(revLimitRpm) && driverThrottle > 0.12) {
	                        double softBandRpm = 180.0;
                        if (limiterSenseRpm >= revLimitRpm - softBandRpm) {
                            softFactor = clampLocal((revLimitRpm - limiterSenseRpm) / Math.max(1e-9, softBandRpm), 0.0, 1.0);
                            softLimiting = softFactor < 0.999;
                        }
                    }
                    lastSoftFactor = softFactor;

                // Determine cranking state and starter torque.
                if (rpm < stallRpm) {
                    cranking = true;
                } else if (rpm > starterCutoffRpm) {
                    cranking = false;
                }
                double starterBlend = clampLocal(1.0 - rpm / Math.max(1e-9, starterCutoffRpm), 0.0, 1.0);
                double starterTorque = cranking ? starterTorqueNm * starterBlend : 0.0;
                boolean closedThrottle = driverThrottle < 0.02;

                double idleThrottle = 0.0;
                double idleDisableThreshold = 0.08;
                if (driverThrottle < idleDisableThreshold) {
                    double target = Math.max(500.0, params.idleRpmTarget());
                    double err = target - rpm;
                    // Do not let idle control "hold open" the throttle far above idle.
                    double idleHoldMarginRpm = closedThrottle ? 80.0 : 400.0;
                    if (!cranking && rpm > target + idleHoldMarginRpm) {
                        idleIntegral *= Math.exp(-subDt / 0.1);
                        idleThrottle = 0.0;
                    } else {
                        idleIntegral = clampLocal(idleIntegral + err * subDt, -10_000.0, 10_000.0);
                        // Anti-stall: more aggressive control when RPM is low (dashpot/IAC behavior).
                        double lowRpm = rpm < target * 0.6 ? 1.0 : 0.0;
                        double kp = 0.00006 + 0.00010 * lowRpm;
                        double ki = 0.0000004 + 0.0000009 * lowRpm;
                        double base = 0.03 + 0.04 * lowRpm;
                        double cmd = base + kp * err + ki * idleIntegral;
                        double cap = 0.18 + 0.22 * lowRpm;
                        idleThrottle = clampLocal(cmd, 0.0, cap);
                    }
                } else {
                    idleIntegral *= Math.exp(-subDt / 0.25);
                }

                // Driver torque request is based on pedal (not throttle plate).
                lastDriverTorqueRequestNm = driverTorqueRequestNm(rpm, driverThrottle);

                // Safety strategies:
                // - overboost: reduce torque/boost request if we exceed the configured max boost
                // - overtemp: reduce torque request if IAT/coolant/oil are too hot
                // - knock escalation: if knock retard is high, reduce torque/boost request
                overboostProtect = false;
                overtempProtect = false;
                knockProtect = false;
                double safetyFactor = 1.0;

                if (params.induction().type() != InductionType.NA) {
                    double maxBoost = Math.max(0.0, params.induction().maxBoostBar());
                    double over = lastBoostBarGauge - maxBoost;
                    if (over > 0.08) {
                        overboostProtect = true;
                        double f = clampLocal(1.0 - (over - 0.08) / 0.35, 0.30, 1.0);
                        safetyFactor = Math.min(safetyFactor, f);
                    }
                }

                double iat = thermals.manifoldAirTempK();
                double coolant = thermals.coolantTempK();
                double oil = thermals.oilTempK();
                if (iat > ambientTempK + 110.0 || coolant > ambientTempK + 105.0 || oil > ambientTempK + 115.0) {
                    overtempProtect = true;
                    double iatHot = clampLocal((iat - (ambientTempK + 110.0)) / 60.0, 0.0, 1.0);
                    double coolantHot = clampLocal((coolant - (ambientTempK + 105.0)) / 55.0, 0.0, 1.0);
                    double oilHot = clampLocal((oil - (ambientTempK + 115.0)) / 70.0, 0.0, 1.0);
                    double hot = Math.max(iatHot, Math.max(coolantHot, oilHot));
                    safetyFactor = Math.min(safetyFactor, 1.0 - 0.55 * hot);
                }

                double knockRetard = combustion.knockRetardDeg();
                if (knockRetard > 4.0) {
                    knockProtect = true;
                    double k = clampLocal((knockRetard - 4.0) / 10.0, 0.0, 1.0);
                    safetyFactor = Math.min(safetyFactor, 1.0 - 0.40 * k);
                }
                lastSafetyFactor = safetyFactor;

                // Simple ETC mapping: at low pedal, soften response; at high pedal, open quickly.
                double ecuThrottle = driverThrottle < 0.02
                        ? 0.0
                        : clampLocal(Math.pow(driverThrottle, 0.65), 0.0, 1.0);
                ecuThrottle *= softFactor;
                ecuThrottle *= safetyFactor;
                lastEcuThrottle = ecuThrottle;

                // Effective throttle is throttle plate (ETC) plus idle/anti-stall.
	                double effectiveThrottle = Math.max(idleThrottle, ecuThrottle);
                    if (revLimiting) {
                        effectiveThrottle = 0.0;
                    }
                if (cranking) {
                    effectiveThrottle = Math.max(effectiveThrottle, 0.06);
                }
                // Closed-throttle fueling guard: when pedal is released, only permit
                // enough fueling authority to sustain idle.
                if (!cranking && closedThrottle && rpm > params.idleRpmTarget() + 80.0) {
                    effectiveThrottle = Math.min(effectiveThrottle, 0.015);
                }
                throttleIntegral += effectiveThrottle * subDt;
                driverThrottleIntegral += driverThrottle * subDt;

                // Decel fuel cut (overrun): at closed throttle and well above idle, cut fuel to improve engine braking.
                boolean decelFuelCut = !cranking
                        && closedThrottle
                        && rpm > params.idleRpmTarget() + 120.0;

	                // Advance crank based on current omega.
                    double prevCycleAngle = cycleAngleRad;
	                cycleAngleRad = (cycleAngleRad + omegaRadPerSec * subDt) % (4.0 * Math.PI);
                    boolean wrappedCycle = cycleAngleRad < prevCycleAngle;
                    if (wrappedCycle) {
                        double peakDeltaP = Math.max(0.0, cyclePeakPressurePa - ambientPressurePa);
                        double peakGasForceN = peakDeltaP * areaM2;
                        double pistonStressN = peakGasForceN + 0.65 * cyclePeakInertiaForceN;
                        double cycleSeconds = (4.0 * Math.PI) / Math.max(1e-6, omegaRadPerSec);
                        durability.checkCycleLoads(pistonStressN, cyclePeakEngineTorqueNm, cycleSeconds);
                        cyclePeakPressurePa = 0.0;
                        cyclePeakInertiaForceN = 0.0;
                        cyclePeakEngineTorqueNm = 0.0;
                    }
	                s.angleRad = cycleAngleRad % (2.0 * Math.PI);
	                s.cycleTime += subDt;

                double theta = s.angleRad;
                double sinT = Math.sin(theta);
                double cosT = Math.cos(theta);
                double term = Math.sqrt(Math.max(rodLengthM * rodLengthM - (crankR * sinT) * (crankR * sinT), 1e-9));
                double position = crankR * (1 - cosT) + (rodLengthM - term);
                double volume = clearanceVolumeM3 + areaM2 * position;

            double dTheta = 1e-4;
            double posPrev = sliderPosition(theta - dTheta, crankR);
            double posNext = sliderPosition(theta + dTheta, crankR);
            double dxDtheta = (posNext - posPrev) / (2.0 * dTheta);
            double dVdTheta = areaM2 * dxDtheta;

                double velocity = dxDtheta * omegaRadPerSec;
            double posNext2 = sliderPosition(theta + 2 * dTheta, crankR);
            double velocityNext = ((posNext2 - posNext) / dTheta) * omegaRadPerSec;
            double accel = (velocityNext - velocity) / (dTheta / Math.max(1e-9, omegaRadPerSec));

                // Torque-based air-path control (first pass): request boost based on requested torque vs available torque.
                // This is a feed-forward controller; closed-loop boost control is a later TODO.
                double torqueReq = lastDriverTorqueRequestNm * softFactor;
                torqueReq *= safetyFactor;
                double torqueMax = targets != null ? targets.targetTorqueNm(rpm, params.idleRpmTarget(), params.redlineRpm()) : Math.max(1.0, torqueReq);
                double torqueRequest01 = clampLocal(torqueReq / Math.max(1e-9, torqueMax), 0.0, 1.0);
                airPath.setTorqueBoostRequest(torqueRequest01);
	                AirPathResult air = airPath.step(config, params, rpm, effectiveThrottle, trappedAirMassKg, thermals, exhaust, ambientTempK, ambientPressurePa, subDt);
                double manifoldAbsPressurePa = air.manifoldAbsPressurePa();
                double boostBarGaugeRaw = air.boostBarGaugeRaw();
                double chargeTempK = air.chargeTempK();
                    // Provide the exhaust model with the current turbo control state for backpressure estimation.
                    exhaust.setAmbient(ambientTempK, ambientPressurePa);
                    exhaust.setOperatingPoint(rpm);
                    if (params.induction().type() == InductionType.TURBO) {
                        exhaust.setTurboControl(airPath.turboSpeedState(), airPath.wastegateDuty());
                    } else {
                        exhaust.setTurboControl(0.0, 1.0);
                    }
	                lastMapPa = manifoldAbsPressurePa;
	                lastBoostBarGauge = boostBarGaugeRaw;

                boolean intakeStroke = cycleAngleRad < Math.PI;
                boolean compressionStroke = cycleAngleRad >= Math.PI && cycleAngleRad < 2.0 * Math.PI;
                boolean powerStroke = cycleAngleRad >= 2.0 * Math.PI && cycleAngleRad < 3.0 * Math.PI;
                boolean exhaustStroke = !intakeStroke && !compressionStroke && !powerStroke;

                // Intake valve timing proxy: late intake valve closing delays the start of compression (dynamic CR).
                // We approximate this by defining an "effective" trapped volume at which compression begins.
                double ivcFrac = intakeValveCompressionFraction(rpm, effectiveThrottle, boostBarGaugeRaw);
                double vMax = clearanceVolumeM3 + sweptVolumeM3;
                double vMaxEff = clearanceVolumeM3 + sweptVolumeM3 * ivcFrac;

                double compressionPressure = manifoldAbsPressurePa * Math.pow(vMaxEff / volume, EngineConstants.GAMMA);
                double compressionTdcPressure = manifoldAbsPressurePa * Math.pow(vMaxEff / clearanceVolumeM3, EngineConstants.GAMMA);
                double expansionPressure = compressionTdcPressure * Math.pow(clearanceVolumeM3 / volume, EngineConstants.GAMMA);

                double ve = volumetricEfficiency(rpm, effectiveThrottle);
		
	                // Ideal gas density using charge temperature.
	                double airDensity = manifoldAbsPressurePa / (EngineConstants.AIR_GAS_CONSTANT * Math.max(1.0, chargeTempK));
		                double chargeScale = 1.0;
			                if (targets != null && effectiveThrottle >= 0.98 && !revLimiting && !decelFuelCut && !cranking) {
			                    chargeScale = wotChargeScaleAt(rpm);
			                }
			                // Constrain learned scaling so it cannot imply non-physical volumetric efficiency.
			                // This keeps the calibration loop from overpowering future physical subsystem limits.
			                chargeScale = Math.min(chargeScale, maxChargeScaleForVe(ve));
			                double airMass = airDensity * sweptVolumeM3 * ve * chargeScale;
			                // Intake flow limiting: if the intake system cannot physically flow the implied mass,
			                // reduce effective filling (a proxy for pressure-drop limits of the intake tract).
			                IntakeConfig intakeCfg = config != null ? config.intake() : null;
			                if (intakeCfg != null && intakeCfg.throttleFlowKgsAtFullOpen() > 1e-9) {
			                    double demandKgPerSec = airMass * params.cylinderCount() * rpm / 120.0;
			                    demandKgPerSec = Math.max(0.0, demandKgPerSec);
			                    double maxFlow = intakeCfg.throttleFlowKgsAtFullOpen() * (0.10 + 0.90 * clampLocal(effectiveThrottle, 0.0, 1.0));
			                    if (demandKgPerSec > maxFlow) {
			                        double scale = maxFlow / Math.max(1e-9, demandKgPerSec);
			                        airMass *= scale;
			                    }
			                }
			                if (intakeStroke) {
			                    trappedAirMassKg = airMass;
			                }

	                CombustionResult combustionResult = combustion.step(
	                        rpm,
	                        effectiveThrottle,
	                        powerStroke,
	                        theta,
	                        subDt,
	                        boostBarGaugeRaw,
	                        chargeTempK,
	                        ambientTempK,
	                        decelFuelCut,
	                        limiter,
	                        cranking,
	                        trappedAirMassKg,
	                        airMass,
	                        thermals.coolantTempK(),
	                        fuelQuality01
	                );
                lastLambdaTarget = combustionResult.lambdaTarget();
                lastFuelCut = combustionResult.fuelCut();
                double releasedEnergy = combustionResult.releasedEnergyJ();
                double exhaustBackpressurePa = exhaust.exhaustBackpressurePaState();
                lastEcuStatus = buildEcuStatus(
                        revLimiting,
                        softLimiting,
                        decelFuelCut,
                        overboostProtect,
                        overtempProtect,
                        knockProtect,
                        combustionResult.fuelCut(),
                        combustion.lastFuelLimitReason()
                );

                double combustionEnergyJ = combustion.combustionEnergyJ();
                boolean gunpowderFuel = params.fuel() != null
                        && params.fuel().name() != null
                        && params.fuel().name().toLowerCase().contains("gunpowder");
                double combustionPressure = combustionEnergyJ > 0 ? (combustionEnergyJ / volume) : 0.0;
                if (gunpowderFuel && powerStroke && combustionPressure > 0.0) {
                    // Gunpowder behaves as an extremely fast-deflagrating propellant.
                    // Model it as sharper pressure rise and cycle-to-cycle pulse loading.
                    double rpm01 = clampLocal(rpm / Math.max(1000.0, params.redlineRpm()), 0.0, 1.5);
                    double pulse = 0.5 + 0.5 * Math.sin(theta * 5.0 + rpm01 * 3.5);
                    double spikeFactor = 1.15 + 0.35 * clampLocal(effectiveThrottle, 0.0, 1.0) + 0.30 * rpm01 + 0.25 * pulse;
                    combustionPressure *= spikeFactor;
                }
                double pressure;
                if (powerStroke) {
                    pressure = expansionPressure + combustionPressure;
                } else if (compressionStroke) {
                    // If the intake valve is still "effectively open", hold near manifold pressure.
                    pressure = volume > vMaxEff ? manifoldAbsPressurePa : compressionPressure;
                } else if (intakeStroke) {
                    pressure = manifoldAbsPressurePa;
                } else { // exhaust
                    pressure = ambientPressurePa + exhaustBackpressurePa;
                }
                cyclePeakPressurePa = Math.max(cyclePeakPressurePa, pressure);

                double wallTemp = ambientTempK + 15.0;
                double heatLoss = (s.temperature - wallTemp) * params.material().thermalConductivity() * subDt * 15.0;
                double maxTempRise = Math.max(0.0, params.fuel().adiabaticFlameTempK() - ambientTempK);
                double tempRise = Math.min(maxTempRise, releasedEnergy / (combustionResult.airMassKg() * 1005.0 + 1e-6));
                double temperature = ambientTempK + tempRise - heatLoss * 0.001;

	                double pistonVolume = sweptVolumeM3 + clearanceVolumeM3;
                    StrengthConfig strength = config != null ? config.strength() : null;
                    double recipMassMult = strength != null ? strength.reciprocatingMassMultiplier() : 1.0;
	                double pistonMass = pistonVolume * params.material().densityKgPerM3() * 0.25 * recipMassMult;
	                double inertiaForce = pistonMass * accel;
                    cyclePeakInertiaForceN = Math.max(cyclePeakInertiaForceN, Math.abs(inertiaForce));

                // Work-consistent torque model:
                //   dW = (p_cyl - p_amb) dV and dW = τ dθ  => τ_gas = (p_cyl - p_amb) * dV/dθ
                // Include piston inertia and a simple pressure-proportional ring friction force.
                double deltaP = pressure - ambientPressurePa;
                double gasForce = deltaP * areaM2;
                double frictionCoeff = params.mechFrictionCoeff() + params.material().frictionFactor();
                double frictionMag = frictionCoeff * Math.abs(gasForce);
                double frictionForce = -frictionMag * Math.signum(velocity);
                double rodForce = gasForce + frictionForce - inertiaForce;
                double rodLoad = Math.abs(rodForce);

                double targetTorque = rodForce * dxDtheta;
                double torqueTau = 0.08;
                filteredTorque += (targetTorque - filteredTorque) * subDt / torqueTau;
                double parasiticNm = params.induction().driveLossNmPerCylinder() * effectiveThrottle;
                double adjustedTorque = filteredTorque - parasiticNm;
		                double engineTorque = adjustedTorque * params.cylinderCount();
                        cyclePeakEngineTorqueNm = Math.max(cyclePeakEngineTorqueNm, Math.abs(engineTorque));
		
		                // RPM integration rewritten around explicit torque sources:
		                // 1) engine-produced shaft torque (combustion + starter - internal losses)
		                // 2) wheel/driveline-reflected external load torque (signed)
		                double viscousDragTorque = params.engineViscousDragCoeff() * omegaRadPerSec;
	                    double frictionTorque = frictionTorqueNm(rpm, manifoldAbsPressurePa, effectiveThrottle);
		                double shaftTorqueAvailable = engineTorque - viscousDragTorque - frictionTorque + starterTorque;
                        if (closedThrottle && !cranking) {
                            // Closed-throttle should only provide realistic overrun braking, not extreme
                            // negative shaft torque that can numerically drive the vehicle backward.
                            double peakRefNm = targets != null
                                    ? targets.targetTorqueNm(rpm, params.idleRpmTarget(), params.redlineRpm())
                                    : driverTorqueRequestNm(rpm, 1.0);
                            double overrunCapNm = Math.max(60.0, 0.42 * Math.max(0.0, peakRefNm));
                            shaftTorqueAvailable = Math.max(shaftTorqueAvailable, -overrunCapNm);
                        }
		                double wheelLoadTorqueNm = externalLoadTorqueNm;
			                double netShaftTorque = shaftTorqueAvailable - wheelLoadTorqueNm;
                            if (params.revLimiterEnabled() && Double.isFinite(revLimitRpm) && rpm > revLimitRpm) {
                                double overspeed = rpm - revLimitRpm;
                                double limiterBrakeNm = clampLocal(0.72 * overspeed, 0.0, 420.0);
                                netShaftTorque -= limiterBrakeNm;
                                shaftTorqueAvailable = Math.min(shaftTorqueAvailable, 0.0);
                            }
		                    omegaRadPerSec = integrateEngineOmega(omegaRadPerSec, netShaftTorque, subDt);
			                rpm = radPerSecToRpm(omegaRadPerSec);
                            if (params.revLimiterEnabled() && Double.isFinite(revLimitRpm) && rpm > revLimitRpm + 180.0) {
                                rpm = revLimitRpm + 180.0;
                                omegaRadPerSec = rpmToRadPerSec(rpm);
                            }

	                double hp = shaftTorqueAvailable * rpm / 7127.0;
	                double hpTau = 0.08;
	                filteredHp += (hp - filteredHp) * subDt / hpTau;

	                durability.checkRodLoad(rodLoad, subDt);

		                double heatIn = releasedEnergy * 0.25;
                        if (gunpowderFuel) {
                            // More heat rejected into metal/coolant due to harsh pressure/temperature transients.
                            heatIn *= 1.45;
                        }
		                double cooling = (engineTempK - ambientTempK) / coolingTau;
		                engineTempK += (heatIn / heatCapacityJ - cooling) * subDt;

                    double dispLiters = params.displacementM3() * params.cylinderCount() * 1000.0;
		                    thermals.stepCoolantOil(
		                            heatIn,
		                            ambientTempK,
		                            subDt,
		                            dispLiters,
		                            ambientTempK + 320.0,
		                            config != null ? config.cooling() : null,
		                            coolingAirflowScale,
		                            rpm,
		                            params.redlineRpm()
		                    );
                            double heatToMetalJ = releasedEnergy * 0.25 * Math.max(1, params.cylinderCount());
                            if (gunpowderFuel) heatToMetalJ *= 1.65;
                            thermals.stepPistonCrownTemp(heatToMetalJ, ambientTempK, rpm, boostBarGaugeRaw, exhaust.egtKState(), dispLiters, subDt);
                            durability.stepThermalDamage(thermals.pistonCrownTempK(), thermals.coolantTempK(), thermals.oilTempK(), subDt);
                            durability.updateTelemetry(rpm, boostBarGaugeRaw, exhaust.egtKState(), thermals.oilTempK(), thermals.coolantTempK(), thermals.pistonCrownTempK());

                s.position = position;
                s.velocity = velocity;
                s.volume = volume;
                s.pressure = pressure;
                s.temperature = engineTempK;
                s.force = rodForce;
                s.rodLoad = rodLoad;

	                torqueIntegral += netShaftTorque * subDt;
	                shaftTorqueIntegral += shaftTorqueAvailable * subDt;
	                hpIntegral += filteredHp * subDt;
                forceIntegral += rodForce * subDt;
                timeAccum += subDt;
                remaining -= subDt;
            }

                double denom = Math.max(1e-9, timeAccum);
		            s.torque = torqueIntegral / denom;
		            s.force = forceIntegral / denom;
                filteredHp = hpIntegral / denom;
	                throttleCommand = throttleIntegral / denom;
                driverThrottleCommand = driverThrottleIntegral / denom;
                shaftTorqueAvailableCommand = shaftTorqueIntegral / denom;
                if (targets != null && !durability.isBlown()) {
                    double rpmForTarget = Math.max(0.0, Double.isFinite(rpm) ? rpm : 0.0);
                    double targetTorque = Math.max(0.0,
                            targets.targetTorqueNm(rpmForTarget, params.idleRpmTarget(), params.redlineRpm()));
                    double throttleCap = clampLocal(throttleCommand, 0.0, 1.0);
                    double targetCapNm = targetTorque * (0.08 + 0.97 * throttleCap);
                    if (targetCapNm > 0.0) {
                        double transientHeadroom = params.kind() == EngineKind.BUGATTI_CHIRON_W16 ? 1.03 : 1.08;
                        double capNm = targetCapNm * transientHeadroom;
                        shaftTorqueAvailableCommand = Math.min(shaftTorqueAvailableCommand, capNm);
                    }
                }

                // Real-world calibration loop:
                // Adjust WOT charge scaling so the engine hits a target brake torque curve.
		                if (targets != null && !durability.isBlown()) {
	                    boolean wot = throttleCommand >= 0.98 && !revLimiting && !cranking;
	                    if (wot && rpm > params.idleRpmTarget() + 300.0 && shaftTorqueAvailableCommand > 30.0) {
	                        double targetTorque = targets.targetTorqueNm(rpm, params.idleRpmTarget(), params.redlineRpm());
	                        if (targetTorque > 0.0) {
	                            double ratio = targetTorque / Math.max(1e-6, shaftTorqueAvailableCommand);
	                            ratio = clampLocal(ratio, 0.15, 2.50);
	                            double tau = Math.max(0.10, tuning != null ? tuning.adaptTauSeconds() : 0.6);
	                            double maxScale = tuning != null ? tuning.maxChargeScale() : 2.0;
	                            double veWot = volumetricEfficiency(rpm, 1.0);
	                            double maxVeLimitedScale = maxChargeScaleForVe(veWot);
	                            double minScale = minChargeScale();
	                            double desired = clampLocal(wotChargeScaleAt(rpm) * ratio, minScale, Math.min(maxScale, maxVeLimitedScale));
	                            updateWotChargeScaleAt(rpm, desired, dtSeconds / tau);
	                        }
	                    } else {
                        // Keep learned calibration; only relax extremely slowly toward neutral.
                        if (wotScaleBins != null) {
                            double relax = dtSeconds / 60.0;
                            for (int i = 0; i < wotScaleBins.length; i++) {
                                wotScaleBins[i] += (1.0 - wotScaleBins[i]) * relax;
                            }
                        }
                    }
                }
	        }

        private void resetAfterZeroRpmCrash() {
            if (durability.isBlown()) return;

            // Re-seed to a low cranking speed (not full idle) so starter/idle control stays in charge.
            double seedRpm = Math.max(80.0, params.idleRpmTarget() * 0.45);
            omegaRadPerSec = rpmToRadPerSec(seedRpm);
            rpm = seedRpm;

            cranking = true;
            revLimiting = false;
            softLimiting = false;
            revLimiterTimer = 0.0;
            idleIntegral = 0.0;
            lastFuelCut = false;

            filteredTorque = 0.0;
            filteredHp = 0.0;
            throttleCommand = 0.0;
            driverThrottleCommand = 0.0;
            shaftTorqueAvailableCommand = 0.0;

            cyclePeakPressurePa = 0.0;
            cyclePeakInertiaForceN = 0.0;
            cyclePeakEngineTorqueNm = 0.0;
            cycleAngleRad = 0.0;

            s.angleRad = 0.0;
            s.position = 0.0;
            s.velocity = 0.0;
            s.torque = 0.0;
            s.force = 0.0;
            s.rodLoad = 0.0;
            s.pressure = ambientPressurePaOverride;
            s.volume = clearanceVolumeM3;
            s.temperature = engineTempK;
        }

        private double sliderPosition(double theta, double crankR) {
            double sinT = Math.sin(theta);
            double cosT = Math.cos(theta);
            double term = Math.sqrt(Math.max(rodLengthM * rodLengthM - (crankR * sinT) * (crankR * sinT), 1e-9));
            return crankR * (1 - cosT) + (rodLengthM - term);
        }

        private double rpmToRadPerSec(double rpm) {
            return rpm * Math.PI / 30.0;
        }

        private double radPerSecToRpm(double radPerSec) {
            return radPerSec * 30.0 / Math.PI;
        }

        private static double estimateFlywheelInertiaKgM2(EngineParameters params) {
            if (params == null) return 0.08;
            double dispTotalL = Math.max(0.2, params.displacementM3() * Math.max(1, params.cylinderCount()) * 1000.0);
            double cylTerm = 0.004 * Math.max(0.0, params.cylinderCount() - 4.0);
            double dispTerm = 0.016 * dispTotalL;
            double aspTerm = switch (params.aspiration()) {
                case NATURALLY_ASPIRATED -> 0.010;
                case LOW_BOOST -> 0.020;
                case HIGH_BOOST -> 0.032;
            };
            double redline01 = Math.max(0.0, Math.min(1.0, (params.redlineRpm() - 6500.0) / 3500.0));
            double redlineTerm = -0.018 * redline01;
            double kindBias = switch (params.kind()) {
                case BUGATTI_CHIRON_W16 -> 0.030;
                case CUMMINS_67 -> 0.055;
                case FORD_COYOTE_V8, GM_LT1_V8 -> 0.018;
                case LAMBORGHINI_HURACAN_V10 -> 0.012;
                case TOYOTA_M20A_FKS, HONDA_K20, VW_20T -> 0.006;
                default -> 0.0;
            };
            double estimate = 0.020 + cylTerm + dispTerm + aspTerm + redlineTerm + kindBias;
            double fractionCap = 0.38 * Math.max(0.05, params.momentOfInertiaKgM2());
            return Math.max(0.03, Math.min(Math.max(0.08, fractionCap), estimate));
        }

        private double integrateEngineOmega(double omegaNowRadPerSec, double netTorqueNm, double dtSeconds) {
            double j = Math.max(1e-5, inertiaKgM2);
            double dt = Math.max(1e-6, dtSeconds);
            // Semi-implicit integration with light speed-proportional damping for stability at extreme loads.
            double alpha = netTorqueNm / j;
            double omegaMid = Math.max(0.0, omegaNowRadPerSec + 0.5 * alpha * dt);
            double dampingNm = params.engineViscousDragCoeff() * omegaMid * 0.04;
            double alphaDamped = (netTorqueNm - dampingNm) / j;
            double omegaNext = omegaNowRadPerSec + alphaDamped * dt;
            return Math.max(0.0, omegaNext);
        }

        private double clampLocal(double v, double min, double max) {
            return Math.max(min, Math.min(max, v));
        }

        private double wotChargeScaleAt(double rpm) {
            if (wotScaleBins == null) return 1.0;
            double x = clampLocal((rpm - wotMinRpm) / Math.max(1e-9, wotMaxRpm - wotMinRpm), 0.0, 1.0);
            double f = x * (wotScaleBins.length - 1);
            int i0 = (int) Math.floor(f);
            int i1 = Math.min(wotScaleBins.length - 1, i0 + 1);
            double t = f - i0;
            return wotScaleBins[i0] * (1.0 - t) + wotScaleBins[i1] * t;
        }

	        private void updateWotChargeScaleAt(double rpm, double desired, double alpha) {
	            if (wotScaleBins == null) return;
            double x = clampLocal((rpm - wotMinRpm) / Math.max(1e-9, wotMaxRpm - wotMinRpm), 0.0, 1.0);
            double f = x * (wotScaleBins.length - 1);
            int i0 = (int) Math.floor(f);
            int i1 = Math.min(wotScaleBins.length - 1, i0 + 1);
            double t = f - i0;
            double a0 = (1.0 - t) * alpha;
            double a1 = t * alpha;
            wotScaleBins[i0] += (desired - wotScaleBins[i0]) * a0;
            wotScaleBins[i1] += (desired - wotScaleBins[i1]) * a1;
	            double maxScale = tuning != null ? tuning.maxChargeScale() : 2.0;
	            double minScale = minChargeScale();
	            wotScaleBins[i0] = clampLocal(wotScaleBins[i0], minScale, maxScale);
	            wotScaleBins[i1] = clampLocal(wotScaleBins[i1], minScale, maxScale);
	        }

	        private double intakeValveCompressionFraction(double rpm, double throttle, double boostBarGauge) {
	            // Returns the fraction of swept volume that effectively gets compressed (1.0 = full static CR).
	            // Late intake valve closing reduces dynamic compression; this tends to increase with RPM (cam phasing)
	            // and may be used under boost to reduce knock tendency.
	            double rpmFrac = clampLocal((rpm - 2000.0) / 5000.0, 0.0, 1.0);
	            double loadFrac = clampLocal((throttle - 0.15) / 0.85, 0.0, 1.0);
	            double boostFrac = clampLocal(boostBarGauge / 1.6, 0.0, 1.5);

	            // VVT proxy:
	            // - Low RPM: earlier IVC at higher load for torque (higher effective compression)
	            // - High RPM: later IVC to reduce pumping and allow higher airflow
	            // - Boost: later IVC to reduce dynamic CR/knock tendency (Miller-ish)
	            double base = 0.84 + 0.12 * loadFrac;         // earlier IVC at higher load
	            double highRpmLate = 0.12 * rpmFrac;          // later IVC at high rpm
	            double boostLate = 0.08 * boostFrac;          // later IVC under boost

	            // Some engines (highly tuned/forced induction) can retain better effective compression.
	            double keep = 1.0;
	            if (params.kind() == EngineKind.BUGATTI_CHIRON_W16) {
	                keep = 1.0 + 0.06 * loadFrac;
	            } else if (params.kind() == EngineKind.HONDA_K20) {
	                keep = 1.0 + 0.05 * loadFrac;
	            }

	            double frac = (base - highRpmLate - boostLate) * keep;
	            return clampLocal(frac, 0.68, 0.99);
	        }

        private double frictionTorqueNm(double rpm, double manifoldAbsPressurePa, double throttle) {
            // Brake friction torque model (very simplified):
            // - Base + RPM + RPM^2
            // - Scales with displacement and (slightly) with load/MAP.
            // - Strongly temperature-dependent via a crude oil viscosity proxy.
            double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
            double rpmNorm = rpm / 6000.0;
            rpmNorm = clampLocal(rpmNorm, 0.0, 2.5);

            // Baseline curve per liter.
            double basePerL = 2.5 + 5.0 * rpmNorm + 7.5 * rpmNorm * rpmNorm;
            double frictionNm = basePerL * Math.max(0.2, dispL);

            // Load scaling: modest increase with MAP (bearing/ring load, accessory work under boost).
            double mapRatio = clampLocal(manifoldAbsPressurePa / Math.max(1.0, ambientPressurePaOverride), 0.2, 4.0);
            frictionNm *= 0.90 + 0.18 * mapRatio;

            // Oil temperature / viscosity proxy: high friction when cold, slightly reduced when hot.
            double cold = clampLocal((340.0 - thermals.oilTempK()) / 70.0, 0.0, 1.0);
            double hot = clampLocal((thermals.oilTempK() - 340.0) / 90.0, 0.0, 1.0);
            double oilMult = (1.0 + 0.70 * cold) * (1.0 - 0.12 * hot);
            oilMult = clampLocal(oilMult, 0.75, 1.8);
            frictionNm *= oilMult;

            // Respect per-engine mechanical friction tuning knob (existing parameter).
            // Keep 0.12 => ~1.0x, 0.10 => ~0.9x, 0.16 => ~1.2x.
            double mechScale = clampLocal(0.40 + 5.0 * params.mechFrictionCoeff(), 0.7, 1.4);
            frictionNm *= mechScale;

            // At very closed throttle and above idle, include a small "overrun" friction increase (aux losses).
            if (!cranking && throttle < 0.05 && rpm > params.idleRpmTarget() + 500.0) {
                frictionNm *= 1.08;
            }
            return Math.max(0.0, frictionNm);
            }

            private String buildEcuStatus(boolean revLimiting,
                                          boolean softLimiting,
                                          boolean decelFuelCut,
                                          boolean overboost,
                                          boolean overtemp,
                                          boolean knock,
                                          boolean fuelCut,
                                          String fuelLimit) {
                if (durability.isBlown()) return "BLOWN";
                StringBuilder sb = new StringBuilder(64);

                if (revLimiting) appendStatus(sb, "HARD_LIMITER");
                else if (softLimiting) appendStatus(sb, "SOFT_LIMITER");

                if (overboost) appendStatus(sb, "OVERBOOST");
                if (overtemp) appendStatus(sb, "OVERTEMP");
                if (knock) appendStatus(sb, "KNOCK");
                if (decelFuelCut) appendStatus(sb, "DECEL_FUEL_CUT");

                if (fuelLimit != null && !"NONE".equals(fuelLimit)) appendStatus(sb, fuelLimit);
                if (fuelCut && !revLimiting && !decelFuelCut) appendStatus(sb, "FUEL_CUT");

                return sb.length() == 0 ? "NONE" : sb.toString();
            }

            private void appendStatus(StringBuilder sb, String token) {
                if (token == null || token.isBlank()) return;
                if (sb.length() > 0) sb.append('+');
                sb.append(token);
            }

            private double volumetricEfficiency(double rpm, double throttle) {
	            // Base VE map vs RPM/load (table-based). Throttle here is an approximate "load axis".
	            // Throttling effects are primarily modeled via MAP in AirPath; keep load influence modest.
                double redline = Math.max(1500.0, params.redlineRpm());
	            double idle = Math.max(500.0, params.idleRpmTarget());
	            double rpmClamped = clampLocal(rpm, idle, redline);

	            double vePeak = targets != null ? targets.vePeak() : switch (params.aspiration()) {
	                case NATURALLY_ASPIRATED -> 0.96;
	                case LOW_BOOST -> 0.98;
	                case HIGH_BOOST -> 1.00;
	            };
	            vePeak = clampLocal(vePeak, 0.70, 1.20);

	            double[] rpmPts = new double[] {
	                    idle,
	                    idle + 0.25 * (redline - idle),
	                    idle + 0.50 * (redline - idle),
	                    idle + 0.75 * (redline - idle),
	                    redline
	            };
	            double[] veWot = new double[] {
	                    0.70,
	                    0.88,
	                    vePeak,
	                    Math.max(0.82, vePeak * 0.92),
	                    Math.max(0.75, vePeak * 0.85)
	            };
	            double veBase = interp1(rpmClamped, rpmPts, veWot);

	            double load = clampLocal((throttle - 0.10) / 0.90, 0.0, 1.0);
	            // Low load VE slightly reduced due to cam phasing/EGR/overlap effects.
	            double loadMult = 0.92 + 0.08 * load;
	            double ve = veBase * loadMult;
	            return clampLocal(ve, 0.45, 1.20);
		        }

		        private double interp1(double x, double[] xs, double[] ys) {
		            if (xs == null || ys == null || xs.length == 0 || xs.length != ys.length) return 0.0;
		            if (x <= xs[0]) return ys[0];
		            for (int i = 0; i < xs.length - 1; i++) {
		                double x0 = xs[i];
		                double x1 = xs[i + 1];
		                if (x <= x1) {
		                    double t = (x - x0) / Math.max(1e-9, x1 - x0);
		                    t = clampLocal(t, 0.0, 1.0);
		                    return ys[i] * (1.0 - t) + ys[i + 1] * t;
		                }
		            }
		            return ys[ys.length - 1];
		        }

	        private double maxChargeScaleForVe(double ve) {
	            // VE is modeled separately from MAP/charge density; keep effective VE in a plausible band.
	            double maxEffectiveVe = switch (params.aspiration()) {
	                case NATURALLY_ASPIRATED -> 1.08;
	                case LOW_BOOST -> 1.12;
	                case HIGH_BOOST -> 1.18;
	            };
	            if (params.kind() == EngineKind.BUGATTI_CHIRON_W16) {
	                maxEffectiveVe = 1.22;
	            }
	            return maxEffectiveVe / Math.max(1e-6, ve);
	        }

	        private double minChargeScale() {
	            return params.induction().type() == InductionType.NA ? 0.50 : 0.15;
	        }

	        private double driverTorqueRequestNm(double rpm, double driverThrottle) {
	            double pedal = clampLocal(driverThrottle, 0.0, 1.0);
	            if (targets != null) {
	                double tMax = targets.targetTorqueNm(rpm, params.idleRpmTarget(), params.redlineRpm());
	                return tMax * pedal;
	            }
	            double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
	            double peakPerL = switch (params.aspiration()) {
	                case NATURALLY_ASPIRATED -> 120.0;
	                case LOW_BOOST -> 170.0;
	                case HIGH_BOOST -> 220.0;
	            };
	            double peakTorque = peakPerL * Math.max(0.2, dispL);
	            double peakRpm = clampLocal(0.55 * params.redlineRpm(), params.idleRpmTarget() + 400.0, params.redlineRpm());
	            double sigma = Math.max(600.0, 0.30 * params.redlineRpm());
	            double z = (rpm - peakRpm) / Math.max(1e-9, sigma);
	            double shape = 0.55 + 0.45 * Math.exp(-0.5 * z * z);
	            return peakTorque * shape * pedal;
	        }

	    }
