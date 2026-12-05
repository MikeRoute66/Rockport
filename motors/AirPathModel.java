final class AirPathModel {
    private static final double MAX_PR = 3.2;
    private static final double MIN_COMP_EFF = 0.50;
    private static final double MAX_COMP_EFF = 0.78;
    private static final double THROTTLE_CD = 0.85;

    private static final class TurboUnit {
        double speedState;
        double wastegateDuty;
        double lastPr = 1.0;
        double lastEff = 0.0;
    }

    private double boostBarGaugeState;
    private double turboSpeedState;
    private double wastegateDuty;
    private TurboUnit[] turbos;
    private double manifoldAbsPressureStatePa = EngineConstants.AMBIENT_PRESSURE;
    private double torqueBoostRequest;
    private double boostPidIntegral;
    private double boostPidPrevErr;

    double boostBarGaugeState() {
        return boostBarGaugeState;
    }

    double turboSpeedState() {
        return turboSpeedState;
    }

    double wastegateDuty() {
        return wastegateDuty;
    }

    int turboCount() {
        return turbos == null ? 0 : turbos.length;
    }

    double turboSpeedState(int idx) {
        if (turbos == null || idx < 0 || idx >= turbos.length) return 0.0;
        return turbos[idx].speedState;
    }

    double turboWastegateDuty(int idx) {
        if (turbos == null || idx < 0 || idx >= turbos.length) return 0.0;
        return turbos[idx].wastegateDuty;
    }

    double turboLastPr(int idx) {
        if (turbos == null || idx < 0 || idx >= turbos.length) return 1.0;
        return turbos[idx].lastPr;
    }

    double turboLastEff(int idx) {
        if (turbos == null || idx < 0 || idx >= turbos.length) return 0.0;
        return turbos[idx].lastEff;
    }

    void setTorqueBoostRequest(double request01) {
        torqueBoostRequest = clamp(request01, 0.0, 1.0);
    }

    // Choked-flow-ish orifice model (simplified) for throttle body.
    private static double throttleMassFlowKgPerSec(double throttle,
                                                   double upstreamPa,
                                                   double upstreamTempK,
                                                   double downstreamPa,
                                                   double throatAreaM2) {
        double t = clamp(throttle, 0.0, 1.0);
        // Ensure some leakage flow even when closed.
        double area = throatAreaM2 * (0.03 + 0.97 * t);
        area = Math.max(1e-6, area);

        double pUp = Math.max(1.0, upstreamPa);
        double pDown = Math.max(1.0, downstreamPa);
        // Reverse flow is not modeled; clamp.
        if (pDown >= pUp) return 0.0;

        double gamma = EngineConstants.GAMMA;
        double r = EngineConstants.AIR_GAS_CONSTANT;
        double tUp = Math.max(1.0, upstreamTempK);
        double pr = pDown / pUp;

        // Critical pressure ratio for choked flow.
        double prCrit = Math.pow(2.0 / (gamma + 1.0), gamma / (gamma - 1.0));
        double flowFn;
        if (pr <= prCrit) {
            flowFn = Math.sqrt(gamma) * Math.pow(2.0 / (gamma + 1.0), (gamma + 1.0) / (2.0 * (gamma - 1.0)));
        } else {
            flowFn = Math.sqrt((2.0 * gamma) / (gamma - 1.0) * (Math.pow(pr, 2.0 / gamma) - Math.pow(pr, (gamma + 1.0) / gamma)));
        }

        return THROTTLE_CD * area * (pUp / Math.sqrt(r * tUp)) * flowFn;
    }

    private static double throttleAreaM2(EngineConfig cfg, EngineParameters params, double ambientTempK, double ambientPressurePa) {
        // If we have an IntakeConfig, infer an effective throat area from its “flow at full open” at ambient conditions.
        IntakeConfig intake = cfg != null ? cfg.intake() : null;
        double targetFlow = intake != null ? intake.throttleFlowKgsAtFullOpen() : 0.0;
        if (targetFlow <= 0.0) {
            // Fallback heuristic: bigger engines get bigger throttles.
            double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
            double diaMm = 42.0 + 9.0 * Math.min(8.0, dispL);
            double r = (diaMm / 1000.0) / 2.0;
            return Math.PI * r * r;
        }
        // Approximate full-open by assuming mild pressure ratio and solving for area in the choked-ish formula.
        double pUp = Math.max(1.0, ambientPressurePa);
        double pDown = Math.max(1.0, ambientPressurePa * 0.90);
        double tUp = Math.max(1.0, ambientTempK);
        double gamma = EngineConstants.GAMMA;
        double rr = EngineConstants.AIR_GAS_CONSTANT;
        double pr = pDown / pUp;
        double prCrit = Math.pow(2.0 / (gamma + 1.0), gamma / (gamma - 1.0));
        double flowFn;
        if (pr <= prCrit) {
            flowFn = Math.sqrt(gamma) * Math.pow(2.0 / (gamma + 1.0), (gamma + 1.0) / (2.0 * (gamma - 1.0)));
        } else {
            flowFn = Math.sqrt((2.0 * gamma) / (gamma - 1.0) * (Math.pow(pr, 2.0 / gamma) - Math.pow(pr, (gamma + 1.0) / gamma)));
        }
        double denom = THROTTLE_CD * (pUp / Math.sqrt(rr * Math.max(1.0, tUp))) * flowFn;
        return clamp(targetFlow / Math.max(1e-9, denom), 1e-5, 0.02);
    }

    AirPathResult step(EngineConfig cfg,
                       EngineParameters params,
                       double rpm,
                       double effectiveThrottle,
                       double trappedAirMassPerCylKg,
                       ThermalsModel thermals,
                       ExhaustPathModel exhaust,
                       double ambientTempK,
                       double ambientPressurePa,
                       double dtSeconds) {
        double ambPa = Math.max(1.0, ambientPressurePa);
        double ambK = Math.max(1.0, ambientTempK);
        if (manifoldAbsPressureStatePa <= 1.0) {
            manifoldAbsPressureStatePa = ambPa;
        }

        TurboSystemConfig turboSystem = cfg != null ? cfg.turboSystem() : null;
        int turboCount = turboSystem != null && turboSystem.enabled() ? Math.max(1, turboSystem.turboCount()) : 0;
        if (turbos == null || turbos.length != turboCount) {
            turbos = turboCount > 0 ? new TurboUnit[turboCount] : null;
            if (turbos != null) {
                for (int i = 0; i < turbos.length; i++) turbos[i] = new TurboUnit();
            }
        }

        double maxBoostBar = Math.max(0.0, params.induction().maxBoostBar());
        double targetBoostBar;
        if (params.induction().type() == InductionType.NA) {
            targetBoostBar = 0.0;
        } else {
            // Air-path torque control: allow a higher-level controller to request boost independent of throttle.
            // Keep it stable by blending with throttle and applying RPM gating.
            double request = clamp(Math.max(effectiveThrottle, torqueBoostRequest), 0.0, 1.0);
            if (params.induction().type() == InductionType.SUPERCHARGER) {
                // Positive-displacement/centrifugal superchargers can build boost from low RPM.
                // Use a blower-speed term with a small floor instead of hard zeroing below 1500 RPM.
                double idle = Math.max(350.0, params.idleRpmTarget());
                double redline = Math.max(idle + 1200.0, params.redlineRpm());
                double speedFrac = clamp((rpm - idle) / Math.max(800.0, 0.60 * (redline - idle)), 0.0, 1.0);
                double blowerFrac = 0.18 + 0.82 * speedFrac;
                targetBoostBar = maxBoostBar * blowerFrac * request;
            } else {
                double rpmFrac = clamp((rpm - 1500.0) / 2500.0, 0.0, 1.0);
                // Staged/compound-ish boost scheduling for the Chiron W16 (kept from existing model).
                if (params.kind() == EngineKind.BUGATTI_CHIRON_W16 && params.induction().type() == InductionType.TURBO) {
                    double stage = clamp((rpm - 3800.0) / 800.0, 0.0, 1.0);
                    maxBoostBar = maxBoostBar * (0.70 + 0.30 * stage);
                    rpmFrac = clamp((rpm - 1800.0) / 2200.0, 0.0, 1.0);
                }
                targetBoostBar = maxBoostBar * request * rpmFrac;
            }
        }

        double boostBarGaugeRaw = 0.0;
        double intercoolerOutTempK = ambK;
        double exhaustBackpressurePa = 0.0;
        double throttleAreaM2 = throttleAreaM2(cfg, params, ambK, ambPa);

        if (params.induction().type() == InductionType.TURBO) {
            double dispL = params.displacementM3() * params.cylinderCount() * 1000.0;
            double refExhaustPowerW = Math.max(40_000.0, 30_000.0 * dispL);
            // Optional "per-bank" plumbing: if we have staged or parallel groups, split energy by bank.
            double bankAPower = exhaust.exhaustPowerBankAState();
            double bankBPower = exhaust.exhaustPowerBankBState();
            double turboTarget = clamp(exhaust.exhaustPowerWState() / refExhaustPowerW, 0.0, 1.0);

            // Global spool drives the overall boost (keeps behavior stable while per-turbo flow modeling is still simplified).
            double turboTau = Math.max(0.05, params.induction().spoolTimeSeconds());
            turboSpeedState += (turboTarget - turboSpeedState) * (dtSeconds / turboTau);
            turboSpeedState = clamp(turboSpeedState, 0.0, 1.0);

            // Per-turbo states are informational: distribute the global spool across turbos using staging + per-bank energy ratios.
            TurboLayout layout = turboSystem != null ? turboSystem.layout() : TurboLayout.SINGLE;
            double stage = stagedEnablement(rpm, params, turboSystem, turboCount);
            double bankTargetA = clamp(bankAPower / refExhaustPowerW, 0.0, 1.0);
            double bankTargetB = clamp(bankBPower / refExhaustPowerW, 0.0, 1.0);
            double bankFactorA = turboTarget > 1e-9 ? clamp(bankTargetA / turboTarget, 0.0, 1.0) : 0.5;
            double bankFactorB = turboTarget > 1e-9 ? clamp(bankTargetB / turboTarget, 0.0, 1.0) : 0.5;

            if (turbos != null) {
                for (int i = 0; i < turbos.length; i++) {
                    double enable = switch (layout) {
                        case SINGLE, PARALLEL -> 1.0;
                        case SEQUENTIAL -> sequentialWeight(i, turboCount, stage);
                        case STAGED -> stagedWeight(i, turboCount, stage);
                    };
                    int half = Math.max(1, turboCount / 2);
                    double bankFactor = i < half ? bankFactorA : bankFactorB;
                    double targetPerTurbo = turboSpeedState * enable * (0.75 + 0.50 * bankFactor); // keep near global while reflecting bank imbalance
                    TurboUnit tu = turbos[i];
                    tu.speedState += (targetPerTurbo - tu.speedState) * (dtSeconds / turboTau);
                    tu.speedState = clamp(tu.speedState, 0.0, 1.0);
                }
            }

            double potentialBoostBar = maxBoostBar * turboSpeedState;
            double desiredBoostBar = Math.min(potentialBoostBar, targetBoostBar);
            double wgTargetBase = potentialBoostBar > 1e-6
                    ? clamp((potentialBoostBar - desiredBoostBar) / potentialBoostBar, 0.0, 1.0)
                    : 0.0;

            // Closed-loop boost control (PID) around the feed-forward wastegate target.
            // Error sign: positive when actual boost is ABOVE target -> increase wastegate duty.
            double measuredBoostBar = potentialBoostBar * (1.0 - wastegateDuty);
            double err = measuredBoostBar - desiredBoostBar;
            double kp = 0.55;
            double ki = 0.35;
            double kd = 0.05;
            boostPidIntegral = clamp(boostPidIntegral + err * dtSeconds, -1.0, 1.0);
            double derr = (err - boostPidPrevErr) / Math.max(1e-6, dtSeconds);
            boostPidPrevErr = err;
            double u = kp * err + ki * boostPidIntegral + kd * derr;
            double wgTarget = clamp(wgTargetBase + u, 0.0, 1.0);
            double wgTau = 0.04;
            wastegateDuty += (wgTarget - wastegateDuty) * (dtSeconds / wgTau);
            wastegateDuty = clamp(wastegateDuty, 0.0, 1.0);

            boostBarGaugeRaw = potentialBoostBar * (1.0 - wastegateDuty);
            // Simple turbo protection: cap boost (proxy for turbo overspeed) and add a little extra wastegate if exceeded.
            if (boostBarGaugeRaw > maxBoostBar) {
                double over = boostBarGaugeRaw - maxBoostBar;
                boostBarGaugeRaw = maxBoostBar;
                wastegateDuty = clamp(wastegateDuty + 0.35 * clamp(over / Math.max(1e-6, maxBoostBar), 0.0, 1.0), 0.0, 1.0);
            }
            double boostTau = 0.05;
            boostBarGaugeState += (boostBarGaugeRaw - boostBarGaugeState) * (dtSeconds / boostTau);

            double pr = 1.0 + boostBarGaugeRaw;
            pr = clamp(pr, 1.0, MAX_PR);
            double prOpt = 2.2;
            double eff = 0.72 - 0.12 * Math.pow(pr - prOpt, 2.0) - 0.08 * Math.pow(1.0 - turboSpeedState, 2.0);
            eff = clamp(eff, MIN_COMP_EFF, MAX_COMP_EFF);
            // Mirror "global" wastegate duty onto each active turbo (first pass).
            if (turbos != null) {
                for (TurboUnit tu : turbos) {
                    tu.wastegateDuty = wastegateDuty;
                    tu.lastPr = pr;
                    tu.lastEff = eff;
                }
            }
            double t1 = ambK;
            double t2s = t1 * Math.pow(pr, (EngineConstants.GAMMA - 1.0) / EngineConstants.GAMMA);
            double t2 = t1 * (1.0 + (t2s / Math.max(1e-9, t1) - 1.0) / eff);
            IntercoolerConfig ic = cfg != null ? cfg.intercooler() : null;
            intercoolerOutTempK = thermals.intercoolerOutletTempK(
                    t2,
                    ambK,
                    rpm,
                    trappedAirMassPerCylKg,
                    params.cylinderCount(),
                    ic,
                    params.induction().intercoolerEffectiveness(),
                    dtSeconds
            );

            // Exhaust backpressure is now modeled in ExhaustPathModel (turbine drive + post-turbine restriction).
            exhaustBackpressurePa = 0.0;
        } else if (params.induction().type() == InductionType.SUPERCHARGER) {
            boostBarGaugeRaw = targetBoostBar;
            boostBarGaugeState += (boostBarGaugeRaw - boostBarGaugeState) * (dtSeconds / 0.03);
            double pr = 1.0 + boostBarGaugeRaw;
            double eff = 0.62;
            double t1 = ambK;
            double t2s = t1 * Math.pow(pr, (EngineConstants.GAMMA - 1.0) / EngineConstants.GAMMA);
            double t2 = t1 * (1.0 + (t2s / Math.max(1e-9, t1) - 1.0) / eff);
            IntercoolerConfig ic = cfg != null ? cfg.intercooler() : null;
            intercoolerOutTempK = thermals.intercoolerOutletTempK(
                    t2,
                    ambK,
                    rpm,
                    trappedAirMassPerCylKg,
                    params.cylinderCount(),
                    ic,
                    params.induction().intercoolerEffectiveness(),
                    dtSeconds
            );
        } else {
            boostBarGaugeRaw = 0.0;
            boostBarGaugeState += (0.0 - boostBarGaugeState) * (dtSeconds / 0.08);
            intercoolerOutTempK = ambK;
            boostPidIntegral += (0.0 - boostPidIntegral) * (dtSeconds / 0.20);
            boostPidPrevErr = 0.0;
        }

        thermals.stepManifoldTemp(intercoolerOutTempK, ambK, rpm, trappedAirMassPerCylKg, params.cylinderCount(), dtSeconds);
        double chargeTempK = thermals.manifoldAirTempK();

        // Pressure upstream of throttle (post-compressor/post-intercooler).
        double throttleUpstreamPa = ambPa * (1.0 + boostBarGaugeRaw);

        // Approximate intercooler pressure drop as a function of mass flow (square-law relative to 1 kg/s).
        IntercoolerConfig ic = cfg != null ? cfg.intercooler() : null;
        if (ic != null && ic.enabled() && ic.pressureDropKpaAt1KgPerSec() > 0.0) {
            double mDot = trappedAirMassPerCylKg * params.cylinderCount() * rpm / 120.0;
            mDot = Math.max(0.0, mDot);
            double dropKpa = ic.pressureDropKpaAt1KgPerSec() * Math.pow(mDot / 1.0, 2.0);
            throttleUpstreamPa = Math.max(ambPa * 0.35, throttleUpstreamPa - dropKpa * 1000.0);
        }

        // Plenum/manifold pressure dynamics:
        //   m = pV/(RT) and dm/dt = m_in - m_out  => dp/dt = (RT/V) (m_in - m_out)
        IntakeConfig intake = cfg != null ? cfg.intake() : null;
        double plenumVolumeM3 = intake != null ? intake.plenumVolumeM3() : 0.0015;
        plenumVolumeM3 = Math.max(1e-5, plenumVolumeM3);

        // Engine demand (kg/s): based on last step's trapped mass per cylinder.
        double demandKgPerSec = trappedAirMassPerCylKg * params.cylinderCount() * rpm / 120.0;
        demandKgPerSec = Math.max(0.0, demandKgPerSec);

        // Throttle inflow (kg/s): based on current manifold pressure state.
        manifoldAbsPressureStatePa = clamp(manifoldAbsPressureStatePa, ambPa * 0.25, throttleUpstreamPa);
        double inflowKgPerSec = throttleMassFlowKgPerSec(effectiveThrottle, throttleUpstreamPa, intercoolerOutTempK, manifoldAbsPressureStatePa, throttleAreaM2);

        double dp = (EngineConstants.AIR_GAS_CONSTANT * Math.max(1.0, chargeTempK) / plenumVolumeM3)
                * (inflowKgPerSec - demandKgPerSec) * dtSeconds;
        // Limit numerical spikes on large dt / extreme mismatches.
        double maxDp = throttleUpstreamPa * 0.20;
        dp = clamp(dp, -maxDp, maxDp);
        manifoldAbsPressureStatePa += dp;
        manifoldAbsPressureStatePa = clamp(manifoldAbsPressureStatePa, ambPa * 0.25, throttleUpstreamPa);

        return new AirPathResult(manifoldAbsPressureStatePa, boostBarGaugeRaw, chargeTempK, exhaustBackpressurePa);
    }

    private static double stagedEnablement(double rpm, EngineParameters params, TurboSystemConfig turboSystem, int turboCount) {
        if (turboSystem == null) return 1.0;
        TurboLayout layout = turboSystem.layout();
        if (layout != TurboLayout.SEQUENTIAL && layout != TurboLayout.STAGED) return 1.0;

        // Default staging ramp: between ~40% and ~70% of redline.
        double redline = Math.max(1500.0, params.redlineRpm());
        double start = 0.40 * redline;
        double span = 0.30 * redline;

        // Preserve the previous Chiron behavior (known-good tuning point) for now.
        if (params.kind() == EngineKind.BUGATTI_CHIRON_W16 && turboCount == 4) {
            start = 3800.0;
            span = 800.0;
        }

        return clamp((rpm - start) / Math.max(1e-9, span), 0.0, 1.0);
    }

    private static double sequentialWeight(int turboIndex, int turboCount, double stage) {
        // Turbo 0 always on. Turbo 1 ramps in with stage. Further turbos (if any) ramp in later.
        if (turboCount <= 1) return 1.0;
        if (turboIndex == 0) return 1.0;
        if (turboCount == 2) return stage;

        double slot = (double) turboIndex / (double) (turboCount - 1); // 0..1
        double local = clamp((stage - slot) / Math.max(1e-9, 1.0 - slot), 0.0, 1.0);
        return local;
    }

    private static double stagedWeight(int turboIndex, int turboCount, double stage) {
        // Typical staged pairing: first half always active, second half ramps in.
        if (turboCount <= 1) return 1.0;
        int half = Math.max(1, turboCount / 2);
        return turboIndex < half ? 1.0 : stage;
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}

record AirPathResult(
        double manifoldAbsPressurePa,
        double boostBarGaugeRaw,
        double chargeTempK,
        double exhaustBackpressurePa
) {}
