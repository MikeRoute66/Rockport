import static rockport.simulation.json.JsonFields.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.DoubleSupplier;
import java.util.function.LongSupplier;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

    final class SimulationSession {
        private static final Pattern JSON_OBJ_PATTERN = Pattern.compile("\\{([^{}]*)\\}");

        private final Object lock = new Object();
        private final SessionInput input = new SessionInput();
        private final Map<String, String> carData;
    private final Map<String, CarPreset> presets;
        private static final double WORLD_SCALE = 9.0;
        private CarPreset preset;
        private EngineModel model;
        private DrivetrainModel drivetrain;
        private double drivetrainLoadTorqueNm;
        private double x;
        private double y;
        private double headingRad;
        private double simTime;
        private int initSeq;
        private long lastRaceActiveNanos;
        private long lastInputNanos;
        private long lastSteerInputNanos;
        private long lastShiftNanos;
        private EngineParameters activeParams;
        private VehicleConfig activeVehicle;
        private DrivetrainConfig activeDrivetrain;
        private boolean bugattiTopSpeedMode;
        private CustomRuntimeConfig customRuntime;
        private double commandedDriveTorqueNm;
        private final ElectricMotorModel.State electric = new ElectricMotorModel.State();
        private double evLastShaftRpm;
        private double rotaryCoreTempC;
        private double wankelRpm;
        private double wankelCoreThetaRad;
        private double wankelLimiterHoldS;
        private double wankelLastShaftTorqueNm;
        private double wankelLastNetTorqueNm;
        private boolean wankelFuelCut;
        private final ArrayList<PowerUnitRuntime> powerUnitRuntimes = new ArrayList<>();
        private double independentEngineRpm;
        private double independentNetTorqueNm;
        private double independentEvMechPowerW;
        private boolean independentFuelCut;
        private double independentTurboSpool01;
        private double independentTurboBoostBar;
        private double[] customTurboSpoolState01;
        private double customTurboSpool01;
        private double customTurboBoostBar;
        private String lastFallbackReason = "";
        private int activeTrackId;
        private boolean dynoMode;
        private CareerSetup careerSetup;
        private double dynoThrottle01;
        private double dynoBrake01;
        private double dynoLastLoadNm;
        private double dynoPrevRpm = Double.NaN;
        private double dynoAdaptiveLoadScale = 1.0;

        private final LongSupplier clock;
        private final DoubleSupplier random;

        SimulationSession(Map<String, String> carData) {
            this(carData, System::nanoTime, () -> ThreadLocalRandom.current().nextDouble());
        }

        SimulationSession(Map<String, String> carData, LongSupplier clock, DoubleSupplier random) {
            this.carData = carData;
            this.clock = clock;
            this.random = random;
            this.presets = buildPresets();
            resetForCar("Bugatti Chiron");
        }

        String engineTraceJson() {
            return EngineTrace.capture(model, drivetrainLoadTorqueNm);
        }

        String stepAndGetStateJson(double dt) {
            synchronized (lock) {
                if (dynoMode) {
                    return stepDynoAndGetStateJson(dt);
                }
                boolean evMode = customRuntime != null && customRuntime.valid && customRuntime.electricMode;
                long now = clock.getAsLong();
                // Allow brief browser/frame hiccups without dropping throttle to zero.
                long inputAgeNanos = now - lastInputNanos;
                boolean inputFresh = inputAgeNanos < 1_200_000_000L;
                double throttle01 = input.throttle01;
                double brake01 = input.brake01;
                double handbrake01 = input.handbrake01;
                double steer01 = input.steer01;
                double clutch01 = input.clutch01;
                boolean controlsFresh = inputFresh || (evMode && inputAgeNanos <= 15_000_000_000L);
                if (!controlsFresh) {
                    throttle01 = 0.0;
                    brake01 = 0.0;
                    handbrake01 = 0.0;
                    steer01 = 0.0;
                    clutch01 = 1.0;
                }
                if (evMode) {
                    // EVs use a fixed engaged drive path in this sim integration.
                    clutch01 = 1.0;
                }

                double speedNow = Math.abs(drivetrain.getVehicleSpeedMps());
                int requestedGear = input.gear;
                boolean manualGearCommand = controlsFresh && input.gearCommandPending;
                input.gearCommandPending = false;
                if (manualGearCommand && requestedGear != drivetrain.getGear()
                        && drivetrain.canEngageGear(requestedGear) && powerUnitRuntimes.size() <= 1) {
                    drivetrain.setGear(requestedGear);
                    lastShiftNanos = now;
                    if (requestedGear > 0 && powerUnitRuntimes.size() == 1 && activeDrivetrain != null) {
                        PowerUnitRuntime unit = powerUnitRuntimes.get(0);
                        unit.pendingGear = Math.min(unitMaxGear(unit), requestedGear);
                        unit.shiftTimerS = unitShiftTimeSeconds(unit);
                    }
                } else if (!manualGearCommand && inputFresh && input.autoShift && input.forwardCmd != input.reverseCmd) {
                    int directionGear = input.reverseCmd ? -1 : 1;
                    if (!drivetrain.canEngageGear(directionGear)) {
                        // A direction request against the car's motion acts as a brake.
                        brake01 = Math.max(brake01, throttle01);
                        throttle01 = 0.0;
                        clutch01 = 0.0;
                    } else if (Integer.signum(drivetrain.getGear()) != directionGear) {
                        drivetrain.setGear(directionGear);
                        lastShiftNanos = now;
                    }
                }
                // Preserve turn authority under braking at speed without forcing ABS globally.
                if (brake01 > 0.0) {
                    if (speedNow > 8.0) {
                        double steerMag = Math.abs(steer01);
                        double blend = 1.0 - 0.45 * clamp(steerMag, 0.0, 1.0);
                        brake01 *= clamp(blend, 0.55, 1.0);
                    }
                }
                if (brake01 > 0.70 && speedNow > 3.0) {
                    // Panic braking: release clutch so engine does not fight wheel decel.
                    clutch01 = 0.0;
                }
                boolean multiUnits = !powerUnitRuntimes.isEmpty();
                drivetrain.setRotationalMotionEnabled(true);
                drivetrain.setBrakePedal01(brake01);
                drivetrain.setHandbrake01(handbrake01);
                drivetrain.setSteeringInput01(steer01);
                drivetrain.setDriverThrottle01(throttle01);
                drivetrain.setEngineFuelCutActive(false);
                // Multi-motor mode uses per-motor clutches; keep drivetrain clutch fully coupled.
                drivetrain.setClutchPedal01(multiUnits ? 1.0 : clutch01);
                drivetrain.setElectricDriveMode(evMode);
                applyPerMotorGearCommands();
                double driveTorqueNm;
                double rpmNow;
                double evMechPowerW = Double.NaN;
                double independentGlobalRatio = Double.NaN;
                double[] independentWheelWeights = null;
                boolean singleEngineBroken = false;
                if (!powerUnitRuntimes.isEmpty()) {
                    UnitStepSummary us = stepIndependentPowerUnits(dt, throttle01, brake01, handbrake01, clutch01);
                    driveTorqueNm = us.shaftTorqueNm();
                    rpmNow = Double.NaN;
                    independentEngineRpm = Double.NaN;
                    independentNetTorqueNm = us.netTorqueNm();
                    independentEvMechPowerW = us.evMechPowerW();
                    independentFuelCut = us.fuelCut();
                    drivetrain.setEngineFuelCutActive(independentFuelCut);
                    evMechPowerW = us.evMechPowerW();
                    independentGlobalRatio = us.globalRatio();
                    independentWheelWeights = us.wheelDriveWeights();
                } else {
                    double engineThrottle01 = evMode ? 0.0 : throttle01;
                    if (!evMode) {
                        double rpmPre = finiteOr(model.getRpm(), 0.0);
                        double redline = Math.max(1200.0, activeParams != null ? activeParams.redlineRpm() : 7000.0);
                        double limiter = Math.max(redline, activeParams != null ? activeParams.limiterRpm() : redline + 250.0);
                        if (drivetrain.isShiftActive()) {
                            engineThrottle01 *= 0.08;
                        }
                        if (rpmPre >= limiter - 80.0) {
                            engineThrottle01 = 0.0;
                        } else if (rpmPre >= redline * 0.975) {
                            double fade = clamp((limiter - rpmPre) / Math.max(1.0, limiter - redline * 0.975), 0.0, 1.0);
                            engineThrottle01 *= fade;
                        }
                    }
                    model.setThrottle(engineThrottle01);
                    model.setExternalLoadTorqueNm(drivetrainLoadTorqueNm);
                    model.step(dt);
                    driveTorqueNm = model.getShaftTorqueAvailableNm();
                    drivetrain.setEngineFuelCutActive(!evMode && model.isFuelCut());
                    rpmNow = model.getRpm();
                    if (model.isBlown()) {
                        singleEngineBroken = true;
                        driveTorqueNm = 0.0;
                        drivetrainLoadTorqueNm = 0.0;
                    }
                }
                if (customRuntime != null && customRuntime.valid && powerUnitRuntimes.isEmpty()) {
                    if (evMode) {
                        double totalRatio = Math.max(1e-6, customRuntime.evTransmissionRatio);
                        double wheelRadius = Math.max(1e-6, activeVehicle.speedReferenceRadiusM());
                        double speedSigned = drivetrain.getVehicleSpeedMps();
                        double wheelOmega = speedSigned / wheelRadius;
                        double motorRpmSigned = wheelOmega * totalRatio * 60.0 / (2.0 * Math.PI);
                        double motorRpmAbs = Math.abs(motorRpmSigned);
                        evLastShaftRpm = motorRpmAbs / totalRatio;
                        var config = new ElectricMotorModel.Config(customRuntime.evNominalVdc,
                                customRuntime.evInternalResistanceOhm, customRuntime.evMaxBatteryCurrentA,
                                customRuntime.evKtNmPerA, customRuntime.evPeakTorqueNm, customRuntime.evPeakPowerKw,
                                customRuntime.evMotorEfficiency01, customRuntime.evBaseRpm, customRuntime.evMaxRpm,
                                customRuntime.evRegenTorqueNm, customRuntime.evBatteryKWh);
                        var electricStep = ElectricMotorModel.step(electric, config, dt, motorRpmAbs,
                                throttle01, brake01, handbrake01);
                        double shaftTorqueNm = electricStep.motorTorqueNm() * totalRatio
                                * customRuntime.evTransmissionEfficiency01;
                        driveTorqueNm = customRuntime.hybridAssist ? driveTorqueNm + shaftTorqueNm : shaftTorqueNm;
                        rpmNow = motorRpmAbs;
                        evMechPowerW = electricStep.mechanicalPowerW();
                    } else if (customRuntime.rotaryMode) {
                        WankelStepResult wr = stepWankelModel(dt, throttle01, brake01, clutch01, drivetrainLoadTorqueNm, customRuntime);
                        driveTorqueNm = wr.shaftTorqueNm();
                        rpmNow = wr.rpm();
                        drivetrain.setEngineFuelCutActive(wr.fuelCut());
                    } else if (customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                        if (customTurboSpoolState01 == null || customTurboSpoolState01.length != customRuntime.turboMaxBoostBar.length) {
                            customTurboSpoolState01 = new double[customRuntime.turboMaxBoostBar.length];
                        }
                        TurboDynamicResult tr = updatePerTurboDynamics(customRuntime, customTurboSpoolState01, throttle01, rpmNow, dt);
                        driveTorqueNm *= tr.torqueScale();
                        customTurboSpool01 = tr.spool01();
                        customTurboBoostBar = tr.boostBar();
                    }
                    driveTorqueNm = applyEcuArbitration(driveTorqueNm, throttle01, brake01, drivetrain.isShiftActive(), rpmNow, customRuntime);
	                    if (!evMode && !customRuntime.rotaryMode) {
	                        driveTorqueNm *= vvtVvlTorqueScale(rpmNow, throttle01, customRuntime.vvtMode);
	                        driveTorqueNm *= cylinderImbalanceScale(simTime, rpmNow, customRuntime.cylinders, customRuntime.cylinderImbalance01);
	                    }
	                }
                if ((customRuntime == null || !customRuntime.valid) && powerUnitRuntimes.isEmpty()) {
                    driveTorqueNm = applyEcuArbitration(driveTorqueNm, throttle01, brake01, drivetrain.isShiftActive(), rpmNow, null);
                }
                if (singleEngineBroken) {
                    driveTorqueNm = 0.0;
                }
                if (drivetrain != null && drivetrain.isChassisBroken()) {
                    driveTorqueNm = 0.0;
                    if (!powerUnitRuntimes.isEmpty()) {
                        applyCatastrophicChassisFailureToPowerUnits();
                        independentNetTorqueNm = 0.0;
                        independentEvMechPowerW = 0.0;
                        independentFuelCut = true;
                        evMechPowerW = 0.0;
                    }
                }
                if (careerSetup != null) driveTorqueNm *= careerSetup.torque();
                // Smooth commanded torque to avoid abrupt oscillation and stale command swings.
                if (!powerUnitRuntimes.isEmpty()) {
                    // Multi-motor mode: do not apply a global aggregate torque slew limiter.
                    // It couples independent motor events (e.g. one limiter event) into all motors.
                    commandedDriveTorqueNm = driveTorqueNm;
                } else {
                    if (singleEngineBroken || (drivetrain != null && drivetrain.isChassisBroken())) {
                        commandedDriveTorqueNm = 0.0;
                    } else {
                        double rateLimitNmPerS = customRuntime != null && customRuntime.valid ? customRuntime.ecuTorqueRateLimitNmPerS : 8000.0;
                        double maxDelta = Math.max(250.0, rateLimitNmPerS) * dt;
                        double deltaTq = driveTorqueNm - commandedDriveTorqueNm;
                        if (Math.abs(deltaTq) > maxDelta) {
                            commandedDriveTorqueNm += Math.signum(deltaTq) * maxDelta;
                        } else {
                            commandedDriveTorqueNm = driveTorqueNm;
                        }
                    }
                }
                drivetrain.setEngineShaftTorqueAvailableNm(commandedDriveTorqueNm);
                drivetrain.setSurfaceMuScale(1.0);
                drivetrain.setTireSurfaceMuScales(input.tireMuFl, input.tireMuFr, input.tireMuRl, input.tireMuRr);
                if (!evMode && drivetrain.getGear() > 0 && powerUnitRuntimes.isEmpty()) {
                    maybeAutoShift(now, throttle01, brake01);
                }
                if (!powerUnitRuntimes.isEmpty()) {
                    drivetrain.setRuntimeDriveTorqueDistribution(independentWheelWeights);
                    syncDrivetrainGearToRatio(independentGlobalRatio);
                } else {
                    drivetrain.setRuntimeDriveTorqueDistribution(null);
                }

                double drivelineRpm = !powerUnitRuntimes.isEmpty()
                        ? roadWheelOmegaRadPerSec() * commonDrivelineRatio() * 60.0 / (2.0 * Math.PI)
                        : effectiveEngineRpm(evMode);
                if (!powerUnitRuntimes.isEmpty()) {
                    double maxMotorRpm = Math.max(0.0, finiteOr(effectiveEngineRpm(evMode), 0.0));
                    // Use drivetrain wheel speed (includes wheel slip) for coupling RPM, not road speed only.
                    // Road-coupled RPM alone can lag during acceleration and create artificial negative clutch slip.
                    double roadCoupledRpm = Math.max(0.0, finiteOr(drivelineRpm, 0.0));
                    double wheelCoupledRpmRaw = Math.abs(finiteOr(drivetrain.getRawDrivenWheelOmegaRadPerSec(), 0.0))
                            * commonDrivelineRatio() * 60.0 / (2.0 * Math.PI);
                    // Guard against wheelspin feedback exploding coupling RPM (and false durability stress)
                    // in independent-unit mode. Keep some slip headroom, but cap non-physical runaway.
                    double wheelSlipRpmCap = Math.max(
                            roadCoupledRpm + 2500.0,
                            maxMotorRpm * 1.35 + 900.0
                    );
                    double wheelCoupledRpm = clamp(wheelCoupledRpmRaw, 0.0, Math.max(1200.0, wheelSlipRpmCap));
                    drivelineRpm = Math.max(
                            Math.max(0.0, Math.max(roadCoupledRpm, wheelCoupledRpm)),
                            maxMotorRpm
                    );
                    if (throttle01 > 0.02 && brake01 < 0.20) {
                        double idleFloor = Math.max(300.0, activeParams != null ? activeParams.idleRpmTarget() * 0.55 : 450.0);
                        drivelineRpm = Math.max(drivelineRpm, idleFloor);
                    }
                }
                if (evMode) {
                    // EV clutch-slip assist: hold motor at/above configured base RPM under demand
                    // so launch torque can couple through the driveline from standstill.
                    double baseShaftRpm = Math.max(500.0, customRuntime.evBaseRpm);
                    if (throttle01 > 0.01 || Math.abs(commandedDriveTorqueNm) > 20.0) {
                        drivelineRpm = Math.max(drivelineRpm, baseShaftRpm);
                    }
                    evLastShaftRpm = Math.max(evLastShaftRpm, drivelineRpm);
                }
                drivetrain.setEngineIdleRpmTarget(activeParams != null ? activeParams.idleRpmTarget() : 850.0);
                drivetrain.setEngineRedlineRpmTarget(activeParams != null ? activeParams.redlineRpm() : 6700.0);
                double engineOmegaNow = drivelineRpm * (2.0 * Math.PI) / 60.0;
                double targetLoad = drivetrain.step(dt, engineOmegaNow);
                targetLoad = clamp(targetLoad, -250_000.0, 250_000.0);
                if (powerUnitRuntimes.isEmpty()) {
                    double tau = 0.06;
                    double a = 1.0 - Math.exp(-dt / Math.max(1e-6, tau));
                    drivetrainLoadTorqueNm += (targetLoad - drivetrainLoadTorqueNm) * a;
                } else {
                    // No global motor-load feedback in multi-motor mode.
                    drivetrainLoadTorqueNm = 0.0;
                }
                if (drivetrain.isChassisBroken()) {
                    driveTorqueNm = 0.0;
                    commandedDriveTorqueNm = 0.0;
                    drivetrainLoadTorqueNm = 0.0;
                    drivetrain.setEngineShaftTorqueAvailableNm(0.0);
                    if (!powerUnitRuntimes.isEmpty()) {
                        applyCatastrophicChassisFailureToPowerUnits();
                        independentNetTorqueNm = 0.0;
                        independentEvMechPowerW = 0.0;
                        independentFuelCut = true;
                        evMechPowerW = 0.0;
                    }
                }

                double longMps = drivetrain.getVehicleSpeedMps();
                double lateralMps = drivetrain.getLateralVelocityMps();
                double yawRate = drivetrain.getLastYawRateRadPerSec();
                longMps = finiteOr(longMps, 0.0);
                longMps = clamp(longMps, -250.0, 250.0);
                double speedMps = Math.abs(longMps);
                lateralMps = finiteOr(lateralMps, 0.0);
                lateralMps = clamp(lateralMps, -80.0, 80.0);
                yawRate = finiteOr(yawRate, 0.0);
                yawRate = clamp(yawRate, -8.0, 8.0);
                double lateralForWorld = lateralMps;
                double prevX = x;
                double prevY = y;
                double prevHeading = headingRad;
                double headingMid = wrapAngle(headingRad + 0.5 * yawRate * dt);
                double c = Math.cos(headingMid);
                double s = Math.sin(headingMid);
                double vx = c * longMps - s * lateralForWorld;
                double vy = s * longMps + c * lateralForWorld;
                x += finiteOr(vx, 0.0) * dt * WORLD_SCALE;
                y += finiteOr(vy, 0.0) * dt * WORLD_SCALE;
                headingRad = wrapAngle(headingRad + yawRate * dt);
                x = finiteOr(x, prevX);
                y = finiteOr(y, prevY);
                headingRad = finiteOr(headingRad, prevHeading);
                // Single EVs use the speed passed to the motor model. Independent units report
                // their own motor speeds through effectiveEngineRpm.
                double rpm = finiteOr(evMode && powerUnitRuntimes.isEmpty()
                        ? rpmNow : effectiveEngineRpm(evMode), 0.0);
                double torqueNm = finiteOr(commandedDriveTorqueNm, 0.0);
                double torqueAvgNm = finiteOr(drivetrain.getEngineTorqueAvgNm(), 0.0);
                double netTorqueNm = !powerUnitRuntimes.isEmpty()
                        ? finiteOr(independentNetTorqueNm, torqueNm)
                        : ((customRuntime != null && customRuntime.valid && customRuntime.rotaryMode && !evMode)
                        ? finiteOr(wankelLastNetTorqueNm, 0.0)
                        : finiteOr(model.state().torque, 0.0));
                if (singleEngineBroken || drivetrain.isChassisBroken()) {
                    torqueNm = 0.0;
                    torqueAvgNm = 0.0;
                    netTorqueNm = 0.0;
                }
                double hp = finiteOr(torqueNm * rpm / 7127.0, 0.0);
                if (evMode && Double.isFinite(evMechPowerW)) {
                    double motorHp = finiteOr(evMechPowerW / 745.699872, 0.0);
                    hp = customRuntime.hybridAssist && Math.abs(hp) > Math.abs(motorHp) ? hp : motorHp;
                }
                if (singleEngineBroken || drivetrain.isChassisBroken()) {
                    hp = 0.0;
                }
                double speedRefRadiusM = finiteOr(activeVehicle != null ? activeVehicle.speedReferenceRadiusM() : Double.NaN, Double.NaN);
                double actualTotalDriveRatio = finiteOr(drivetrain.getCurrentTotalDriveRatio(), 0.0);
                double wheelCoupledRpm = 0.0;
                if (Double.isFinite(speedRefRadiusM) && speedRefRadiusM > 1e-6 && Double.isFinite(actualTotalDriveRatio) && Math.abs(actualTotalDriveRatio) > 1e-9) {
                    wheelCoupledRpm = Math.abs(speedMps) / speedRefRadiusM * Math.abs(actualTotalDriveRatio) * 60.0 / (2.0 * Math.PI);
                }
                double redlineRpm = finiteOr(activeParams != null ? activeParams.redlineRpm() : Double.NaN, Double.NaN);
                double compressionRatio = finiteOr(activeParams != null ? activeParams.compressionRatio() : Double.NaN, Double.NaN);
                double displacementL = finiteOr(activeParams != null ? activeParams.displacementM3() * activeParams.cylinderCount() * 1000.0 : Double.NaN, 0.0);
                double displacementPerCylL = finiteOr(activeParams != null ? activeParams.displacementM3() * 1000.0 : Double.NaN, 0.0);
                String inductionType = activeParams != null && activeParams.induction() != null ? activeParams.induction().type().name() : "NA";
                if (customRuntime != null && customRuntime.valid && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                    inductionType = "TURBO";
                }
                double maxBoostBar = finiteOr(activeParams != null && activeParams.induction() != null ? activeParams.induction().maxBoostBar() : Double.NaN, 0.0);
                if (customRuntime != null && customRuntime.valid && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                    double mb = 0.0;
                    for (double b : customRuntime.turboMaxBoostBar) mb = Math.max(mb, finiteOr(b, 0.0));
                    maxBoostBar = mb;
                }
                double theoreticalSpeedMps = finiteOr(drivetrain.theoreticalVehicleSpeedMpsForEngineRpm(rpm, drivetrain.getGear()), 0.0);
                double theoreticalRedlineSpeedMps = finiteOr(drivetrain.theoreticalVehicleSpeedMpsForEngineRpm(redlineRpm, drivetrain.getGear()), 0.0);
                double throttleEff = !powerUnitRuntimes.isEmpty() ? throttle01 : finiteOr(model.getThrottleCommand(), 0.0);
                double ecuThrottle = !powerUnitRuntimes.isEmpty() ? throttle01 : finiteOr(model.getEcuThrottle(), 0.0);
                if (evMode) {
                    // EV path bypasses combustion throttle model; report effective demand from drive torque command.
                    double maxEvTorque = customRuntime != null ? Math.max(1.0, customRuntime.evPeakTorqueNm) : 1.0;
                    double evDemand01 = clamp(Math.abs(torqueNm) / maxEvTorque, 0.0, 1.0);
                    throttleEff = evDemand01;
                    ecuThrottle = evDemand01;
                }
                boolean fuelCut = !powerUnitRuntimes.isEmpty()
                        ? independentFuelCut
                        : ((customRuntime != null && customRuntime.valid && customRuntime.rotaryMode && !evMode)
                        ? wankelFuelCut
                        : model.isFuelCut());
                if (singleEngineBroken || drivetrain.isChassisBroken()) {
                    fuelCut = true;
                }
                double boostBarGauge = !powerUnitRuntimes.isEmpty() ? independentTurboBoostBar : finiteOr(model.getBoostBarGauge(), 0.0);
                double turboSpool01 = !powerUnitRuntimes.isEmpty() ? independentTurboSpool01 : finiteOr(model.getTurboSpool(), 0.0);
                if (powerUnitRuntimes.isEmpty() && customRuntime != null && customRuntime.valid
                        && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                    boostBarGauge = customTurboBoostBar;
                    turboSpool01 = customTurboSpool01;
                }
                double slip = finiteOr(drivetrain.getLastSlipRatio(), 0.0);
                double tractionUtil = finiteOr(drivetrain.getLastTractionUtilization01(), 0.0);
                double lateralForceN = finiteOr(drivetrain.getLastLateralForceN(), 0.0);
                double driveForceN = finiteOr(drivetrain.getLastDriveForceN(), 0.0);
                double roadLoadN = finiteOr(drivetrain.getLastRoadLoadN(), 0.0);
                double accelMps2 = finiteOr(drivetrain.getLastAccelMps2(), 0.0);
                double effectiveDragCdA = finiteOr(drivetrain.getEffectiveDragCdA(), 0.0);
                double effectiveDownforceCdA = finiteOr(drivetrain.getEffectiveDownforceCdA(), 0.0);
                double clutchTorqueNm = finiteOr(drivetrain.getLastClutchTorqueNm(), 0.0);
                double wheelTorqueNm = finiteOr(drivetrain.getLastWheelTorqueNm(), 0.0);
                double tcLockup01 = finiteOr(drivetrain.getTorqueConverterLockup01(), 0.0);
                double tireTempK = finiteOr(drivetrain.getTireTempK(), 300.0);
                double tireWear = finiteOr(drivetrain.getTireWear01(), 0.0);
                double tirePressureKpa = finiteOr(drivetrain.getTirePressureKPa(), 220.0);
                double tcReduction01 = finiteOr(drivetrain.getLastTcReduction01(), 0.0);
                double absReduction01 = finiteOr(drivetrain.getLastAbsReduction01(), 0.0);
                double absFlReduction01 = finiteOr(drivetrain.getLastAbsFlReduction01(), 0.0);
                double absFrReduction01 = finiteOr(drivetrain.getLastAbsFrReduction01(), 0.0);
                double absRlReduction01 = finiteOr(drivetrain.getLastAbsRlReduction01(), 0.0);
                double absRrReduction01 = finiteOr(drivetrain.getLastAbsRrReduction01(), 0.0);
                double steerApplied01 = finiteOr(drivetrain.getLastSteeringApplied01(), 0.0);
                double steerWheelRad = finiteOr(drivetrain.getLastSteeringRoadWheelRad(), 0.0);
                double fzFl = finiteOr(drivetrain.getLastFzFlN(), 0.0);
                double fzFr = finiteOr(drivetrain.getLastFzFrN(), 0.0);
                double fzRl = finiteOr(drivetrain.getLastFzRlN(), 0.0);
                double fzRr = finiteOr(drivetrain.getLastFzRrN(), 0.0);
                double fxFl = finiteOr(drivetrain.getLastFxFlN(), 0.0);
                double fxFr = finiteOr(drivetrain.getLastFxFrN(), 0.0);
                double fxRl = finiteOr(drivetrain.getLastFxRlN(), 0.0);
                double fxRr = finiteOr(drivetrain.getLastFxRrN(), 0.0);
                double fyFl = finiteOr(drivetrain.getLastFyFlN(), 0.0);
                double fyFr = finiteOr(drivetrain.getLastFyFrN(), 0.0);
                double fyRl = finiteOr(drivetrain.getLastFyRlN(), 0.0);
                double fyRr = finiteOr(drivetrain.getLastFyRrN(), 0.0);
                double alphaFl = finiteOr(drivetrain.getLastAlphaFlRad(), 0.0);
                double alphaFr = finiteOr(drivetrain.getLastAlphaFrRad(), 0.0);
                double alphaRl = finiteOr(drivetrain.getLastAlphaRlRad(), 0.0);
                double alphaRr = finiteOr(drivetrain.getLastAlphaRrRad(), 0.0);
                boolean durTireFlBroken = drivetrain.isTireFlBroken();
                boolean durTireFrBroken = drivetrain.isTireFrBroken();
                boolean durTireRlBroken = drivetrain.isTireRlBroken();
                boolean durTireRrBroken = drivetrain.isTireRrBroken();
                boolean durSuspFrontBroken = drivetrain.isSuspensionFrontBroken();
                boolean durSuspRearBroken = drivetrain.isSuspensionRearBroken();
                boolean durChassisBroken = drivetrain.isChassisBroken();
                boolean durClutchBroken = drivetrain.isClutchBroken();
                boolean durGearboxBroken = drivetrain.isGearboxBroken();
                boolean durDifferentialBroken = drivetrain.isDifferentialBroken();
                boolean durDriveshaftBroken = drivetrain.isDriveshaftBroken();
                boolean durAxleFrontBroken = drivetrain.isAxleFrontBroken();
                boolean durAxleRearBroken = drivetrain.isAxleRearBroken();
                boolean durBearingFrontBroken = drivetrain.isWheelBearingFrontBroken();
                boolean durBearingRearBroken = drivetrain.isWheelBearingRearBroken();
                boolean durBrakeFrontBroken = drivetrain.isBrakeFrontBroken();
                boolean durBrakeRearBroken = drivetrain.isBrakeRearBroken();
                double durTireFlStress = finiteOr(drivetrain.getTireFlStress01(), 0.0);
                double durTireFrStress = finiteOr(drivetrain.getTireFrStress01(), 0.0);
                double durTireRlStress = finiteOr(drivetrain.getTireRlStress01(), 0.0);
                double durTireRrStress = finiteOr(drivetrain.getTireRrStress01(), 0.0);
                double durSuspFrontStress = finiteOr(drivetrain.getSuspensionFrontStress01(), 0.0);
                double durSuspRearStress = finiteOr(drivetrain.getSuspensionRearStress01(), 0.0);
                double durChassisStress = finiteOr(drivetrain.getChassisStress01(), 0.0);
                double shiftTimerS = finiteOr(drivetrain.getShiftTimerSeconds(), 0.0);
                double clutchEng01 = finiteOr(drivetrain.getClutchEngagement01(), 0.0);
                if (!powerUnitRuntimes.isEmpty()) {
                    double minUnitClutch = 1.0;
                    boolean saw = false;
                    for (PowerUnitRuntime u : powerUnitRuntimes) {
                        if (u == null) continue;
                        minUnitClutch = Math.min(minUnitClutch, clamp(finiteOr(u.clutchEngagement01, 1.0), 0.0, 1.0));
                        saw = true;
                    }
                    if (saw) clutchEng01 = minUnitClutch;
                }
                boolean shiftActive = drivetrain.isShiftActive();
                boolean tcActive = tcReduction01 > 1e-4;
                boolean tcEnabled = drivetrain.isTractionControlEnabled();
                boolean absActive = absReduction01 > 1e-4;
                boolean raceActiveNow = (clock.getAsLong() - lastRaceActiveNanos) < 900_000_000L;
                String stamp = Instant.now().toString();
                String pistonPosJson = pistonPositionJson(model);
                String pistonFireJson = pistonFireJson(model);
                String motorStatesJson = motorStatesJson();
                String engineMode = "PISTON";
                if (customRuntime != null && customRuntime.valid) {
                    if (customRuntime.electricMode) engineMode = "EV";
                    else if (customRuntime.rotaryMode) engineMode = "ROTARY";
                }
                String exhaustSystem = customRuntime != null && customRuntime.valid
                        ? customRuntime.exhaustSystem
                        : "stock resonated";
                // Dynamic sound response: if a turbo has catastrophically failed, treat exhaust acoustics
                // as near-open-header for audio purposes.
                if (hasTurboFailureForExhaustTone()) {
                    exhaustSystem = "open headers";
                }
                int cylCount = Math.max(1, activeParams != null ? activeParams.cylinderCount() : 4);
                int rotorCount = (customRuntime != null && customRuntime.valid) ? Math.max(0, customRuntime.rotorCount) : 0;
                double pistonCycleHz = finiteHz(Math.max(0.0, finiteOr(rpm, 0.0)) / 60.0, 0.0, 0.0, 5000.0);
                double engineFiringHz = finiteHz(physicsEngineFiringHz(rpm, engineMode, cylCount, rotorCount), 0.0, 0.0, 12000.0);
                double exhaustPulseFactor = clamp(finiteOr(model != null ? model.getExhaustPulseFactor() : 1.0, 1.0), 0.1, 4.0);
                double exhaustPulseHz = finiteHz(engineFiringHz * Math.max(0.5, exhaustPulseFactor), engineFiringHz, 0.0, 16000.0);
                double exhaustEgtK = clamp(finiteOr(model != null ? model.getEgtK() : Double.NaN, activeParams != null ? activeParams.ambientTempK() + 450.0 : 850.0), 250.0, 2000.0);
                double exhaustBackpressurePa = clamp(finiteOr(model != null ? model.getExhaustBackpressurePa() : 0.0, 0.0), 0.0, 1_000_000.0);
                double exhaustResHz = physicsExhaustResHz(displacementL, cylCount, rotorCount, engineMode, exhaustSystem, exhaustEgtK, exhaustBackpressurePa, exhaustPulseHz, exhaustPulseFactor);
                String activeCarName = customRuntime != null && customRuntime.valid
                        ? firstNonBlank(customRuntime.modelName, preset.displayName)
                        : preset.displayName;

                double brakeInDisplay01 = input.brake01;
                simTime += dt;
                RaceStateJson json = new RaceStateJson();
                json.text("type", "state");
                json.text("car", activeCarName);
                json.integer("init_seq", initSeq);
                json.decimal("t", simTime, 1000000);
                json.decimal("x", x, 1000000);
                json.decimal("y", y, 1000000);
                json.decimal("heading", headingRad, 1000000);
                json.decimal("speed_mps", speedMps, 1000000);
                json.decimal("longitudinal_speed_mps", longMps, 1000000);
                json.decimal("yaw_rate", yawRate, 1000000);
                json.decimal("rpm", rpm, 1000);
                json.decimal("piston_cycle_hz", pistonCycleHz, 10000);
                json.decimal("engine_firing_hz", engineFiringHz, 10000);
                json.decimal("exhaust_pulse_hz", exhaustPulseHz, 10000);
                json.decimal("exhaust_res_hz", exhaustResHz, 10000);
                json.decimal("exhaust_egt_k", exhaustEgtK, 100);
                json.decimal("exhaust_backpressure_pa", exhaustBackpressurePa, 100);
                json.decimal("torque_nm", torqueNm, 1000);
                json.decimal("avg_engine_torque_nm", torqueAvgNm, 1000);
                json.decimal("net_torque_nm", netTorqueNm, 1000);
                json.decimal("hp", hp, 1000);
                json.decimal("displacement_l", displacementL, 1000);
                json.decimal("displacement_per_cyl_l", displacementPerCylL, 1000);
                json.integer("gear", drivetrain.getGear());
                json.decimal("speed_ref_radius_m", speedRefRadiusM, 1000000);
                json.decimal("compression_ratio", compressionRatio, 10000);
                json.text("induction_type", inductionType);
                json.text("engine_mode", engineMode);
                json.decimal("max_boost_bar", maxBoostBar, 10000);
                json.decimal("boost_bar", boostBarGauge, 10000);
                json.decimal("turbo_spool", turboSpool01, 10000);
                json.decimal("ecu_throttle", ecuThrottle, 10000);
                json.flag("fuel_cut", fuelCut);
                json.decimal("theoretical_speed_mps", theoreticalSpeedMps, 1000000);
                json.decimal("theoretical_redline_speed_mps", theoreticalRedlineSpeedMps, 1000000);
                json.decimal("throttle_eff", throttleEff, 10000);
                json.decimal("throttle_in", throttle01, 1000);
                json.decimal("brake", brake01, 1000);
                json.decimal("brake_in", brakeInDisplay01, 1000);
                json.decimal("steer", steer01, 1000);
                json.decimal("steer_applied", steerApplied01, 1000);
                json.decimal("steer_wheel_rad", steerWheelRad, 100000);
                json.decimal("slip_ratio", slip, 100000);
                json.decimal("traction_util", tractionUtil, 100000);
                json.decimal("lateral_force_n", lateralForceN, 100);
                json.decimal("drive_force_n", driveForceN, 100);
                json.decimal("road_load_n", roadLoadN, 100);
                json.decimal("accel_mps2", accelMps2, 100000);
                json.decimal("effective_drag_cda", effectiveDragCdA, 100000);
                json.decimal("effective_downforce_cda", effectiveDownforceCdA, 100000);
                json.flag("chiron_top_speed_mode", bugattiTopSpeedMode);
                json.decimal("clutch_engagement", clutchEng01, 10000);
                json.decimal("tc_lockup", tcLockup01, 10000);
                json.decimal("clutch_torque_nm", clutchTorqueNm, 1000);
                json.decimal("wheel_torque_nm", wheelTorqueNm, 1000);
                json.decimal("shift_timer_s", shiftTimerS, 10000);
                json.flag("shift_active", shiftActive);
                json.flag("tc_enabled", tcEnabled);
                json.flag("tc_active", tcActive);
                json.decimal("tc_reduction", tcReduction01, 100000);
                json.flag("abs_active", absActive);
                json.decimal("abs_reduction", absReduction01, 100000);
                json.decimal("abs_fl_reduction", absFlReduction01, 100000);
                json.decimal("abs_fr_reduction", absFrReduction01, 100000);
                json.decimal("abs_rl_reduction", absRlReduction01, 100000);
                json.decimal("abs_rr_reduction", absRrReduction01, 100000);
                json.decimal("fz_fl_n", fzFl, 100);
                json.decimal("fz_fr_n", fzFr, 100);
                json.decimal("fz_rl_n", fzRl, 100);
                json.decimal("fz_rr_n", fzRr, 100);
                json.decimal("fx_fl_n", fxFl, 100);
                json.decimal("fx_fr_n", fxFr, 100);
                json.decimal("fx_rl_n", fxRl, 100);
                json.decimal("fx_rr_n", fxRr, 100);
                json.decimal("fy_fl_n", fyFl, 100);
                json.decimal("fy_fr_n", fyFr, 100);
                json.decimal("fy_rl_n", fyRl, 100);
                json.decimal("fy_rr_n", fyRr, 100);
                json.decimal("alpha_fl_rad", alphaFl, 100000);
                json.decimal("alpha_fr_rad", alphaFr, 100000);
                json.decimal("alpha_rl_rad", alphaRl, 100000);
                json.decimal("alpha_rr_rad", alphaRr, 100000);
                json.decimal("tire_temp_k", tireTempK, 100);
                json.decimal("tire_wear", tireWear, 100000);
                json.decimal("tire_pressure_kpa", tirePressureKpa, 100);
                json.flag("dur_tire_fl_broken", durTireFlBroken);
                json.flag("dur_tire_fr_broken", durTireFrBroken);
                json.flag("dur_tire_rl_broken", durTireRlBroken);
                json.flag("dur_tire_rr_broken", durTireRrBroken);
                json.flag("dur_susp_front_broken", durSuspFrontBroken);
                json.flag("dur_susp_rear_broken", durSuspRearBroken);
                json.flag("dur_chassis_broken", durChassisBroken);
                json.flag("dur_clutch_broken", durClutchBroken);
                json.flag("dur_gearbox_broken", durGearboxBroken);
                json.flag("dur_differential_broken", durDifferentialBroken);
                json.flag("dur_driveshaft_broken", durDriveshaftBroken);
                json.flag("dur_axle_front_broken", durAxleFrontBroken);
                json.flag("dur_axle_rear_broken", durAxleRearBroken);
                json.flag("dur_bearing_front_broken", durBearingFrontBroken);
                json.flag("dur_bearing_rear_broken", durBearingRearBroken);
                json.flag("dur_brake_front_broken", durBrakeFrontBroken);
                json.flag("dur_brake_rear_broken", durBrakeRearBroken);
                if (careerSetup != null) {
                    json.integer("career_damage", drivetrain.careerDamage() | (model.isBlown() ? 2 : 0));
                }
                json.decimal("dur_tire_fl_stress", durTireFlStress, 10000);
                json.decimal("dur_tire_fr_stress", durTireFrStress, 10000);
                json.decimal("dur_tire_rl_stress", durTireRlStress, 10000);
                json.decimal("dur_tire_rr_stress", durTireRrStress, 10000);
                json.decimal("dur_susp_front_stress", durSuspFrontStress, 10000);
                json.decimal("dur_susp_rear_stress", durSuspRearStress, 10000);
                json.decimal("dur_chassis_stress", durChassisStress, 10000);
                json.array("piston_pos", pistonPosJson);
                json.array("piston_fire", pistonFireJson);
                json.array("motor_states", motorStatesJson);
                json.flag("connected", true);
                json.flag("fallback_active", (lastFallbackReason != null && !lastFallbackReason.isBlank()));
                json.text("fallback_reason", lastFallbackReason == null ? "" : lastFallbackReason);
                json.text("stamp", stamp);
                return json.finish();
            }
        }

        void handleMessage(String json) {
            if (json == null || json.isBlank()) return;
            String type = extractType(json);
            if (type == null) return;
            synchronized (lock) {
                switch (type) {
                    case "dyno_init" -> {
                        careerSetup = null;
                        String car = extractStringField(json, "car");
                        String customModelId = extractStringField(json, "custom_model_id");
                        if (car == null || car.isBlank()) car = "Curve Preview";
                        int seq = (int) Math.round(extractDoubleField(json, "init_seq", initSeq + 1));
                        initSeq = Math.max(0, seq);
                        resetForCar(car, Double.NaN, Double.NaN, Double.NaN, customModelId, activeTrackId);
                        dynoMode = true;
                        dynoThrottle01 = 0.0;
                        dynoBrake01 = 0.0;
                        dynoLastLoadNm = 0.0;
                        dynoPrevRpm = Double.NaN;
                        dynoAdaptiveLoadScale = 1.0;
                        lockDynoFirstGear();
                    }
                    case "dyno_input" -> {
                        dynoMode = true;
                        dynoThrottle01 = clamp(extractDoubleField(json, "throttle", dynoThrottle01), 0.0, 1.0);
                        dynoBrake01 = clamp(extractDoubleField(json, "brake", dynoBrake01), 0.0, 1.0);
                        lockDynoFirstGear();
                        lastInputNanos = clock.getAsLong();
                    }
                    case "dyno_stop" -> {
                        dynoMode = false;
                        dynoThrottle01 = 0.0;
                        dynoBrake01 = 0.0;
                    }
                    case "init" -> {
                        dynoMode = false;
                        String car = extractStringField(json, "car");
                        String customModelId = extractStringField(json, "custom_model_id");
                        boolean requestedTopSpeedMode = extractBooleanField(json, "top_speed_mode",
                                extractBooleanField(json, "bugatti_top_speed_mode", false));
                        int trackId = (int) Math.round(extractDoubleField(json, "track_id", activeTrackId));
                        if (car == null || car.isBlank()) car = "Bugatti Chiron";
                        double startX = extractDoubleField(json, "start_x", Double.NaN);
                        double startY = extractDoubleField(json, "start_y", Double.NaN);
                        double startHeading = extractDoubleField(json, "start_heading", Double.NaN);
                        int seq = (int) Math.round(extractDoubleField(json, "init_seq", initSeq + 1));
                        initSeq = Math.max(0, seq);
                        careerSetup = CareerSetup.from(json);
                        resetForCar(car, startX, startY, startHeading, customModelId, Math.max(0, trackId));
                        bugattiTopSpeedMode = requestedTopSpeedMode;
                        drivetrain.setChironTopSpeedMode(bugattiTopSpeedMode);
                    }
                    case "reset" -> {
                        careerSetup = null;
                        resetForCar(preset.displayName, Double.NaN, Double.NaN, Double.NaN, null, activeTrackId);
                    }

                    case "shift" -> {
                        int dir = (int) Math.round(extractDoubleField(json, "dir", 0.0));
                        int motorIndex = (int) Math.round(extractDoubleField(json, "motor_index", -1.0)); // 1-based, <=0 => all
                        boolean independentUnits = !powerUnitRuntimes.isEmpty();
                        if (!powerUnitRuntimes.isEmpty() && activeDrivetrain != null) {
                            int idx = 0;
                            for (PowerUnitRuntime u : powerUnitRuntimes) {
                                idx++;
                                if (u == null) continue;
                                if (motorIndex > 0 && idx != motorIndex) continue;
                                int maxG = unitMaxGear(u);
                                int g = Math.max(1, Math.min(maxG, u.gear));
                                if (dir > 0 && g < maxG) g++;
                                if (dir < 0 && g > 1) g--;
                                if (g != u.gear) {
                                    u.pendingGear = g;
                                    u.shiftTimerS = unitShiftTimeSeconds(u);
                                }
                            }
                        }
                        if (!independentUnits) {
                            if (dir > 0) {
                                drivetrain.shiftUp();
                                lastShiftNanos = clock.getAsLong();
                            } else if (dir < 0) {
                                drivetrain.shiftDown();
                                lastShiftNanos = clock.getAsLong();
                            }
                        }
                        input.gear = drivetrain.getGear();
                        input.gearCommandPending = false;
                    }
                    case "toggle_tc" -> drivetrain.setTractionControlEnabled(!drivetrain.isTractionControlEnabled());
                    case "input" -> {
                        input.throttle01 = clamp(extractDoubleField(json, "throttle", input.throttle01), 0.0, 1.0);
                        input.brake01 = clamp(extractDoubleField(json, "brake", input.brake01), 0.0, 1.0);
                        input.handbrake01 = clamp(extractDoubleField(json, "handbrake", input.handbrake01), 0.0, 1.0);
                        input.forwardCmd = extractBooleanField(json, "forward_cmd", input.forwardCmd);
                        input.reverseCmd = extractBooleanField(json, "reverse_cmd", input.reverseCmd);
                        if (hasNumericField(json, "steer")) {
                            input.steer01 = clamp(extractDoubleField(json, "steer", input.steer01), -1.0, 1.0);
                            lastSteerInputNanos = clock.getAsLong();
                        }
                        input.tireMuFl = clamp(extractDoubleField(json, "tire_mu_fl", input.tireMuFl), 0.05, 3.0);
                        input.tireMuFr = clamp(extractDoubleField(json, "tire_mu_fr", input.tireMuFr), 0.05, 3.0);
                        input.tireMuRl = clamp(extractDoubleField(json, "tire_mu_rl", input.tireMuRl), 0.05, 3.0);
                        input.tireMuRr = clamp(extractDoubleField(json, "tire_mu_rr", input.tireMuRr), 0.05, 3.0);
                        input.clutch01 = clamp(extractDoubleField(json, "clutch", input.clutch01), 0.0, 1.0);
                        if (hasNumericField(json, "gear")) {
                            int gear = (int) Math.round(extractDoubleField(json, "gear", input.gear));
                            if (gear >= -1) {
                                input.gear = gear;
                                input.gearCommandPending = true;
                            }
                        }
                        if (hasBooleanField(json, "autoshift")) {
                            input.autoShift = extractBooleanField(json, "autoshift", input.autoShift);
                        }
                        if (hasBooleanField(json, "top_speed_mode") || hasBooleanField(json, "bugatti_top_speed_mode")) {
                            bugattiTopSpeedMode = extractBooleanField(json, "top_speed_mode",
                                    extractBooleanField(json, "bugatti_top_speed_mode", bugattiTopSpeedMode));
                            drivetrain.setChironTopSpeedMode(bugattiTopSpeedMode);
                        }
                        int[] motorGears = extractIntArrayField(json, "motor_gears", 64);
                        if (motorGears != null && motorGears.length > 0) {
                            input.motorGears = motorGears;
                            input.motorGearCommandPending = true;
                        }
                        lastInputNanos = clock.getAsLong();
                        if (extractBooleanField(json, "race_active", false)) {
                            lastRaceActiveNanos = lastInputNanos;
                        }
                    }
                }
            }
        }

        private String stepDynoAndGetStateJson(double dt) {
            lockDynoFirstGear();
            double dtSafe = clamp(finiteOr(dt, 1.0 / 60.0), 1.0 / 240.0, 1.0 / 20.0);
            double throttle01 = clamp(finiteOr(dynoThrottle01, 0.0), 0.0, 1.0);
            double brake01 = clamp(finiteOr(dynoBrake01, 0.0), 0.0, 1.0);
            double rpm = 0.0;
            double torqueNm = 0.0;
            double netTorqueNm = 0.0;
            double hp = 0.0;
            double dynoLoadNm = 0.0;
            boolean fuelCut = false;
            double boostBarGauge = 0.0;
            double turboSpool01 = 0.0;

            if (!powerUnitRuntimes.isEmpty()) {
                double rpmWeighted = 0.0;
                double rpmWeight = 0.0;
                double boostWeighted = 0.0;
                double spoolWeighted = 0.0;
                double boostWeight = 0.0;
                for (PowerUnitRuntime u : powerUnitRuntimes) {
                    if (u == null) continue;
                    stepDynoPowerUnit(u, dtSafe, throttle01, brake01);
                    double unitTq = finiteOr(u.lastShaftTorqueNm, 0.0);
                    double unitRpm = finiteOr(u.lastRpm, 0.0);
                    torqueNm += unitTq;
                    netTorqueNm += finiteOr(u.lastNetTorqueNm, 0.0);
                    hp += Math.max(0.0, finiteOr(u.lastHp, 0.0));
                    dynoLoadNm += Math.max(0.0, finiteOr(u.lastCoupledLoadNm, 0.0));
                    fuelCut = fuelCut || u.lastFuelCut;
                    double w = Math.abs(unitTq) + 1e-3;
                    rpmWeighted += w * unitRpm;
                    rpmWeight += w;
                    boostWeighted += w * finiteOr(u.turboBoostBar, 0.0);
                    spoolWeighted += w * finiteOr(u.turboSpool01, 0.0);
                    boostWeight += w;
                }
                rpm = rpmWeight > 1e-9 ? rpmWeighted / rpmWeight : 0.0;
                boostBarGauge = boostWeight > 1e-9 ? boostWeighted / boostWeight : 0.0;
                turboSpool01 = boostWeight > 1e-9 ? spoolWeighted / boostWeight : 0.0;
                independentFuelCut = fuelCut;
                independentNetTorqueNm = netTorqueNm;
                independentTurboBoostBar = boostBarGauge;
                independentTurboSpool01 = turboSpool01;
                dynoLastLoadNm = dynoLoadNm;
            } else if (model != null) {
                double load = dynoLoadForParams(activeParams, finiteOr(model.getRpm(), activeParams != null ? activeParams.idleRpmTarget() : 800.0), throttle01, brake01, dtSafe);
                double a = 1.0 - Math.exp(-dtSafe / 0.035);
                dynoLastLoadNm += (load - dynoLastLoadNm) * a;
                model.setThrottle(throttle01);
                model.setExternalLoadTorqueNm(dynoLastLoadNm);
                dynoLoadNm = dynoLastLoadNm;
                model.step(dtSafe);
                rpm = Math.max(0.0, finiteOr(model.getRpm(), 0.0));
                double limiter = Math.max(1200.0, activeParams != null ? activeParams.limiterRpm() : 7200.0);
                if (rpm > limiter * 1.015) {
                    rpm = limiter * 1.015;
                    model.forceRpm(rpm);
                }
                torqueNm = finiteOr(model.getShaftTorqueAvailableNm(), 0.0);
                if (customRuntime != null && customRuntime.valid
                        && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                    if (customTurboSpoolState01 == null || customTurboSpoolState01.length != customRuntime.turboMaxBoostBar.length) {
                        customTurboSpoolState01 = new double[customRuntime.turboMaxBoostBar.length];
                    }
                    TurboDynamicResult tr = updatePerTurboDynamics(customRuntime, customTurboSpoolState01, throttle01, rpm, dtSafe);
                    torqueNm *= tr.torqueScale();
                    customTurboSpool01 = tr.spool01();
                    customTurboBoostBar = tr.boostBar();
                    turboSpool01 = tr.spool01();
                    boostBarGauge = tr.boostBar();
                } else {
                    turboSpool01 = clamp(finiteOr(model.getTurboSpool(), 0.0), 0.0, 1.5);
                    boostBarGauge = finiteOr(model.getBoostBarGauge(), 0.0);
                }
                netTorqueNm = finiteOr(model.state().torque, torqueNm - dynoLastLoadNm);
                fuelCut = model.isFuelCut();
                if (fuelCut && rpm >= limiter * 0.97 && torqueNm > 0.0) torqueNm = 0.0;
                hp = Math.max(0.0, torqueNm * rpm / 7127.0);
            }

            EngineParameters params = activeParams;
            double redlineRpm = finiteOr(params != null ? params.redlineRpm() : Double.NaN, 7000.0);
            double limiterRpm = finiteOr(params != null ? params.limiterRpm() : Double.NaN, redlineRpm + 200.0);
            double compressionRatio = finiteOr(params != null ? params.compressionRatio() : Double.NaN, 10.0);
            double displacementL = finiteOr(params != null ? params.displacementM3() * params.cylinderCount() * 1000.0 : Double.NaN, 2.0);
            double displacementPerCylL = finiteOr(params != null ? params.displacementM3() * 1000.0 : Double.NaN, displacementL / 4.0);
            int cylCount = Math.max(1, params != null ? params.cylinderCount() : 4);
            int rotorCount = (customRuntime != null && customRuntime.valid) ? Math.max(0, customRuntime.rotorCount) : 0;
            String inductionType = params != null && params.induction() != null ? params.induction().type().name() : "NA";
            if (customRuntime != null && customRuntime.valid && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                inductionType = "TURBO";
            }
            double maxBoostBar = finiteOr(params != null && params.induction() != null ? params.induction().maxBoostBar() : Double.NaN, 0.0);
            if (customRuntime != null && customRuntime.valid && customRuntime.turboMaxBoostBar != null) {
                for (double b : customRuntime.turboMaxBoostBar) maxBoostBar = Math.max(maxBoostBar, finiteOr(b, 0.0));
            }
            String engineMode = "PISTON";
            if (customRuntime != null && customRuntime.valid) {
                if (customRuntime.electricMode) engineMode = "EV";
                else if (customRuntime.rotaryMode) engineMode = "ROTARY";
            }
            String exhaustSystem = customRuntime != null && customRuntime.valid ? customRuntime.exhaustSystem : "stock resonated";
            if (hasTurboFailureForExhaustTone()) exhaustSystem = "open headers";
            double pistonCycleHz = finiteHz(Math.max(0.0, rpm) / 60.0, 0.0, 0.0, 5000.0);
            double engineFiringHz = finiteHz(physicsEngineFiringHz(rpm, engineMode, cylCount, rotorCount), 0.0, 0.0, 12000.0);
            double exhaustPulseFactor = clamp(finiteOr(model != null ? model.getExhaustPulseFactor() : 1.0, 1.0), 0.1, 4.0);
            double exhaustPulseHz = finiteHz(engineFiringHz * Math.max(0.5, exhaustPulseFactor), engineFiringHz, 0.0, 16000.0);
            double exhaustEgtK = clamp(finiteOr(model != null ? model.getEgtK() : Double.NaN, params != null ? params.ambientTempK() + 450.0 : 850.0), 250.0, 2000.0);
            double exhaustBackpressurePa = clamp(finiteOr(model != null ? model.getExhaustBackpressurePa() : 0.0, 0.0), 0.0, 1_000_000.0);
            double exhaustResHz = physicsExhaustResHz(displacementL, cylCount, rotorCount, engineMode, exhaustSystem, exhaustEgtK, exhaustBackpressurePa, exhaustPulseHz, exhaustPulseFactor);
            double ecuThrottle = !powerUnitRuntimes.isEmpty() ? throttle01 : finiteOr(model != null ? model.getEcuThrottle() : Double.NaN, throttle01);
            String activeCarName = customRuntime != null && customRuntime.valid
                    ? firstNonBlank(customRuntime.modelName, preset != null ? preset.displayName : "Curve Preview")
                    : (preset != null ? preset.displayName : "Curve Preview");
            simTime += dtSafe;
            return String.format(Locale.US,
                    "{\"type\":\"state\",\"mode\":\"engine_dyno\",\"car\":\"%s\",\"init_seq\":%d,\"t\":%.6f,\"rpm\":%.3f,\"piston_cycle_hz\":%.4f,\"engine_firing_hz\":%.4f,\"exhaust_pulse_hz\":%.4f,\"exhaust_res_hz\":%.4f,\"exhaust_egt_k\":%.2f,\"exhaust_backpressure_pa\":%.2f,\"exhaust_system\":\"%s\",\"torque_nm\":%.3f,\"avg_engine_torque_nm\":%.3f,\"net_torque_nm\":%.3f,\"hp\":%.3f,\"displacement_l\":%.3f,\"displacement_per_cyl_l\":%.3f,\"gear\":1,\"redline_rpm\":%.3f,\"limiter_rpm\":%.3f,\"compression_ratio\":%.4f,\"induction_type\":\"%s\",\"engine_mode\":\"%s\",\"max_boost_bar\":%.4f,\"boost_bar\":%.4f,\"turbo_spool\":%.4f,\"ecu_throttle\":%.4f,\"fuel_cut\":%s,\"throttle_eff\":%.4f,\"throttle_in\":%.3f,\"brake\":%.3f,\"brake_in\":%.3f,\"speed_mps\":0.0,\"slip_ratio\":0.0,\"traction_util\":0.0,\"lateral_force_n\":0.0,\"clutch_engagement\":1.0,\"shift_timer_s\":0.0,\"shift_active\":false,\"tc_enabled\":false,\"tc_active\":false,\"tc_reduction\":0.0,\"abs_active\":false,\"abs_reduction\":0.0,\"dyno_load_nm\":%.3f,\"piston_pos\":[%s],\"piston_fire\":[%s],\"motor_states\":[%s],\"connected\":true,\"fallback_active\":%s,\"fallback_reason\":\"%s\",\"stamp\":\"%s\"}",
                    escapeJson(activeCarName),
                    initSeq,
                    simTime,
                    rpm,
                    pistonCycleHz,
                    engineFiringHz,
                    exhaustPulseHz,
                    exhaustResHz,
                    exhaustEgtK,
                    exhaustBackpressurePa,
                    escapeJson(exhaustSystem),
                    torqueNm,
                    torqueNm,
                    netTorqueNm,
                    hp,
                    displacementL,
                    displacementPerCylL,
                    redlineRpm,
                    limiterRpm,
                    compressionRatio,
                    escapeJson(inductionType),
                    escapeJson(engineMode),
                    maxBoostBar,
                    boostBarGauge,
                    turboSpool01,
                    ecuThrottle,
                    fuelCut ? "true" : "false",
                    throttle01,
                    throttle01,
                    brake01,
                    brake01,
                    dynoLoadNm,
                    pistonPositionJson(model),
                    pistonFireJson(model),
                    motorStatesJson(),
                    (lastFallbackReason != null && !lastFallbackReason.isBlank()) ? "true" : "false",
                    escapeJson(lastFallbackReason == null ? "" : lastFallbackReason),
                    Instant.now().toString());
        }

        private void lockDynoFirstGear() {
            input.gear = 1;
            input.gearCommandPending = false;
            input.motorGearCommandPending = false;
            input.autoShift = false;
            if (drivetrain != null) {
                drivetrain.setGear(1);
            }
            if (powerUnitRuntimes != null) {
                for (PowerUnitRuntime u : powerUnitRuntimes) {
                    if (u == null) continue;
                    u.gear = 1;
                    u.pendingGear = -1;
                    u.shiftTimerS = 0.0;
                    u.autoShiftCooldownS = 0.0;
                }
            }
        }

        private void stepDynoPowerUnit(PowerUnitRuntime u, double dt, double throttle01, double brake01) {
            if (u != null) {
                u.gear = 1;
                u.pendingGear = -1;
                u.shiftTimerS = 0.0;
                u.autoShiftCooldownS = 0.0;
            }
            String type = u.type == null ? "piston" : u.type.toLowerCase(Locale.ROOT);
            double loadNm = dynoLoadForUnit(u, finiteOr(u.lastRpm, u.unitIdleRpm), throttle01, brake01, dt);
            u.lastCoupledLoadNm = loadNm;
            u.clutchEngagement01 = 1.0;
            u.lastWheelCoupledRpm = 0.0;
            if (type.contains("rot")) {
                WankelStepResult wr = stepWankelModel(u, dt, throttle01, brake01, 1.0, loadNm, finiteOr(u.wankelRpm, u.unitIdleRpm), customRuntime);
                double rpm = clamp(finiteOr(wr.rpm(), u.unitIdleRpm), u.unitIdleRpm * 0.55, Math.max(u.unitLimiterRpm * 1.02, u.unitIdleRpm + 1000.0));
                double tq = wr.shaftTorqueNm();
                double omega = rpm * (2.0 * Math.PI) / 60.0;
                tq *= applyUnitMechanicalLimits(u, dt, rpm, tq, tq * omega, finiteOr(u.rotaryCoreTempC, 95.0), false, true);
                u.lastRpm = rpm;
                u.lastShaftTorqueNm = u.mechFailed ? 0.0 : tq;
                u.lastNetTorqueNm = u.mechFailed ? 0.0 : wr.netTorqueNm();
                u.lastHp = Math.max(0.0, u.lastShaftTorqueNm * rpm / 7127.0);
                u.lastFuelCut = wr.fuelCut() || u.mechFailed;
                return;
            }
            if (type.contains("steam")) {
                SteamStepResult sr = stepSteamModel(u, dt, throttle01, brake01, 1.0, loadNm, finiteOr(u.lastRpm, u.unitIdleRpm));
                double rpm = clamp(finiteOr(sr.rpm(), u.unitIdleRpm), u.unitIdleRpm * 0.55, Math.max(u.unitLimiterRpm * 1.02, u.unitIdleRpm + 1000.0));
                double tq = sr.shaftTorqueNm();
                double omega = rpm * (2.0 * Math.PI) / 60.0;
                tq *= applyUnitMechanicalLimits(u, dt, rpm, tq, tq * omega, finiteOr(u.steamTempStateC, 120.0), false, false);
                u.lastRpm = rpm;
                u.lastShaftTorqueNm = u.mechFailed ? 0.0 : tq;
                u.lastNetTorqueNm = u.mechFailed ? 0.0 : sr.netTorqueNm();
                u.lastHp = Math.max(0.0, u.lastShaftTorqueNm * rpm / 7127.0);
                u.lastFuelCut = sr.fuelCut() || u.mechFailed;
                return;
            }
            if (type.contains("elec") || type.contains("ev") || type.contains("motor")) {
                double rpm = Math.max(0.0, finiteOr(u.lastRpm, Math.max(350.0, u.evUnitBaseRpm * 0.55)));
                double limiter = Math.max(1000.0, finiteOr(u.evUnitMaxRpm, u.unitLimiterRpm));
                double base = Math.max(1.0, finiteOr(u.evUnitBaseRpm, limiter * 0.35));
                boolean fuelCut = rpm >= limiter * 0.995;
                double gate = fuelCut ? 0.0 : throttle01;
                double tq = Math.max(0.0, finiteOr(u.evUnitPeakTorqueNm, u.unitPeakTorqueNm)) * gate * clamp(1.0 - Math.max(0.0, rpm - base) / Math.max(1.0, limiter - base), 0.18, 1.0);
                double net = tq - loadNm;
                double inertia = Math.max(0.03, finiteOr(u.unitInertiaKgM2, 0.12));
                double omega = Math.max(0.0, rpm * (2.0 * Math.PI) / 60.0) + (net / inertia) * dt;
                rpm = clamp(omega * 60.0 / (2.0 * Math.PI), 0.0, limiter * 1.01);
                u.lastRpm = rpm;
                u.lastShaftTorqueNm = tq;
                u.lastNetTorqueNm = net;
                u.lastHp = Math.max(0.0, tq * rpm / 7127.0);
                u.lastFuelCut = fuelCut;
                return;
            }
            if (u.combustionModel == null) {
                EngineParameters p = u.unitParams != null ? u.unitParams : activeParams;
                if (p != null) u.combustionModel = new EngineModel(p, random);
            }
            EngineModel em = u.combustionModel;
            if (em == null) return;
            em.setThrottle(throttle01);
            em.setExternalLoadTorqueNm(loadNm);
            em.step(dt);
            double rpm = Math.max(0.0, finiteOr(em.getRpm(), u.unitIdleRpm));
            double limiter = Math.max(1200.0, finiteOr(u.unitLimiterRpm, u.unitRedlineRpm + 200.0));
            if (rpm > limiter * 1.015) {
                rpm = limiter * 1.015;
                em.forceRpm(rpm);
            }
            boolean unitFuelCut = em.isFuelCut();
            double tq = finiteOr(em.getShaftTorqueAvailableNm(), 0.0);
            if (customRuntime != null && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                TurboDynamicResult tr = updatePerTurboDynamics(customRuntime, u.turboSpoolState01, throttle01, rpm, dt);
                tq *= tr.torqueScale();
                u.turboSpool01 = tr.spool01();
                u.turboBoostBar = tr.boostBar();
            } else {
                u.turboSpool01 = clamp(finiteOr(em.getTurboSpool(), 0.0), 0.0, 1.5);
                u.turboBoostBar = finiteOr(em.getBoostBarGauge(), 0.0);
            }
            tq *= applyForcedInductionMechanicalLimits(
                    u,
                    dt,
                    rpm,
                    tq,
                    u.turboBoostBar,
                    u.turboSpool01,
                    Math.max(20.0, 0.5 * (em.getCoolantTempK() + em.getOilTempK()) - 273.15)
            );
            tq = applyEcuArbitration(tq, throttle01, brake01, false, rpm, customRuntime, false, u.unitRedlineRpm, u.unitLimiterRpm);
            tq *= vvtVvlTorqueScale(rpm, throttle01, customRuntime != null ? customRuntime.vvtMode : "none");
            tq *= cylinderImbalanceScale(simTime, rpm, Math.max(1, u.unitCylinders), customRuntime != null ? customRuntime.cylinderImbalance01 : 0.01);
            tq *= clamp(finiteOr(u.unitCombustionTorqueScale, 1.0), 0.35, 5.0);
            if (throttle01 > 0.02 && !(unitFuelCut && rpm >= limiter * 0.97)) {
                double targetNm = perUnitTorqueTargetNm(u, rpm) * throttle01;
                double blend = tq >= 0.0 ? 0.70 : 0.90;
                tq = (1.0 - blend) * tq + blend * Math.max(0.0, targetNm);
            }
            if (rpm >= limiter * 0.995 && tq > 0.0) {
                tq *= clamp(1.0 - 6.5 * (rpm / Math.max(1.0, limiter) - 0.995), 0.0, 1.0);
                if (rpm >= limiter * 1.005) tq = 0.0;
                unitFuelCut = true;
            }
            double omega = rpm * (2.0 * Math.PI) / 60.0;
            tq *= applyUnitMechanicalLimits(
                    u,
                    dt,
                    rpm,
                    tq,
                    tq * omega,
                    Math.max(20.0, 0.5 * (em.getCoolantTempK() + em.getOilTempK()) - 273.15),
                    false,
                    false
            );
            if (em.isBlown()) {
                u.mechFailed = true;
                u.mechFailedPart = em.getBlownPart() == null ? "ENGINE_INTERNAL" : em.getBlownPart();
                tq = 0.0;
                unitFuelCut = true;
            }
            u.lastRpm = rpm;
            u.lastShaftTorqueNm = u.mechFailed ? 0.0 : tq;
            u.lastNetTorqueNm = u.mechFailed ? 0.0 : finiteOr(em.state().torque, tq - loadNm);
            u.lastHp = Math.max(0.0, u.lastShaftTorqueNm * rpm / 7127.0);
            u.lastFuelCut = unitFuelCut || u.mechFailed;
        }

        private double dynoLoadForParams(EngineParameters p, double rpm, double throttle01, double brake01, double dt) {
            double displacementL = Math.max(0.10, finiteOr(p != null ? p.displacementM3() * p.cylinderCount() * 1000.0 : Double.NaN, 2.0));
            double redline = Math.max(1500.0, finiteOr(p != null ? p.redlineRpm() : Double.NaN, 7000.0));
            double limiter = Math.max(redline + 50.0, finiteOr(p != null ? p.limiterRpm() : Double.NaN, redline + 250.0));
            double boost = Math.max(0.0, finiteOr(p != null && p.induction() != null ? p.induction().maxBoostBar() : Double.NaN, 0.0));
            double peakTq = Math.max(45.0, displacementL * (115.0 + 45.0 * Math.min(2.5, boost)));
            double rpm01 = clamp(finiteOr(rpm, 0.0) / redline, 0.0, 1.35);
            double rolling = 9.0 + 0.08 * peakTq + 0.16 * peakTq * rpm01 * rpm01;
            double sweepLoad = (0.04 + 0.16 * throttle01) * peakTq;
            double brakeLoad = brake01 * peakTq * 1.20;
            double baseLoad = rolling + sweepLoad + brakeLoad;
            double accelRpmPerS = Double.isFinite(dynoPrevRpm) ? (finiteOr(rpm, 0.0) - dynoPrevRpm) / Math.max(1e-4, finiteOr(dt, 1.0 / 60.0)) : 500.0;
            dynoPrevRpm = finiteOr(rpm, 0.0);
            dynoAdaptiveLoadScale = adaptiveDynoLoadScale(dynoAdaptiveLoadScale, accelRpmPerS, rpm, limiter, throttle01, brake01, dt);
            double adapted = baseLoad * dynoAdaptiveLoadScale;
            if (throttle01 > 0.10 && brake01 < 0.05 && rpm < limiter * 1.02) {
                double limiter01 = clamp(finiteOr(rpm, 0.0) / limiter, 0.0, 1.02);
                double capFrac = 0.06 + 0.84 * Math.pow(Math.min(1.0, limiter01), 1.85);
                double cap = peakTq * capFrac;
                adapted = Math.min(adapted, cap);
            }
            return clamp(adapted, 0.0, 250_000.0);
        }

        private double dynoLoadForUnit(PowerUnitRuntime u, double rpm, double throttle01, double brake01, double dt) {
            if (u == null) return 0.0;
            double peakTq = Math.max(40.0, finiteOr(u.unitPeakTorqueNm, Math.max(50.0, u.unitDisplacementL * 120.0)));
            double redline = Math.max(1500.0, finiteOr(u.unitRedlineRpm, 7000.0));
            double limiter = Math.max(redline + 50.0, finiteOr(u.unitLimiterRpm, redline + 250.0));
            double rpm01 = clamp(finiteOr(rpm, 0.0) / redline, 0.0, 1.35);
            String type = u.type == null ? "" : u.type.toLowerCase(Locale.ROOT);
            double typeMul = type.contains("elec") || type.contains("ev") || type.contains("motor") ? 0.85 : (type.contains("steam") ? 1.15 : 1.0);
            double rolling = typeMul * (8.0 + 0.07 * peakTq + 0.15 * peakTq * rpm01 * rpm01);
            double sweepLoad = typeMul * (0.04 + 0.16 * throttle01) * peakTq;
            double brakeLoad = brake01 * peakTq * 1.20;
            double baseLoad = rolling + sweepLoad + brakeLoad;
            double accelRpmPerS = Double.isFinite(u.dynoPrevRpm) ? (finiteOr(rpm, 0.0) - u.dynoPrevRpm) / Math.max(1e-4, finiteOr(dt, 1.0 / 60.0)) : 500.0;
            u.dynoPrevRpm = finiteOr(rpm, 0.0);
            u.dynoAdaptiveLoadScale = adaptiveDynoLoadScale(u.dynoAdaptiveLoadScale, accelRpmPerS, rpm, limiter, throttle01, brake01, dt);
            double adapted = baseLoad * u.dynoAdaptiveLoadScale;
            if (throttle01 > 0.10 && brake01 < 0.05 && rpm < limiter * 1.02) {
                double limiter01 = clamp(finiteOr(rpm, 0.0) / limiter, 0.0, 1.02);
                double capFrac = 0.06 + 0.84 * Math.pow(Math.min(1.0, limiter01), 1.85);
                double cap = peakTq * typeMul * capFrac;
                adapted = Math.min(adapted, cap);
            }
            return clamp(adapted, 0.0, 250_000.0);
        }

        private double adaptiveDynoLoadScale(double currentScale,
                                             double accelRpmPerS,
                                             double rpm,
                                             double limiter,
                                             double throttle01,
                                             double brake01,
                                             double dt) {
            double scale = clamp(finiteOr(currentScale, 1.0), 0.05, 1.0);
            double rpm01 = clamp(finiteOr(rpm, 0.0) / Math.max(1.0, finiteOr(limiter, 7200.0)), 0.0, 1.2);
            double target = 1.0;
            if (throttle01 > 0.20 && brake01 < 0.05) {
                if (rpm01 >= 0.985) {
                    // Once the rev limiter region is reached, dyno load should not become
                    // the thing holding RPM down. Let fuel cut/limiter logic define the ceiling.
                    target = 0.42;
                } else {
                    double desiredAccel = rpm01 < 0.70 ? 420.0 : (rpm01 < 0.90 ? 260.0 : 120.0);
                    if (accelRpmPerS < desiredAccel) {
                        double deficit01 = clamp((desiredAccel - accelRpmPerS) / Math.max(1.0, desiredAccel), 0.0, 1.0);
                        double lowRpmAssist = clamp((0.985 - rpm01) / 0.985, 0.0, 1.0);
                        target = 1.0 - (0.92 * deficit01 * lowRpmAssist);
                    }
                }
            }
            if (throttle01 <= 0.05 || brake01 >= 0.05) target = 1.0;
            double tau = target < scale ? 0.045 : 0.35;
            double a = 1.0 - Math.exp(-Math.max(0.0, finiteOr(dt, 1.0 / 60.0)) / tau);
            return clamp(scale + (target - scale) * a, 0.05, 1.0);
        }

        private void resetForCar(String displayName) {
            resetForCar(displayName, Double.NaN, Double.NaN, Double.NaN, null, activeTrackId);
        }

        private void resetForCar(String displayName, double guiStartX, double guiStartY, double guiStartHeadingRad) {
            resetForCar(displayName, guiStartX, guiStartY, guiStartHeadingRad, null, activeTrackId);
        }

        private void resetForCar(String displayName, double guiStartX, double guiStartY, double guiStartHeadingRad, String requestedModelId, int trackId) {
            String requested = displayName == null ? "" : displayName.trim();
            CarPreset selected = presets.get(requested);
            if (selected == null && !requested.isBlank()) {
                for (Map.Entry<String, CarPreset> e : presets.entrySet()) {
                    if (e.getKey() != null && e.getKey().equalsIgnoreCase(requested)) {
                        selected = e.getValue();
                        break;
                    }
                }
            }
            CustomRuntimeConfig custom = null;
            if (selected == null && requestedModelId != null && !requestedModelId.isBlank()) {
                custom = loadCustomRuntimeConfig(requested, requestedModelId);
            }
            if (custom == null && selected == null) {
                custom = loadCustomRuntimeConfig(requested, null);
            }
            String fallbackReason = "";
            if (selected == null && custom == null) {
                if (requestedModelId != null && !requestedModelId.isBlank()) {
                    fallbackReason = "Requested custom model id \"" + requestedModelId + "\" was not found in saved custom models; defaulted to Bugatti Chiron.";
                } else if (requested != null && !requested.isBlank()) {
                    fallbackReason = "Requested car \"" + requested + "\" was not found as OEM preset and no matching active custom model was loaded; defaulted to Bugatti Chiron.";
                } else {
                    fallbackReason = "No car was requested at init; defaulted to Bugatti Chiron.";
                }
            }
            if (selected == null) selected = presets.get("Bugatti Chiron");
            lastFallbackReason = fallbackReason;
            preset = selected;
            customRuntime = custom;
            activeTrackId = Math.max(0, trackId);


            EngineSpec spec;
            EngineParameters params;
            VehicleConfig vehicle;
            DrivetrainConfig dtCfg;
            if (customRuntime != null && customRuntime.valid) {
                spec = customRuntime.engineSpec;
                params = customRuntime.engineParams;
                vehicle = customRuntime.vehicleConfig;
                dtCfg = customRuntime.drivetrainConfig;
            } else {
                spec = EngineDefaults.defaultSpec(preset.engineKind);
                params = EngineDefaults.defaultsFor(spec, 0.0, true);
                vehicle = PhysicsVehicleFactory.vehicleForDisplayName(preset.displayName, preset.engineKind);
                dtCfg = PhysicsVehicleFactory.drivetrainForDisplayName(preset.displayName, preset.engineKind, params);
            }
            if (careerSetup != null) {
                vehicle = careerSetup.apply(vehicle);
                dtCfg = careerSetup.apply(dtCfg);
            }
            model = new EngineModel(params, random);
            drivetrain = new DrivetrainModel(dtCfg, vehicle);
            activeParams = params;
            activeVehicle = vehicle;
            activeDrivetrain = dtCfg;
            configurePowerUnitRuntimes();
            applyAssistTuneForCar(customRuntime != null && customRuntime.valid ? customRuntime.modelName : preset.displayName);
            bugattiTopSpeedMode = false;
            drivetrain.setChironTopSpeedMode(false);
            DrivetrainModel.DurabilityProfile oemDurability = customRuntime != null ? customRuntime.durabilityProfile : oemDurabilityProfileForCar(preset.displayName);
            drivetrain.configureDurabilityProfile(oemDurability, careerSetup == null ? 1.0 : careerSetup.springs());
            if (careerSetup != null) {
                drivetrain.restoreCareerDamage(careerSetup.damage());
                if ((careerSetup.damage() & 2) != 0) model.restoreCareerFailure();
            }
            drivetrain.setGear(1);
            drivetrain.setVehicleSpeedMps(0.0);

            drivetrainLoadTorqueNm = 0.0;
            commandedDriveTorqueNm = 0.0;
            electric.reset();
            evLastShaftRpm = 0.0;
            rotaryCoreTempC = 95.0;
            wankelRpm = Math.max(700.0, activeParams != null ? activeParams.idleRpmTarget() : 900.0);
            wankelCoreThetaRad = 0.0;
            wankelLimiterHoldS = 0.0;
            wankelLastShaftTorqueNm = 0.0;
            wankelLastNetTorqueNm = 0.0;
            wankelFuelCut = false;
            independentEngineRpm = 0.0;
            independentNetTorqueNm = 0.0;
            independentEvMechPowerW = Double.NaN;
            independentFuelCut = false;
            independentTurboSpool01 = 0.0;
            independentTurboBoostBar = 0.0;
            customTurboSpoolState01 = null;
            customTurboSpool01 = 0.0;
            customTurboBoostBar = 0.0;
            simTime = 0.0;
            x = Double.isFinite(guiStartX) ? guiStartX : (Double.isFinite(x) ? x : preset.startX);
            y = Double.isFinite(guiStartY) ? guiStartY : (Double.isFinite(y) ? y : preset.startY);
            headingRad = wrapAngle(Double.isFinite(guiStartHeadingRad) ? guiStartHeadingRad : (Double.isFinite(headingRad) ? headingRad : preset.startHeadingRad));
            input.reset();
            input.gear = drivetrain.getGear();
            input.motorGears = null;
            input.motorGearCommandPending = false;
            lastInputNanos = clock.getAsLong();
            lastSteerInputNanos = lastInputNanos;
            lastShiftNanos = 0L;
        }

        private void applyAssistTuneForCar(String displayName) {
            String v = displayName == null ? "" : displayName.toLowerCase(Locale.ROOT);
            boolean isChiron = v.contains("bugatti") || v.contains("chiron");
            if (isChiron) {
                // Use the same physics assists path as other high-performance street cars.
                drivetrain.setChironAssistProfile(false);
                drivetrain.setTractionControlEnabled(true);
                drivetrain.setAbsEnabled(true);
                drivetrain.setTcSlipThreshold(0.09);
                drivetrain.setAbsSlipThreshold(0.12);
                return;
            }
            boolean isHuracan = v.contains("lamborghini") || v.contains("huracan");
            if (isHuracan) {
                // Huracan is locked to TC ON by request.
                drivetrain.setChironAssistProfile(false);
                drivetrain.setTractionControlEnabled(true);
                drivetrain.setAbsEnabled(true);
                drivetrain.setTcSlipThreshold(0.09);
                drivetrain.setAbsSlipThreshold(0.12);
                return;
            }
            boolean isCorolla = v.contains("corolla");
            if (isCorolla) {
                // Corolla street tune: TRAC/VSC + ABS on with conservative slip targets.
                drivetrain.setChironAssistProfile(false);
                drivetrain.setTractionControlEnabled(true);
                drivetrain.setAbsEnabled(true);
                drivetrain.setTcSlipThreshold(0.10);
                drivetrain.setAbsSlipThreshold(0.14);
                return;
            }
            // Preserve existing behavior for other cars.
            drivetrain.setChironAssistProfile(false);
            drivetrain.setTractionControlEnabled(false);
            drivetrain.setAbsEnabled(false);
            drivetrain.setTcSlipThreshold(0.12);
            drivetrain.setAbsSlipThreshold(0.15);
        }


        private DrivetrainModel.DurabilityProfile oemDurabilityProfileForCar(String displayName) {
            String v = displayName == null ? "" : displayName.toLowerCase(Locale.ROOT);
            if (v.contains("bugatti") || v.contains("chiron")) {
                // Chiron-specific durability envelope: prevent unrealistic rear suspension breakage
                // under launch/braking loads while preserving vehicle mass/handling model.
                Map<String, String> mats = new HashMap<>();
                Map<String, Double> dims = new HashMap<>();
                mats.put("tire_front_material", "aramid reinforced radial");
                mats.put("tire_rear_material", "aramid reinforced radial");
                mats.put("suspension_front_material", "forged steel");
                mats.put("suspension_rear_material", "forged steel");
                mats.put("clutch_material", "carbon-carbon");
                mats.put("gearbox_material", "case-hardened steel");
                mats.put("differential_material", "chromoly steel");
                mats.put("driveshaft_material", "chromoly steel");
                mats.put("axle_front_material", "chromoly steel");
                mats.put("axle_rear_material", "chromoly steel");
                mats.put("bearing_front_material", "hybrid ceramic");
                mats.put("bearing_rear_material", "hybrid ceramic");
                mats.put("brake_front_material", "carbon-ceramic");
                mats.put("brake_rear_material", "carbon-ceramic");

                dims.put("tire_front_tread_depth_mm", 7.2);
                dims.put("tire_rear_tread_depth_mm", 7.0);
                dims.put("suspension_front_strut_diameter_mm", 26.0);
                dims.put("suspension_rear_strut_diameter_mm", 29.0);
                dims.put("clutch_disc_diameter_mm", 272.0);
                dims.put("clutch_disc_count", 3.0);
                dims.put("gearbox_face_width_mm", 34.0);
                dims.put("differential_ring_diameter_mm", 258.0);
                dims.put("driveshaft_outer_diameter_mm", 98.0);
                dims.put("driveshaft_wall_thickness_mm", 5.2);
                dims.put("axle_front_diameter_mm", 36.0);
                dims.put("axle_rear_diameter_mm", 38.0);
                dims.put("bearing_front_bore_mm", 46.0);
                dims.put("bearing_rear_bore_mm", 48.0);
                dims.put("bearing_front_element_mm", 11.0);
                dims.put("bearing_rear_element_mm", 11.5);
                dims.put("brake_front_disc_diameter_mm", 420.0);
                dims.put("brake_rear_disc_diameter_mm", 400.0);
                dims.put("brake_front_disc_thickness_mm", 38.0);
                dims.put("brake_rear_disc_thickness_mm", 36.0);
                dims.put("brake_bias_front_frac", 0.58);
                return new DrivetrainModel.DurabilityProfile(
                        "ultra-high-performance street",
                        285.0, 355.0,
                        2.8, 2.9,
                        "double wishbone", "double wishbone",
                        130_000.0, 185_000.0,
                        "carbon fiber monocoque", 5.8,
                        mats, dims
                );
            }
            if (v.contains("lamborghini") || v.contains("huracan")) {
                // Prevent unrealistic immediate front-suspension failure under normal hard braking.
                // Uses Huracan-specific geometry/tire/suspension assumptions and only affects durability limits.
                return new DrivetrainModel.DurabilityProfile(
                        "ultra-high-performance street",
                        245.0, 305.0,
                        2.3, 2.4,
                        "double wishbone reinforced", "double wishbone reinforced",
                        140_000.0, 150_000.0,
                        "high-strength steel", 2.8
                );
            }
            return null;
        }

        private void maybeAutoShift(long nowNanos, double throttle01, double brake01) {
            if (!input.autoShift) return;
            double engineRpm = effectiveEngineRpm(customRuntime != null && customRuntime.valid && customRuntime.electricMode);
            if (!Double.isFinite(engineRpm) || activeParams == null || activeDrivetrain == null) return;
            if (customRuntime != null && customRuntime.valid && customRuntime.electricMode) return;
            if (drivetrain != null && drivetrain.isCvtLike()) return;
            if ((nowNanos - lastShiftNanos) < 350_000_000L) return;
            int gear = drivetrain.getGear();
            int maxGear = activeDrivetrain.maxGear();
            double speed = Math.max(0.0, drivetrain.getVehicleSpeedMps());
            boolean shiftBusy = drivetrain.isShiftActive();
            boolean allowUpshift = !shiftBusy;
            boolean allowDownshift = !shiftBusy;

            double rpm = engineRpm;
            double redline = Math.max(1500.0, activeParams.redlineRpm());
            double idle = Math.max(500.0, activeParams.idleRpmTarget());
            double wheelRadius = Math.max(1e-6, activeVehicle != null ? activeVehicle.speedReferenceRadiusM() : 0.35);
            double wheelOmega = speed / wheelRadius;
            double ratio = activeDrivetrain.totalRatioForGear(Math.max(1, gear));
            double coupledRpm = wheelOmega * ratio * 60.0 / (2.0 * Math.PI);
            if (!Double.isFinite(coupledRpm)) coupledRpm = 0.0;

            boolean driveDemand = throttle01 > 0.12 && brake01 < 0.08;
            boolean engineProtectionShift = brake01 < 0.08 && coupledRpm >= redline * 1.02;
            if (gear > 0 && gear < maxGear && allowUpshift && (driveDemand || engineProtectionShift)) {
                double upRpm = redline * (throttle01 > 0.65 ? 0.94 : 0.90);
                // Shift selection follows road-coupled RPM. Engine RPM can rise from tire spin,
                // clutch slip, or limiter bounce; using it here causes up/down hunting.
                double upshiftSignalRpm = coupledRpm;
                boolean enoughRoadSpeedForUpshift = speed > 1.5 || coupledRpm > (idle * 1.40);
                boolean requestUpshift = enoughRoadSpeedForUpshift && upshiftSignalRpm >= upRpm;
                if (!requestUpshift && throttle01 > 0.70 && gear == (maxGear - 1) && speed > 40.0) {
                    // High-gear fallback: if top-but-one gear plateaus below redline, allow shift to top gear.
                    // This avoids long 6th-gear hangs where the engine cannot reach nominal redline shift RPM.
                    double ratioNow = Math.max(1e-6, activeDrivetrain.totalRatioForGear(gear));
                    double ratioNext = Math.max(1e-6, activeDrivetrain.totalRatioForGear(gear + 1));
                    double nextCoupledRpm = coupledRpm * (ratioNext / ratioNow);
                    boolean inUpperBand = upshiftSignalRpm >= redline * 0.70;
                    boolean nextGearUsable = nextCoupledRpm >= (idle + 1200.0);
                    requestUpshift = inUpperBand && nextGearUsable;
                }
                if (requestUpshift) {
                    drivetrain.shiftUp();
                    lastShiftNanos = nowNanos;
                    return;
                }
            }
            if (gear > 1 && allowDownshift) {
                double ratioNow = Math.max(1e-6, Math.abs(activeDrivetrain.totalRatioForGear(gear)));
                double ratioLower = Math.max(1e-6, Math.abs(activeDrivetrain.totalRatioForGear(gear - 1)));
                double lowerCoupledRpm = coupledRpm * (ratioLower / ratioNow);
                double downRpm;
                if (throttle01 > 0.65 && brake01 < 0.08) {
                    downRpm = Math.max(idle + 900.0, redline * 0.46);
                } else if (throttle01 > 0.12 && brake01 < 0.08) {
                    downRpm = Math.max(idle + 650.0, redline * 0.38);
                } else if (brake01 > 0.05) {
                    downRpm = Math.max(idle + 350.0, redline * 0.30);
                } else {
                    downRpm = Math.max(idle + 300.0, redline * 0.27);
                }
                double lowerGearLimit = redline * (throttle01 > 0.12 && brake01 < 0.08 ? 0.92 : 0.86);
                boolean lowerGearSafe = lowerCoupledRpm < lowerGearLimit;
                if (coupledRpm < downRpm && lowerGearSafe) {
                    drivetrain.shiftDown();
                    lastShiftNanos = nowNanos;
                }
            }
        }

        private double effectiveEngineRpm(boolean evMode) {
            if (!powerUnitRuntimes.isEmpty()) {
                double maxRpm = 0.0;
                for (PowerUnitRuntime u : powerUnitRuntimes) {
                    if (u == null) continue;
                    maxRpm = Math.max(maxRpm, Math.max(0.0, finiteOr(u.lastRpm, 0.0)));
                }
                return maxRpm;
            }
            if (customRuntime != null && customRuntime.valid) {
                if (evMode) return finiteOr(evLastShaftRpm, model.getRpm());
                if (customRuntime.rotaryMode) return finiteOr(wankelRpm, model.getRpm());
            }
            return model.getRpm();
        }

        private double applyEcuArbitration(double torqueNm, double throttle01, double brake01, boolean shiftActive, double rpm, CustomRuntimeConfig cfg) {
            double redline = Math.max(1200.0, activeParams != null ? activeParams.redlineRpm() : 7000.0);
            double limiter = Math.max(redline, activeParams != null ? activeParams.limiterRpm() : redline + 250.0);
            return applyEcuArbitration(torqueNm, throttle01, brake01, shiftActive, rpm, cfg, cfg != null && cfg.electricMode, redline, limiter);
        }

        private double applyEcuArbitration(double torqueNm,
                                           double throttle01,
                                           double brake01,
                                           boolean shiftActive,
                                           double rpm,
                                           CustomRuntimeConfig cfg,
                                           boolean electricUnit,
                                           double unitRedlineRpm,
                                           double unitLimiterRpm) {
            double t = torqueNm;
            double redline = Math.max(1200.0, finiteOr(unitRedlineRpm, activeParams != null ? activeParams.redlineRpm() : 7000.0));
            double rpm01 = clamp(rpm / redline, 0.0, 1.4);
            // Keep signed physical torque behavior intact.
            // Only gate positive drive torque by driver demand.
            if (t > 0.0) {
                double demandGate = clamp(throttle01, 0.0, 1.0);
                t *= demandGate;
            }
            if (shiftActive && !electricUnit) t *= 0.10;
            else if (shiftActive) t *= 0.82;
            if (brake01 > 0.05 && !electricUnit) t *= clamp(1.0 - 0.85 * brake01, 0.10, 1.0);
            if (!electricUnit) {
                double limiter = Math.max(redline, finiteOr(unitLimiterRpm, activeParams != null ? activeParams.limiterRpm() : redline + 250.0));
                if (rpm >= limiter - 50.0 && t > 0.0) t = 0.0;
            }
            // Soft high-rpm torque taper for stability and realistic top-end falloff.
            if (!electricUnit && rpm01 > 0.96) {
                double k = clamp((rpm01 - 0.96) / 0.18, 0.0, 1.0);
                t *= (1.0 - 0.22 * k);
            }
            return t;
        }

        private record UnitStepSummary(double rpm,
                                       double shaftTorqueNm,
                                       double netTorqueNm,
                                       double evMechPowerW,
                                       boolean fuelCut,
                                       double globalRatio,
                                       double[] wheelDriveWeights) {
            UnitStepSummary(double rpm, double shaftTorqueNm, double netTorqueNm, double evMechPowerW, boolean fuelCut) {
                this(rpm, shaftTorqueNm, netTorqueNm, evMechPowerW, fuelCut, 1.0, null);
            }
        }

        private void configurePowerUnitRuntimes() {
            powerUnitRuntimes.clear();
            independentEngineRpm = 0.0;
            independentNetTorqueNm = 0.0;
            independentEvMechPowerW = Double.NaN;
            independentFuelCut = false;
            independentTurboSpool01 = 0.0;
            independentTurboBoostBar = 0.0;
            if (customRuntime == null || !customRuntime.valid || customRuntime.powerUnits == null || customRuntime.powerUnits.length == 0) return;
            double totalWeight = 0.0;
            for (PowerUnitInput in : customRuntime.powerUnits) {
                if (in == null) continue;
                int c = Math.max(1, in.count);
                int dw = in.drivenWheels <= 1 ? 1 : (in.drivenWheels >= 4 ? 4 : 2);
                totalWeight += c * Math.max(1, dw);
            }
            if (totalWeight <= 1e-9) return;
            EngineModel displayModel = null;
            double baseMaterialStrength = EngineMaterials.engineMaterialStrengthFactor(activeParams != null ? activeParams.material() : null);
            for (PowerUnitInput in : customRuntime.powerUnits) {
                if (in == null) continue;
                int c = Math.max(1, in.count);
                int dw = in.drivenWheels <= 1 ? 1 : (in.drivenWheels >= 4 ? 4 : 2);
                double share = Math.max(1, dw) / totalWeight;
                String type = in.type == null ? "piston" : in.type.toLowerCase(Locale.ROOT);
                for (int i = 0; i < c; i++) {
                    PowerUnitRuntime u = new PowerUnitRuntime();
                    u.type = type;
                    u.loadShare = share;
                    u.gear = Math.max(1, drivetrain != null ? drivetrain.getGear() : 1);
                    u.clutchEngagement01 = 1.0;
                    u.gearRatios = (in.gearRatios != null && in.gearRatios.length > 0) ? Arrays.copyOf(in.gearRatios, in.gearRatios.length) : null;
                    u.finalDriveRatio = Math.max(0.1, finiteOr(in.finalDriveRatio, 1.0));
                    u.cvtLike = in.cvtLike;
                    u.cvtRatioInitialized = false;
                    u.cvtTotalRatioState = Double.NaN;
                    if (u.cvtLike) {
                        u.gear = 1;
                        u.pendingGear = -1;
                        u.shiftTimerS = 0.0;
                        u.shiftTimeSeconds = 0.0;
                    } else {
                        u.shiftTimeSeconds = clamp(finiteOr(in.shiftTimeSeconds, 0.10), 0.03, 0.60);
                    }
                    u.animElementCount = Math.max(1, in.animElementCount);
                    u.unitCylinders = Math.max(1, in.cylinders);
                    u.unitRotorCount = Math.max(0, in.rotorCount);
                    u.unitDisplacementL = Math.max(0.10, in.displacementL);
                    u.unitPeakTorqueNm = Math.max(20.0, in.peakTorqueNm);
                    u.unitPeakPowerKw = Math.max(1.0, in.peakPowerKw);
                    u.unitPeakPowerRpm = Math.max(500.0, in.peakPowerRpm);
                    u.unitPeakTorqueRpmStart = Math.max(0.0, in.peakTorqueRpmStart);
                    u.unitPeakTorqueRpmEnd = Math.max(0.0, in.peakTorqueRpmEnd);
                    u.unitInductionType = in.inductionType == null ? "na" : in.inductionType.toLowerCase(Locale.ROOT);
                    u.fiStrengthFactor = EngineMaterials.forcedInductionMaterialStrengthFactor(in.forcedInductionMaterialDescriptor);
                    u.fiHousingThicknessMm = Math.max(1.0, finiteOr(in.forcedInductionHousingThicknessMm, 4.0));
                    u.fiShaftDiameterMm = Math.max(2.0, finiteOr(in.forcedInductionShaftDiameterMm, 9.0));
                    u.fiWheelOrRotorDiameterMm = Math.max(20.0, finiteOr(in.forcedInductionWheelOrRotorDiameterMm, 58.0));
                    u.fiDriveRatio = clamp(finiteOr(in.forcedInductionDriveRatio, 1.0), 0.5, 4.5);
                    u.fiMaxRotorRpm = clamp(finiteOr(in.forcedInductionMaxRotorRpm, 22_000.0), 5_000.0, 120_000.0);
                    u.fiStress01 = 0.0;
                    u.fiDamage01 = 0.0;
                    u.fiFailed = false;
                    u.fiFailedPart = "NONE";
                    u.unitIdleRpm = Math.max(300.0, in.idleRpm);
                    u.unitTorqueStartRpm = Math.max(0.0, in.torqueStartRpm);
                    u.unitRedlineRpm = Math.max(u.unitIdleRpm + 800.0, in.redlineRpm);
                    u.unitLimiterRpm = Math.max(u.unitRedlineRpm, in.limiterRpm);
                    u.mechFailed = false;
                    u.mechFailedPart = "NONE";
                    u.mechStress01 = 0.0;
                    u.mechDamage01 = 0.0;
                    boolean rotaryUnit = type.contains("rot");
                    boolean electricUnit = type.contains("elec") || type.contains("ev") || type.contains("motor");
                    boolean steamUnit = type.contains("steam");
                    double unitMaterialStrength = clamp(finiteOr(in.materialStrengthFactor, baseMaterialStrength), 0.72, 1.38);
                    double baseIceCap = steamUnit
                            ? realisticSteamRpmCap(u.unitDisplacementL, u.unitCylinders, in.steamBoilerPressureBar)
                            : (rotaryUnit
                            ? realisticRotaryRedlineCap(u.unitDisplacementL, Math.max(1, u.unitRotorCount))
                            : realisticIceRedlineCap(u.unitDisplacementL, u.unitCylinders));
                    u.unitRedlineRpm = Math.min(u.unitRedlineRpm, baseIceCap);
                    u.unitLimiterRpm = Math.min(Math.max(u.unitRedlineRpm, u.unitLimiterRpm), u.unitRedlineRpm + (steamUnit ? 1000.0 : 1600.0));
                    u.mechRpmLimit = u.unitLimiterRpm;
                    u.mechTorqueLimitNm = Math.max(80.0, u.unitPeakTorqueNm * (steamUnit ? 1.80 : (rotaryUnit ? 1.42 : 1.58)));
                    u.mechPowerLimitKw = Math.max(20.0, u.unitPeakPowerKw * (steamUnit ? 1.58 : (rotaryUnit ? 1.36 : 1.52)));
                    u.mechThermalLimitC = steamUnit ? 300.0 : (rotaryUnit ? 195.0 : 225.0);
                    if (u.unitInductionType.contains("turbo")) {
                        double mat = clamp(finiteOr(u.fiStrengthFactor, 1.0), 0.60, 1.60);
                        u.fiRpmLimit = clamp(100_000.0 * Math.pow(58.0 / Math.max(20.0, u.fiWheelOrRotorDiameterMm), 0.92) * (0.90 + 0.22 * mat), 70_000.0, 220_000.0);
                        u.fiTorqueLimitNm = Math.max(220.0, (260.0 + 22.0 * u.fiShaftDiameterMm + 28.0 * u.fiHousingThicknessMm + 2.2 * u.fiWheelOrRotorDiameterMm) * mat);
                        u.fiBoostLimitBar = clamp((1.05 + 0.19 * u.fiHousingThicknessMm + 0.055 * u.fiShaftDiameterMm) * (0.82 + 0.34 * mat), 0.7, 5.5);
                        u.fiThermalLimitC = clamp(760.0 * (0.85 + 0.30 * mat), 620.0, 1100.0);
                    } else if (u.unitInductionType.contains("super")) {
                        double mat = clamp(finiteOr(u.fiStrengthFactor, 1.0), 0.60, 1.60);
                        u.fiRpmLimit = clamp(u.fiMaxRotorRpm * (0.88 + 0.22 * mat), 6_000.0, 130_000.0);
                        u.fiTorqueLimitNm = Math.max(220.0, (300.0 + 24.0 * u.fiShaftDiameterMm + 30.0 * u.fiHousingThicknessMm + 55.0 * Math.max(1.0, u.fiDriveRatio)) * mat);
                        u.fiBoostLimitBar = clamp((0.95 + 0.16 * u.fiHousingThicknessMm + 0.04 * u.fiShaftDiameterMm) * (0.84 + 0.32 * mat), 0.6, 4.5);
                        u.fiThermalLimitC = clamp(300.0 * (0.86 + 0.22 * mat), 220.0, 520.0);
                    } else {
                        u.fiRpmLimit = 100_000.0;
                        u.fiTorqueLimitNm = 1_400.0;
                        u.fiBoostLimitBar = 99.0;
                        u.fiThermalLimitC = 1_000.0;
                    }
                    // Scale generic combustion model output toward requested per-unit peak torque.
                    // This keeps custom multi-motor ICE units aligned with builder torque targets.
                    double basePerL = (u.unitInductionType.contains("turbo") || u.unitInductionType.contains("super")) ? 170.0 : 120.0;
                    double baselinePeakNm = Math.max(40.0, basePerL * Math.max(0.10, u.unitDisplacementL));
                    u.unitCombustionTorqueScale = clamp(u.unitPeakTorqueNm / baselinePeakNm, 0.35, 5.0);
                    u.wheelMask = wheelMaskForPowerUnit(in, i, c);
                    if (rotaryUnit) {
                        if (u.unitRotorCount <= 0) u.unitRotorCount = Math.max(1, u.animElementCount);
                        u.wankelRpm = Math.max(700.0, activeParams != null ? activeParams.idleRpmTarget() : 900.0);
                        u.mechRpmLimit *= (0.96 + 0.08 * unitMaterialStrength);
                        u.mechTorqueLimitNm *= (0.94 + 0.18 * unitMaterialStrength);
                        u.mechPowerLimitKw *= (0.95 + 0.16 * unitMaterialStrength);
                        u.mechThermalLimitC += 20.0 * (unitMaterialStrength - 1.0);
                    } else if (electricUnit) {
                        u.evUnitBatteryKWh = Math.max(1.0, in.evBatteryKWh);
                        u.evUnitNominalVdc = Math.max(120.0, in.evNominalVdc);
                        u.evUnitMotorEfficiency01 = clamp(in.evMotorEfficiency01, 0.5, 1.0);
                        u.evUnitMaxBatteryCurrentA = Math.max(60.0, in.evMaxBatteryCurrentA);
                        u.evUnitKtNmPerA = Math.max(0.05, in.evKtNmPerA);
                        u.evUnitPeakTorqueNm = Math.max(40.0, in.evPeakTorqueNm);
                        u.evUnitPeakPowerKw = Math.max(5.0, in.evPeakPowerKw);
                        u.evUnitBaseRpm = Math.max(0.0, in.evBaseRpm);
                        u.evUnitMaxRpm = Math.max(u.evUnitBaseRpm + 500.0, in.evMaxRpm);
                        u.evUnitRegenTorqueNm = Math.max(0.0, in.evRegenTorqueNm);
                        u.evUnitInternalResistanceOhm = clamp(in.evInternalResistanceOhm, 0.005, 0.25);
                        u.evUnitTransmissionEfficiency01 = clamp(in.evTransmissionEfficiency01, 0.5, 1.0);
                        u.mechRpmLimit = realisticEvMaxRpmCap(u.evUnitPeakTorqueNm, u.evUnitPeakPowerKw);
                        u.evUnitMaxRpm = Math.min(u.evUnitMaxRpm, u.mechRpmLimit);
                        u.mechTorqueLimitNm = Math.max(60.0, u.evUnitPeakTorqueNm * (1.20 + 0.26 * clamp(u.evUnitMotorEfficiency01, 0.5, 1.0)));
                        u.mechPowerLimitKw = Math.max(10.0, u.evUnitPeakPowerKw * (1.18 + 0.18 * clamp(u.evUnitMotorEfficiency01, 0.5, 1.0)));
                        u.mechThermalLimitC = 170.0 + 38.0 * clamp(u.evUnitMotorEfficiency01, 0.5, 1.0);
                        u.mechRpmLimit *= (0.97 + 0.07 * unitMaterialStrength);
                        u.mechTorqueLimitNm *= (0.90 + 0.20 * unitMaterialStrength);
                        u.mechPowerLimitKw *= (0.92 + 0.18 * unitMaterialStrength);
                        u.mechThermalLimitC += 16.0 * (unitMaterialStrength - 1.0);
                    } else if (steamUnit) {
                        u.steamFuelType = in.steamFuelType == null ? "coal" : in.steamFuelType;
                        u.steamBoilerPressureBar = clamp(in.steamBoilerPressureBar, 0.5, 220.0);
                        u.steamBoilerVolumeL = clamp(in.steamBoilerVolumeL, 1.0, 900.0);
                        u.steamSuperheatC = clamp(in.steamSuperheatC, 0.0, 700.0);
                        u.steamCutoff01 = clamp(in.steamCutoff01, 0.05, 0.95);
                        u.steamExpanderEfficiency01 = clamp(in.steamExpanderEfficiency01, 0.10, 0.95);
                        u.steamMechanicalEfficiency01 = clamp(in.steamMechanicalEfficiency01, 0.10, 0.98);
                        u.steamCondenserEfficiency01 = clamp(in.steamCondenserEfficiency01, 0.0, 0.98);
                        u.steamBurnRate01 = clamp(in.steamBurnRate01, 0.10, 2.5);
                        u.steamWaterMassKg = clamp(in.steamWaterMassKg, 5.0, 1200.0);
                        u.steamMaxSteamTempC = clamp(in.steamMaxSteamTempC, 100.0, 900.0);
                        u.steamPressureStateBar = 0.78 * u.steamBoilerPressureBar;
                        u.steamTempStateC = clamp(100.0 + 7.0 * u.steamPressureStateBar + 0.3 * u.steamSuperheatC, 100.0, u.steamMaxSteamTempC);
                        u.steamWaterStateKg = u.steamWaterMassKg;
                        u.unitInertiaKgM2 = Math.max(0.10, u.unitInertiaKgM2 * 1.70);
                        u.unitRedlineRpm = Math.min(u.unitRedlineRpm, realisticSteamRpmCap(u.unitDisplacementL, u.unitCylinders, u.steamBoilerPressureBar));
                        u.unitLimiterRpm = Math.min(Math.max(u.unitRedlineRpm, u.unitLimiterRpm), u.unitRedlineRpm + 900.0);
                        u.mechRpmLimit = u.unitLimiterRpm * (0.95 + 0.08 * unitMaterialStrength);
                        u.mechTorqueLimitNm *= (0.96 + 0.24 * unitMaterialStrength);
                        u.mechPowerLimitKw *= (0.96 + 0.18 * unitMaterialStrength);
                        u.mechThermalLimitC = clamp(u.steamMaxSteamTempC + 40.0 + 14.0 * (unitMaterialStrength - 1.0), 220.0, 980.0);
                    } else {
                        EngineParameters unitParams = buildUnitEngineParameters(in);
                        u.unitParams = unitParams != null ? unitParams : activeParams;
                        u.combustionModel = new EngineModel(u.unitParams, random);
                        if (unitParams != null) {
                            u.unitCylinders = Math.max(1, unitParams.cylinderCount());
                            u.unitDisplacementL = Math.max(0.10, unitParams.displacementM3() * 1000.0);
                            u.unitIdleRpm = Math.max(300.0, unitParams.idleRpmTarget());
                            u.unitRedlineRpm = Math.max(u.unitIdleRpm + 800.0, unitParams.redlineRpm());
                            u.unitLimiterRpm = Math.max(u.unitRedlineRpm, unitParams.limiterRpm());
                            u.unitInertiaKgM2 = Math.max(0.02, finiteOr(unitParams.momentOfInertiaKgM2(), 0.14));
                            u.unitRedlineRpm = Math.min(u.unitRedlineRpm, realisticIceRedlineCap(u.unitDisplacementL, u.unitCylinders));
                            u.unitLimiterRpm = Math.min(Math.max(u.unitRedlineRpm, u.unitLimiterRpm), u.unitRedlineRpm + 1600.0);
                            double mat = clamp(
                                    0.50 * EngineMaterials.engineMaterialStrengthFactor(unitParams.material())
                                            + 0.50 * unitMaterialStrength,
                                    0.72,
                                    1.38
                            );
                            u.mechRpmLimit = u.unitLimiterRpm * (0.98 + 0.08 * mat);
                            u.mechTorqueLimitNm = Math.max(80.0, u.unitPeakTorqueNm * (1.45 + 0.22 * mat));
                            u.mechPowerLimitKw = Math.max(20.0, u.unitPeakPowerKw * (1.38 + 0.24 * mat));
                            u.mechThermalLimitC = 210.0 + 26.0 * mat;
                            if (!Double.isFinite(u.unitTorqueStartRpm) || u.unitTorqueStartRpm <= 0.0) {
                                u.unitTorqueStartRpm = Math.max(u.unitIdleRpm, u.unitIdleRpm + 0.22 * (u.unitRedlineRpm - u.unitIdleRpm));
                            }
                        }
                        if (customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                            u.turboSpoolState01 = new double[customRuntime.turboMaxBoostBar.length];
                        }
                        if (displayModel == null) displayModel = u.combustionModel;
                    }
                    powerUnitRuntimes.add(u);
                }
            }
            int[] wheelUsers = new int[4];
            for (PowerUnitRuntime u : powerUnitRuntimes) {
                if (u == null) continue;
                if ((u.wheelMask & 0b0001) != 0) wheelUsers[0]++;
                if ((u.wheelMask & 0b0010) != 0) wheelUsers[1]++;
                if ((u.wheelMask & 0b0100) != 0) wheelUsers[2]++;
                if ((u.wheelMask & 0b1000) != 0) wheelUsers[3]++;
            }
            for (PowerUnitRuntime u : powerUnitRuntimes) {
                if (u == null) continue;
                boolean shared = false;
                if ((u.wheelMask & 0b0001) != 0 && wheelUsers[0] > 1) shared = true;
                if ((u.wheelMask & 0b0010) != 0 && wheelUsers[1] > 1) shared = true;
                if ((u.wheelMask & 0b0100) != 0 && wheelUsers[2] > 1) shared = true;
                if ((u.wheelMask & 0b1000) != 0 && wheelUsers[3] > 1) shared = true;
                u.hasSharedDrivenWheel = shared;
            }
            if (displayModel != null) {
                model = displayModel;
            }
        }

        private int wheelMaskForPowerUnit(PowerUnitInput in, int ordinal, int totalInGroup) {
            if (in == null) return 0b1111;
            int dw = in.drivenWheels <= 1 ? 1 : (in.drivenWheels >= 4 ? 4 : 2);
            String tgt = in.driveTarget == null ? "" : in.driveTarget.toLowerCase(Locale.ROOT);
            if (dw >= 4) return 0b1111;
            if (dw == 2) {
                if (tgt.contains("front")) return 0b0011;
                return 0b1100;
            }
            // 1-wheel drive target; distribute deterministically across same-target grouped units.
            if (tgt.contains("front-right")) return 0b0010;
            if (tgt.contains("rear-right")) return 0b1000;
            if (tgt.contains("front-left")) return 0b0001;
            if (tgt.contains("rear-left")) return 0b0100;
            if (tgt.contains("front")) return (ordinal % 2 == 0) ? 0b0001 : 0b0010;
            if (tgt.contains("rear")) return (ordinal % 2 == 0) ? 0b0100 : 0b1000;
            if (totalInGroup > 1) {
                int[] order = new int[]{0b0100, 0b1000, 0b0001, 0b0010};
                return order[Math.floorMod(ordinal, order.length)];
            }
            return 0b0100;
        }

        private EngineParameters buildUnitEngineParameters(PowerUnitInput in) {
            EngineParameters base = activeParams;
            if (base == null || in == null) return base;
            EngineKind unitKind = base.kind();
            // In multi-combustion builds, avoid shared preset torque maps keyed by EngineKind
            // (e.g. all units inheriting Bugatti/Huracan calibration). Use a neutral kind
            // so torque behavior derives from each unit's own geometry/limits.
            if (customRuntime != null && customRuntime.valid && customRuntime.powerUnits != null && customRuntime.powerUnits.length > 1) {
                unitKind = EngineKind.COMMUTER_SINGLE;
            }
            int cyl = Math.max(1, in.cylinders);
            double dispL = Math.max(0.10, finiteOr(in.displacementL, base.displacementM3() * 1000.0));
            double comp = Math.max(5.0, finiteOr(in.compressionRatio, base.compressionRatio()));
            double idle = Math.max(300.0, finiteOr(in.idleRpm, base.idleRpmTarget()));
            double redline = Math.max(idle + 800.0, finiteOr(in.redlineRpm, base.redlineRpm()));
            double limiter = Math.max(redline, finiteOr(in.limiterRpm, base.limiterRpm()));
            double dispScale = clamp(dispL / Math.max(0.10, base.displacementM3() * 1000.0), 0.25, 4.0);
            double cylScale = clamp((double) cyl / Math.max(1.0, base.cylinderCount()), 0.4, 3.0);
            double moi = Math.max(0.02, base.momentOfInertiaKgM2() * Math.sqrt(dispScale * cylScale));
            String indRaw = String.valueOf(in.inductionType == null ? "" : in.inductionType).toLowerCase(Locale.ROOT);
            Induction baseInd = base.induction() == null ? Induction.na() : base.induction();
            Induction unitInd;
            if (indRaw.contains("super")) {
                double boost = baseInd.type() == InductionType.SUPERCHARGER ? baseInd.maxBoostBar() : 0.8;
                if (!Double.isFinite(boost) || boost <= 1e-3) boost = 0.8;
                double spoolS = baseInd.type() == InductionType.SUPERCHARGER ? baseInd.spoolTimeSeconds() : 0.06;
                double driveLoss = baseInd.type() == InductionType.SUPERCHARGER ? baseInd.driveLossNmPerCylinder() : 0.12;
                double icEff = baseInd.type() == InductionType.SUPERCHARGER ? baseInd.intercoolerEffectiveness() : 0.55;
                unitInd = Induction.supercharger(
                        clamp(boost, 0.0, 6.0),
                        clamp(spoolS, 0.01, 1.0),
                        clamp(driveLoss, 0.0, 10.0),
                        clamp(icEff, 0.0, 1.0)
                );
            } else if (indRaw.contains("turbo")) {
                double boost = baseInd.type() == InductionType.TURBO ? baseInd.maxBoostBar() : 1.1;
                if (!Double.isFinite(boost) || boost <= 1e-3) boost = 1.1;
                double spoolS = baseInd.type() == InductionType.TURBO ? baseInd.spoolTimeSeconds() : 0.22;
                double driveLoss = baseInd.type() == InductionType.TURBO ? baseInd.driveLossNmPerCylinder() : 0.12;
                double icEff = baseInd.type() == InductionType.TURBO ? baseInd.intercoolerEffectiveness() : 0.72;
                unitInd = Induction.turbo(
                        clamp(boost, 0.0, 6.0),
                        clamp(spoolS, 0.01, 2.0),
                        clamp(driveLoss, 0.0, 10.0),
                        clamp(icEff, 0.0, 1.0)
                );
            } else {
                unitInd = Induction.na();
            }
            Aspiration unitAsp = unitInd.type() == InductionType.NA ? Aspiration.NATURALLY_ASPIRATED : Aspiration.LOW_BOOST;
            return new EngineParameters(
                    unitKind,
                    dispL / 1000.0,
                    base.boreM(),
                    base.strokeM(),
                    comp,
                    0.0,
                    idle,
                    redline,
                    limiter,
                    base.revLimiterEnabled(),
                    moi,
                    base.engineViscousDragCoeff(),
                    base.ambientTempK(),
                    0.0,
                    base.mechFrictionCoeff(),
                    cyl,
                    unitAsp,
                    unitInd,
                    base.fuel(),
                    base.material()
            );
        }

        private int unitMaxGear(PowerUnitRuntime u) {
            if (u != null && u.cvtLike) return 1;
            if (u != null && u.gearRatios != null && u.gearRatios.length > 0) return Math.max(1, u.gearRatios.length);
            return Math.max(1, activeDrivetrain != null ? activeDrivetrain.maxGear() : 1);
        }

        private double unitShiftTimeSeconds(PowerUnitRuntime u) {
            if (u != null && u.cvtLike) return 0.0;
            if (u != null && Double.isFinite(u.shiftTimeSeconds) && u.shiftTimeSeconds > 0.0) return clamp(u.shiftTimeSeconds, 0.03, 0.60);
            return Math.max(0.03, activeDrivetrain != null ? activeDrivetrain.shiftTimeSeconds() : 0.10);
        }

        private double unitRatioForGear(PowerUnitRuntime u, int gear) {
            if (u != null && u.cvtLike) {
                return Math.max(1e-6, finiteOr(u.cvtTotalRatioState, unitCvtMaxTotalRatio(u)));
            }
            int g = Math.max(1, gear);
            if (u != null && u.gearRatios != null && u.gearRatios.length > 0) {
                int idx = Math.max(0, Math.min(u.gearRatios.length - 1, g - 1));
                double gr = Math.abs(finiteOr(u.gearRatios[idx], 0.0));
                if (gr > 1e-6) {
                    double fd = Math.max(1e-6, Math.abs(finiteOr(u.finalDriveRatio, 1.0)));
                    return Math.max(1e-6, gr * fd);
                }
            }
            if (activeDrivetrain == null) return 1.0;
            double r = activeDrivetrain.totalRatioForGear(g);
            if (!Double.isFinite(r) || Math.abs(r) < 1e-6) r = activeDrivetrain.totalRatioForGear(1);
            return Math.max(1e-6, Math.abs(r));
        }

        private double unitTotalRatio(PowerUnitRuntime u) {
            int g = (u == null) ? 1 : Math.max(1, u.gear);
            return unitRatioForGear(u, g);
        }

        private double unitCvtMinTotalRatio(PowerUnitRuntime u) {
            if (u == null) return 1.0;
            double min = Double.POSITIVE_INFINITY;
            if (u.gearRatios != null) {
                for (double r : u.gearRatios) {
                    double a = Math.abs(finiteOr(r, Double.NaN));
                    if (Double.isFinite(a) && a > 1e-6) min = Math.min(min, a);
                }
            }
            if (!Double.isFinite(min)) min = 0.45;
            return Math.max(0.1, min * Math.max(1e-6, Math.abs(finiteOr(u.finalDriveRatio, 1.0))));
        }

        private double unitCvtMaxTotalRatio(PowerUnitRuntime u) {
            if (u == null) return 1.0;
            double max = 0.0;
            if (u.gearRatios != null) {
                for (double r : u.gearRatios) {
                    double a = Math.abs(finiteOr(r, Double.NaN));
                    if (Double.isFinite(a) && a > 1e-6) max = Math.max(max, a);
                }
            }
            if (!Double.isFinite(max) || max <= 1e-6) max = 3.60;
            double out = max * Math.max(1e-6, Math.abs(finiteOr(u.finalDriveRatio, 1.0)));
            return Math.max(unitCvtMinTotalRatio(u), out);
        }

        private double unitCvtTotalRatioForStep(PowerUnitRuntime u,
                                                double dt,
                                                double wheelOmega,
                                                double throttle01,
                                                double brake01) {
            if (u == null) return 1.0;
            double minTotal = unitCvtMinTotalRatio(u);
            double maxTotal = unitCvtMaxTotalRatio(u);
            if (!u.cvtRatioInitialized || !Double.isFinite(u.cvtTotalRatioState)) {
                u.cvtTotalRatioState = maxTotal;
                u.cvtRatioInitialized = true;
            }

            double idle = Math.max(450.0, finiteOr(u.unitIdleRpm, activeParams != null ? activeParams.idleRpmTarget() : 800.0));
            double redline = Math.max(idle + 800.0, finiteOr(u.unitRedlineRpm, activeParams != null ? activeParams.redlineRpm() : 7000.0));
            double peakPower = finiteOr(u.unitPeakPowerRpm, Double.NaN);
            double targetRpmDrive = Double.isFinite(peakPower) && peakPower > idle
                    ? clamp(peakPower * 1.02, idle + 650.0, redline * 0.96)
                    : 0.88 * redline;
            boolean driveDemand = throttle01 > 0.05 && brake01 < 0.12 && drivetrain != null && drivetrain.getGear() > 0;
            double targetRpm = driveDemand
                    ? targetRpmDrive
                    : clamp(Math.max(idle + 200.0, 0.34 * redline), 900.0, 3200.0);
            double targetOmega = targetRpm * (2.0 * Math.PI) / 60.0;
            double target = clamp(targetOmega / Math.max(6.0, Math.abs(finiteOr(wheelOmega, 0.0))), minTotal, maxTotal);

            double span = Math.max(1.0, maxTotal - minTotal);
            double riseRatePerSec = driveDemand ? Math.max(3.8, span * 0.85) : Math.max(5.0, span * 1.10);
            double fallRatePerSec = driveDemand ? Math.max(3.2, span * 0.80) : Math.max(4.2, span * 1.00);
            double delta = target - u.cvtTotalRatioState;
            double maxDelta = (delta >= 0.0 ? riseRatePerSec : fallRatePerSec) * Math.max(0.0, dt);
            if (Math.abs(delta) <= maxDelta) u.cvtTotalRatioState = target;
            else u.cvtTotalRatioState += Math.signum(delta) * maxDelta;
            u.cvtTotalRatioState = clamp(u.cvtTotalRatioState, minTotal, maxTotal);
            u.gear = 1;
            u.pendingGear = -1;
            u.shiftTimerS = 0.0;
            return u.cvtTotalRatioState;
        }

        private double commonDrivelineRatio() {
            if (activeDrivetrain == null || drivetrain == null) return 1.0;
            int g = Math.max(1, drivetrain.getGear());
            double r = activeDrivetrain.totalRatioForGear(g);
            if (!Double.isFinite(r) || Math.abs(r) < 1e-6) r = activeDrivetrain.totalRatioForGear(1);
            return Math.max(1e-6, Math.abs(r));
        }

        private void syncDrivetrainGearToRatio(double targetRatio) {
            if (drivetrain == null || activeDrivetrain == null) return;
            if (!Double.isFinite(targetRatio) || targetRatio <= 1e-6) return;
            if (drivetrain.getGear() <= 0) return;
            int maxGear = Math.max(1, activeDrivetrain.maxGear());
            int currentGear = drivetrain.getGear() <= 0 ? 1 : Math.min(maxGear, drivetrain.getGear());
            int bestGear = currentGear;
            double bestErr = Double.POSITIVE_INFINITY;
            for (int g = 1; g <= maxGear; g++) {
                double r = Math.abs(finiteOr(activeDrivetrain.totalRatioForGear(g), 0.0));
                if (r <= 1e-6) continue;
                double err = Math.abs(Math.log(r / targetRatio));
                if (err < bestErr) {
                    bestErr = err;
                    bestGear = g;
                }
            }
            if (bestGear != drivetrain.getGear() && drivetrain.canEngageGear(bestGear)) {
                drivetrain.setGear(bestGear);
            }
        }

        private static void accumulateWheelTorqueDemand(double[] wheelDemandAbsNm, int wheelMask, double wheelTorqueAbsNm) {
            if (wheelDemandAbsNm == null || wheelDemandAbsNm.length < 4) return;
            if (!Double.isFinite(wheelTorqueAbsNm) || wheelTorqueAbsNm <= 0.0) return;
            int mask = wheelMask & 0b1111;
            int drivenCount = Integer.bitCount(mask);
            if (drivenCount <= 0) return;
            double perWheel = wheelTorqueAbsNm / drivenCount;
            if ((mask & 0b0001) != 0) wheelDemandAbsNm[0] += perWheel;
            if ((mask & 0b0010) != 0) wheelDemandAbsNm[1] += perWheel;
            if ((mask & 0b0100) != 0) wheelDemandAbsNm[2] += perWheel;
            if ((mask & 0b1000) != 0) wheelDemandAbsNm[3] += perWheel;
        }

        // Road-coupled wheel speed from vehicle translation, not driveline internal wheel omega.
        // This avoids engine-side free-rev feedback being misread as true wheel/road speed.
        private double roadWheelOmegaRadPerSec() {
            if (drivetrain == null || activeVehicle == null) return 0.0;
            double v = Math.abs(finiteOr(drivetrain.getVehicleSpeedMps(), 0.0));
            double r = Math.max(1e-6, finiteOr(activeVehicle.speedReferenceRadiusM(), 0.33));
            return v / r;
        }

        private double independentCoupledEngineRpm() {
            if (powerUnitRuntimes == null || powerUnitRuntimes.isEmpty() || drivetrain == null) return 0.0;
            double wheelOmega = roadWheelOmegaRadPerSec();
            double sum = 0.0;
            double wSum = 0.0;
            for (PowerUnitRuntime u : powerUnitRuntimes) {
                if (u == null) continue;
                double ratio = unitTotalRatio(u);
                double coupledRpm = wheelOmega * ratio * 60.0 / (2.0 * Math.PI);
                double clutchW = Math.max(0.05, clamp(finiteOr(u.clutchEngagement01, 1.0), 0.0, 1.0));
                double shareW = Math.max(1e-6, clamp(finiteOr(u.loadShare, 0.0), 0.0, 1.0));
                double w = clutchW * shareW;
                sum += w * coupledRpm;
                wSum += w;
            }
            return wSum > 1e-9 ? (sum / wSum) : 0.0;
        }

        private double[] perUnitLoadShares(double globalRatio) {
            int n = powerUnitRuntimes == null ? 0 : powerUnitRuntimes.size();
            if (n <= 0) return new double[0];
            double[] baseW = new double[n];
            double[] torqueW = new double[n];
            double[] out = new double[n];

            double fzFl = drivetrain != null ? Math.max(1.0, finiteOr(drivetrain.getLastFzFlN(), 0.0)) : 1.0;
            double fzFr = drivetrain != null ? Math.max(1.0, finiteOr(drivetrain.getLastFzFrN(), 0.0)) : 1.0;
            double fzRl = drivetrain != null ? Math.max(1.0, finiteOr(drivetrain.getLastFzRlN(), 0.0)) : 1.0;
            double fzRr = drivetrain != null ? Math.max(1.0, finiteOr(drivetrain.getLastFzRrN(), 0.0)) : 1.0;
            double[] wheelLoad = new double[] { fzFl, fzFr, fzRl, fzRr };
            int[] wheelUsers = new int[] { 0, 0, 0, 0 };

            for (PowerUnitRuntime u : powerUnitRuntimes) {
                if (u == null) continue;
                if ((u.wheelMask & 0b0001) != 0) wheelUsers[0]++;
                if ((u.wheelMask & 0b0010) != 0) wheelUsers[1]++;
                if ((u.wheelMask & 0b0100) != 0) wheelUsers[2]++;
                if ((u.wheelMask & 0b1000) != 0) wheelUsers[3]++;
            }

            double baseSum = 0.0;
            double torqueSum = 0.0;
            for (int i = 0; i < n; i++) {
                PowerUnitRuntime u = powerUnitRuntimes.get(i);
                if (u == null) continue;
                double w = 0.0;
                if ((u.wheelMask & 0b0001) != 0) w += wheelLoad[0] / Math.max(1, wheelUsers[0]);
                if ((u.wheelMask & 0b0010) != 0) w += wheelLoad[1] / Math.max(1, wheelUsers[1]);
                if ((u.wheelMask & 0b0100) != 0) w += wheelLoad[2] / Math.max(1, wheelUsers[2]);
                if ((u.wheelMask & 0b1000) != 0) w += wheelLoad[3] / Math.max(1, wheelUsers[3]);
                baseW[i] = Math.max(1e-6, w);
                baseSum += baseW[i];

                double unitRatio = unitTotalRatio(u);
                double clutchW = clamp(finiteOr(u.clutchEngagement01, 1.0), 0.0, 1.0);
                double globalDomainTq = Math.abs(finiteOr(u.lastShaftTorqueNm, 0.0)) * (unitRatio / Math.max(1e-6, globalRatio)) * clutchW;
                torqueW[i] = Math.max(1e-6, globalDomainTq);
                torqueSum += torqueW[i];
            }

            if (baseSum <= 1e-9) {
                double sum = 0.0;
                for (int i = 0; i < n; i++) {
                    PowerUnitRuntime u = powerUnitRuntimes.get(i);
                    double s = u == null ? 0.0 : Math.max(1e-6, clamp(finiteOr(u.loadShare, 0.0), 0.0, 1.0));
                    out[i] = s;
                    sum += s;
                }
                if (sum <= 1e-9) {
                    double eq = 1.0 / Math.max(1, n);
                    for (int i = 0; i < n; i++) out[i] = eq;
                } else {
                    for (int i = 0; i < n; i++) out[i] /= sum;
                }
                return out;
            }

            double mixSum = 0.0;
            boolean torqueValid = torqueSum > 1e-9;
            for (int i = 0; i < n; i++) {
                double b = baseW[i] / Math.max(1e-9, baseSum);
                double t = torqueValid ? (torqueW[i] / torqueSum) : b;
                // Load share is primarily wheel-load driven, with a smaller feedback term from
                // each unit's recent delivered driveline torque.
                // Remove cross-motor torque feedback from load-share solve.
                // Keep distribution dominated by wheel-load ownership to reduce aggregate coupling artifacts.
                out[i] = b;
                mixSum += out[i];
            }
            if (mixSum <= 1e-9) {
                double eq = 1.0 / Math.max(1, n);
                for (int i = 0; i < n; i++) out[i] = eq;
            } else {
                for (int i = 0; i < n; i++) out[i] /= mixSum;
            }
            return out;
        }

        private double perUnitWheelDerivedEngineLoadNm(PowerUnitRuntime u) {
            if (u == null || drivetrain == null || powerUnitRuntimes == null || powerUnitRuntimes.isEmpty()) return 0.0;
            double r = Math.max(1e-6, activeVehicle != null ? activeVehicle.speedReferenceRadiusM() : 0.33);
            double[] fx = new double[] {
                    finiteOr(drivetrain.getLastFxFlN(), 0.0),
                    finiteOr(drivetrain.getLastFxFrN(), 0.0),
                    finiteOr(drivetrain.getLastFxRlN(), 0.0),
                    finiteOr(drivetrain.getLastFxRrN(), 0.0)
            };
            int[] wheelUsers = new int[] { 0, 0, 0, 0 };
            for (PowerUnitRuntime pu : powerUnitRuntimes) {
                if (pu == null) continue;
                if ((pu.wheelMask & 0b0001) != 0) wheelUsers[0]++;
                if ((pu.wheelMask & 0b0010) != 0) wheelUsers[1]++;
                if ((pu.wheelMask & 0b0100) != 0) wheelUsers[2]++;
                if ((pu.wheelMask & 0b1000) != 0) wheelUsers[3]++;
            }
            double[] wheelContribPos = new double[] { 0.0, 0.0, 0.0, 0.0 };
            double[] wheelContribNeg = new double[] { 0.0, 0.0, 0.0, 0.0 };
            double[] ownContribPos = new double[] { 0.0, 0.0, 0.0, 0.0 };
            double[] ownContribNeg = new double[] { 0.0, 0.0, 0.0, 0.0 };
            for (PowerUnitRuntime pu : powerUnitRuntimes) {
                if (pu == null) continue;
                int drivenCount = Integer.bitCount(pu.wheelMask & 0b1111);
                if (drivenCount <= 0) continue;
                double puRatio = Math.max(1e-6, unitTotalRatio(pu));
                double puClutch = clamp(finiteOr(pu.clutchEngagement01, 1.0), 0.0, 1.0);
                // Signed per-wheel torque proxy in wheel domain.
                double puWheelTorqueSigned = finiteOr(pu.lastShaftTorqueNm, 0.0) * puRatio * puClutch;
                double perWheelSigned = puWheelTorqueSigned / drivenCount;
                if (!Double.isFinite(perWheelSigned) || Math.abs(perWheelSigned) <= 1e-9) continue;
                boolean pos = perWheelSigned >= 0.0;
                double mag = Math.abs(perWheelSigned);
                if ((pu.wheelMask & 0b0001) != 0) {
                    if (pos) wheelContribPos[0] += mag; else wheelContribNeg[0] += mag;
                    if (pu == u) { if (pos) ownContribPos[0] += mag; else ownContribNeg[0] += mag; }
                }
                if ((pu.wheelMask & 0b0010) != 0) {
                    if (pos) wheelContribPos[1] += mag; else wheelContribNeg[1] += mag;
                    if (pu == u) { if (pos) ownContribPos[1] += mag; else ownContribNeg[1] += mag; }
                }
                if ((pu.wheelMask & 0b0100) != 0) {
                    if (pos) wheelContribPos[2] += mag; else wheelContribNeg[2] += mag;
                    if (pu == u) { if (pos) ownContribPos[2] += mag; else ownContribNeg[2] += mag; }
                }
                if ((pu.wheelMask & 0b1000) != 0) {
                    if (pos) wheelContribPos[3] += mag; else wheelContribNeg[3] += mag;
                    if (pu == u) { if (pos) ownContribPos[3] += mag; else ownContribNeg[3] += mag; }
                }
            }
            double wheelTorqueNm = 0.0;
            if ((u.wheelMask & 0b0001) != 0) {
                boolean fxPos = fx[0] >= 0.0;
                double total = fxPos ? wheelContribPos[0] : wheelContribNeg[0];
                double own = fxPos ? ownContribPos[0] : ownContribNeg[0];
                double frac = total > 1e-9 ? (own / total) : (1.0 / Math.max(1, wheelUsers[0]));
                wheelTorqueNm += fx[0] * r * clamp(frac, 0.0, 1.0);
            }
            if ((u.wheelMask & 0b0010) != 0) {
                boolean fxPos = fx[1] >= 0.0;
                double total = fxPos ? wheelContribPos[1] : wheelContribNeg[1];
                double own = fxPos ? ownContribPos[1] : ownContribNeg[1];
                double frac = total > 1e-9 ? (own / total) : (1.0 / Math.max(1, wheelUsers[1]));
                wheelTorqueNm += fx[1] * r * clamp(frac, 0.0, 1.0);
            }
            if ((u.wheelMask & 0b0100) != 0) {
                boolean fxPos = fx[2] >= 0.0;
                double total = fxPos ? wheelContribPos[2] : wheelContribNeg[2];
                double own = fxPos ? ownContribPos[2] : ownContribNeg[2];
                double frac = total > 1e-9 ? (own / total) : (1.0 / Math.max(1, wheelUsers[2]));
                wheelTorqueNm += fx[2] * r * clamp(frac, 0.0, 1.0);
            }
            if ((u.wheelMask & 0b1000) != 0) {
                boolean fxPos = fx[3] >= 0.0;
                double total = fxPos ? wheelContribPos[3] : wheelContribNeg[3];
                double own = fxPos ? ownContribPos[3] : ownContribNeg[3];
                double frac = total > 1e-9 ? (own / total) : (1.0 / Math.max(1, wheelUsers[3]));
                wheelTorqueNm += fx[3] * r * clamp(frac, 0.0, 1.0);
            }

            double ratio = Math.max(1e-6, unitTotalRatio(u));
            double eff = Math.max(1e-3, activeVehicle != null ? activeVehicle.drivetrainEfficiency() : 0.90);
            double engineLoadNm = wheelTorqueNm / (ratio * eff);
            if (!Double.isFinite(engineLoadNm)) engineLoadNm = 0.0;
            return engineLoadNm;
        }

        private void updateUnitTransmission(PowerUnitRuntime u,
                                            double dt,
                                            double rpm,
                                            double redline,
                                            double throttle01,
                                            double brake01,
                                            double clutchPedal01) {
            if (u == null || activeDrivetrain == null) return;
            if (u.mechFailed) {
                u.shiftTimerS = 0.0;
                u.pendingGear = -1;
                u.clutchEngagement01 = 0.0;
                return;
            }
            u.autoShiftCooldownS = Math.max(0.0, finiteOr(u.autoShiftCooldownS, 0.0) - Math.max(0.0, dt));
            u.backdriveSettleTimerS = Math.max(0.0, finiteOr(u.backdriveSettleTimerS, 0.0) - Math.max(0.0, dt));
            u.clutchEscapeTimerS = Math.max(0.0, finiteOr(u.clutchEscapeTimerS, 0.0) - Math.max(0.0, dt));
            u.clutchRecoveryModeS = Math.max(0.0, finiteOr(u.clutchRecoveryModeS, 0.0) - Math.max(0.0, dt));
            u.recoveryRearmTimerS = Math.max(0.0, finiteOr(u.recoveryRearmTimerS, 0.0) - Math.max(0.0, dt));
            // Recovery system disabled: rely on physical wheel<->engine coupling behavior.
            u.backdriveNegTimerS = 0.0;
            u.clutchEscapeTimerS = 0.0;
            u.clutchRecoveryModeS = 0.0;
            u.recoveryRearmTimerS = 0.0;
            int maxGear = unitMaxGear(u);
            if (u.gear <= 0 || u.gear > maxGear) u.gear = Math.min(maxGear, Math.max(1, drivetrain != null ? drivetrain.getGear() : 1));
            boolean reverseContext = drivetrain != null && drivetrain.getGear() < 0;
            if (reverseContext) {
                // In reverse context, keep independent unit transmissions latched to reverse path
                // through global driveline sign, and suppress forward-gear auto-shift logic.
                u.gear = 1;
                u.pendingGear = -1;
                u.shiftTimerS = 0.0;
            }
            if (u.pendingGear >= 1 && u.pendingGear <= maxGear && u.shiftTimerS <= 1e-6) {
                u.gear = u.pendingGear;
                u.pendingGear = -1;
            }
            if (u.shiftTimerS > 1e-6) {
                u.shiftTimerS = Math.max(0.0, u.shiftTimerS - dt);
                if (u.shiftTimerS <= 1e-6 && u.pendingGear >= 1 && u.pendingGear <= maxGear) {
                    u.gear = u.pendingGear;
                    u.pendingGear = -1;
                }
            }
            u.recoveryWatchTorqueNm = finiteOr(Math.min(finiteOr(u.lastNetTorqueNm, 0.0), finiteOr(u.lastShaftTorqueNm, 0.0)), 0.0);
            if (u.cvtLike) {
                u.gear = 1;
                u.pendingGear = -1;
                u.shiftTimerS = 0.0;
                u.autoShiftCooldownS = 0.0;
            }
            if (!u.cvtLike && !reverseContext && u.shiftTimerS <= 1e-6 && input.autoShift) {
                double upRpm = redline * (throttle01 > 0.70 ? 0.985 : 0.92);
                double idleForShift = Math.max(450.0, finiteOr(u.unitIdleRpm, activeParams != null ? activeParams.idleRpmTarget() : 800.0));
                double peakPowerRpm = finiteOr(u.unitPeakPowerRpm, Double.NaN);
                if (Double.isFinite(peakPowerRpm) && peakPowerRpm > idleForShift * 1.15) {
                    // Prefer shifting near the power peak under load rather than waiting for limiter.
                    double perfShiftRpm = peakPowerRpm * (throttle01 > 0.80 ? 1.03 : 0.98);
                    upRpm = Math.min(
                            upRpm,
                            clamp(perfShiftRpm, Math.max(idleForShift * 1.20, 1200.0), redline * 0.995)
                    );
                }
                // Independent gearbox behavior: shift decisions must follow this unit's own engine speed,
                // not only wheel-coupled RPM, otherwise one unit can be forced to wait on others.
                double coupledRpm = Math.max(0.0, finiteOr(rpm, 0.0));
                double engineRpm = Math.max(0.0, finiteOr(u.lastRpm, coupledRpm));
                double rpmMismatch = Math.abs(engineRpm - coupledRpm);
                double rpmMismatchAllow = Math.max(300.0, coupledRpm * 0.22);
                boolean rpmCoherent = rpmMismatch <= rpmMismatchAllow;
                // If engine speed is not wheel-coupled yet, shifting by free-rev RPM is unphysical.
                // In that case, follow coupled RPM and block upshifts until coherence returns.
                double shiftSignalRpm = rpmCoherent ? engineRpm : coupledRpm;
                double idleShiftRef = Math.max(450.0, activeParams != null ? activeParams.idleRpmTarget() : 800.0);
                boolean enoughRoadSpeed = coupledRpm > Math.max(idleShiftRef * 1.10, 450.0);
                // If wheel-coupled RPM is already at/above upshift RPM, permit upshift even during
                // temporary incoherence so a lagging motor can move to a viable gear.
                boolean canUpshift = rpmCoherent
                        || clamp(finiteOr(u.clutchEngagement01, 1.0), 0.0, 1.0) < 0.35
                        || coupledRpm >= upRpm * 1.01;
                boolean cooldownReady = u.autoShiftCooldownS <= 1e-6;
                double idle = Math.max(450.0, finiteOr(u.unitIdleRpm, activeParams != null ? activeParams.idleRpmTarget() : 800.0));
                double torqueStart = finiteOr(u.unitTorqueStartRpm, Double.NaN);
                if (!Double.isFinite(torqueStart) || torqueStart <= 0.0) {
                    torqueStart = idle + 0.22 * Math.max(400.0, redline - idle);
                }
                torqueStart = clamp(torqueStart, idle * 1.02, redline * 0.92);
                double netNm = finiteOr(u.lastNetTorqueNm, finiteOr(u.lastShaftTorqueNm, 0.0));
                boolean unitDriveDemand = throttle01 > 0.12 && brake01 < 0.08;
                boolean unitProtectionShift = brake01 < 0.08 && coupledRpm >= redline * 1.02;
                if (u.gear < maxGear && (unitDriveDemand || unitProtectionShift)
                        && shiftSignalRpm >= upRpm && enoughRoadSpeed && canUpshift && cooldownReady) {
                    u.pendingGear = u.gear + 1;
                    u.shiftTimerS = unitShiftTimeSeconds(u);
                    // Prevent chained skip-shifts (1->3, 3->5) by enforcing a short auto-upshift cooldown.
                    u.autoShiftCooldownS = Math.max(u.autoShiftCooldownS, 0.24);
                } else if (u.gear > 1 && cooldownReady) {
                    // Downshift rule: shift down whenever the predicted post-downshift RPM
                    // stays above this unit's torque-start RPM.
                    double ratioNow = Math.max(1e-6, unitRatioForGear(u, u.gear));
                    double ratioDown = Math.max(1e-6, unitRatioForGear(u, u.gear - 1));
                    double predictedDownRpm = coupledRpm * (ratioDown / ratioNow);
                    boolean belowBand = shiftSignalRpm < torqueStart * 0.98;
                    boolean downWouldBeUseful = predictedDownRpm >= torqueStart;
                    if (belowBand && downWouldBeUseful) {
                        u.pendingGear = u.gear - 1;
                        u.shiftTimerS = unitShiftTimeSeconds(u);
                        u.autoShiftCooldownS = Math.max(u.autoShiftCooldownS, 0.12);
                    }
                }
            }
            double clutchTarget = clamp(clutchPedal01, 0.0, 1.0);
            double idle = Math.max(450.0, finiteOr(u.unitIdleRpm, activeParams != null ? activeParams.idleRpmTarget() : 800.0));
            double limiter = Math.max(idle + 1200.0, finiteOr(u.unitLimiterRpm, activeParams != null ? activeParams.limiterRpm() : (activeParams != null ? activeParams.redlineRpm() * 1.04 : 7300.0)));
            double currentRpm = finiteOr(u.lastRpm, rpm);
            if (!Double.isFinite(currentRpm) || currentRpm < 1.0) currentRpm = Math.max(idle, rpm);
            boolean evUnit = u.type != null && (u.type.contains("elec") || u.type.contains("ev") || u.type.contains("motor"));
            if (evUnit && throttle01 > 0.03 && brake01 < 0.20) {
                currentRpm = Math.max(currentRpm, Math.max(350.0, finiteOr(u.evUnitBaseRpm, 1200.0) * 0.55));
            }
            boolean wantsDrive = throttle01 > 0.03 && brake01 < 0.20;
                double torqueStartRef = Double.NaN;
                if (wantsDrive) {
                // Per-unit clutch regulator: keep each motor near its own torque-start RPM under load.
                double throttleK = clamp(throttle01, 0.0, 1.0);
                double redlineSafe = Math.max(idle + 800.0, finiteOr(u.unitRedlineRpm, limiter * 0.95));
                double torqueStart = finiteOr(u.unitTorqueStartRpm, Double.NaN);
                if (!Double.isFinite(torqueStart) || torqueStart <= 0.0) {
                    torqueStart = evUnit ? (idle * 1.05) : (idle + 0.22 * (redlineSafe - idle));
                }
                torqueStart = clamp(torqueStart, idle * 1.05, Math.max(idle * 1.15, limiter * 0.92));
                torqueStartRef = torqueStart;
                // Slightly bias target upward with throttle, but keep it near the torque-start band.
                double targetRpm = torqueStart + throttleK * Math.max(80.0, 0.04 * torqueStart);
                targetRpm = Math.min(targetRpm, limiter * 0.95);
                double idleProtectOpen = clamp((idle * 1.05 - currentRpm) / Math.max(120.0, idle * 0.28), 0.0, 1.0);
                double controlBand = Math.max(220.0, 0.08 * torqueStart);
                double openDemand = clamp((targetRpm - currentRpm) / controlBand, 0.0, 1.0);
                double closeBias = clamp((currentRpm - (targetRpm + 0.25 * controlBand)) / Math.max(240.0, 0.10 * torqueStart), 0.0, 1.0);
                double adaptiveTarget = clamp(0.90 - 0.74 * openDemand - 0.50 * idleProtectOpen + 0.40 * closeBias, 0.04, 1.0);
                // Very low wheel-coupled speed with low rpm: keep slip available to prevent bog/stall.
                if (rpm < idle * 1.10 && currentRpm < idle * 1.05) adaptiveTarget = Math.min(adaptiveTarget, 0.22);
                // Wheel-driven catch-up: if driveline-coupled RPM is above engine RPM,
                // do not over-open clutch; allow wheels to spin engine up naturally.
                    if (rpm > currentRpm + 180.0 && throttle01 > 0.08) {
                        double catch01 = clamp((rpm - currentRpm - 180.0) / Math.max(300.0, 0.10 * Math.max(idle, rpm)), 0.0, 1.0);
                        double minEng = 0.65 + 0.30 * catch01;
                        adaptiveTarget = Math.max(adaptiveTarget, minEng);
                    }
                    // Launch floor: prevent sustained ultra-low clutch targets at near-zero road speed
                    // under heavy throttle (multi-motor deadlock: engines rev in place but never couple).
                    if (throttle01 > 0.35 && rpm < idle * 0.55 && currentRpm > idle * 0.80) {
                        double launchFloor = evUnit
                                ? (0.22 + 0.34 * throttleK)
                                : (0.26 + 0.40 * throttleK);
                        adaptiveTarget = Math.max(adaptiveTarget, clamp(launchFloor, 0.20, 0.72));
                    }
                    clutchTarget = Math.min(clutchTarget, adaptiveTarget);
                }
                if (currentRpm < idle * 1.02) {
                    // Hard anti-stall gate for all transmission types.
                    // Below idle, clutch must progressively open regardless of wheel-coupled state.
                    double hardOpen = clamp((idle * 1.02 - currentRpm) / Math.max(90.0, idle * 0.22), 0.0, 1.0);
                    double antiStallCap = 0.30 * (1.0 - hardOpen);
                    double launchFloor = 0.0;
                    if (wantsDrive && throttle01 > 0.35 && rpm < idle * 0.60) {
                        launchFloor = evUnit ? 0.18 : 0.24;
                    }
                    clutchTarget = Math.min(clutchTarget, clamp(Math.max(antiStallCap, launchFloor), 0.0, 0.35));
                }
            // Re-couple decisively once a unit is clearly above its torque-start band.
            // This prevents sustained "open clutch at redline" behavior under load.
            if (wantsDrive && brake01 <= 0.02 && u.shiftTimerS <= 1e-6 && Double.isFinite(torqueStartRef) && currentRpm >= Math.max(idle * 1.08, torqueStartRef * 1.03)) {
                boolean rotaryUnit = u.type != null && u.type.contains("rot");
                double engageFloor = rotaryUnit ? 0.92 : 0.85;
                clutchTarget = Math.max(clutchTarget, engageFloor);
            }
            if (brake01 > 0.02) clutchTarget = 0.0;
            if (u.shiftTimerS > 1e-6) clutchTarget = 0.0;
            // Strong wheel-driven recoupling path for lagging motors under power:
            // when coupled RPM is above engine RPM, keep clutch engaged enough to transmit backdrive torque.
            if (wantsDrive && brake01 < 0.20 && rpm > currentRpm + 220.0) {
                double recouple = clamp((rpm - currentRpm - 220.0) / Math.max(300.0, 0.10 * Math.max(idle, rpm)), 0.0, 1.0);
                double minEng = 0.80 + 0.18 * recouple;
                clutchTarget = Math.max(clutchTarget, minEng);
            }
            double openRate = dt * 18.0;
            double closeRate = dt * 7.0;
            double deltaRaw = clutchTarget - u.clutchEngagement01;
            double delta = deltaRaw >= 0.0 ? Math.min(deltaRaw, closeRate) : Math.max(deltaRaw, -openRate);
            u.clutchEngagement01 = clamp(u.clutchEngagement01 + delta, 0.0, 1.0);
        }

        private void applyPerMotorGearCommands() {
            if (!input.motorGearCommandPending) return;
            input.motorGearCommandPending = false;
            if (input.motorGears == null || input.motorGears.length == 0) return;
            if (powerUnitRuntimes.isEmpty() || activeDrivetrain == null) return;
            int lim = Math.min(powerUnitRuntimes.size(), input.motorGears.length);
            for (int i = 0; i < lim; i++) {
                PowerUnitRuntime u = powerUnitRuntimes.get(i);
                if (u == null) continue;
                int maxG = unitMaxGear(u);
                int target = input.motorGears[i];
                if (target < 1) continue;
                target = Math.max(1, Math.min(maxG, target));
                if (target != u.gear) {
                    u.pendingGear = target;
                    u.shiftTimerS = unitShiftTimeSeconds(u);
                }
            }
        }

        private void applyCatastrophicChassisFailureToPowerUnits() {
            if (powerUnitRuntimes == null || powerUnitRuntimes.isEmpty()) return;
            for (PowerUnitRuntime u : powerUnitRuntimes) {
                if (u == null) continue;
                u.mechFailed = true;
                u.mechFailedPart = "CHASSIS_CATASTROPHIC";
                u.clutchEngagement01 = 0.0;
                u.shiftTimerS = 0.0;
                u.lastShaftTorqueNm = 0.0;
                u.lastNetTorqueNm = 0.0;
                u.lastHp = 0.0;
                u.lastFuelCut = true;
            }
        }

        private UnitStepSummary stepIndependentPowerUnits(double dt,
                                                          double throttle01,
                                                          double brake01,
                                                          double handbrake01,
                                                          double clutch01) {
            if (drivetrain != null && drivetrain.isChassisBroken()) {
                applyCatastrophicChassisFailureToPowerUnits();
                double ratio = Math.max(1e-6, commonDrivelineRatio());
                return new UnitStepSummary(0.0, 0.0, 0.0, 0.0, true, ratio, null);
            }
            final boolean rigidCoupling = true;
            double tqSum = 0.0;
            double rpmWeighted = 0.0;
            double rpmWeight = 0.0;
            double netSum = 0.0;
            double evPowerSumW = 0.0;
            boolean fuelCutAny = false;
            double turboBoostWeighted = 0.0;
            double turboSpoolWeighted = 0.0;
            double turboWeight = 0.0;
            double[] wheelDemandAbsNm = new double[] { 0.0, 0.0, 0.0, 0.0 };
            double redline = Math.max(1200.0, activeParams != null ? activeParams.redlineRpm() : 7000.0);
            double wheelOmega = roadWheelOmegaRadPerSec();
            double globalRatio = commonDrivelineRatio();
            if (!powerUnitRuntimes.isEmpty()) {
                double sumR = 0.0, sumW = 0.0;
                for (PowerUnitRuntime pu : powerUnitRuntimes) {
                    if (pu == null) continue;
                    double w = Math.max(1e-6, clamp(pu.loadShare, 0.0, 1.0));
                    double r = unitTotalRatio(pu);
                    sumR += w * Math.max(1e-6, r);
                    sumW += w;
                }
                if (sumW > 1e-9) globalRatio = Math.max(1e-6, sumR / sumW);
            }
            double[] dynamicShares = perUnitLoadShares(globalRatio);
            double reverseSign = (drivetrain != null && drivetrain.getGear() < 0) ? -1.0 : 1.0;
            for (int ui = 0; ui < powerUnitRuntimes.size(); ui++) {
                PowerUnitRuntime u = powerUnitRuntimes.get(ui);
                if (u == null) continue;
                double share = (ui < dynamicShares.length)
                        ? clamp(finiteOr(dynamicShares[ui], 0.0), 0.0, 1.0)
                        : clamp(finiteOr(u.loadShare, 0.0), 0.0, 1.0);
                double baseShare = Math.max(1e-6, clamp(finiteOr(u.loadShare, share), 0.0, 1.0));
                // Shared-wheel units should redistribute authority based on instantaneous wheel-load ownership.
                double torqueShareScale = u.hasSharedDrivenWheel ? clamp(share / baseShare, 0.60, 1.50) : 1.0;
                double wheelLoadNm = perUnitWheelDerivedEngineLoadNm(u);
                // Wheel-derived load should be authoritative for sign and magnitude.
                // Aggregate load can lag in sign and must not override wheel backdrive.
                double loadNm = wheelLoadNm;
                String type = u.type == null ? "piston" : u.type;
                double unitRatio = u.cvtLike
                        ? unitCvtTotalRatioForStep(u, dt, wheelOmega, throttle01, brake01)
                        : unitTotalRatio(u);
                double unitRpmFromWheel = Math.abs(wheelOmega * unitRatio * 60.0 / (2.0 * Math.PI));
                u.lastWheelCoupledRpm = finiteOr(unitRpmFromWheel, 0.0);
                double unitRedline = Math.max(1200.0, finiteOr(u.unitRedlineRpm, redline));
                updateUnitTransmission(u, dt, unitRpmFromWheel, unitRedline, throttle01, brake01, clutch01);
                if (u.cvtLike) unitRatio = Math.max(1e-6, finiteOr(u.cvtTotalRatioState, unitRatio));
                double clutchGate = clamp(u.clutchEngagement01, 0.0, 1.0);
                if (Math.abs(clutchGate) <= 1e-5) clutchGate = 0.0;
                // Per-unit wheel-derived load is already in that unit's engine domain.
                double roadLoadNm = loadNm * clutchGate;
                // Driveline slip-coupling is authoritative for per-motor sign/magnitude.
                // If wheel-coupled RPM exceeds motor RPM, load must be negative (wheel back-drives motor).
                double rpmDelta = finiteOr(u.lastRpm, unitRpmFromWheel) - unitRpmFromWheel;
                u.lastRpmDelta = rigidCoupling ? 0.0 : finiteOr(rpmDelta, 0.0);
                String lt = type.toLowerCase(Locale.ROOT);
                double slipKnmPerRpm;
                if (lt.contains("rot")) {
                    slipKnmPerRpm = 5.5;
                } else if (lt.contains("steam")) {
                    slipKnmPerRpm = 4.9;
                } else if (lt.contains("elec") || lt.contains("ev") || lt.contains("motor")) {
                    slipKnmPerRpm = 2.4;
                } else {
                    slipKnmPerRpm = 4.2;
                }
                double errAbs = Math.abs(rpmDelta);
                double nonlinear = errAbs > 120.0 ? (errAbs - 120.0) * 1.35 : 0.0;
                double slipCouplingNm = (rpmDelta * slipKnmPerRpm + Math.signum(rpmDelta) * nonlinear) * clamp(clutchGate, 0.0, 1.0);
                // Inertial sync torque: external load needed to move this unit toward wheel-coupled RPM within dt.
                // Sign convention matches EngineModel external load:
                // positive resists engine, negative back-drives engine.
                double j = Math.max(0.02, finiteOr(u.unitInertiaKgM2, 0.14));
                double dtSafe = Math.max(1e-4, dt);
                double rpmToRad = (2.0 * Math.PI) / 60.0;
                double syncLoadNm = j * (rpmDelta * rpmToRad) / dtSafe;
                double coupledLoadNm;
                if (rigidCoupling) {
                    // Rigid mode: load must be purely wheel/road-derived. No synthetic sync/slip torque.
                    coupledLoadNm = roadLoadNm;
                } else {
                    coupledLoadNm = (0.62 * syncLoadNm + 0.38 * slipCouplingNm) * clamp(clutchGate, 0.0, 1.0);
                    // Keep only a small road-load component while far from sync; increase near lock.
                    double nearLock01 = 1.0 - clamp(errAbs / 180.0, 0.0, 1.0);
                    coupledLoadNm += roadLoadNm * (0.12 + 0.88 * nearLock01);
                    // Back-drive enforcement: if wheels are spinning this motor up, reflected load must be strongly negative.
                    if (rpmDelta < -100.0 && clutchGate > 0.55) {
                        double mag = (Math.abs(rpmDelta) * 7.5 + Math.max(0.0, Math.abs(rpmDelta) - 280.0) * 2.0) * clutchGate;
                        double enforceNeg = -mag;
                        coupledLoadNm = Math.min(coupledLoadNm, enforceNeg);
                    }
                }
                coupledLoadNm = clamp(coupledLoadNm, -250_000.0, 250_000.0);
                if (rigidCoupling
                        && coupledLoadNm > 0.0
                        && throttle01 > 0.10
                        && brake01 < 0.20
                        && clutchGate > 0.45) {
                    // In rigid-coupled multi-unit mode, wheel-derived load attribution can briefly
                    // overshoot during shared-wheel transients and make one unit report unrealistic
                    // sustained negative net torque. Keep reflected positive load within a plausible
                    // envelope tied to that unit's own drive capability at current operating point.
                    double prevShaftNm = Math.max(0.0, finiteOr(u.lastShaftTorqueNm, 0.0));
                    double refRpm = Math.max(0.0, finiteOr(u.lastRpm, unitRpmFromWheel));
                    double targetNowNm = Math.max(0.0, perUnitTorqueTargetNm(u, refRpm))
                            * clamp(throttle01, 0.0, 1.0);
                    double driveRefNm = Math.max(prevShaftNm, targetNowNm);
                    double loadCapNm = Math.max(120.0, driveRefNm * 1.35 + 180.0);
                    coupledLoadNm = Math.min(coupledLoadNm, loadCapNm);
                }
                u.lastCoupledLoadNm = finiteOr(coupledLoadNm, 0.0);
                boolean underDriveDemand = throttle01 > 0.02 && brake01 < 0.20;
                boolean evLike = type.contains("elec") || type.contains("ev") || type.contains("motor");
                boolean rotLike = type.contains("rot");
                double rigidRpm = unitRpmFromWheel;
                if (rigidCoupling && underDriveDemand) {
                    if (evLike) {
                        double floor = Math.max(350.0, finiteOr(u.evUnitBaseRpm, 1200.0) * 0.55);
                        rigidRpm = Math.max(rigidRpm, floor);
                    } else if (rotLike) {
                        double floor = Math.max(450.0, finiteOr(u.unitIdleRpm, 900.0) * 0.75);
                        rigidRpm = Math.max(rigidRpm, floor);
                    } else {
                        double floor = Math.max(400.0, finiteOr(u.unitIdleRpm, 800.0) * 0.75);
                        rigidRpm = Math.max(rigidRpm, floor);
                    }
                }
                if (type.contains("elec") || type.contains("ev") || type.contains("motor")) {
                    UnitStepSummary ev = stepEvUnit(u, dt, throttle01, brake01, handbrake01, unitRatio);
                    double tqEngine = applyEcuArbitration(ev.shaftTorqueNm, throttle01, brake01, u.shiftTimerS > 1e-6, rigidRpm, customRuntime, true, u.unitRedlineRpm, u.unitLimiterRpm);
                    double omega = Math.max(0.0, rigidRpm) * (2.0 * Math.PI) / 60.0;
                    double mechScale = applyUnitMechanicalLimits(
                            u,
                            dt,
                            rigidRpm,
                            tqEngine,
                            tqEngine * omega,
                            Math.max(finiteOr(u.electric.evMotorTempC, 45.0), finiteOr(u.electric.evInverterTempC, 35.0)),
                            true,
                            false
                    );
                    tqEngine *= mechScale;
                    if (u.mechFailed) tqEngine = 0.0;
                    double clutchGateEff = u.mechFailed ? 0.0 : clutchGate;
                    double tqDrive = tqEngine * clamp(finiteOr(u.evUnitTransmissionEfficiency01, 1.0), 0.5, 1.0) * torqueShareScale;
                    double tq = tqDrive * (unitRatio / globalRatio) * clutchGateEff * reverseSign;
                    tqSum += tq;
                    netSum += u.mechFailed ? 0.0 : tqDrive;
                    evPowerSumW += tqEngine * omega;
                    rpmWeighted += (Math.abs(tqDrive) + 1e-3) * rigidRpm;
                    rpmWeight += Math.abs(tqDrive) + 1e-3;
                    accumulateWheelTorqueDemand(wheelDemandAbsNm, u.wheelMask, Math.abs(tq * globalRatio));
                    u.lastRpm = finiteOr(rigidRpm, 0.0);
                    u.lastRpmDelta = 0.0;
                    u.lastRpmDeltaPost = 0.0;
                    u.lastShaftTorqueNm = finiteOr(tqDrive, 0.0);
                    u.lastNetTorqueNm = finiteOr(tqDrive, 0.0);
                    u.lastHp = finiteOr(tqDrive * rigidRpm / 7127.0, 0.0);
                    u.lastFuelCut = false;
                    continue;
                }
                if (type.contains("rot")) {
                    WankelStepResult wr = stepWankelModel(u, dt, throttle01, brake01, clutchGate, coupledLoadNm, unitRpmFromWheel, customRuntime);
                    double tqEngineRaw = applyEcuArbitration(wr.shaftTorqueNm(), throttle01, brake01, u.shiftTimerS > 1e-6, rigidRpm, customRuntime, false, u.unitRedlineRpm, u.unitLimiterRpm);
                    double omega = Math.max(0.0, rigidRpm) * (2.0 * Math.PI) / 60.0;
                    double mechScale = applyUnitMechanicalLimits(
                            u,
                            dt,
                            rigidRpm,
                            tqEngineRaw,
                            tqEngineRaw * omega,
                            finiteOr(u.rotaryCoreTempC, 95.0),
                            false,
                            true
                    );
                    double tqEngine = tqEngineRaw * mechScale * torqueShareScale;
                    if (u.mechFailed) tqEngine = 0.0;
                    double clutchGateEff = u.mechFailed ? 0.0 : clutchGate;
                    double tq = tqEngine * (unitRatio / globalRatio) * clutchGateEff * reverseSign;
                    tqSum += tq;
                    double netTorqueScaled = u.mechFailed ? 0.0 : (wr.netTorqueNm() * mechScale * torqueShareScale);
                    netSum += netTorqueScaled;
                    fuelCutAny = fuelCutAny || wr.fuelCut();
                    rpmWeighted += (Math.abs(tqEngine) + 1e-3) * rigidRpm;
                    rpmWeight += Math.abs(tqEngine) + 1e-3;
                    accumulateWheelTorqueDemand(wheelDemandAbsNm, u.wheelMask, Math.abs(tq * globalRatio));
                    u.wankelRpm = rigidRpm;
                    u.lastRpm = finiteOr(rigidRpm, 0.0);
                    u.lastRpmDelta = 0.0;
                    u.lastRpmDeltaPost = 0.0;
                    u.lastShaftTorqueNm = finiteOr(tqEngine, 0.0);
                    u.lastNetTorqueNm = finiteOr(netTorqueScaled, 0.0);
                    u.lastHp = finiteOr(tqEngine * rigidRpm / 7127.0, 0.0);
                    u.lastFuelCut = wr.fuelCut();
                    continue;
                }
                if (type.contains("steam")) {
                    SteamStepResult sr = stepSteamModel(u, dt, throttle01, brake01, clutchGate, coupledLoadNm, rigidRpm);
                    double tqEngineRaw = applyEcuArbitration(sr.shaftTorqueNm(), throttle01, brake01, u.shiftTimerS > 1e-6, rigidRpm, customRuntime, false, u.unitRedlineRpm, u.unitLimiterRpm);
                    double omega = Math.max(0.0, rigidRpm) * (2.0 * Math.PI) / 60.0;
                    double mechScale = applyUnitMechanicalLimits(
                            u,
                            dt,
                            rigidRpm,
                            tqEngineRaw,
                            tqEngineRaw * omega,
                            finiteOr(u.steamTempStateC, 120.0),
                            false,
                            false
                    );
                    double tqEngine = tqEngineRaw * mechScale * torqueShareScale;
                    if (u.mechFailed) tqEngine = 0.0;
                    double clutchGateEff = u.mechFailed ? 0.0 : clutchGate;
                    double tq = tqEngine * (unitRatio / globalRatio) * clutchGateEff * reverseSign;
                    tqSum += tq;
                    double netTorqueScaled = u.mechFailed ? 0.0 : (sr.netTorqueNm() * mechScale * torqueShareScale);
                    netSum += netTorqueScaled;
                    fuelCutAny = fuelCutAny || sr.fuelCut();
                    rpmWeighted += (Math.abs(tqEngine) + 1e-3) * rigidRpm;
                    rpmWeight += Math.abs(tqEngine) + 1e-3;
                    accumulateWheelTorqueDemand(wheelDemandAbsNm, u.wheelMask, Math.abs(tq * globalRatio));
                    u.lastRpm = finiteOr(rigidRpm, 0.0);
                    u.lastRpmDelta = 0.0;
                    u.lastRpmDeltaPost = 0.0;
                    u.lastShaftTorqueNm = finiteOr(tqEngine, 0.0);
                    u.lastNetTorqueNm = finiteOr(netTorqueScaled, 0.0);
                    u.lastHp = finiteOr(tqEngine * rigidRpm / 7127.0, 0.0);
                    u.lastFuelCut = sr.fuelCut();
                    continue;
                }
                if (u.combustionModel == null) {
                    EngineParameters p = u.unitParams != null ? u.unitParams : activeParams;
                    if (p == null) continue;
                    u.combustionModel = new EngineModel(p, random);
                }
                EngineModel em = u.combustionModel;
                em.setThrottle(throttle01);
                em.setExternalLoadTorqueNm(coupledLoadNm);
                em.step(dt);
                double rpmFree = Math.max(0.0, finiteOr(em.getRpm(), rigidRpm));
                double limiterHardRpm = Math.max(1200.0, finiteOr(u.unitLimiterRpm, Math.max(1200.0, finiteOr(u.unitRedlineRpm, 7000.0))));
                double rpm = rpmFree;
                if (rigidCoupling) {
                    // Avoid hard-locking RPM to wheel speed in independent-unit mode:
                    // clutch coupling should be strong, but not absolute, so unit RPM can react
                    // to large signed net torque events (especially strong backdrive regions).
                    double lock01 = clamp(clutchGate, 0.0, 1.0);
                    double tau = 0.020 + 0.120 * (1.0 - lock01);
                    double lockA = (1.0 - Math.exp(-dt / Math.max(1e-4, tau))) * lock01;
                    double netFreeNm = finiteOr(em.state().torque, 0.0);
                    if (netFreeNm < -250.0 && throttle01 > 0.10) {
                        double release01 = clamp((Math.abs(netFreeNm) - 250.0) / 1200.0, 0.0, 1.0);
                        lockA *= (1.0 - 0.75 * release01);
                    }
                    rpm = rpmFree + (rigidRpm - rpmFree) * clamp(lockA, 0.0, 1.0);
                }
                // Hard limiter guard: keep combustion RPM from running away far above configured limiter.
                // This preserves stability for imported/custom specs where transient coupling can overshoot.
                if (rpm > limiterHardRpm * 1.01) rpm = limiterHardRpm * 1.01;
                em.forceRpm(rpm);
                boolean unitFuelCut = em.isFuelCut();
                double limiterRpm = limiterHardRpm;
                boolean limiterLikelyArtifact = unitFuelCut
                        && throttle01 > 0.12
                        && brake01 < 0.20
                        && clutchGate > 0.55
                        && rpm < limiterRpm * 0.92;
                double tqEngine = em.getShaftTorqueAvailableNm();
                if (customRuntime != null && customRuntime.turboMaxBoostBar != null && customRuntime.turboMaxBoostBar.length > 0) {
                    TurboDynamicResult tr = updatePerTurboDynamics(customRuntime, u.turboSpoolState01, throttle01, rpm, dt);
                    tqEngine *= tr.torqueScale();
                    u.turboSpool01 = tr.spool01();
                    u.turboBoostBar = tr.boostBar();
                } else {
                    u.turboSpool01 = clamp(finiteOr(em.getTurboSpool(), 0.0), 0.0, 1.2);
                    u.turboBoostBar = finiteOr(em.getBoostBarGauge(), 0.0);
                }
                double thermalProxyC = Math.max(20.0, 0.5 * (em.getCoolantTempK() + em.getOilTempK()) - 273.15);
                double fiScale = applyForcedInductionMechanicalLimits(
                        u, dt, rpm, tqEngine, u.turboBoostBar, u.turboSpool01, thermalProxyC
                );
                tqEngine *= fiScale;
                if (u.fiFailed) {
                    u.turboSpool01 = 0.0;
                    u.turboBoostBar = 0.0;
                }
                tqEngine = applyEcuArbitration(tqEngine, throttle01, brake01, u.shiftTimerS > 1e-6, rpm, customRuntime, false, u.unitRedlineRpm, u.unitLimiterRpm);
                tqEngine *= vvtVvlTorqueScale(rpm, throttle01, customRuntime != null ? customRuntime.vvtMode : "none");
                tqEngine *= cylinderImbalanceScale(simTime, rpm, Math.max(1, u.unitCylinders), customRuntime != null ? customRuntime.cylinderImbalance01 : 0.01);
                tqEngine *= clamp(finiteOr(u.unitCombustionTorqueScale, 1.0), 0.35, 5.0);
                double targetNm = perUnitTorqueTargetNm(u, rpm) * clamp(throttle01, 0.0, 1.0);
                if (throttle01 > 0.02 && !(unitFuelCut && rpm >= limiterRpm * 0.97)) {
                    // Blend toward per-unit builder torque curve so custom multi-motor ICE units
                    // follow their configured power/torque behavior.
                    // If instantaneous model torque goes negative under throttle, recover more aggressively.
                    double blend = tqEngine >= 0.0 ? 0.70 : 0.90;
                    tqEngine = (1.0 - blend) * tqEngine + blend * Math.max(0.0, targetNm);
                }
                if (limiterLikelyArtifact) {
                    // In coupled multi-motor mode the combustion model can momentarily free-run inside a frame
                    // and latch limiter fuel-cut even though wheel-coupled RPM is far below limiter.
                    // Recover with the configured per-unit torque target at current coupled RPM.
                    tqEngine = Math.max(tqEngine, Math.max(0.0, targetNm) * 0.88);
                    unitFuelCut = false;
                }
                // Additional positive-torque cut at/above limiter to enforce configured RPM ceiling.
                if (rpm >= limiterRpm * 0.995 && tqEngine > 0.0) {
                    tqEngine *= clamp(1.0 - 6.5 * (rpm / Math.max(1.0, limiterRpm) - 0.995), 0.0, 1.0);
                    if (rpm >= limiterRpm * 1.005) tqEngine = Math.min(0.0, tqEngine);
                }
                double omega = Math.max(0.0, rpm) * (2.0 * Math.PI) / 60.0;
                double thermalC = Math.max(20.0, 0.5 * (em.getCoolantTempK() + em.getOilTempK()) - 273.15);
                double mechScale = applyUnitMechanicalLimits(
                        u,
                        dt,
                        rpm,
                        tqEngine,
                        tqEngine * omega,
                        thermalC,
                        false,
                        false
                );
                tqEngine *= mechScale;
                if (em.isBlown()) {
                    u.mechFailed = true;
                    u.mechFailedPart = em.getBlownPart() == null ? "ENGINE_INTERNAL" : em.getBlownPart();
                    u.clutchEngagement01 = 0.0;
                    tqEngine = 0.0;
                    unitFuelCut = true;
                }
                double clutchGateEff = u.mechFailed ? 0.0 : clutchGate;
                tqEngine *= torqueShareScale;
                double tq = tqEngine * (unitRatio / globalRatio) * clutchGateEff * reverseSign;
                tqSum += tq;
                double netTorqueRaw;
                if (rigidCoupling || limiterLikelyArtifact) {
                    // In rigid-coupled mode, unit RPM is re-coupled after the combustion sub-step,
                    // so EngineModel's internal integrated net torque can diverge in sign/magnitude.
                    // Report net torque from post-coupling quantities instead.
                    netTorqueRaw = tqEngine / Math.max(1e-6, torqueShareScale) - coupledLoadNm;
                } else {
                    netTorqueRaw = finiteOr(em.state().torque, tqEngine / Math.max(1e-6, torqueShareScale));
                }
                if (u.mechFailed) {
                    netTorqueRaw = 0.0;
                    unitFuelCut = true;
                }
                double netTorqueScaled = netTorqueRaw * torqueShareScale;
                netSum += netTorqueScaled;
                fuelCutAny = fuelCutAny || unitFuelCut;
                rpmWeighted += (Math.abs(tqEngine) + 1e-3) * rpm;
                rpmWeight += Math.abs(tqEngine) + 1e-3;
                accumulateWheelTorqueDemand(wheelDemandAbsNm, u.wheelMask, Math.abs(tq * globalRatio));
                u.lastRpm = finiteOr(rpm, 0.0);
                u.lastRpmDelta = 0.0;
                u.lastRpmDeltaPost = 0.0;
                u.lastShaftTorqueNm = finiteOr(tqEngine, 0.0);
                u.lastNetTorqueNm = finiteOr(netTorqueScaled, tqEngine);
                u.lastHp = finiteOr(tqEngine * rpm / 7127.0, 0.0);
                u.lastFuelCut = unitFuelCut;
                double w = Math.abs(tqEngine) + 1e-3;
                turboSpoolWeighted += w * u.turboSpool01;
                turboBoostWeighted += w * u.turboBoostBar;
                turboWeight += w;
            }
            double rpmOut = rpmWeight > 1e-9 ? rpmWeighted / rpmWeight : 0.0;
            independentTurboSpool01 = turboWeight > 1e-9 ? turboSpoolWeighted / turboWeight : 0.0;
            independentTurboBoostBar = turboWeight > 1e-9 ? turboBoostWeighted / turboWeight : 0.0;
            double wheelSum = wheelDemandAbsNm[0] + wheelDemandAbsNm[1] + wheelDemandAbsNm[2] + wheelDemandAbsNm[3];
            double[] wheelWeights = null;
            if (wheelSum > 1e-9) {
                wheelWeights = new double[] {
                        wheelDemandAbsNm[0] / wheelSum,
                        wheelDemandAbsNm[1] / wheelSum,
                        wheelDemandAbsNm[2] / wheelSum,
                        wheelDemandAbsNm[3] / wheelSum
                };
            }
            return new UnitStepSummary(rpmOut, tqSum, netSum, evPowerSumW, fuelCutAny, globalRatio, wheelWeights);
        }

        private static String dominantUnitFailurePart(double rpmStress, double torqueStress, double powerStress, double thermalStress) {
            double m = rpmStress;
            String part = "OVERSPEED";
            if (torqueStress > m) {
                m = torqueStress;
                part = "TORSION";
            }
            if (powerStress > m) {
                m = powerStress;
                part = "POWERTRAIN";
            }
            if (thermalStress > m) {
                part = "THERMAL";
            }
            return part;
        }

        private double applyUnitMechanicalLimits(PowerUnitRuntime u,
                                                 double dt,
                                                 double rpm,
                                                 double shaftTorqueNm,
                                                 double mechPowerW,
                                                 double thermalC,
                                                 boolean electricUnit,
                                                 boolean rotaryUnit) {
            if (u == null) return 1.0;
            if (u.mechFailed) return 0.0;
            double rpmStress = Math.abs(finiteOr(rpm, 0.0)) / Math.max(1.0, finiteOr(u.mechRpmLimit, 1.0));
            double torqueStress = Math.abs(finiteOr(shaftTorqueNm, 0.0)) / Math.max(1.0, finiteOr(u.mechTorqueLimitNm, 1.0));
            double powerStress = Math.abs(finiteOr(mechPowerW, 0.0)) / Math.max(1.0, finiteOr(u.mechPowerLimitKw, 1.0) * 1000.0);
            double thermalStress = Math.max(0.0, finiteOr(thermalC, 20.0)) / Math.max(1.0, finiteOr(u.mechThermalLimitC, 1.0));
            double stress = Math.max(Math.max(rpmStress, torqueStress), Math.max(powerStress, thermalStress));
            u.mechStress01 = stress;
            if (stress <= 1.0) {
                u.mechDamage01 = Math.max(0.0, u.mechDamage01 - dt * 0.12);
            } else {
                double over = stress - 1.0;
                double rate = 0.30 + 1.9 * over * over;
                if (stress > 1.30) rate += 2.1 * (stress - 1.30);
                if (electricUnit && thermalStress > 1.0) rate *= 1.20;
                if (rotaryUnit && rpmStress > 1.0) rate *= 1.15;
                u.mechDamage01 = clamp(u.mechDamage01 + dt * rate, 0.0, 5.0);
            }
            boolean catastrophic = stress > (electricUnit ? 2.0 : rotaryUnit ? 2.05 : 2.15);
            if (u.mechDamage01 >= 1.0 || catastrophic) {
                u.mechFailed = true;
                u.mechFailedPart = dominantUnitFailurePart(rpmStress, torqueStress, powerStress, thermalStress);
                u.clutchEngagement01 = 0.0;
                return 0.0;
            }
            double soft = 1.0 - 0.40 * clamp(stress - 1.0, 0.0, 1.0) - 0.35 * clamp(u.mechDamage01, 0.0, 1.0);
            return clamp(soft, 0.0, 1.0);
        }

        private double applyForcedInductionMechanicalLimits(PowerUnitRuntime u,
                                                            double dt,
                                                            double rpm,
                                                            double shaftTorqueNm,
                                                            double boostBar,
                                                            double spool01,
                                                            double thermalC) {
            if (u == null) return 1.0;
            String ind = String.valueOf(u.unitInductionType == null ? "" : u.unitInductionType).toLowerCase(Locale.ROOT);
            boolean turbo = ind.contains("turbo");
            boolean supercharger = ind.contains("super");
            if (!turbo && !supercharger) {
                u.fiStress01 = 0.0;
                u.fiDamage01 = 0.0;
                u.fiFailed = false;
                u.fiFailedPart = "NONE";
                return 1.0;
            }
            if (u.fiFailed) {
                double boost = Math.max(0.0, finiteOr(boostBar, 0.0));
                return clamp(1.0 / (1.0 + 0.55 * boost), 0.35, 1.0);
            }
            double r = Math.max(0.0, finiteOr(rpm, 0.0));
            // Do not use raw signed engine shaft torque directly for FI hardware stress.
            // FI rotating groups see only a smaller parasitic/drive subset of engine torque,
            // and negative engine-braking torque does not load FI hardware like positive drive.
            double tqDrive = Math.max(0.0, finiteOr(shaftTorqueNm, 0.0));
            double boost = Math.max(0.0, finiteOr(boostBar, 0.0));
            double spool = clamp(finiteOr(spool01, 0.0), 0.0, 1.5);
            double tC = Math.max(20.0, finiteOr(thermalC, 20.0));
            double rpmProxy;
            if (turbo) {
                rpmProxy = r
                        * Math.max(1.0, finiteOr(u.fiDriveRatio, 1.0))
                        * (1.0 + 1.25 * boost)
                        * Math.pow(58.0 / Math.max(20.0, finiteOr(u.fiWheelOrRotorDiameterMm, 58.0)), 1.35)
                        * 8.5;
            } else {
                rpmProxy = r * Math.max(0.5, finiteOr(u.fiDriveRatio, 1.0));
            }
            double rpmStress = rpmProxy / Math.max(1.0, finiteOr(u.fiRpmLimit, 1.0));
            double boostRef = Math.max(0.25, finiteOr(u.fiBoostLimitBar, 1.0));
            double boost01 = clamp(boost / boostRef, 0.0, 2.5);
            double dispL = Math.max(0.2, finiteOr(u.unitDisplacementL, 2.0));
            double driveRatio = Math.max(0.5, finiteOr(u.fiDriveRatio, 1.0));
            double fiDriveTorqueProxyNm;
            if (supercharger) {
                // Belt/gear-driven superchargers consume substantial but bounded parasitic torque.
                double baseParasitic = (10.0 + 6.0 * dispL + 36.0 * boost01) * driveRatio;
                double engineShare = tqDrive * (0.08 + 0.06 * boost01);
                fiDriveTorqueProxyNm = Math.max(baseParasitic, engineShare);
            } else {
                // Turbocharger shaft torque is generally lower than crank torque and mostly
                // tied to boost/spool/exhaust energy, not direct driveline spikes.
                double baseParasitic = 6.0 + 22.0 * boost01 + 18.0 * clamp(spool, 0.0, 1.2);
                double engineShare = tqDrive * (0.015 + 0.018 * boost01);
                fiDriveTorqueProxyNm = Math.max(baseParasitic, engineShare);
            }
            double torqueStress = fiDriveTorqueProxyNm / Math.max(1.0, finiteOr(u.fiTorqueLimitNm, 1.0));
            double boostStress = boost / Math.max(0.2, finiteOr(u.fiBoostLimitBar, 1.0));
            double thermalStress = tC / Math.max(1.0, finiteOr(u.fiThermalLimitC, 1.0));
            double spoolShock = turbo ? clamp((spool - 1.0) / 0.25, 0.0, 2.5) : 0.0;
            double rawStress = Math.max(Math.max(rpmStress, torqueStress), Math.max(boostStress, thermalStress));
            rawStress = Math.max(rawStress, 0.75 * spoolShock);
            // Smooth FI stress so short drift transients do not unrealistically insta-fail hardware.
            double prev = Math.max(0.0, finiteOr(u.fiStressFiltered01, 0.0));
            double tauS = turbo ? 0.22 : 0.28;
            double a = clamp(dt / Math.max(1e-4, tauS), 0.0, 1.0);
            double stress = prev + (rawStress - prev) * a;
            u.fiStressFiltered01 = stress;
            u.fiStress01 = stress;
            if (stress <= 1.0 && rawStress <= 1.0) {
                u.fiDamage01 = Math.max(0.0, u.fiDamage01 - dt * 0.14);
            } else {
                double over = stress - 1.0;
                double rate = 0.24 + 1.45 * over * over;
                if (stress > 1.30) rate += 1.7 * (stress - 1.30);
                if (turbo && thermalStress > 1.0) rate *= 1.18;
                u.fiDamage01 = clamp(u.fiDamage01 + dt * rate, 0.0, 5.0);
            }
            boolean catastrophic = rawStress > (turbo ? 2.45 : 2.30) && stress > (turbo ? 2.15 : 2.00);
            if (u.fiDamage01 >= 1.0 || catastrophic) {
                u.fiFailed = true;
                u.fiFailedPart = turbo ? "TURBOCHARGER" : "SUPERCHARGER";
                return clamp(1.0 / (1.0 + 0.55 * boost), 0.35, 1.0);
            }
            double soft = 1.0 - 0.22 * clamp(stress - 1.0, 0.0, 1.0) - 0.28 * clamp(u.fiDamage01, 0.0, 1.0);
            return clamp(soft, 0.0, 1.0);
        }

        private boolean hasTurboFailureForExhaustTone() {
            if (powerUnitRuntimes != null && !powerUnitRuntimes.isEmpty()) {
                for (PowerUnitRuntime u : powerUnitRuntimes) {
                    if (u == null || !u.fiFailed) continue;
                    String part = String.valueOf(u.fiFailedPart == null ? "" : u.fiFailedPart).toLowerCase(Locale.ROOT);
                    String ind = String.valueOf(u.unitInductionType == null ? "" : u.unitInductionType).toLowerCase(Locale.ROOT);
                    if (part.contains("turbo") || ind.contains("turbo")) return true;
                }
            }
            if (model != null && model.isBlown()) {
                String part = String.valueOf(model.getBlownPart() == null ? "" : model.getBlownPart()).toLowerCase(Locale.ROOT);
                if (part.contains("turbo")) return true;
            }
            return false;
        }

        private String motorStatesJson() {
            if (powerUnitRuntimes == null || powerUnitRuntimes.isEmpty()) return "";
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < powerUnitRuntimes.size(); i++) {
                PowerUnitRuntime u = powerUnitRuntimes.get(i);
                if (u == null) continue;
                if (sb.length() > 0) sb.append(',');
                sb.append(String.format(Locale.US,
                        "{\"index\":%d,\"type\":\"%s\",\"gear\":%d,\"elem_count\":%d,\"cvt\":%s,\"total_ratio\":%.5f,\"rpm\":%.3f,\"redline_rpm\":%.3f,\"limiter_rpm\":%.3f,\"fuel_cut\":%s,\"torque_nm\":%.3f,\"net_torque_nm\":%.3f,\"hp\":%.3f,\"clutch_engagement\":%.4f,\"turbo_spool\":%.4f,\"boost_bar\":%.4f,\"recovery_active\":%s,\"recovery_timer_s\":%.3f,\"recovery_watch_nm\":%.3f,\"backdrive_timer_s\":%.3f,\"wheel_coupled_rpm\":%.3f,\"rpm_delta\":%.3f,\"rpm_delta_post\":%.3f,\"coupled_load_nm\":%.3f,\"fi_stress\":%.4f,\"fi_damage\":%.4f,\"fi_failed\":%s,\"fi_failed_part\":\"%s\",\"mech_stress\":%.4f,\"mech_damage\":%.4f,\"mech_failed\":%s,\"mech_failed_part\":\"%s\"}",
                        i + 1,
                        escapeJson(u.type == null ? "piston" : u.type),
                        Math.max(0, u.gear),
                        Math.max(1, u.animElementCount),
                        u.cvtLike ? "true" : "false",
                        finiteOr(unitTotalRatio(u), 0.0),
                        finiteOr(u.lastRpm, 0.0),
                        Math.max(1200.0, finiteOr(u.unitRedlineRpm, activeParams != null ? activeParams.redlineRpm() : 7000.0)),
                        Math.max(1200.0, finiteOr(u.unitLimiterRpm, activeParams != null ? activeParams.limiterRpm() : 7300.0)),
                        u.lastFuelCut ? "true" : "false",
                        finiteOr(u.lastShaftTorqueNm, 0.0),
                        finiteOr(u.lastNetTorqueNm, 0.0),
                        finiteOr(u.lastHp, 0.0),
                        clamp(finiteOr(u.clutchEngagement01, 1.0), 0.0, 1.0),
                        clamp(finiteOr(u.turboSpool01, 0.0), 0.0, 1.5),
                        finiteOr(u.turboBoostBar, 0.0),
                        (u.clutchRecoveryModeS > 1e-6 || u.clutchEscapeTimerS > 1e-6) ? "true" : "false",
                        Math.max(finiteOr(u.clutchRecoveryModeS, 0.0), finiteOr(u.clutchEscapeTimerS, 0.0)),
                        finiteOr(u.recoveryWatchTorqueNm, 0.0),
                        finiteOr(u.backdriveNegTimerS, 0.0),
                        finiteOr(u.lastWheelCoupledRpm, 0.0),
                        finiteOr(u.lastRpmDelta, 0.0),
                        finiteOr(u.lastRpmDeltaPost, 0.0),
                        finiteOr(u.lastCoupledLoadNm, 0.0),
                        clamp(finiteOr(u.fiStress01, 0.0), 0.0, 9.0),
                        clamp(finiteOr(u.fiDamage01, 0.0), 0.0, 9.0),
                        u.fiFailed ? "true" : "false",
                        escapeJson(u.fiFailedPart == null ? "NONE" : u.fiFailedPart),
                        clamp(finiteOr(u.mechStress01, 0.0), 0.0, 9.0),
                        clamp(finiteOr(u.mechDamage01, 0.0), 0.0, 9.0),
                        u.mechFailed ? "true" : "false",
                        escapeJson(u.mechFailedPart == null ? "NONE" : u.mechFailedPart)
                ));
            }
            return sb.toString();
        }

        private TurboDynamicResult updatePerTurboDynamics(CustomRuntimeConfig cfg,
                                                          double[] spoolState,
                                                          double throttle01,
                                                          double rpm,
                                                          double dt) {
            if (cfg == null || cfg.turboMaxBoostBar == null || cfg.turboMaxBoostBar.length == 0 || !Double.isFinite(rpm)) {
                return new TurboDynamicResult(1.0, 0.0, 0.0);
            }
            if (spoolState == null || spoolState.length != cfg.turboMaxBoostBar.length) {
                spoolState = new double[cfg.turboMaxBoostBar.length];
            }
            double idle = Math.max(500.0, activeParams != null ? activeParams.idleRpmTarget() : 800.0);
            double redline = Math.max(idle + 1200.0, activeParams != null ? activeParams.redlineRpm() : 7000.0);
            double rpmFrac = clamp((rpm - idle) / Math.max(400.0, redline - idle), 0.0, 1.15);
            double request = clamp(throttle01, 0.0, 1.0) * clamp(0.15 + 0.85 * rpmFrac, 0.0, 1.0);
            double boostWeighted = 0.0;
            double spoolWeighted = 0.0;
            double wSum = 0.0;
            for (int i = 0; i < cfg.turboMaxBoostBar.length; i++) {
                double tau = clamp(cfg.turboSpoolTimeS != null && i < cfg.turboSpoolTimeS.length ? cfg.turboSpoolTimeS[i] : 0.22, 0.01, 5.0);
                double w = cfg.turboWeight != null && i < cfg.turboWeight.length ? cfg.turboWeight[i] : 1.0;
                double a = 1.0 - Math.exp(-dt / tau);
                spoolState[i] = clamp(spoolState[i] + (request - spoolState[i]) * a, 0.0, 1.25);
                double b = cfg.turboMaxBoostBar[i] * spoolState[i];
                boostWeighted += w * b;
                spoolWeighted += w * spoolState[i];
                wSum += w;
            }
            double boostBar = wSum > 1e-9 ? boostWeighted / wSum : 0.0;
            double spool01 = wSum > 1e-9 ? spoolWeighted / wSum : 0.0;
            double desiredScale = 1.0 + 0.5 * Math.max(0.0, boostBar);
            double scale = desiredScale;
            scale = clamp(scale, 0.60, 1.80);
            return new TurboDynamicResult(scale, spool01, boostBar);
        }

        private UnitStepSummary stepEvUnit(PowerUnitRuntime u,
                                           double dt,
                                           double throttle01,
                                           double brake01,
                                           double handbrake01,
                                           double unitRatio) {
            if (u == null) return new UnitStepSummary(0.0, 0.0, 0.0, 0.0, false);
            double totalRatio = Math.max(1e-6, unitRatio);
            double wheelRadius = Math.max(1e-6, activeVehicle.speedReferenceRadiusM());
            double speedSigned = drivetrain.getVehicleSpeedMps();
            double wheelOmega = speedSigned / wheelRadius;
            double motorRpmSigned = wheelOmega * totalRatio * 60.0 / (2.0 * Math.PI);
            double motorRpmAbs = Math.abs(motorRpmSigned);
            if (throttle01 > 0.02 && brake01 < 0.15) {
                double spinFloor = Math.max(350.0, finiteOr(u.evUnitBaseRpm, 1200.0) * 0.55);
                motorRpmAbs = Math.max(motorRpmAbs, spinFloor);
            }
            double evBaseRpm = Math.max(0.0, finiteOr(u.evUnitBaseRpm, customRuntime != null ? customRuntime.evBaseRpm : 4800.0));
            double evMaxRpm = Math.max(evBaseRpm + 500.0, finiteOr(u.evUnitMaxRpm, customRuntime != null ? customRuntime.evMaxRpm : 16000.0));
            double evPeakTorqueNm = Math.max(40.0, finiteOr(u.evUnitPeakTorqueNm, customRuntime != null ? customRuntime.evPeakTorqueNm : 600.0));
            double evPeakPowerKw = Math.max(5.0, finiteOr(u.evUnitPeakPowerKw, customRuntime != null ? customRuntime.evPeakPowerKw : 300.0));
            double evKtNmPerA = Math.max(0.05, finiteOr(u.evUnitKtNmPerA, customRuntime != null ? customRuntime.evKtNmPerA : 0.65));
            double evMotorEff = clamp(finiteOr(u.evUnitMotorEfficiency01, customRuntime != null ? customRuntime.evMotorEfficiency01 : 0.93), 0.5, 1.0);
            double evRegenNm = Math.max(0.0, finiteOr(u.evUnitRegenTorqueNm, customRuntime != null ? customRuntime.evRegenTorqueNm : 180.0));
            double evBatteryKWh = Math.max(1.0, finiteOr(u.evUnitBatteryKWh, customRuntime != null ? customRuntime.evBatteryKWh : 90.0));
            double evMaxBatteryCurrentA = Math.max(60.0, finiteOr(u.evUnitMaxBatteryCurrentA, customRuntime != null ? customRuntime.evMaxBatteryCurrentA : 900.0));
            double evNominalVdc = Math.max(120.0, finiteOr(u.evUnitNominalVdc, customRuntime != null ? customRuntime.evNominalVdc : 800.0));
            double evInternalResistanceOhm = clamp(finiteOr(u.evUnitInternalResistanceOhm, customRuntime != null ? customRuntime.evInternalResistanceOhm : 0.025), 0.001, 0.40);
            var config = new ElectricMotorModel.Config(evNominalVdc, evInternalResistanceOhm,
                    evMaxBatteryCurrentA, evKtNmPerA, evPeakTorqueNm, evPeakPowerKw, evMotorEff,
                    evBaseRpm, evMaxRpm, evRegenNm, evBatteryKWh);
            var result = ElectricMotorModel.step(u.electric, config, dt, motorRpmAbs,
                    throttle01, brake01, handbrake01);
            return new UnitStepSummary(motorRpmAbs, result.motorTorqueNm(), result.motorTorqueNm(),
                    result.mechanicalPowerW(), false);
        }

        private static double vvtVvlTorqueScale(double rpm, double throttle01, String mode) {
            String m = mode == null ? "" : mode.toLowerCase(Locale.ROOT);
            if (m.isBlank() || m.contains("none")) return 1.0;
            double low = clamp((3500.0 - rpm) / 3000.0, 0.0, 1.0);
            double high = clamp((rpm - 4200.0) / 3500.0, 0.0, 1.0);
            if (m.contains("intake+exhaust")) return 1.0 + 0.05 * low + 0.08 * high * (0.35 + 0.65 * throttle01);
            if (m.contains("variable lift")) return 1.0 + 0.03 * low + 0.10 * high * (0.30 + 0.70 * throttle01);
            if (m.contains("intake")) return 1.0 + 0.04 * low + 0.06 * high * (0.35 + 0.65 * throttle01);
            return 1.0;
        }





        private static double perUnitTorqueTargetNm(PowerUnitRuntime u, double rpm) {
            if (u == null || !Double.isFinite(rpm) || rpm <= 0.0) return 0.0;
            double peakT = Math.max(20.0, finiteOr(u.unitPeakTorqueNm, 200.0));
            double idle = Math.max(350.0, finiteOr(u.unitIdleRpm, 800.0));
            double redline = Math.max(idle + 800.0, finiteOr(u.unitRedlineRpm, 7000.0));
            double pKw = Math.max(1.0, finiteOr(u.unitPeakPowerKw, peakT * redline / 9549.0));
            double pRpm = clamp(finiteOr(u.unitPeakPowerRpm, redline * 0.82), idle + 300.0, redline);
            double tStart = clamp(finiteOr(u.unitPeakTorqueRpmStart, idle + 0.28 * (redline - idle)), idle, redline);
            double tEnd = clamp(finiteOr(u.unitPeakTorqueRpmEnd, Math.max(tStart + 400.0, redline * 0.72)), tStart, redline);
            double tAtPower = pKw * 9549.0 / Math.max(1.0, pRpm);
            double tLow = 0.58 * peakT;
            if (rpm <= tStart) {
                double x = clamp((rpm - idle) / Math.max(1e-6, tStart - idle), 0.0, 1.0);
                x = smoothstep01(x);
                return tLow + (peakT - tLow) * x;
            }
            if (rpm <= tEnd) return peakT;
            if (rpm <= pRpm) {
                double x = clamp((rpm - tEnd) / Math.max(1e-6, pRpm - tEnd), 0.0, 1.0);
                x = smoothstep01(x);
                return peakT + (tAtPower - peakT) * x;
            }
            double tail = tAtPower * Math.pow(Math.max(0.25, pRpm / Math.max(pRpm, rpm)), 0.85);
            return Math.max(0.20 * peakT, tail);
        }

        private SteamStepResult stepSteamModel(PowerUnitRuntime unit, double dt, double throttle01,
                                               double brake01, double clutch01, double loadTorqueNm,
                                               double wheelCoupledRpm) {
            if (unit == null) return new SteamStepResult(0.0, 0.0, 0.0, true);
            SteamMotorModel.State state = unit.steam;
            state.steamBoilerPressureBar = unit.steamBoilerPressureBar;
            state.steamBoilerVolumeL = unit.steamBoilerVolumeL;
            state.steamBurnRate01 = unit.steamBurnRate01;
            state.steamCondenserEfficiency01 = unit.steamCondenserEfficiency01;
            state.steamCutoff01 = unit.steamCutoff01;
            state.steamExpanderEfficiency01 = unit.steamExpanderEfficiency01;
            state.steamFuelType = unit.steamFuelType;
            state.steamMaxSteamTempC = unit.steamMaxSteamTempC;
            state.steamMechanicalEfficiency01 = unit.steamMechanicalEfficiency01;
            state.steamPressureStateBar = unit.steamPressureStateBar;
            state.steamSuperheatC = unit.steamSuperheatC;
            state.steamTempStateC = unit.steamTempStateC;
            state.steamWaterMassKg = unit.steamWaterMassKg;
            state.steamWaterStateKg = unit.steamWaterStateKg;
            state.unitIdleRpm = unit.unitIdleRpm;
            state.unitInertiaKgM2 = unit.unitInertiaKgM2;
            state.unitLimiterRpm = unit.unitLimiterRpm;
            state.unitPeakPowerKw = unit.unitPeakPowerKw;
            state.unitPeakTorqueNm = unit.unitPeakTorqueNm;
            state.unitRedlineRpm = unit.unitRedlineRpm;
            SteamMotorModel.Result result = SteamMotorModel.step(state, dt, throttle01, brake01,
                    clutch01, loadTorqueNm, wheelCoupledRpm, drivetrain != null && drivetrain.isShiftActive());
            unit.steamPressureStateBar = state.steamPressureStateBar;
            unit.steamTempStateC = state.steamTempStateC;
            unit.steamWaterStateKg = state.steamWaterStateKg;
            return new SteamStepResult(result.rpm(), result.shaftTorqueNm(), result.netTorqueNm(), result.fuelCut());
        }

        private WankelStepResult stepWankelModel(double dt,
                                                 double throttle01,
                                                 double brake01,
                                                 double clutch01,
                                                 double loadTorqueNm,
                                                 CustomRuntimeConfig cfg) {
            PowerUnitRuntime tmp = new PowerUnitRuntime();
            tmp.wankelRpm = wankelRpm;
            tmp.wankelCoreThetaRad = wankelCoreThetaRad;
            tmp.wankelLimiterHoldS = wankelLimiterHoldS;
            tmp.wankelLastShaftTorqueNm = wankelLastShaftTorqueNm;
            tmp.wankelLastNetTorqueNm = wankelLastNetTorqueNm;
            tmp.wankelFuelCut = wankelFuelCut;
            tmp.rotaryCoreTempC = rotaryCoreTempC;
            WankelStepResult out = stepWankelModel(tmp, dt, throttle01, brake01, clutch01, loadTorqueNm, Double.NaN, cfg);
            wankelRpm = tmp.wankelRpm;
            wankelCoreThetaRad = tmp.wankelCoreThetaRad;
            wankelLimiterHoldS = tmp.wankelLimiterHoldS;
            wankelLastShaftTorqueNm = tmp.wankelLastShaftTorqueNm;
            wankelLastNetTorqueNm = tmp.wankelLastNetTorqueNm;
            wankelFuelCut = tmp.wankelFuelCut;
            rotaryCoreTempC = tmp.rotaryCoreTempC;
            return out;
        }

        private WankelStepResult stepWankelModel(PowerUnitRuntime unit, double dt, double throttle01,
                                                 double brake01, double clutch01, double loadTorqueNm,
                                                 double wheelCoupledRpm, CustomRuntimeConfig cfg) {
            WankelModel.State state = unit.rotary;
            state.rotaryCoreTempC = unit.rotaryCoreTempC;
            state.unitIdleRpm = unit.unitIdleRpm;
            state.unitLimiterRpm = unit.unitLimiterRpm;
            state.unitPeakTorqueNm = unit.unitPeakTorqueNm;
            state.unitRedlineRpm = unit.unitRedlineRpm;
            state.unitRotorCount = unit.unitRotorCount;
            state.wankelCoreThetaRad = unit.wankelCoreThetaRad;
            state.wankelFuelCut = unit.wankelFuelCut;
            state.wankelLastNetTorqueNm = unit.wankelLastNetTorqueNm;
            state.wankelLastShaftTorqueNm = unit.wankelLastShaftTorqueNm;
            state.wankelLimiterHoldS = unit.wankelLimiterHoldS;
            state.wankelRpm = unit.wankelRpm;
            WankelModel.Inputs inputs = new WankelModel.Inputs(
                    activeParams != null ? activeParams.idleRpmTarget() : 900.0,
                    activeParams != null ? activeParams.redlineRpm() : 8500.0,
                    activeParams != null ? activeParams.limiterRpm() : Double.NaN,
                    activeParams != null ? activeParams.momentOfInertiaKgM2() : 0.14,
                    cfg.rotorCount, cfg.rotaryPeakTorqueNm);
            WankelModel.Result result = WankelModel.step(state, inputs, dt, throttle01, brake01,
                    clutch01, loadTorqueNm, wheelCoupledRpm, drivetrain != null && drivetrain.isShiftActive());
            unit.rotaryCoreTempC = state.rotaryCoreTempC;
            unit.wankelCoreThetaRad = state.wankelCoreThetaRad;
            unit.wankelFuelCut = state.wankelFuelCut;
            unit.wankelLastNetTorqueNm = state.wankelLastNetTorqueNm;
            unit.wankelLastShaftTorqueNm = state.wankelLastShaftTorqueNm;
            unit.wankelLimiterHoldS = state.wankelLimiterHoldS;
            unit.wankelRpm = state.wankelRpm;
            return new WankelStepResult(result.rpm(), result.shaftTorqueNm(), result.netTorqueNm(), result.fuelCut());
        }

        private static double smoothstep01(double x) {
            double u = clamp(x, 0.0, 1.0);
            return u * u * (3.0 - 2.0 * u);
        }

        private static double cylinderImbalanceScale(double simTimeS, double rpm, int cylinders, double imbalance01) {
            double a = clamp(Math.abs(imbalance01), 0.0, 0.12);
            if (a < 1e-6 || !Double.isFinite(rpm) || rpm < 50.0) return 1.0;
            double firingHz = Math.max(1.0, rpm / 120.0 * Math.max(1, cylinders));
            double phase = 2.0 * Math.PI * firingHz * simTimeS;
            return 1.0 + a * Math.sin(phase);
        }

        private static double physicsEngineFiringHz(double rpm, String engineMode, int cylinders, int rotors) {
            double rpmSafe = clamp(finiteOr(rpm, 0.0), 0.0, 60_000.0);
            String mode = engineMode == null ? "" : engineMode.toUpperCase(Locale.ROOT);
            if (mode.contains("EV")) return 0.0;
            if (mode.contains("ROTARY")) {
                // Wankel approximation: ~1.5 combustions per rotor per eccentric-shaft revolution.
                int r = Math.max(1, Math.min(16, rotors > 0 ? rotors : Math.max(1, cylinders / 3)));
                return finiteHz(rpmSafe * (1.5 * r) / 60.0, 0.0, 0.0, 12_000.0);
            }
            // 4-stroke piston/steam approximation: one combustion event every 2 revolutions per cylinder.
            int c = Math.max(1, Math.min(64, cylinders));
            return finiteHz(rpmSafe * c / 120.0, 0.0, 0.0, 12_000.0);
        }

        private static double physicsExhaustResHz(double displacementL,
                                                  int cylinders,
                                                  int rotors,
                                                  String engineMode,
                                                  String exhaustSystem,
                                                  double exhaustEgtK,
                                                  double exhaustBackpressurePa,
                                                  double exhaustPulseHz,
                                                  double exhaustPulseFactor) {
            String mode = engineMode == null ? "" : engineMode.toUpperCase(Locale.ROOT);
            if (mode.contains("EV")) return 0.0;
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 40.0);
            int c = Math.max(1, cylinders);
            int r = Math.max(1, rotors > 0 ? rotors : Math.max(1, c / 3));
            int working = mode.contains("ROTARY") ? Math.max(3, r * 3) : c;

            double tK = clamp(finiteOr(exhaustEgtK, 850.0), 300.0, 1500.0);
            // Exhaust sound speed proxy in hot gas.
            double cSound = Math.sqrt(Math.max(1.0, 1.33 * 287.0 * tK));
            // Pipe + muffler acoustic model:
            // - primary quarter-wave modes (1,3,5)
            // - muffler Helmholtz side-branch mode
            // - flow/backpressure-dependent pulse locking
            ExhaustAcousticTuning tuning = resolveExhaustAcousticTuning(exhaustSystem);
            double lPipe = 0.62 + 0.16 * Math.sqrt(disp) + 0.032 * working + (mode.contains("ROTARY") ? 0.06 : 0.0) + tuning.pipeLenBiasM;
            lPipe = clamp(lPipe, 0.35, 4.2);
            double f1 = finiteHz(cSound / (4.0 * lPipe), 120.0, 10.0, 7000.0);
            double f3 = finiteHz(3.0 * cSound / (4.0 * lPipe), 3.0 * f1, 20.0, 8000.0);
            double f5 = finiteHz(5.0 * cSound / (4.0 * lPipe), 5.0 * f1, 30.0, 9000.0);

            double neckDiaM = clamp(tuning.neckDiameterM, 0.018, 0.120);
            double neckLenM = clamp(tuning.neckLengthM, 0.030, 0.300);
            double cavityM3 = clamp(tuning.cavityVolumeM3, 0.002, 0.080);
            double neckArea = Math.PI * 0.25 * neckDiaM * neckDiaM;
            double helmhz = finiteHz((cSound / (2.0 * Math.PI)) * Math.sqrt(neckArea / (Math.max(1e-6, cavityM3) * Math.max(1e-4, neckLenM))), 90.0, 10.0, 2500.0);

            double baseRes = tuning.w1 * f1 + tuning.w3 * f3 + tuning.w5 * f5 + tuning.wh * helmhz;

            double pulseHz = finiteHz(exhaustPulseHz, 80.0, 1.0, 16_000.0);
            double lockOrder = finiteHz(Math.rint(baseRes / Math.max(1.0, pulseHz)), 1.0, 1.0, 64.0);
            double lockedHz = finiteHz(pulseHz * lockOrder, pulseHz, 1.0, 16_000.0);
            double pressure01 = clamp(finiteOr(exhaustBackpressurePa, 0.0) / 120_000.0, 0.0, 1.8);
            double pulse01 = clamp(finiteOr(exhaustPulseFactor, 1.0) - 0.8, 0.0, 2.2) / 2.2;
            double lockBlend = clamp((0.18 + 0.58 * pulse01 + 0.20 * pressure01) * (1.0 - 0.55 * tuning.damping01), 0.08, 0.78);

            return finiteHz(baseRes + (lockedHz - baseRes) * lockBlend, baseRes, 0.0, 5000.0);
        }

        private static ExhaustAcousticTuning resolveExhaustAcousticTuning(String rawSystem) {
            String s = rawSystem == null ? "" : rawSystem.toLowerCase(Locale.ROOT).replace('_', ' ').trim();
            if (s.contains("open header")) return new ExhaustAcousticTuning(0.04, 0.042, 0.060, 0.0045, 0.18, 0.56, 0.28, 0.11, 0.05);
            if (s.contains("straight pipe")) return new ExhaustAcousticTuning(0.02, 0.048, 0.070, 0.0060, 0.24, 0.54, 0.26, 0.12, 0.08);
            if (s.contains("side exit")) return new ExhaustAcousticTuning(-0.04, 0.052, 0.075, 0.0065, 0.28, 0.50, 0.25, 0.13, 0.12);
            if (s.contains("chambered muscle")) return new ExhaustAcousticTuning(0.10, 0.058, 0.120, 0.0120, 0.42, 0.46, 0.20, 0.10, 0.24);
            if (s.contains("performance resonated")) return new ExhaustAcousticTuning(0.06, 0.052, 0.100, 0.0100, 0.34, 0.50, 0.23, 0.11, 0.20);
            if (s.contains("muffled")) return new ExhaustAcousticTuning(0.16, 0.065, 0.140, 0.0160, 0.55, 0.44, 0.18, 0.08, 0.34);
            // stock resonated default
            return new ExhaustAcousticTuning(0.08, 0.055, 0.110, 0.0110, 0.38, 0.48, 0.22, 0.10, 0.22);
        }

        private String resolveCustomModelIdByName(String requestedDisplayName) {
            if (requestedDisplayName == null || requestedDisplayName.isBlank()) return null;
            String txt = carData.get("custom_models/index.json");
        if (txt == null) return null;
        Matcher m = JSON_OBJ_PATTERN.matcher(txt);
            while (m.find()) {
                String obj = "{" + m.group(1) + "}";
                String modelId = extractJsonString(obj, "model_id");
                String modelName = extractJsonString(obj, "model_name");
                if (modelId == null || modelId.isBlank() || modelName == null || modelName.isBlank()) continue;
                if (requestedDisplayName.equals(modelName) || requestedDisplayName.equalsIgnoreCase(modelName)) {
                    return modelId;
                }
            }
            return null;
        }

        private CustomRuntimeConfig loadCustomRuntimeConfig(String requestedDisplayName, String requestedModelId) {
            String modelId = requestedModelId;
            if (modelId == null || modelId.isBlank()) {
                modelId = resolveCustomModelIdByName(requestedDisplayName);
            }
            if (modelId == null || modelId.isBlank()) return null;
            String txt = carData.get("custom_models/" + modelId + ".json");
        if (txt == null) txt = carData.get("preview_models/" + modelId + ".json");
        if (txt == null) return null;
        String fileModelId = extractJsonString(txt, "model_id");
            String modelName = extractJsonString(txt, "model_name");
            if (modelName == null || modelName.isBlank()) return null;
            if (requestedModelId != null && !requestedModelId.isBlank()) {
                if (fileModelId != null && !fileModelId.isBlank() && !requestedModelId.equals(fileModelId)) return null;
            } else if (requestedDisplayName != null && !requestedDisplayName.isBlank() && !requestedDisplayName.equals(modelName)) {
                // only bind if the request is for this exact custom model name
                return null;
            }
            // Runtime parsing must be scoped to the actual spec payload to avoid collisions with
            // duplicated keys in metadata/wrapper sections.
            String specObj = extractNamedObject(txt, "spec");
            if (specObj != null && !specObj.isBlank()) {
                txt = specObj;
            }

            // Keep Java-side fallback defaults aligned with web/car_builder.js defaultTemplate().
            String engineObj = extractNamedObject(txt, "engine");
            String engineConfigObj = engineObj != null ? extractNamedObject(engineObj, "configuration") : null;
            String txObj = extractNamedObject(txt, "transmissionDriveline");
            String motorTypeRaw = normalizePrimaryMotorType(firstNonBlank(
                    extractJsonString(engineObj, "motorType"),
                    extractJsonString(txt, "motorType")
            ));
            boolean motorTypePiston = "piston".equals(motorTypeRaw);
            boolean motorTypeRotary = "rotary".equals(motorTypeRaw);
            boolean motorTypeSteam = "steam".equals(motorTypeRaw);
            boolean motorTypeElectric = "electric".equals(motorTypeRaw);
            boolean hasExplicitMotorType = motorTypePiston || motorTypeRotary || motorTypeSteam || motorTypeElectric;
            int cylinders = extractBuilderCylinders(txt, engineObj, 4);
            String layout = firstNonBlank(extractJsonString(engineConfigObj, "layout"), extractJsonString(txt, "layout"), "I");
            String layoutLc = layout.toLowerCase(Locale.ROOT);
            boolean legacyLayoutRequestsRotary = layoutLc.contains("rotary");
            boolean layoutRequestsRotary = motorTypeRotary || (!hasExplicitMotorType && legacyLayoutRequestsRotary);
            boolean rotaryMode = layoutRequestsRotary;
            int rotaryCountTopLevel = extractBuilderRotorCount(txt, engineObj, Math.max(1, cylinders));
            double displacementL = extractBuilderDisplacementL(txt, engineObj, cylinders, 2.0, 0.2, 20.0);
            double compression = clamp(extractJsonDouble(txt, "compressionRatio", 10.5), 5.0, 30.0);
            double idle = Math.max(300.0, extractJsonDouble(txt, "idleRpm", 750.0));
            double baseRedlineCap = layoutRequestsRotary
                    ? realisticRotaryRedlineCap(displacementL, rotaryCountTopLevel)
                    : realisticIceRedlineCap(displacementL, cylinders);
            double redline = clamp(extractJsonDouble(txt, "redlineRpm", 6500.0), 1200.0, baseRedlineCap);
            double limiter = clamp(extractJsonDouble(txt, "limiterRpm", Math.max(redline, 6700.0)), redline, redline + 1600.0);
            String enginePowerTorqueObj = engineObj != null ? extractNamedObject(engineObj, "powerTorque") : null;
            double topPeakPowerKwHint = firstFiniteDouble(
                    extractJsonDouble(enginePowerTorqueObj, "peakPowerKw", Double.NaN),
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakPowerKw", Double.NaN),
                    extractJsonDouble(txt, "peakPowerKw", Double.NaN)
            );
            double topPeakPowerRpmHint = firstFiniteDouble(
                    extractJsonDouble(enginePowerTorqueObj, "peakPowerRpm", Double.NaN),
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakPowerRpm", Double.NaN),
                    extractJsonDouble(txt, "peakPowerRpm", Double.NaN),
                    0.82 * redline
            );
            double peakTorqueNm = firstFiniteDouble(
                    extractJsonDouble(txt, "peakTorqueNm", Double.NaN),
                    extractJsonDouble(enginePowerTorqueObj, "peakTorqueNm", Double.NaN),
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakTorqueNm", Double.NaN),
                    inferTorqueNmFromPowerKw(topPeakPowerKwHint, topPeakPowerRpmHint, Double.NaN),
                    210.0
            );
            peakTorqueNm = clamp(peakTorqueNm, 20.0, 10000.0);
            double finalDrive = clamp(extractJsonDouble(txObj, "finalDriveRatio", extractJsonDouble(txt, "finalDriveRatio", 3.4)), 0.8, 8.0);
            double shiftS = clamp(extractJsonDouble(txObj, "shiftTimeSeconds", extractJsonDouble(txt, "shiftTimeSeconds", 0.16)), 0.01, 2.5);
            // Purpose-built racecar assumption: fixed driveline efficiency (not user-configurable).
            double driveEff = 0.94;
            double wheelRadius = clamp(extractJsonDouble(txt, "effectiveRadiusM", 0.317), 0.2, 0.5);
            double wheelbase = clamp(extractJsonDouble(txt, "wheelbaseM", 2.7), 1.6, 4.5);
            double cgH = clamp(extractJsonDouble(txt, "cgHeightM", 0.53), 0.2, 1.2);
            double rearFrac = clamp(extractJsonDouble(txt, "rearFrac", 0.40), 0.2, 0.8);
            double muRaw = extractJsonDouble(txt, "muPeakDry", Double.NaN);
            double mu = clamp(Double.isFinite(muRaw) ? muRaw : 1.0, 0.5, 2.0);
            double cd = clamp(extractJsonDouble(txt, "dragCoefficientCd", 0.30), 0.20, 1.2);
            double area = clamp(extractJsonDouble(txt, "frontalAreaM2", 2.2), 1.6, 5.0);
            double downforceCdA = clamp(extractJsonDouble(txt, "downforceCdA", 0.0), -3.0, 6.0);
            double yawI = clamp(extractJsonDouble(txt, "yawInertiaKgM2", 2800.0), 300.0, 12000.0);
            double curbMass = Math.max(600.0, extractJsonDouble(txt, "curbMassKg", 1500.0));
            String driveTypeRaw = firstNonBlank(extractJsonString(txObj, "driveType"), extractJsonString(txt, "driveType"), "FWD").toUpperCase(Locale.ROOT);
            DriveType driveType = switch (driveTypeRaw) {
                case "FWD" -> DriveType.FWD;
                case "RWD" -> DriveType.RWD;
                default -> DriveType.AWD;
            };
            String builderUiModeRaw = firstNonBlank(
                    extractJsonString(engineObj, "builderUiMode"),
                    extractJsonString(txt, "builderUiMode"),
                    "standard"
            ).toLowerCase(Locale.ROOT);
            List<PowerUnitInput> powerUnits = builderUiModeRaw.equals("multi-motor")
                    ? parsePowerUnits(txt)
                    : new ArrayList<>();
            String transmissionType = firstNonBlank(extractJsonString(txObj, "transmissionType"), extractJsonString(txt, "transmissionType"), "manual").toLowerCase(Locale.ROOT);
            String clutchType = firstNonBlank(
                    extractJsonString(txObj, "clutchType"),
                    extractJsonString(txt, "clutchType"),
                    (transmissionType.contains("automatic") || transmissionType.contains("cvt")) ? "torque converter" : "single clutch"
            ).toLowerCase(Locale.ROOT);
            if (!(transmissionType.contains("automatic") || transmissionType.contains("cvt"))
                    && clutchType.contains("torque converter")) {
                clutchType = transmissionType.contains("dct") ? "dual clutch" : "single clutch";
            }
            String awdSplitRange = firstNonBlank(
                    extractJsonStringInNamedObject(txObj, "awdTorqueSplit", "activeRange", null),
                    extractJsonStringInNamedObject(txt, "awdTorqueSplit", "activeRange", null),
                    extractJsonString(txt, "activeRange"),
                    "n/a (FWD/RWD)"
            );
            String fuelTypeRaw = firstNonBlank(
                    extractJsonStringInNamedObject(txt, "fuel", "type", null),
                    extractJsonString(txt, "fuel_type"),
                    extractJsonString(txt, "fuelType"),
                    "gasoline"
            );
            String octaneRequirementRaw = firstNonBlank(
                    extractJsonStringInNamedObject(txt, "fuel", "octaneRequirement", null),
                    extractJsonString(txt, "octaneRequirement"),
                    ""
            );

            String inductionRaw = firstNonBlank(
                    extractInductionType(txt),
                    extractJsonString(txt, "induction_type"),
                    "NA"
            );
            String exhaustSystem = firstNonBlank(
                    extractJsonStringInNamedObject(txt, "sound", "exhaustPreset", null),
                    extractJsonStringInNamedObject(txt, "exhaust", "system", null),
                    extractJsonString(txt, "exhaustPreset"),
                    "stock resonated"
            );
            double exhaustDepth01 = clamp(
                    extractJsonDoubleInNamedObject(txt, "exhaust", "depth01", extractJsonDouble(txt, "depth01", 1.0)),
                    0.5, 1.8
            );
            double exhaustRing01 = clamp(
                    extractJsonDoubleInNamedObject(txt, "exhaust", "ring01", extractJsonDouble(txt, "ring01", 1.0)),
                    0.2, 2.0
            );
            double exhaustSpace01 = clamp(
                    extractJsonDoubleInNamedObject(txt, "exhaust", "space01", extractJsonDouble(txt, "space01", 1.0)),
                    0.0, 2.0
            );
            String vvtMode = firstNonBlank(extractJsonString(txt, "vvtVvl"), "none");
            double imbalance01 = clamp(extractJsonDouble(txt, "cylinderImbalance01", 0.01), 0.0, 0.12);
            double torqueRate = Math.max(1000.0, extractJsonDouble(txt, "ecuTorqueRateLimitNmPerS", 9000.0));
            String tireType = firstNonBlank(extractJsonString(txt, "tireType"), "street");
            String contactTypeRaw = firstNonBlank(extractJsonString(txt, "contactType"), "wheels");
            boolean usesTreads = contactTypeRaw.toLowerCase(Locale.ROOT).contains("tread")
                    || contactTypeRaw.toLowerCase(Locale.ROOT).contains("track");
            String tireModelName = firstNonBlank(extractJsonString(txt, "tireModel"), "");
            String tireSpecRaw = firstNonBlank(extractJsonString(txt, "tireSpec"), "");
            double frontWidthMm = clamp(extractJsonDoubleInNamedObject(txt, "front", "sectionWidthMm", 225.0), 140.0, 460.0);
            double rearWidthMm = clamp(extractJsonDoubleInNamedObject(txt, "rear", "sectionWidthMm", 225.0), 140.0, 460.0);
            double frontPressureBar = clamp(extractJsonDoubleInNamedObject(txt, "front", "coldPressureBar", 2.3), 1.2, 4.0);
            double rearPressureBar = clamp(extractJsonDoubleInNamedObject(txt, "rear", "coldPressureBar", 2.3), 1.2, 4.0);
            String frontSuspType = firstNonBlank(extractJsonString(txt, "frontType"), "MacPherson");
            String rearSuspType = firstNonBlank(extractJsonString(txt, "rearType"), "multi-link");
            double frontSpringNPerM = Double.NaN;
            double rearSpringNPerM = Double.NaN;
            double legacyFrontSpringRaw = extractJsonDoubleInNamedObject(txt, "springRatesNPerM", "front", Double.NaN);
            double legacyRearSpringRaw = extractJsonDoubleInNamedObject(txt, "springRatesNPerM", "rear", Double.NaN);
            if (Double.isFinite(legacyFrontSpringRaw)) frontSpringNPerM = clamp(legacyFrontSpringRaw, 15_000.0, 250_000.0);
            if (Double.isFinite(legacyRearSpringRaw)) rearSpringNPerM = clamp(legacyRearSpringRaw, 15_000.0, 250_000.0);
            String chassisMaterial = firstNonBlank(extractJsonString(txt, "frame"), "high-strength steel");
            double frameThicknessMm = clamp(extractJsonDouble(txt, "frameSectionThicknessMm", 2.1), 1.0, 8.0);
            String brakesObj = extractNamedObject(txt, "brakes");
            String brakeHardwareObj = brakesObj != null ? extractNamedObject(brakesObj, "hardware") : null;
            String discTypeRaw = firstNonBlank(
                    extractJsonString(brakeHardwareObj, "discType"),
                    extractJsonString(brakesObj, "discType"),
                    extractJsonString(txt, "discType"),
                    "cast iron"
            );
            String discTypeLc = discTypeRaw.toLowerCase(Locale.ROOT);
            String defaultBrakeMaterial;
            if (discTypeLc.contains("carbon") && discTypeLc.contains("ceramic")) defaultBrakeMaterial = "carbon-ceramic";
            else if (discTypeLc.contains("carbon")) defaultBrakeMaterial = "carbon-carbon";
            else if (discTypeLc.contains("steel")) defaultBrakeMaterial = "steel";
            else defaultBrakeMaterial = "cast iron";
            double frontDiscRaw = extractJsonDouble(brakeHardwareObj, "frontDiscMm", Double.NaN);
            if (!Double.isFinite(frontDiscRaw)) frontDiscRaw = extractJsonDouble(brakesObj, "frontDiscMm", Double.NaN);
            if (!Double.isFinite(frontDiscRaw)) frontDiscRaw = extractJsonDouble(txt, "frontDiscMm", 300.0);
            double rearDiscRaw = extractJsonDouble(brakeHardwareObj, "rearDiscMm", Double.NaN);
            if (!Double.isFinite(rearDiscRaw)) rearDiscRaw = extractJsonDouble(brakesObj, "rearDiscMm", Double.NaN);
            if (!Double.isFinite(rearDiscRaw)) rearDiscRaw = extractJsonDouble(txt, "rearDiscMm", 280.0);
            double defaultFrontDiscMm = clamp(frontDiscRaw, 140.0, 520.0);
            double defaultRearDiscMm = clamp(rearDiscRaw, 140.0, 520.0);
            String engineMaterialsObj = engineObj != null ? extractNamedObject(engineObj, "materials") : null;
            Material boostLimitMaterial = EngineMaterials.deriveBuilderEngineMaterial(
                    extractJsonString(engineMaterialsObj, "primary"),
                    extractJsonString(engineMaterialsObj, "block"),
                    extractJsonString(engineMaterialsObj, "head"),
                    extractJsonString(engineMaterialsObj, "pistons"),
                    extractJsonString(engineMaterialsObj, "connectingRods"),
                    extractJsonString(engineMaterialsObj, "crankshaft"),
                    extractJsonStringInNamedObject(engineObj, "exhaust", "material", null),
                    new Material("Aluminum Alloy", 2700.0, 170.0, 590.0, 0.15)
            );
            double boostMaterialStrengthFactor = EngineMaterials.engineMaterialStrengthFactor(boostLimitMaterial);
            String chassisGeometryObj = extractNamedObject(txt, "chassisGeometry");
            String chassisMaterialsObj = chassisGeometryObj != null ? extractNamedObject(chassisGeometryObj, "materials") : null;

            String simulationExtendedObj = extractNamedObject(txt, "simulationExtended");
            String suspensionKinematicsObj = simulationExtendedObj != null ? extractNamedObject(simulationExtendedObj, "suspensionKinematics") : null;
            String steeringModelObj = simulationExtendedObj != null ? extractNamedObject(simulationExtendedObj, "steeringModel") : null;
            String tireModelObj = simulationExtendedObj != null ? extractNamedObject(simulationExtendedObj, "tireModel") : null;
            String treadDriveObj = simulationExtendedObj != null ? extractNamedObject(simulationExtendedObj, "treadDrive") : null;
            String brakeModelObj = simulationExtendedObj != null ? extractNamedObject(simulationExtendedObj, "brakeModel") : null;
            String springRatesObj = suspensionKinematicsObj != null ? extractNamedObject(suspensionKinematicsObj, "springRatesNPerM") : null;
            String arbRatesObj = suspensionKinematicsObj != null ? extractNamedObject(suspensionKinematicsObj, "arbRatesNmPerDeg") : null;
            String dampersObj = suspensionKinematicsObj != null ? extractNamedObject(suspensionKinematicsObj, "dampers") : null;
            double trackWidthFrontM = extractJsonDouble(txt, "trackWidthFrontM", Double.NaN);
            double trackWidthRearM = extractJsonDouble(txt, "trackWidthRearM", Double.NaN);
            double steeringRatio = extractJsonDouble(txt, "steeringRatio", Double.NaN);
            double maxRoadWheelDeg = extractJsonDouble(steeringModelObj, "maxRoadWheelAnglePerSideDeg", Double.NaN);
            if (!Double.isFinite(maxRoadWheelDeg)) {
                maxRoadWheelDeg = extractJsonDouble(txt, "maxRoadWheelAngleDeg", Double.NaN);
            }
            double casterDegRaw = extractJsonDouble(suspensionKinematicsObj, "casterDeg", Double.NaN);
            double kpiDegRaw = extractJsonDouble(suspensionKinematicsObj, "kpiDeg", Double.NaN);
            double antiDivePctRaw = extractJsonDouble(suspensionKinematicsObj, "antiDivePct", Double.NaN);
            double antiSquatPctRaw = extractJsonDouble(suspensionKinematicsObj, "antiSquatPct", Double.NaN);
            double springFrontRaw = extractJsonDouble(springRatesObj, "front", Double.NaN);
            double springRearRaw = extractJsonDouble(springRatesObj, "rear", Double.NaN);
            if (Double.isFinite(springFrontRaw)) frontSpringNPerM = clamp(springFrontRaw, 15_000.0, 250_000.0);
            if (Double.isFinite(springRearRaw)) rearSpringNPerM = clamp(springRearRaw, 15_000.0, 250_000.0);
            boolean hasFrontSpringOverride = Double.isFinite(legacyFrontSpringRaw) || Double.isFinite(springFrontRaw);
            boolean hasRearSpringOverride = Double.isFinite(legacyRearSpringRaw) || Double.isFinite(springRearRaw);
            double arbFrontRaw = extractJsonDouble(arbRatesObj, "front", Double.NaN);
            double arbRearRaw = extractJsonDouble(arbRatesObj, "rear", Double.NaN);
            double damperFrontBumpRaw = extractJsonDouble(dampersObj, "frontBumpNPerMps", Double.NaN);
            double damperFrontReboundRaw = extractJsonDouble(dampersObj, "frontReboundNPerMps", Double.NaN);
            double damperRearBumpRaw = extractJsonDouble(dampersObj, "rearBumpNPerMps", Double.NaN);
            double damperRearReboundRaw = extractJsonDouble(dampersObj, "rearReboundNPerMps", Double.NaN);
            double ackermannPctRaw = extractJsonDouble(steeringModelObj, "ackermannPct", Double.NaN);
            double steeringInputRateRaw = extractJsonDouble(steeringModelObj, "inputRateLimitDegPerS", Double.NaN);
            double steeringReturnGainRaw = extractJsonDouble(steeringModelObj, "selfAligningReturnGain", Double.NaN);
            TireRuntimeProfile tireProfile = TireRuntimeProfile.resolveTireRuntimeProfile(tireType, tireModelName, tireSpecRaw);
            tireType = tireProfile.type;
            if (!Double.isFinite(muRaw)) mu = clamp(tireProfile.muDry, 0.5, 2.0);
            double tireRollingCrrRaw = extractJsonDouble(tireModelObj, "rollingResistanceCrr", Double.NaN);
            double tireLongStiffRaw = extractJsonDouble(tireModelObj, "longitudinalStiffnessNPerSlip", Double.NaN);
            double tireLatStiffRaw = extractJsonDouble(tireModelObj, "lateralStiffnessNPerRad", Double.NaN);
            double tireRollingCrr = clamp(Double.isFinite(tireRollingCrrRaw) ? tireRollingCrrRaw : tireProfile.rollingCrr, 0.004, 0.03);
            double tireLongStiffNPerSlip = clamp(Double.isFinite(tireLongStiffRaw) ? tireLongStiffRaw : tireProfile.longStiffNPerSlip, 40_000.0, 280_000.0);
            double tireLatStiffNPerRad = clamp(Double.isFinite(tireLatStiffRaw) ? tireLatStiffRaw : tireProfile.latStiffNPerRad, 30_000.0, 260_000.0);
            double treadWidthMm = clamp(extractJsonDouble(treadDriveObj, "treadWidthMm", 320.0), 40.0, 3000.0);
            double treadThicknessMm = clamp(extractJsonDouble(treadDriveObj, "treadThicknessMm", 18.0), 2.0, 120.0);
            double treadBogieCountPerSide = clamp(extractJsonDouble(treadDriveObj, "bogieCountPerSide", 4.0), 1.0, 64.0);
            String treadDriveGearObj = extractNamedObject(treadDriveObj, "driveGear");
            String treadBeltObj = extractNamedObject(treadDriveObj, "tread");
            String treadDriveGearMaterial = firstNonBlank(extractJsonString(treadDriveGearObj, "material"), "forged steel");
            String treadMaterial = firstNonBlank(extractJsonString(treadBeltObj, "material"), "thermoplastic");
            double frontDragFractionRaw = extractJsonDoubleInNamedObject(txt, "aero", "frontDragFraction", Double.NaN);
            if (!Double.isFinite(frontDragFractionRaw)) {
                frontDragFractionRaw = extractJsonDoubleInNamedObject(txt, "aero", "dragFrontFraction", Double.NaN);
            }
            double frontDownforceFractionRaw = extractJsonDoubleInNamedObject(txt, "aero", "frontDownforceFraction", Double.NaN);
            if (!Double.isFinite(frontDownforceFractionRaw)) {
                frontDownforceFractionRaw = extractJsonDoubleInNamedObject(txt, "aero", "downforceFrontFraction", Double.NaN);
            }
            double absEnabled01Raw = extractJsonDouble(brakeModelObj, "abs", Double.NaN);
            double absSlipTargetRaw = extractJsonDouble(brakeModelObj, "absSlipTarget", Double.NaN);
            double absCycleHzRaw = extractJsonDouble(brakeModelObj, "absCycleHz", Double.NaN);
            double brakeFadeStartCRaw = extractJsonDouble(brakeModelObj, "brakeFadeStartC", Double.NaN);
            double brakeFadeFullCRaw = extractJsonDouble(brakeModelObj, "brakeFadeFullC", Double.NaN);
            double brakeBiasFrontRaw = extractJsonDouble(brakesObj, "brakeBiasFront", Double.NaN);
            if (!Double.isFinite(brakeBiasFrontRaw)) {
                brakeBiasFrontRaw = extractJsonDouble(txt, "brakeBiasFront", Double.NaN);
            }
            String parkingBrakeTypeRaw = firstNonBlank(extractJsonString(brakeModelObj, "parkingBrakeType"), "mechanical");
            String subframeMaterial = firstNonBlank(extractJsonString(chassisMaterialsObj, "subframes"), "steel");

            String durabilityObj = simulationExtendedObj != null
                    ? extractNamedObject(simulationExtendedObj, "durability")
                    : extractNamedObject(txt, "durability");
            String durabilityPartsObj = durabilityObj != null ? extractNamedObject(durabilityObj, "parts") : null;
            String tireFrontObj = extractNamedObject(durabilityPartsObj, "tireFront");
            String tireRearObj = extractNamedObject(durabilityPartsObj, "tireRear");
            String suspensionFrontObj = extractNamedObject(durabilityPartsObj, "suspensionFront");
            String suspensionRearObj = extractNamedObject(durabilityPartsObj, "suspensionRear");
            String clutchObj = extractNamedObject(durabilityPartsObj, "clutch");
            String gearboxObj = extractNamedObject(durabilityPartsObj, "gearbox");
            String differentialObj = extractNamedObject(durabilityPartsObj, "differential");
            String driveshaftObj = extractNamedObject(durabilityPartsObj, "driveshaft");
            String axleFrontObj = extractNamedObject(durabilityPartsObj, "axleFront");
            String axleRearObj = extractNamedObject(durabilityPartsObj, "axleRear");
            String bearingFrontObj = extractNamedObject(durabilityPartsObj, "bearingFront");
            String bearingRearObj = extractNamedObject(durabilityPartsObj, "bearingRear");
            String brakeFrontObj = extractNamedObject(durabilityPartsObj, "brakeFront");
            String brakeRearObj = extractNamedObject(durabilityPartsObj, "brakeRear");
            String exhaustObj = extractNamedObject(engineObj, "exhaust");

            Map<String, String> durabilityPartMaterials = new HashMap<>();
            Map<String, Double> durabilityPartDimensions = new HashMap<>();
            durabilityPartMaterials.put("tire_front_material", materialDescriptorWithBlend(tireFrontObj, "steel-belted radial"));
            durabilityPartMaterials.put("tire_rear_material", materialDescriptorWithBlend(tireRearObj, "steel-belted radial"));
            durabilityPartMaterials.put("suspension_front_material", materialDescriptorWithBlend(suspensionFrontObj, "forged aluminum"));
            durabilityPartMaterials.put("suspension_rear_material", materialDescriptorWithBlend(suspensionRearObj, "forged aluminum"));
            durabilityPartMaterials.put("clutch_material", materialDescriptorWithBlend(clutchObj, "organic friction composite"));
            durabilityPartMaterials.put("gearbox_material", materialDescriptorWithBlend(gearboxObj, "forged steel"));
            durabilityPartMaterials.put("differential_material", materialDescriptorWithBlend(differentialObj, "forged steel"));
            durabilityPartMaterials.put("driveshaft_material", materialDescriptorWithBlend(driveshaftObj, "steel"));
            durabilityPartMaterials.put("axle_front_material", materialDescriptorWithBlend(axleFrontObj, "forged steel"));
            durabilityPartMaterials.put("axle_rear_material", materialDescriptorWithBlend(axleRearObj, "forged steel"));
            durabilityPartMaterials.put("bearing_front_material", materialDescriptorWithBlend(bearingFrontObj, "hardened steel"));
            durabilityPartMaterials.put("bearing_rear_material", materialDescriptorWithBlend(bearingRearObj, "hardened steel"));
            durabilityPartMaterials.put("brake_front_material", materialDescriptorWithBlend(brakeFrontObj, defaultBrakeMaterial));
            durabilityPartMaterials.put("brake_rear_material", materialDescriptorWithBlend(brakeRearObj, defaultBrakeMaterial));
            durabilityPartMaterials.put("exhaust_material", materialDescriptorWithBlend(exhaustObj, "steel"));
            durabilityPartMaterials.put("chassis_subframe_material", subframeMaterial);
            durabilityPartMaterials.put("parking_brake_type", parkingBrakeTypeRaw);
            durabilityPartMaterials.put("tread_drive_gear_material", materialDescriptorWithBlend(treadDriveGearObj, treadDriveGearMaterial));
            durabilityPartMaterials.put("tread_material", materialDescriptorWithBlend(treadBeltObj, treadMaterial));

            durabilityPartDimensions.put("tire_front_tread_depth_mm", clamp(extractJsonDouble(tireFrontObj, "treadDepthMm", 8.0), 0.5, 20.0));
            durabilityPartDimensions.put("tire_rear_tread_depth_mm", clamp(extractJsonDouble(tireRearObj, "treadDepthMm", 8.0), 0.5, 20.0));
            durabilityPartDimensions.put("contact_system_treads_01", usesTreads ? 1.0 : 0.0);
            durabilityPartDimensions.put("tread_width_mm", treadWidthMm);
            durabilityPartDimensions.put("tread_thickness_mm", treadThicknessMm);
            durabilityPartDimensions.put("tread_bogie_count_per_side", treadBogieCountPerSide);
            durabilityPartDimensions.put("suspension_front_strut_diameter_mm", clamp(extractJsonDouble(suspensionFrontObj, "strutRodDiameterMm", 22.0), 5.0, 60.0));
            durabilityPartDimensions.put("suspension_rear_strut_diameter_mm", clamp(extractJsonDouble(suspensionRearObj, "strutRodDiameterMm", 22.0), 5.0, 60.0));
            durabilityPartDimensions.put("clutch_disc_diameter_mm", clamp(extractJsonDouble(clutchObj, "discDiameterMm", 240.0), 80.0, 420.0));
            durabilityPartDimensions.put("clutch_disc_count", clamp(extractJsonDouble(clutchObj, "discCount", 1.0), 1.0, 8.0));
            durabilityPartDimensions.put("gearbox_face_width_mm", clamp(extractJsonDouble(gearboxObj, "gearFaceWidthMm", 24.0), 4.0, 80.0));
            durabilityPartDimensions.put("differential_ring_diameter_mm", clamp(extractJsonDouble(differentialObj, "ringGearDiameterMm", 210.0), 60.0, 420.0));
            durabilityPartDimensions.put("driveshaft_outer_diameter_mm", clamp(extractJsonDouble(driveshaftObj, "outerDiameterMm", 70.0), 15.0, 180.0));
            durabilityPartDimensions.put("driveshaft_wall_thickness_mm", clamp(extractJsonDouble(driveshaftObj, "wallThicknessMm", 3.2), 1.0, 12.0));
            durabilityPartDimensions.put("axle_front_diameter_mm", clamp(extractJsonDouble(axleFrontObj, "shaftDiameterMm", 30.0), 10.0, 90.0));
            durabilityPartDimensions.put("axle_rear_diameter_mm", clamp(extractJsonDouble(axleRearObj, "shaftDiameterMm", 32.0), 10.0, 90.0));
            durabilityPartDimensions.put("bearing_front_bore_mm", clamp(extractJsonDouble(bearingFrontObj, "boreDiameterMm", 42.0), 10.0, 120.0));
            durabilityPartDimensions.put("bearing_rear_bore_mm", clamp(extractJsonDouble(bearingRearObj, "boreDiameterMm", 44.0), 10.0, 120.0));
            durabilityPartDimensions.put("bearing_front_element_mm", clamp(extractJsonDouble(bearingFrontObj, "rollingElementDiameterMm", 9.0), 2.0, 30.0));
            durabilityPartDimensions.put("bearing_rear_element_mm", clamp(extractJsonDouble(bearingRearObj, "rollingElementDiameterMm", 9.5), 2.0, 30.0));
            durabilityPartDimensions.put("brake_front_disc_diameter_mm", clamp(extractJsonDouble(brakeFrontObj, "discDiameterMm", defaultFrontDiscMm), 120.0, 520.0));
            durabilityPartDimensions.put("brake_rear_disc_diameter_mm", clamp(extractJsonDouble(brakeRearObj, "discDiameterMm", defaultRearDiscMm), 120.0, 520.0));
            durabilityPartDimensions.put("brake_front_disc_thickness_mm", clamp(extractJsonDouble(brakeFrontObj, "discThicknessMm", 0.10 * defaultFrontDiscMm), 4.0, 80.0));
            durabilityPartDimensions.put("brake_rear_disc_thickness_mm", clamp(extractJsonDouble(brakeRearObj, "discThicknessMm", 0.08 * defaultRearDiscMm), 4.0, 80.0));
            durabilityPartDimensions.put("exhaust_pipe_outer_diameter_mm", clamp(extractJsonDouble(exhaustObj, "pipeOuterDiameterMm", 63.5), 10.0, 400.0));
            durabilityPartDimensions.put("exhaust_pipe_wall_thickness_mm", clamp(extractJsonDouble(exhaustObj, "wallThicknessMm", 1.6), 0.5, 40.0));
            durabilityPartDimensions.put("exhaust_total_length_m", clamp(extractJsonDouble(exhaustObj, "totalLengthM", 4.2), 0.1, 40.0));
            durabilityPartDimensions.put("exhaust_muffler_volume_l", clamp(extractJsonDouble(exhaustObj, "mufflerVolumeL", 18.0), 0.0, 2000.0));
            if (Double.isFinite(trackWidthFrontM)) durabilityPartDimensions.put("track_width_front_m", clamp(trackWidthFrontM, 1.2, 2.4));
            if (Double.isFinite(trackWidthRearM)) durabilityPartDimensions.put("track_width_rear_m", clamp(trackWidthRearM, 1.2, 2.4));
            if (Double.isFinite(steeringRatio)) durabilityPartDimensions.put("steering_ratio", clamp(steeringRatio, 6.0, 30.0));
            if (Double.isFinite(maxRoadWheelDeg)) durabilityPartDimensions.put("steering_max_road_wheel_deg", clamp(maxRoadWheelDeg, 8.0, 55.0));
            if (Double.isFinite(ackermannPctRaw)) durabilityPartDimensions.put("steering_ackermann_pct", clamp(ackermannPctRaw, 40.0, 120.0));
            if (Double.isFinite(steeringInputRateRaw)) durabilityPartDimensions.put("steering_input_rate_deg_per_s", clamp(steeringInputRateRaw, 60.0, 2000.0));
            if (Double.isFinite(steeringReturnGainRaw)) durabilityPartDimensions.put("steering_return_gain", clamp(steeringReturnGainRaw, 0.2, 3.5));
            if (Double.isFinite(casterDegRaw)) durabilityPartDimensions.put("kin_caster_deg", clamp(casterDegRaw, 0.0, 18.0));
            if (Double.isFinite(kpiDegRaw)) durabilityPartDimensions.put("kin_kpi_deg", clamp(kpiDegRaw, 0.0, 18.0));
            if (Double.isFinite(antiDivePctRaw)) durabilityPartDimensions.put("kin_anti_dive_pct", clamp(antiDivePctRaw, 0.0, 95.0));
            if (Double.isFinite(antiSquatPctRaw)) durabilityPartDimensions.put("kin_anti_squat_pct", clamp(antiSquatPctRaw, 0.0, 95.0));
            if (hasFrontSpringOverride && Double.isFinite(frontSpringNPerM)) durabilityPartDimensions.put("kin_spring_front_n_per_m", clamp(frontSpringNPerM, 15_000.0, 300_000.0));
            if (hasRearSpringOverride && Double.isFinite(rearSpringNPerM)) durabilityPartDimensions.put("kin_spring_rear_n_per_m", clamp(rearSpringNPerM, 15_000.0, 300_000.0));
            if (Double.isFinite(arbFrontRaw)) durabilityPartDimensions.put("kin_arb_front_nm_per_deg", clamp(arbFrontRaw, 120.0, 12_000.0));
            if (Double.isFinite(arbRearRaw)) durabilityPartDimensions.put("kin_arb_rear_nm_per_deg", clamp(arbRearRaw, 120.0, 12_000.0));
            if (Double.isFinite(damperFrontBumpRaw)) durabilityPartDimensions.put("kin_damper_front_bump_n_per_mps", clamp(damperFrontBumpRaw, 600.0, 25_000.0));
            if (Double.isFinite(damperFrontReboundRaw)) durabilityPartDimensions.put("kin_damper_front_rebound_n_per_mps", clamp(damperFrontReboundRaw, 800.0, 30_000.0));
            if (Double.isFinite(damperRearBumpRaw)) durabilityPartDimensions.put("kin_damper_rear_bump_n_per_mps", clamp(damperRearBumpRaw, 600.0, 25_000.0));
            if (Double.isFinite(damperRearReboundRaw)) durabilityPartDimensions.put("kin_damper_rear_rebound_n_per_mps", clamp(damperRearReboundRaw, 800.0, 30_000.0));
            if (!Double.isFinite(brakeBiasFrontRaw)) {
                brakeBiasFrontRaw = clamp((1.0 - rearFrac) + 0.04, 0.50, 0.82);
            }
            durabilityPartDimensions.put("brake_bias_front_frac", clamp(brakeBiasFrontRaw, 0.35, 0.90));
            if (Double.isFinite(absEnabled01Raw)) durabilityPartDimensions.put("brake_abs_enabled_01", clamp(absEnabled01Raw, 0.0, 1.0));
            if (Double.isFinite(absSlipTargetRaw)) durabilityPartDimensions.put("brake_abs_slip_target", clamp(absSlipTargetRaw, 0.04, 0.30));
            if (Double.isFinite(absCycleHzRaw)) durabilityPartDimensions.put("brake_abs_cycle_hz", clamp(absCycleHzRaw, 4.0, 40.0));
            if (Double.isFinite(brakeFadeStartCRaw)) durabilityPartDimensions.put("brake_fade_start_c", clamp(brakeFadeStartCRaw, 120.0, 1800.0));
            if (Double.isFinite(brakeFadeFullCRaw)) durabilityPartDimensions.put("brake_fade_full_c", clamp(brakeFadeFullCRaw, 180.0, 2100.0));
            if (Double.isFinite(frontDragFractionRaw)) durabilityPartDimensions.put("aero_front_drag_frac", clamp(frontDragFractionRaw, 0.05, 0.95));
            if (Double.isFinite(frontDownforceFractionRaw)) durabilityPartDimensions.put("aero_front_downforce_frac", clamp(frontDownforceFractionRaw, 0.05, 0.95));

            String powertrainModeRaw = firstNonBlank(
                    extractJsonString(txt, "powertrainMode"),
                    extractJsonStringInNamedObject(txt, "ev", "powertrainMode", null),
                    ""
            ).toLowerCase(Locale.ROOT);
            double displacementHintL = extractJsonDouble(txt, "displacementL", 1.0);
            boolean legacyLayoutRequestsElectric = layoutLc.contains("electric");
            boolean electricMode = motorTypeElectric
                    || inductionRaw.toLowerCase(Locale.ROOT).contains("electric")
                    || (!hasExplicitMotorType && legacyLayoutRequestsElectric)
                    || powertrainModeRaw.contains("electric")
                    || powertrainModeRaw.equals("ev")
                    || (motorTypeElectric && displacementHintL <= 0.05);
            if (electricMode) inductionRaw = "electric";
            boolean hybridAssist = "hybrid".equalsIgnoreCase(extractJsonString(txt, "powertrainMode"));
            double batteryKWh = clamp(extractJsonDouble(txt, "batteryCapacityKWh", 90.0), 5.0, 300.0);
            double evVdc = clamp(extractJsonDouble(txt, "dcBusVoltageV", 800.0), 100.0, 1200.0);
            String evMotorType = firstNonBlank(extractJsonString(txt, "motorType"), "PMSM");
            String evMotorMaterial = firstNonBlank(extractJsonString(txt, "motorMaterial"), "silicon steel + NdFeB");
            double evDiaMm = clamp(extractJsonDouble(txt, "motorOuterDiameterMm", 280.0), 80.0, 500.0);
            double evLenMm = clamp(extractJsonDouble(txt, "motorStackLengthMm", 180.0), 50.0, 500.0);
            double evEff = clamp(extractJsonDouble(txt, "motorEfficiency01", 0.93), 0.5, 1.0);
            double cRate = 8.0;
            double evBatteryCurrent = (batteryKWh * 1000.0 * cRate) / Math.max(1.0, evVdc);
            double radiusM = (evDiaMm / 1000.0) * 0.5;
            double volumeL = Math.PI * radiusM * radiusM * (evLenMm / 1000.0) * 1000.0;
            double typeTorqueDensity = "Induction".equalsIgnoreCase(evMotorType) ? 28.0 :
                    ("Switched Reluctance".equalsIgnoreCase(evMotorType) ? 24.0 : 40.0);
            double typePowerDensity = "Induction".equalsIgnoreCase(evMotorType) ? 18.0 :
                    ("Switched Reluctance".equalsIgnoreCase(evMotorType) ? 16.0 : 24.0);
            double materialFactor;
            if ("amorphous steel + NdFeB".equalsIgnoreCase(evMotorMaterial)) materialFactor = 1.12;
            else if ("silicon steel + ferrite".equalsIgnoreCase(evMotorMaterial)) materialFactor = 0.82;
            else if ("steel + copper (induction)".equalsIgnoreCase(evMotorMaterial)) materialFactor = 0.88;
            else materialFactor = 1.0;
            double ktPerAmp = clamp(0.0018 * evDiaMm * materialFactor * ("PMSM".equalsIgnoreCase(evMotorType) ? 1.0 : 0.85), 0.05, 2.5);
            double torqueFromCurrent = evBatteryCurrent * ktPerAmp;
            double torqueFromGeometry = volumeL * typeTorqueDensity * materialFactor;
            double evPowerKw = extractJsonDouble(txt, "derivedPeakMotorPowerKw", Double.NaN);
            if (!Double.isFinite(evPowerKw) || evPowerKw <= 1.0) {
                double powerFromBatteryKw = (evVdc * evBatteryCurrent * evEff) / 1000.0;
                double powerFromGeometryKw = volumeL * typePowerDensity * materialFactor;
                evPowerKw = Math.min(powerFromBatteryKw, powerFromGeometryKw);
            }
            evPowerKw = clamp(evPowerKw, 40.0, 5000.0);
            double evTorqueNm = extractJsonDouble(txt, "derivedPeakMotorTorqueNm", Double.NaN);
            if (!Double.isFinite(evTorqueNm) || evTorqueNm <= 1.0) {
                evTorqueNm = Math.min(torqueFromCurrent, torqueFromGeometry);
            }
            evTorqueNm = clamp(evTorqueNm, 80.0, 10000.0);
            double evBaseRpm = extractJsonDouble(txt, "baseRpm", Double.NaN);
            if (!Double.isFinite(evBaseRpm) || evBaseRpm < 200.0) {
                double omegaBase = (evPowerKw * 1000.0) / Math.max(1.0, evTorqueNm);
                evBaseRpm = omegaBase * 60.0 / (2.0 * Math.PI);
            }
            evBaseRpm = Math.max(500.0, evBaseRpm);
            double evMaxRpm = clamp(
                    extractJsonDouble(txt, "maxRpm", 16000.0),
                    evBaseRpm + 500.0,
                    realisticEvMaxRpmCap(evTorqueNm, evPowerKw)
            );
            double evRegenNm = Math.max(0.0, extractJsonDouble(txt, "regenTorqueNm", 180.0));
            double evInternalR = clamp(0.010 + 0.045 * (100.0 / Math.max(100.0, evVdc)) + 0.020 * (90.0 / Math.max(5.0, batteryKWh)), 0.005, 0.25);
            double topPeakPowerKw = clamp(
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakPowerKw",
                            extractJsonDouble(txt, "peakPowerKw", Math.max(1.0, peakTorqueNm * redline / 9549.0))),
                    1.0, 20000.0
            );
            double topPeakPowerRpm = clamp(
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakPowerRpm",
                            extractJsonDouble(txt, "peakPowerRpm", redline * 0.82)),
                    500.0, 120000.0
            );
            double topPeakTorqueRpmStart = clamp(
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakTorqueRpmStart",
                            extractJsonDouble(txt, "peakTorqueRpmStart", idle + 1200.0)),
                    0.0, 120000.0
            );
            double topPeakTorqueRpmEnd = clamp(
                    extractJsonDoubleInNamedObject(txt, "powerTorque", "peakTorqueRpmEnd",
                            extractJsonDouble(txt, "peakTorqueRpmEnd", idle + 2600.0)),
                    0.0, 120000.0
            );
            double topTorqueStartRpm = electricMode
                    ? clamp(topPeakTorqueRpmStart, 0.0, Math.max(redline, limiter))
                    : clamp(topPeakTorqueRpmStart, idle, Math.max(redline, limiter));
            harmonizeSinglePowerUnitWithTopLevelEngine(
                    powerUnits,
                    electricMode,
                    rotaryMode,
                    inductionRaw,
                    cylinders,
                    rotaryCountTopLevel,
                    displacementL,
                    peakTorqueNm,
                    topPeakPowerKw,
                    topPeakPowerRpm,
                    topPeakTorqueRpmStart,
                    topPeakTorqueRpmEnd,
                    compression,
                    idle,
                    topTorqueStartRpm,
                    redline,
                    limiter,
                    batteryKWh,
                    evVdc,
                    evEff,
                    evBatteryCurrent,
                    ktPerAmp,
                    evTorqueNm,
                    evPowerKw,
                    evBaseRpm,
                    evMaxRpm,
                    evRegenNm,
                    evInternalR
            );
            double powerUnitFrontShare = Double.NaN;
            double powerUnitDrivenWheelsAvg = Double.NaN;
            int puElectricCount = 0;
            int puPistonCount = 0;
            int puRotaryCount = 0;
            double puFrontWeight = 0.0;
            double puRearWeight = 0.0;
            double puDrivenWheelWeighted = 0.0;
            double puTotalWeight = 0.0;
            double puWheelFl = 0.0;
            double puWheelFr = 0.0;
            double puWheelRl = 0.0;
            double puWheelRr = 0.0;
            double[] powerUnitWheelWeights = null;
            double powerUnitEquivalentPeakGlobalTorqueNm = Double.NaN;
            double powerUnitWheelTorquePotentialNm = Double.NaN;
            if (!powerUnits.isEmpty()) {
                double puRatioWeightedSum = 0.0;
                double puRatioWeight = 0.0;
                double puWheelTorquePeakSum = 0.0;
                for (PowerUnitInput u : powerUnits) {
                    if (u == null) continue;
                    int unitCount = Math.max(1, u.count);
                    String type = u.type == null ? "piston" : u.type.toLowerCase(Locale.ROOT);
                    if (type.contains("elec") || type.contains("ev") || type.contains("motor")) puElectricCount += unitCount;
                    else if (type.contains("rot")) puRotaryCount += unitCount;
                    else puPistonCount += unitCount;
                    int dw = u.drivenWheels <= 1 ? 1 : (u.drivenWheels >= 4 ? 4 : 2);
                    double[] puRatios = (u.gearRatios != null && u.gearRatios.length > 0) ? u.gearRatios : null;
                    double g1 = (puRatios != null && puRatios.length > 0) ? Math.abs(finiteOr(puRatios[0], 1.0)) : 1.0;
                    if (!Double.isFinite(g1) || g1 <= 1e-6) g1 = 1.0;
                    double unitRatio = g1 * Math.max(1e-6, Math.abs(finiteOr(u.finalDriveRatio, finalDrive)));
                    double unitPeakShaftNm;
                    if (type.contains("elec") || type.contains("ev") || type.contains("motor")) {
                        unitPeakShaftNm = Math.max(40.0, finiteOr(u.evPeakTorqueNm, u.peakTorqueNm));
                        unitPeakShaftNm *= clamp(finiteOr(u.evTransmissionEfficiency01, driveEff), 0.5, 1.0);
                    } else {
                        unitPeakShaftNm = Math.max(20.0, finiteOr(u.peakTorqueNm, peakTorqueNm));
                    }
                    double w = unitCount * Math.max(1.0, dw);
                    puRatioWeightedSum += w * unitRatio;
                    puRatioWeight += w;
                    puWheelTorquePeakSum += unitCount * unitPeakShaftNm * unitRatio * driveEff;
                    String tgt = u.driveTarget == null ? "" : u.driveTarget.toLowerCase(Locale.ROOT);
                    double frontShare;
                    if (dw == 4) frontShare = 0.5;
                    else frontShare = tgt.contains("front") ? 1.0 : 0.0;
                    if (dw == 4) {
                        puWheelFl += 0.25 * unitCount;
                        puWheelFr += 0.25 * unitCount;
                        puWheelRl += 0.25 * unitCount;
                        puWheelRr += 0.25 * unitCount;
                    } else if (dw == 2) {
                        if (tgt.contains("front")) {
                            puWheelFl += 0.5 * unitCount;
                            puWheelFr += 0.5 * unitCount;
                        } else {
                            puWheelRl += 0.5 * unitCount;
                            puWheelRr += 0.5 * unitCount;
                        }
                    } else {
                        if (tgt.contains("front-right")) puWheelFr += unitCount;
                        else if (tgt.contains("rear-right")) puWheelRr += unitCount;
                        else if (tgt.contains("front")) puWheelFl += unitCount;
                        else puWheelRl += unitCount;
                    }
                    puFrontWeight += unitCount * frontShare;
                    puRearWeight += unitCount * (1.0 - frontShare);
                    puDrivenWheelWeighted += unitCount * dw;
                    puTotalWeight += unitCount;
                }
                if (puFrontWeight + puRearWeight > 1e-9) {
                    powerUnitFrontShare = puFrontWeight / (puFrontWeight + puRearWeight);
                }
                if (puTotalWeight > 1e-9) {
                    powerUnitDrivenWheelsAvg = puDrivenWheelWeighted / puTotalWeight;
                }
                if (puRatioWeight > 1e-9 && puWheelTorquePeakSum > 1e-9) {
                    double globalRatioApprox = puRatioWeightedSum / puRatioWeight;
                    if (Double.isFinite(globalRatioApprox) && globalRatioApprox > 1e-9) {
                        powerUnitEquivalentPeakGlobalTorqueNm = puWheelTorquePeakSum / (Math.max(1e-3, driveEff) * globalRatioApprox);
                    }
                    powerUnitWheelTorquePotentialNm = puWheelTorquePeakSum;
                }
                double wheelSum = puWheelFl + puWheelFr + puWheelRl + puWheelRr;
                if (wheelSum > 1e-9) {
                    powerUnitWheelWeights = new double[] {
                            puWheelFl / wheelSum,
                            puWheelFr / wheelSum,
                            puWheelRl / wheelSum,
                            puWheelRr / wheelSum
                    };
                }
                if (puFrontWeight > 1e-6 && puRearWeight > 1e-6) driveType = DriveType.AWD;
                else driveType = puFrontWeight >= puRearWeight ? DriveType.FWD : DriveType.RWD;

                // Self-heal stale defaults: if the model layout is rotary but a single default power-unit
                // still says piston, treat that unit as rotary for engine-mode selection.
                if (layoutRequestsRotary && puRotaryCount == 0 && puPistonCount > 0 && puElectricCount == 0) {
                    puRotaryCount = puPistonCount;
                    puPistonCount = 0;
                }

                if (puElectricCount > 0 && puPistonCount == 0 && puRotaryCount == 0) {
                    electricMode = true;
                    hybridAssist = false;
                } else if (puElectricCount > 0 && (puPistonCount + puRotaryCount) > 0) {
                    electricMode = false;
                    hybridAssist = true;
                } else if (puElectricCount == 0) {
                    electricMode = false;
                }
            }
            if (Double.isFinite(powerUnitEquivalentPeakGlobalTorqueNm) && powerUnitEquivalentPeakGlobalTorqueNm > 1.0) {
                peakTorqueNm = Math.max(peakTorqueNm, powerUnitEquivalentPeakGlobalTorqueNm);
            }
            peakTorqueNm = clamp(peakTorqueNm, 20.0, 50000.0);
            torqueRate = clamp(torqueRate, 1000.0, 120000.0);
            evPowerKw = clamp(evPowerKw, 40.0, 20000.0);
            evTorqueNm = clamp(evTorqueNm, 80.0, 40000.0);
            evBatteryCurrent = clamp(evBatteryCurrent, 20.0, 20000.0);
            evRegenNm = clamp(evRegenNm, 0.0, 12000.0);

            String inductionObj = extractNamedObject(txt, "induction");
            Induction induction;
            if (inductionRaw.toLowerCase(Locale.ROOT).contains("super")) {
                String scType = firstNonBlank(extractJsonStringInNamedObject(txt, "supercharger", "type", null), "twin-screw").toLowerCase(Locale.ROOT);
                double dispPerRevL = clamp(extractJsonDouble(txt, "displacementPerRevL", 1.7), 0.2, 5.0);
                double maxRotorRpm = clamp(extractJsonDouble(txt, "maxRotorRpm", 22000.0), 5000.0, 120000.0);
                double driveRatio = clamp(extractJsonDouble(txt, "driveRatio", extractJsonDouble(txt, "pulleyRatio", 1.8)), 0.5, 4.0);
                String bypass = firstNonBlank(extractJsonStringInNamedObject(txt, "supercharger", "bypassValveStrategy", null), "vacuum-referenced").toLowerCase(Locale.ROOT);
                double icDropKpa = clamp(extractJsonDouble(txt, "intercoolerPressureDropKpa", 18.0), 0.0, 120.0);
                double rotorDiameterMm = Math.max(40.0, extractJsonDouble(txt, "rotorDiameterMm", 78.0));

                double etaPeakBase = scType.contains("centr") ? 0.72 : (scType.contains("twin") ? 0.68 : 0.62);
                double etaSpread = scType.contains("centr") ? 0.10 : (scType.contains("twin") ? 0.14 : 0.18);
                double speedFrac = clamp(maxRotorRpm / 30000.0, 0.0, 1.2);
                double flowFactor = clamp(dispPerRevL * driveRatio / 2.0, 0.4, 2.2);
                double bypassFactor = bypass.contains("aggressive") ? 0.85 : (bypass.contains("fixed") ? 1.08 : 1.0);
                double boostBar = clamp(extractBoostTargetOrMaxBar(inductionObj, Double.NaN), 0.0, 6.0);
                if (!Double.isFinite(boostBar)) {
                    boostBar = clamp(0.42 * flowFactor * Math.sqrt(speedFrac) * bypassFactor, 0.0, 6.0);
                }
                double spoolS = clamp(0.03 + 0.02 * dispPerRevL + 0.01 * Math.max(0.0, driveRatio - 1.0), 0.01, 0.25);
                double pressureDropPenalty = clamp(icDropKpa / 220.0, 0.0, 0.22);
                double etaPeak = clamp(etaPeakBase - 0.04 * Math.max(0.0, driveRatio - 2.0), 0.45, 0.82);
                double icEff = clamp(etaPeak - pressureDropPenalty, 0.0, 1.0);
                double boostCapBar = overallBoostCapBar(
                        displacementL, redline, compression, fuelTypeRaw, octaneRequirementRaw, boostMaterialStrengthFactor, icEff
                );
                boostBar = clamp(boostBar, 0.0, boostCapBar);
                double lowEff = clamp(etaPeak - etaSpread * 0.55, 0.35, etaPeak);
                double highEff = clamp(etaPeak - etaSpread, 0.30, etaPeak);
                double driveLossNmPerCyl = derivedForcedInductionDriveLossNmPerCylinder(
                        displacementL, cylinders, redline, "supercharger",
                        boostBar, spoolS, rotorDiameterMm, driveRatio, icEff,
                        exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01
                );
                // Keep these referenced so optimization never strips the derived map path intent.
                double _derivedEffLow = lowEff;
                double _derivedEffHigh = highEff;
                if (!Double.isFinite(_derivedEffLow) || !Double.isFinite(_derivedEffHigh)) {
                    driveLossNmPerCyl = derivedForcedInductionDriveLossNmPerCylinder(
                            displacementL, cylinders, redline, "supercharger",
                            boostBar, spoolS, rotorDiameterMm, driveRatio, icEff,
                            exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01
                    );
                }
                induction = Induction.supercharger(boostBar, spoolS, driveLossNmPerCyl, icEff);
            } else if (inductionRaw.toLowerCase(Locale.ROOT).contains("turbo")) {
                double boostBar = clamp(extractBoostTargetOrMaxBar(inductionObj, extractBoostTargetOrMaxBar(txt, 1.1)), 0.0, 6.0);
                double icEff = clamp(extractJsonDouble(txt, "intercoolerEffectiveness", 0.72), 0.0, 1.0);
                double boostCapBar = overallBoostCapBar(
                        displacementL, redline, compression, fuelTypeRaw, octaneRequirementRaw, boostMaterialStrengthFactor, icEff
                );
                boostBar = clamp(boostBar, 0.0, boostCapBar);
                double turboWheelMm = Math.max(30.0, extractJsonDouble(txt, "wheelDiameterMm", 58.0));
                double turboCompAR = clamp(extractJsonDouble(txt, "compressorAOverR", 0.70), 0.25, 1.60);
                double turboTurbAR = clamp(extractJsonDouble(txt, "turbineAOverR", 0.82), 0.25, 1.80);
                int turboCount = Math.max(1, extractJsonIntOrStringNumber(txt, "turboCount", 1));
                double spoolS = derivedTurboSpoolTimeSeconds(
                        displacementL, redline, turboWheelMm, turboCompAR, turboTurbAR, boostBar, turboCount,
                        exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01
                );
                double driveLossNmPerCyl = derivedForcedInductionDriveLossNmPerCylinder(
                        displacementL, cylinders, redline, "turbo",
                        boostBar, spoolS, turboWheelMm, 1.0, icEff,
                        exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01
                );
                induction = Induction.turbo(boostBar, spoolS, driveLossNmPerCyl, icEff);
            } else {
                induction = Induction.na();
            }
            Aspiration asp = induction.type() == InductionType.NA ? Aspiration.NATURALLY_ASPIRATED : Aspiration.LOW_BOOST;
            int rotorCount = 0;
            int effectiveCylinders = cylinders;
            if (rotaryMode) {
                rotorCount = (int) Math.round(clamp(extractJsonDouble(txt, "rotorCount", cylinders), 1.0, 4.0));
                effectiveCylinders = Math.max(3, rotorCount * 3);
            }
            if (puRotaryCount > 0 && puPistonCount == 0 && !electricMode) {
                rotaryMode = true;
                rotorCount = Math.max(1, Math.min(16, Math.max(1, rotorCount)));
                effectiveCylinders = Math.max(3, rotorCount * 3);
            } else if (puPistonCount > 0 && !layoutRequestsRotary) {
                rotaryMode = false;
            }
            if (motorTypeRotary && !electricMode) {
                rotaryMode = true;
                rotorCount = Math.max(1, Math.min(16, Math.max(1, rotorCount)));
                effectiveCylinders = Math.max(3, rotorCount * 3);
            } else if ((motorTypePiston || motorTypeSteam) && !electricMode) {
                rotaryMode = false;
            }
            if (motorTypePiston || motorTypeSteam || motorTypeRotary || motorTypeElectric) {
                if (motorTypeElectric) {
                    electricMode = true;
                    hybridAssist = false;
                } else if (!hybridAssist) {
                    electricMode = false;
                }
            }
            LayoutPhysicsTuning layoutTune = (!electricMode && !rotaryMode && !motorTypeSteam)
                    ? pistonLayoutPhysicsTuning(layout, cylinders, displacementL)
                    : LayoutPhysicsTuning.IDENTITY;
            if (!electricMode && !rotaryMode && !motorTypeSteam) {
                double layoutPistonRedlineCap = clamp(
                        realisticIceRedlineCap(displacementL, cylinders) * layoutTune.redlineCapMultiplier(),
                        1500.0, 13_000.0
                );
                redline = clamp(redline, 1200.0, layoutPistonRedlineCap);
                limiter = clamp(limiter, redline, redline + 1600.0);
            }
            EngineKind customKind = rotaryMode ? EngineKind.HONDA_K20 : EngineKind.FORD_COYOTE_V8;
            EngineSpec spec = new EngineSpec(customKind, asp, effectiveCylinders, displacementL / Math.max(1, effectiveCylinders) / 1000.0, induction);
            EngineParameters p0 = EngineDefaults.buildCustom(spec, 1.0, compression, idle, 0.12, 298.0, 0.0, true);
            Fuel selectedFuel = fuelForBuilderType(fuelTypeRaw, p0.fuel());
            Material selectedMaterial = EngineMaterials.deriveBuilderEngineMaterial(
                    extractJsonString(engineMaterialsObj, "primary"),
                    extractJsonString(engineMaterialsObj, "block"),
                    extractJsonString(engineMaterialsObj, "head"),
                    extractJsonString(engineMaterialsObj, "pistons"),
                    extractJsonString(engineMaterialsObj, "connectingRods"),
                    extractJsonString(engineMaterialsObj, "crankshaft"),
                    extractJsonStringInNamedObject(engineObj, "exhaust", "material", null),
                    p0.material()
            );
            double tunedInertia = clamp(
                    p0.momentOfInertiaKgM2() * layoutTune.inertiaMultiplier(),
                    0.01, 8.0
            );
            double tunedViscousDrag = clamp(
                    p0.engineViscousDragCoeff() * layoutTune.viscousDragMultiplier(),
                    0.00005, 0.08
            );
            double tunedMechFriction = clamp(
                    p0.mechFrictionCoeff() * layoutTune.mechFrictionMultiplier(),
                    0.02, 0.60
            );
            EngineParameters p1 = new EngineParameters(
                    p0.kind(), p0.displacementM3(), p0.boreM(), p0.strokeM(), p0.compressionRatio(), 0.0, idle,
                    redline, limiter, true, tunedInertia, tunedViscousDrag, p0.ambientTempK(), 0.0,
                    tunedMechFriction, p0.cylinderCount(), p0.aspiration(), p0.induction(), selectedFuel, selectedMaterial
            );

            if (Double.isFinite(powerUnitDrivenWheelsAvg)) {
                double tractionScale = clamp(0.65 + 0.35 * (powerUnitDrivenWheelsAvg / 4.0), 0.65, 1.0);
                mu = clamp(mu * tractionScale, 0.4, 2.0);
            }
            double tireStiffnessProxy = 12.0;
            {
                double combinedN = Math.sqrt(Math.max(1.0, tireLongStiffNPerSlip) * Math.max(1.0, tireLatStiffNPerRad));
                double n01 = clamp((combinedN - 65_000.0) / 110_000.0, 0.0, 1.0);
                tireStiffnessProxy = clamp(6.0 + 19.0 * n01, 6.0, 25.0);
            }
            VehicleConfig vehicle = new VehicleConfig(
                    curbMass, wheelRadius, tireRollingCrr, cd * area, 1.225, driveEff, mu, tireStiffnessProxy, 1.0, 2.2, 9000.0,
                    yawI, downforceCdA, 0.0, 1.0, wheelbase, cgH, 1.0 - rearFrac, area, wheelRadius, driveType
            );
            double[] gears = parseJsonNumberArray(txObj, "gearRatios");
            if (gears == null || gears.length == 0) gears = parseJsonNumberArray(txt, "gearRatios");
            if (gears == null || gears.length == 0) gears = electricMode ? new double[]{9.5} : new double[]{3.0, 2.1, 1.55, 1.24, 1.0, 0.84};
            double evTransmissionRatio = Math.max(1.0, (gears.length > 0 ? Math.abs(gears[0]) : 1.0) * Math.abs(finalDrive));
            boolean cvtLike = transmissionType.contains("cvt");
            if (cvtLike) gears = TransmissionRatios.cvtRatioArrayFrom(gears);
            if (electricMode) {
                // Separate EV transmission: fixed single-speed reduction handled in EV path.
                // Keep neutral at index 0 so DrivetrainConfig.maxGear() is at least 1.
                gears = new double[]{0.0, 1.0};
                finalDrive = 1.0;
            } else if (!cvtLike) {
                // DrivetrainConfig expects gearRatios[0] as neutral.
                // Builder ratios are stored as [g1, g2, ...], so normalize to [0, g1, g2, ...].
                gears = TransmissionRatios.drivetrainRatiosWithNeutral(gears);
            }
            double shiftDerivedS = shiftS;
            if (cvtLike) shiftDerivedS = 0.0;
            else if (transmissionType.contains("dct")) shiftDerivedS = clamp(shiftS, 0.03, 0.16);
            else if (transmissionType.contains("sequential")) shiftDerivedS = clamp(shiftS, 0.04, 0.14);
            else if (transmissionType.contains("automatic")) shiftDerivedS = clamp(shiftS, 0.14, 0.45);
            else shiftDerivedS = clamp(shiftS, 0.07, 0.35);
            if (electricMode) shiftDerivedS = 0.0;
            boolean torqueConverter = clutchType.contains("torque converter") || transmissionType.contains("automatic") || cvtLike;
            if (electricMode) torqueConverter = false;
            double clutchCapacityNm = Math.max(300.0, peakTorqueNm * (
                    clutchType.contains("dual") ? 4.8 :
                            clutchType.contains("single") ? 3.4 :
                                    clutchType.contains("none") ? 5.2 : 3.8
            ));
            double clutchSlipK = clutchType.contains("dual") ? 32.0 :
                    clutchType.contains("single") ? 22.0 :
                            clutchType.contains("none") ? 28.0 : 18.0;
            double tcK = torqueConverter ? (cvtLike ? 22.0 : 16.0) : 0.0;
            double tcStall = torqueConverter ? (cvtLike ? 2.2 : 2.0) : 1.0;
            double gearboxTorqueLimitNm = Math.max(1000.0, peakTorqueNm * 3.5);
            if (Double.isFinite(powerUnitWheelTorquePotentialNm) && powerUnitWheelTorquePotentialNm > 1.0) {
                gearboxTorqueLimitNm = Math.max(gearboxTorqueLimitNm, powerUnitWheelTorquePotentialNm * 1.25);
            }
            double awdFrontBias = switch (driveType) {
                case FWD -> 0.90;
                case RWD -> 0.10;
                default -> 0.50;
            };
            double awdActive = driveType == DriveType.AWD ? 0.55 : 0.0;
            if (driveType == DriveType.AWD) {
                String awd = awdSplitRange.toLowerCase(Locale.ROOT);
                if (awd.contains("fixed 50")) {
                    awdFrontBias = 0.50;
                    awdActive = 1.0;
                } else if (awd.contains("60:40")) {
                    awdFrontBias = 0.60;
                    awdActive = 0.95;
                } else if (awd.contains("70:30")) {
                    awdFrontBias = 0.70;
                    awdActive = 0.90;
                } else if (awd.contains("80:20")) {
                    awdFrontBias = 0.80;
                    awdActive = 0.82;
                } else if (awd.contains("100:0")) {
                    awdFrontBias = 0.88;
                    awdActive = 0.75;
                } else if (awd.contains("n/a")) {
                    awdFrontBias = 0.50;
                    awdActive = 0.0;
                }
            }
            if (Double.isFinite(powerUnitFrontShare)) {
                if (driveType == DriveType.AWD) {
                    awdFrontBias = clamp(powerUnitFrontShare, 0.05, 0.95);
                    awdActive = 1.0;
                } else if (driveType == DriveType.FWD) {
                    awdFrontBias = 0.95;
                    awdActive = 0.0;
                } else {
                    awdFrontBias = 0.05;
                    awdActive = 0.0;
                }
            }
            DrivetrainConfig dt = new DrivetrainConfig(
                    gears, finalDrive, shiftDerivedS, clutchCapacityNm, clutchSlipK, 2.2, DiffType.OPEN,
                    torqueConverter, tcK, tcStall, awdFrontBias, awdActive, gearboxTorqueLimitNm,
                    powerUnitWheelWeights
            );
            double durabilityFrontSpringNPerM = Double.isFinite(frontSpringNPerM) ? frontSpringNPerM : 65_000.0;
            double durabilityRearSpringNPerM = Double.isFinite(rearSpringNPerM) ? rearSpringNPerM : 70_000.0;
            DrivetrainModel.DurabilityProfile durability = new DrivetrainModel.DurabilityProfile(
                    tireType, frontWidthMm, rearWidthMm, frontPressureBar, rearPressureBar,
                    frontSuspType, rearSuspType, durabilityFrontSpringNPerM, durabilityRearSpringNPerM, chassisMaterial, frameThicknessMm,
                    durabilityPartMaterials, durabilityPartDimensions
            );
            TurboSpecSet turboSet = null;
            if (!electricMode && !rotaryMode && induction.type() == InductionType.TURBO) {
                turboSet = parseTurboSpecSet(
                        txt,
                        induction.maxBoostBar(),
                        displacementL,
                        redline,
                        exhaustSystem,
                        exhaustDepth01,
                        exhaustRing01,
                        exhaustSpace01
                );
                if (turboSet == null || turboSet.maxBoostBar == null || turboSet.maxBoostBar.length == 0) {
                    int turboCount = Math.max(1, extractJsonIntOrStringNumber(txt, "turboCount", 1));
                    double[] b = new double[turboCount];
                    double[] s = new double[turboCount];
                    double[] w = new double[turboCount];
                    for (int i = 0; i < turboCount; i++) {
                        b[i] = induction.maxBoostBar();
                        s[i] = induction.spoolTimeSeconds();
                        w[i] = 1.0;
                    }
                    turboSet = new TurboSpecSet(b, s, w);
                }
                // Make custom turbo path authoritative in this integration:
                // disable built-in EngineModel turbo boost and apply per-turbo boost dynamics externally.
                p1 = new EngineParameters(
                        p1.kind(), p1.displacementM3(), p1.boreM(), p1.strokeM(), p1.compressionRatio(), p1.rpm(), p1.idleRpmTarget(),
                        p1.redlineRpm(), p1.limiterRpm(), p1.revLimiterEnabled(), p1.momentOfInertiaKgM2(), p1.engineViscousDragCoeff(),
                        p1.ambientTempK(), p1.load(), p1.mechFrictionCoeff(), p1.cylinderCount(), p1.aspiration(),
                        Induction.na(), p1.fuel(), p1.material()
                );
            }
            return new CustomRuntimeConfig(true, modelName, spec, p1, vehicle, dt, electricMode, hybridAssist,
                    evPowerKw, evTorqueNm, evBaseRpm, evMaxRpm, evRegenNm, evVdc, evEff, evBatteryCurrent, ktPerAmp, batteryKWh, evInternalR,
                    evTransmissionRatio, driveEff, vvtMode, exhaustSystem, imbalance01, torqueRate,
                    effectiveCylinders, rotaryMode, rotorCount, peakTorqueNm, durability, powerUnits.toArray(new PowerUnitInput[0]),
                    turboSet != null ? turboSet.maxBoostBar : null,
                    turboSet != null ? turboSet.spoolTimeS : null,
                    turboSet != null ? turboSet.weight : null);
        }

        private Map<String, CarPreset> buildPresets() {
            Map<String, CarPreset> out = loadPresetsFromJson();
            if (out.isEmpty()) out.putAll(defaultPresets());
            return out;
        }

        private static Map<String, CarPreset> defaultPresets() {
            Map<String, CarPreset> out = new HashMap<>();
            out.put("Bugatti Chiron", new CarPreset("Bugatti Chiron", EngineKind.BUGATTI_CHIRON_W16, 9000, 3600, 0.0));
            out.put("Toyota Corolla", new CarPreset("Toyota Corolla", EngineKind.TOYOTA_M20A_FKS, 9000, 3600, 0.0));
            return out;
        }

        private Map<String, CarPreset> loadPresetsFromJson() {
            Map<String, CarPreset> out = new HashMap<>();
            String txt = carData.get("car_presets.json");
        if (txt == null) return out;
        Matcher m = JSON_OBJ_PATTERN.matcher(txt);
            while (m.find()) {
                String obj = m.group(1);
                String displayName = extractJsonString(obj, "displayName");
                String engineKind = extractJsonString(obj, "engineKind");
                if (displayName == null || displayName.isBlank() || engineKind == null || engineKind.isBlank()) continue;
                EngineKind kind;
                try {
                    kind = EngineKind.valueOf(engineKind.trim());
                } catch (Exception e) {
                    continue;
                }
                double startX = extractJsonDouble(obj, "startX", 9000.0);
                double startY = extractJsonDouble(obj, "startY", 3600.0);
                double startHeadingRad = extractJsonDouble(obj, "startHeadingRad", 0.0);
                out.put(displayName, new CarPreset(displayName, kind, startX, startY, startHeadingRad));
            }
            return out;
        }

        private static String extractInductionTypeFromObject(String inductionObj, String fallback) {
            if (inductionObj == null || inductionObj.isBlank()) return fallback;
            Pattern p = Pattern.compile("\"type\"\\s*:\\s*\"([^\"]+)\"", Pattern.DOTALL);
            Matcher m = p.matcher(inductionObj);
            String match = null;
            while (m.find()) {
                String raw = m.group(1);
                if (raw == null || raw.isBlank()) continue;
                String lc = raw.trim().toLowerCase(Locale.ROOT);
                // Accept only real induction family values. Ignore subtype labels like "twin-screw".
                if ("na".equals(lc) || lc.contains("turbo") || lc.contains("super") || "electric".equals(lc)) {
                    match = raw.trim();
                }
            }
            return (match == null || match.isBlank()) ? fallback : match;
        }

        private static double extractBoostTargetOrMaxBar(String obj, double fallback) {
            if (obj == null || obj.isBlank()) return fallback;
            if (hasNumericField(obj, "boostTargetBarGauge")) {
                return extractJsonDouble(obj, "boostTargetBarGauge", fallback);
            }
            if (hasNumericField(obj, "maxBoostBarGauge")) {
                return extractJsonDouble(obj, "maxBoostBarGauge", fallback);
            }
            return fallback;
        }

        private static String firstNonBlank(String... values) {
            if (values == null) return "";
            for (String v : values) {
                if (v != null && !v.isBlank()) return v;
            }
            return "";
        }

        private static String materialDescriptorWithBlend(String partObj, String fallbackMaterial) {
            String base = firstNonBlank(extractJsonString(partObj, "material"), fallbackMaterial).trim();
            String blend = firstNonBlank(extractJsonString(partObj, "materialBlend"), "").trim();
            if (blend.isBlank()) return base;
            if (base.isBlank()) return blend;
            // Keep the selected base material as a default share, then append custom blend terms.
            return base + ", " + blend;
        }

        private static double inferTorqueNmFromPowerKw(double peakPowerKw, double peakPowerRpm, double fallback) {
            if (!Double.isFinite(peakPowerKw) || peakPowerKw <= 0.0) return fallback;
            if (!Double.isFinite(peakPowerRpm) || peakPowerRpm <= 1.0) return fallback;
            return (peakPowerKw * 9549.0) / peakPowerRpm;
        }

        private static double firstFiniteDouble(double... values) {
            if (values == null) return Double.NaN;
            for (double v : values) {
                if (Double.isFinite(v)) return v;
            }
            return Double.NaN;
        }

        private static void harmonizeSinglePowerUnitWithTopLevelEngine(
                List<PowerUnitInput> powerUnits,
                boolean electricMode,
                boolean rotaryMode,
                String inductionType,
                int cylinders,
                int rotorCount,
                double displacementL,
                double peakTorqueNm,
                double peakPowerKw,
                double peakPowerRpm,
                double peakTorqueRpmStart,
                double peakTorqueRpmEnd,
                double compressionRatio,
                double idleRpm,
                double torqueStartRpm,
                double redlineRpm,
                double limiterRpm,
                double evBatteryKWh,
                double evNominalVdc,
                double evMotorEfficiency01,
                double evMaxBatteryCurrentA,
                double evKtNmPerA,
                double evPeakTorqueNm,
                double evPeakPowerKw,
                double evBaseRpm,
                double evMaxRpm,
                double evRegenTorqueNm,
                double evInternalResistanceOhm
        ) {
            if (powerUnits == null || powerUnits.size() != 1) return;
            PowerUnitInput u = powerUnits.get(0);
            if (u == null) return;
            String typeLc = String.valueOf(u.type() == null ? "" : u.type()).toLowerCase(Locale.ROOT);
            boolean unitElectric = typeLc.contains("elec") || typeLc.contains("ev") || typeLc.contains("motor");
            boolean unitRotary = typeLc.contains("rot");
            boolean unitSteam = typeLc.contains("steam");

            double dispTol = Math.max(0.30, 0.15 * Math.max(0.10, displacementL));
            double tqTol = Math.max(60.0, 0.15 * Math.max(20.0, peakTorqueNm));
            boolean staleCombustionCore = !electricMode && !rotaryMode && !unitSteam
                    && (Math.abs(u.cylinders() - cylinders) >= 2
                    || Math.abs(u.displacementL() - displacementL) > dispTol
                    || Math.abs(u.peakTorqueNm() - peakTorqueNm) > tqTol);
            boolean staleType = (electricMode && !unitElectric)
                    || (!electricMode && unitElectric)
                    || (rotaryMode && !unitRotary)
                    || (!rotaryMode && unitRotary && !electricMode);
            boolean staleDisplayCount = !unitElectric && !unitSteam
                    && Math.abs(u.animElementCount() - Math.max(1, rotaryMode ? rotorCount : cylinders)) >= 2;
            if (!staleCombustionCore && !staleType && !staleDisplayCount) return;

            String newType = electricMode ? "electric" : (rotaryMode ? "rotary" : (unitSteam ? "steam" : "piston"));
            int newAnimCount = electricMode ? 1 : Math.max(1, rotaryMode ? rotorCount : cylinders);
            int newCyl = electricMode ? Math.max(1, u.cylinders()) : Math.max(1, cylinders);
            int newRotors = rotaryMode ? Math.max(1, rotorCount) : Math.max(0, u.rotorCount());
            double newDispL = electricMode ? Math.max(0.10, u.displacementL()) : Math.max(0.10, displacementL);
            double newPeakTorqueNm = electricMode ? Math.max(40.0, u.peakTorqueNm()) : Math.max(20.0, peakTorqueNm);
            double newPeakPowerKw = electricMode ? Math.max(5.0, u.peakPowerKw()) : Math.max(1.0, peakPowerKw);
            double newPeakPowerRpm = electricMode ? Math.max(500.0, u.peakPowerRpm()) : Math.max(500.0, peakPowerRpm);
            double newPeakTorqueStart = electricMode ? Math.max(0.0, u.peakTorqueRpmStart()) : Math.max(0.0, peakTorqueRpmStart);
            double newPeakTorqueEnd = electricMode ? Math.max(0.0, u.peakTorqueRpmEnd()) : Math.max(newPeakTorqueStart, peakTorqueRpmEnd);
            String newInduction = electricMode ? "electric" : firstNonBlank(inductionType, u.inductionType()).toLowerCase(Locale.ROOT);
            double newCompression = electricMode ? u.compressionRatio() : compressionRatio;
            double newIdleRpm = electricMode ? Math.max(0.0, u.idleRpm()) : Math.max(300.0, idleRpm);
            double newTorqueStartRpm = electricMode ? Math.max(0.0, u.torqueStartRpm()) : Math.max(0.0, torqueStartRpm);
            double newRedlineRpm = electricMode ? Math.max(newIdleRpm + 500.0, u.redlineRpm()) : Math.max(1200.0, redlineRpm);
            double newLimiterRpm = electricMode ? Math.max(newRedlineRpm, u.limiterRpm()) : Math.max(newRedlineRpm, limiterRpm);

            powerUnits.set(0, new PowerUnitInput(
                    newType,
                    u.count(),
                    u.drivenWheels(),
                    u.driveTarget(),
                    u.gearRatios(),
                    u.finalDriveRatio(),
                    u.shiftTimeSeconds(),
                    u.cvtLike(),
                    newAnimCount,
                    newCyl,
                    newRotors,
                    newDispL,
                    newPeakTorqueNm,
                    newPeakPowerKw,
                    newPeakPowerRpm,
                    newPeakTorqueStart,
                    newPeakTorqueEnd,
                    newInduction,
                    newCompression,
                    newIdleRpm,
                    newTorqueStartRpm,
                    newRedlineRpm,
                    newLimiterRpm,
                    electricMode ? evBatteryKWh : u.evBatteryKWh(),
                    electricMode ? evNominalVdc : u.evNominalVdc(),
                    electricMode ? evMotorEfficiency01 : u.evMotorEfficiency01(),
                    electricMode ? evMaxBatteryCurrentA : u.evMaxBatteryCurrentA(),
                    electricMode ? evKtNmPerA : u.evKtNmPerA(),
                    electricMode ? evPeakTorqueNm : u.evPeakTorqueNm(),
                    electricMode ? evPeakPowerKw : u.evPeakPowerKw(),
                    electricMode ? evBaseRpm : u.evBaseRpm(),
                    electricMode ? evMaxRpm : u.evMaxRpm(),
                    electricMode ? evRegenTorqueNm : u.evRegenTorqueNm(),
                    electricMode ? evInternalResistanceOhm : u.evInternalResistanceOhm(),
                    u.evTransmissionEfficiency01(),
                    u.steamFuelType(),
                    u.steamBoilerPressureBar(),
                    u.steamBoilerVolumeL(),
                    u.steamSuperheatC(),
                    u.steamCutoff01(),
                    u.steamExpanderEfficiency01(),
                    u.steamMechanicalEfficiency01(),
                    u.steamCondenserEfficiency01(),
                    u.steamBurnRate01(),
                    u.steamWaterMassKg(),
                    u.steamMaxSteamTempC(),
                    u.materialStrengthFactor(),
                    u.forcedInductionMaterialDescriptor(),
                    u.forcedInductionHousingThicknessMm(),
                    u.forcedInductionShaftDiameterMm(),
                    u.forcedInductionWheelOrRotorDiameterMm(),
                    u.forcedInductionDriveRatio(),
                    u.forcedInductionMaxRotorRpm()
            ));
        }

        private static double parseOctaneAki(String octaneRequirementRaw, String fuelTypeRaw) {
            String fuel = fuelTypeRaw == null ? "" : fuelTypeRaw.toLowerCase(Locale.ROOT);
            String raw = octaneRequirementRaw == null ? "" : octaneRequirementRaw.trim().toUpperCase(Locale.ROOT);
            if (fuel.contains("gunpowder")) return 70.0;
            if (raw.isBlank()) {
                if (fuel.contains("race")) return 100.0;
                if (fuel.contains("ethanol") || raw.contains("E85")) return 100.0;
                if (fuel.contains("diesel")) return 70.0;
                return 91.0;
            }
            Matcher m = Pattern.compile("([0-9]+(?:\\.[0-9]+)?)").matcher(raw);
            double val = Double.NaN;
            if (m.find()) {
                try {
                    val = Double.parseDouble(m.group(1));
                } catch (Exception ignored) {}
            }
            if (!Double.isFinite(val)) {
                if (fuel.contains("race")) return 100.0;
                if (fuel.contains("ethanol") || raw.contains("E85")) return 100.0;
                if (fuel.contains("diesel")) return 70.0;
                return 91.0;
            }
            if (raw.contains("RON")) val = Math.max(70.0, val - 5.0);
            else if (raw.contains("MON")) val = Math.max(70.0, val + 2.0);
            return clamp(val, 70.0, 120.0);
        }

        private static double fuelSystemBoostCapBar(double displacementL, double redlineRpm, double peakPowerKw, String fuelTypeRaw) {
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 20.0);
            double redline = clamp(finiteOr(redlineRpm, 6500.0), 1200.0, 120000.0);
            double targetKw = Math.max(0.0, finiteOr(peakPowerKw, 0.0));
            String fuel = fuelTypeRaw == null ? "" : fuelTypeRaw.toLowerCase(Locale.ROOT);
            double capacityKwPerL = 120.0;
            if (fuel.contains("gunpowder")) capacityKwPerL = 36.0;
            else if (fuel.contains("diesel")) capacityKwPerL = 105.0;
            else if (fuel.contains("race")) capacityKwPerL = 178.0;
            else if (fuel.contains("ethanol") || fuel.contains("e85")) capacityKwPerL = 155.0;
            double fuelSystemKw = disp * capacityKwPerL;
            double naKw = disp * (46.0 + 0.0042 * redline);
            double demandKw = Math.max(naKw, targetKw);
            double cap = fuelSystemKw / Math.max(20.0, demandKw) - 1.0;
            return clamp(cap, 0.0, 2.8);
        }

        private static double strengthBoostCapBar(double materialStrengthFactor, double compressionRatio) {
            double sf = clamp(finiteOr(materialStrengthFactor, 1.0), 0.72, 1.38);
            double compression = clamp(finiteOr(compressionRatio, 10.5), 5.0, 30.0);
            double norm = clamp((sf - 0.72) / (1.38 - 0.72), 0.0, 1.0);
            double mechBase = 0.80 + 1.35 * norm;
            double compPenalty = clamp(1.08 - 0.03 * (compression - 10.0), 0.70, 1.10);
            return clamp(mechBase * compPenalty, 0.40, 2.50);
        }

        private static double knockBoostCapBar(double compressionRatio, String fuelTypeRaw, String octaneRequirementRaw, double intercoolerEffectiveness01) {
            String fuel = fuelTypeRaw == null ? "" : fuelTypeRaw.toLowerCase(Locale.ROOT);
            if (fuel.contains("gunpowder")) return 0.22;
            if (fuel.contains("diesel")) return 3.5;
            double compression = clamp(finiteOr(compressionRatio, 10.5), 5.0, 30.0);
            double octAki = parseOctaneAki(octaneRequirementRaw, fuelTypeRaw);
            double icEff = clamp(finiteOr(intercoolerEffectiveness01, 0.0), 0.0, 1.0);
            double cap = 0.55 + 0.065 * (octAki - 87.0);
            cap += 0.35 * icEff;
            cap -= 0.13 * Math.max(0.0, compression - 10.0);
            if (fuel.contains("ethanol") || fuel.contains("e85")) cap += 0.35;
            if (fuel.contains("race")) cap += 0.25;
            return clamp(cap, 0.20, 3.0);
        }

        private static double overallBoostCapBar(double displacementL,
                                                 double redlineRpm,
                                                 double compressionRatio,
                                                 String fuelTypeRaw,
                                                 String octaneRequirementRaw,
                                                 double materialStrengthFactor,
                                                 double intercoolerEffectiveness01) {
            double fuelCap = fuelSystemBoostCapBar(displacementL, redlineRpm, Double.NaN, fuelTypeRaw);
            double strengthCap = strengthBoostCapBar(materialStrengthFactor, compressionRatio);
            double knockCap = knockBoostCapBar(compressionRatio, fuelTypeRaw, octaneRequirementRaw, intercoolerEffectiveness01);
            return clamp(Math.min(fuelCap, Math.min(strengthCap, knockCap)), 0.0, 6.0);
        }

        private static double exhaustRestrictionFactor(String exhaustSystem, double depth01, double ring01, double space01) {
            String s = exhaustSystem == null ? "" : exhaustSystem.toLowerCase(Locale.ROOT);
            double base = 1.0;
            if (s.contains("open headers")) base = 0.80;
            else if (s.contains("straight pipe")) base = 0.86;
            else if (s.contains("side exit")) base = 0.90;
            else if (s.contains("performance resonated")) base = 0.96;
            else if (s.contains("stock resonated")) base = 1.03;
            else if (s.contains("chambered")) base = 1.07;
            else if (s.contains("muffled")) base = 1.16;
            double depth = clamp(finiteOr(depth01, 1.0), 0.5, 1.8);
            double ring = clamp(finiteOr(ring01, 1.0), 0.2, 2.0);
            double space = clamp(finiteOr(space01, 1.0), 0.0, 2.0);
            double tonalFlowAdj = 1.0 - 0.08 * (depth - 1.0) - 0.06 * (space - 1.0) + 0.04 * (ring - 1.0);
            return clamp(base * tonalFlowAdj, 0.70, 1.35);
        }

        private static double derivedForcedInductionDriveLossNmPerCylinder(double displacementL,
                                                                           int cylinders,
                                                                           double redlineRpm,
                                                                           String forcedType,
                                                                           double boostBar,
                                                                           double spoolTimeS,
                                                                           double wheelOrRotorDiameterMm,
                                                                           double driveRatio,
                                                                           double intercoolerEffectiveness01,
                                                                           String exhaustSystem,
                                                                           double exhaustDepth01,
                                                                           double exhaustRing01,
                                                                           double exhaustSpace01) {
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 20.0);
            int cyl = Math.max(1, cylinders);
            double perUnitDispL = Math.max(0.05, disp / cyl);
            double redline = clamp(finiteOr(redlineRpm, 6500.0), 1200.0, 120000.0);
            double boost = clamp(finiteOr(boostBar, 0.0), 0.0, 6.0);
            double spool = Math.max(0.01, finiteOr(spoolTimeS, 0.22));
            double dia = clamp(finiteOr(wheelOrRotorDiameterMm, forcedType != null && forcedType.toLowerCase(Locale.ROOT).contains("super") ? 78.0 : 58.0), 30.0, 240.0);
            double dr = clamp(finiteOr(driveRatio, 1.0), 0.5, 5.0);
            double icEff = clamp(finiteOr(intercoolerEffectiveness01, 0.0), 0.0, 1.0);
            double exhaustRestr = exhaustRestrictionFactor(exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01);
            boolean supercharger = forcedType != null && forcedType.toLowerCase(Locale.ROOT).contains("super");
            double base = 0.030 + 0.055 * boost + 0.012 * Math.max(0.0, perUnitDispL - 0.50);
            double rpmTerm = 0.006 * Math.max(0.0, (redline - 5000.0) / 3000.0);
            double spoolTerm = 0.010 * Math.max(0.0, (0.25 - spool) / 0.25);
            double sizeTerm = supercharger
                    ? 0.010 * Math.max(0.0, (90.0 - dia) / 50.0)
                    : 0.012 * Math.max(0.0, (72.0 - dia) / 32.0);
            double driveTerm = supercharger ? 0.016 * Math.max(0.0, dr - 1.0) : 0.0;
            double icTerm = 0.012 * Math.max(0.0, 1.0 - icEff);
            double derived = (base + rpmTerm + spoolTerm + sizeTerm + driveTerm + icTerm) * exhaustRestr;
            return clamp(derived, 0.0, 5.0);
        }

        private static double derivedTurboSpoolTimeSeconds(double displacementL,
                                                           double redlineRpm,
                                                           double wheelDiameterMm,
                                                           double compressorAOverR,
                                                           double turbineAOverR,
                                                           double boostBar,
                                                           int turboCount,
                                                           String exhaustSystem,
                                                           double exhaustDepth01,
                                                           double exhaustRing01,
                                                           double exhaustSpace01) {
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 20.0);
            double redline = clamp(finiteOr(redlineRpm, 6500.0), 1200.0, 120000.0);
            double wheelMm = Math.max(30.0, finiteOr(wheelDiameterMm, 58.0));
            double compAR = clamp(finiteOr(compressorAOverR, 0.70), 0.25, 1.60);
            double turbAR = clamp(finiteOr(turbineAOverR, 0.82), 0.25, 1.80);
            double boost = clamp(finiteOr(boostBar, 0.0), 0.0, 6.0);
            int count = Math.max(1, turboCount);
            double exhaustRestr = exhaustRestrictionFactor(exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01);
            double sizeFactor = Math.pow(wheelMm / 58.0, 1.45);
            double arFactor = clamp((compAR + turbAR) / 1.52, 0.72, 1.55);
            double boostFactor = 1.0 + 0.16 * boost;
            double flowFactor = clamp(Math.pow(2.4 / disp, 0.22) * Math.pow(6500.0 / redline, 0.10), 0.65, 1.35);
            double parallelAssist = Math.max(0.75, 1.0 - 0.07 * (count - 1));
            double spool = 0.17 * sizeFactor * arFactor * boostFactor * flowFactor * parallelAssist * exhaustRestr;
            return clamp(spool, 0.035, 2.6);
        }

        private record LayoutPhysicsTuning(
                double inertiaMultiplier,
                double viscousDragMultiplier,
                double mechFrictionMultiplier,
                double redlineCapMultiplier
        ) {
            private static final LayoutPhysicsTuning IDENTITY = new LayoutPhysicsTuning(1.0, 1.0, 1.0, 1.0);
        }

        private static String normalizePrimaryMotorType(String raw) {
            if (raw == null) return "";
            String t = raw.trim().toLowerCase(Locale.ROOT);
            if (t.equals("piston")) return "piston";
            if (t.equals("combustion") || t.equals("ice") || t.equals("internal_combustion")) return "piston";
            if (t.equals("rotary")) return "rotary";
            if (t.equals("steam")) return "steam";
            if (t.equals("electric")) return "electric";
            return "";
        }

        private static LayoutPhysicsTuning pistonLayoutPhysicsTuning(String layoutRaw, int cylinders, double displacementL) {
            String l = layoutRaw == null ? "" : layoutRaw.trim().toLowerCase(Locale.ROOT);
            double inertia = 1.0;
            double viscousDrag = 1.0;
            double mechFriction = 1.0;
            double redlineCap = 1.0;
            if (l.contains("w")) {
                inertia = 1.12;
                viscousDrag = 1.08;
                mechFriction = 1.05;
                redlineCap = 0.97;
            } else if (l.contains("v")) {
                inertia = 1.06;
                viscousDrag = 1.04;
                mechFriction = 1.03;
                redlineCap = 0.99;
            } else if (l.contains("flat") || l.contains("boxer")) {
                inertia = 0.94;
                viscousDrag = 0.97;
                mechFriction = 0.96;
                redlineCap = 1.03;
            } else {
                inertia = 1.00;
                viscousDrag = 1.00;
                mechFriction = 1.00;
                redlineCap = 1.00;
            }
            double cylScale = clamp((Math.max(1, cylinders) - 4.0) / 12.0, 0.0, 1.0);
            double dispScale = clamp((Math.max(0.2, displacementL) - 2.0) / 10.0, 0.0, 1.0);
            inertia += 0.02 * cylScale + 0.015 * dispScale;
            mechFriction += 0.01 * cylScale + 0.015 * dispScale;
            viscousDrag += 0.008 * cylScale;
            redlineCap -= 0.006 * cylScale + 0.008 * dispScale;
            return new LayoutPhysicsTuning(
                    clamp(inertia, 0.86, 1.25),
                    clamp(viscousDrag, 0.90, 1.20),
                    clamp(mechFriction, 0.88, 1.25),
                    clamp(redlineCap, 0.90, 1.08)
            );
        }

        private static double realisticIceRedlineCap(double displacementL, int cylinders) {
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 20.0);
            double cyl = clamp(cylinders, 1, 24);
            double cap = 13_200.0
                    - 690.0 * Math.max(0.0, disp - 1.0)
                    - 120.0 * Math.max(0.0, cyl - 4.0);
            return clamp(cap, 6_500.0, 12_500.0);
        }

        private static double realisticRotaryRedlineCap(double displacementL, int rotors) {
            double disp = clamp(finiteOr(displacementL, 1.3), 0.2, 8.0);
            double r = clamp(rotors, 1, 6);
            double cap = 11_800.0 - 520.0 * Math.max(0.0, disp - 1.3) - 260.0 * Math.max(0.0, r - 2.0);
            return clamp(cap, 7_200.0, 12_800.0);
        }

        private static double realisticEvMaxRpmCap(double peakTorqueNm, double peakPowerKw) {
            double tq = clamp(Math.abs(finiteOr(peakTorqueNm, 400.0)), 40.0, 12_000.0);
            double pw = clamp(Math.abs(finiteOr(peakPowerKw, 250.0)), 5.0, 4_000.0);
            double torqueDrivenCap = 31_000.0 - 1.75 * tq;
            double powerDrivenCap = 29_000.0 - 2.0 * Math.max(0.0, pw - 300.0);
            return clamp(Math.min(torqueDrivenCap, powerDrivenCap), 12_500.0, 32_000.0);
        }

        private static double realisticSteamRpmCap(double displacementL, int cylinders, double boilerPressureBar) {
            double disp = clamp(finiteOr(displacementL, 2.0), 0.2, 20.0);
            double cyl = clamp(cylinders, 1, 24);
            double pressure = clamp(finiteOr(boilerPressureBar, 16.0), 1.0, 220.0);
            double cap = 4_200.0
                    - 180.0 * Math.max(0.0, disp - 2.0)
                    - 90.0 * Math.max(0.0, cyl - 2.0)
                    + 20.0 * Math.max(0.0, pressure - 12.0);
            return clamp(cap, 900.0, 6_500.0);
        }

        private static List<PowerUnitInput> parsePowerUnits(String json) {
            List<PowerUnitInput> out = new ArrayList<>();
            if (json == null || json.isBlank()) return out;
            double[] defaultRatiosRaw = parseJsonNumberArray(json, "gearRatios");
            double[] defaultRatios = (defaultRatiosRaw != null && defaultRatiosRaw.length > 0) ? TransmissionRatios.sanitizeGearRatios(defaultRatiosRaw) : new double[]{2.7, 1.95, 1.59, 1.32, 1.13, 1.0};
            double defaultFinalDrive = clamp(extractJsonDouble(json, "finalDriveRatio", 3.4), 0.1, 12.0);
            double defaultShiftS = clamp(extractJsonDouble(json, "shiftTimeSeconds", 0.10), 0.03, 0.60);
            String engineObj = extractNamedObject(json, "engine");
            int defaultCyl = extractBuilderCylinders(json, engineObj, 4);
            int defaultRotors = extractBuilderRotorCount(json, engineObj, 2);
            double defaultDispL = extractBuilderDisplacementL(json, engineObj, defaultCyl, 2.0, 0.1, 20.0);
            double defaultComp = clamp(extractJsonDouble(json, "compressionRatio", 10.0), 5.0, 20.0);
            double defaultIdle = clamp(extractJsonDouble(json, "idleRpm", 850.0), 300.0, 5000.0);
            double defaultIceRpmCap = realisticIceRedlineCap(defaultDispL, defaultCyl);
            double defaultRedline = clamp(extractJsonDouble(json, "redlineRpm", 7000.0), 1200.0, defaultIceRpmCap);
            double defaultLimiter = clamp(extractJsonDouble(json, "limiterRpm", Math.max(defaultRedline, defaultRedline + 250.0)), defaultRedline, defaultRedline + 1600.0);
            double defaultEvBatteryKWh = clamp(extractJsonDouble(json, "batteryCapacityKWh", 90.0), 1.0, 400.0);
            double defaultEvVdc = clamp(extractJsonDouble(json, "dcBusVoltageV", 800.0), 100.0, 2000.0);
            double defaultEvEff = clamp(extractJsonDouble(json, "motorEfficiency01", 0.93), 0.5, 1.0);
            double defaultEvPeakPowerKw = clamp(extractJsonDouble(json, "derivedPeakMotorPowerKw", 300.0), 5.0, 4000.0);
            double defaultEvPeakTorqueNm = clamp(extractJsonDouble(json, "derivedPeakMotorTorqueNm", 600.0), 40.0, 12000.0);
            double defaultEvBaseRpm = clamp(extractJsonDouble(json, "baseRpm", 4800.0), 0.0, 30_000.0);
            double defaultEvMaxRpm = clamp(extractJsonDouble(json, "maxRpm", 16000.0), defaultEvBaseRpm + 500.0, realisticEvMaxRpmCap(defaultEvPeakTorqueNm, defaultEvPeakPowerKw));
            double defaultEvRegenNm = clamp(extractJsonDouble(json, "regenTorqueNm", 180.0), 0.0, 12000.0);
            String defaultPowerTorqueObj = engineObj != null ? extractNamedObject(engineObj, "powerTorque") : extractNamedObject(json, "powerTorque");
            double defaultPeakPowerKwHint = firstFiniteDouble(
                    extractJsonDouble(defaultPowerTorqueObj, "peakPowerKw", Double.NaN),
                    extractJsonDouble(json, "peakPowerKw", Double.NaN)
            );
            double defaultPeakPowerRpmHint = firstFiniteDouble(
                    extractJsonDouble(defaultPowerTorqueObj, "peakPowerRpm", Double.NaN),
                    extractJsonDouble(json, "peakPowerRpm", Double.NaN),
                    defaultRedline * 0.82
            );
            double defaultPeakTorque = clamp(firstFiniteDouble(
                    extractJsonDouble(json, "peakTorqueNm", Double.NaN),
                    extractJsonDouble(defaultPowerTorqueObj, "peakTorqueNm", Double.NaN),
                    inferTorqueNmFromPowerKw(defaultPeakPowerKwHint, defaultPeakPowerRpmHint, Double.NaN),
                    210.0
            ), 20.0, 50000.0);
            String defaultInductionObj = engineObj != null ? extractNamedObject(engineObj, "induction") : extractNamedObject(json, "induction");
            String defaultInductionType = firstNonBlank(
                    extractInductionTypeFromObject(defaultInductionObj, null),
                    "na"
            ).toLowerCase(Locale.ROOT);
            String defaultSteamObj = engineObj != null ? extractNamedObject(engineObj, "steam") : extractNamedObject(json, "steam");
            String defaultMaterialsObj = engineObj != null ? extractNamedObject(engineObj, "materials") : null;
            String defaultSteamFuelType = firstNonBlank(extractJsonString(defaultSteamObj, "fuelType"), "coal").toLowerCase(Locale.ROOT);
            double defaultSteamBoilerPressureBar = clamp(extractJsonDouble(defaultSteamObj, "boilerPressureBar", 16.0), 0.5, 220.0);
            double defaultSteamBoilerVolumeL = clamp(extractJsonDouble(defaultSteamObj, "boilerVolumeL", 40.0), 1.0, 900.0);
            double defaultSteamSuperheatC = clamp(extractJsonDouble(defaultSteamObj, "superheatC", 180.0), 0.0, 700.0);
            double defaultSteamCutoff01 = clamp(extractJsonDouble(defaultSteamObj, "cutoff01", 0.45), 0.05, 0.95);
            double defaultSteamExpanderEfficiency01 = clamp(extractJsonDouble(defaultSteamObj, "expanderEfficiency01", 0.62), 0.10, 0.95);
            double defaultSteamMechanicalEfficiency01 = clamp(extractJsonDouble(defaultSteamObj, "mechanicalEfficiency01", 0.86), 0.10, 0.98);
            double defaultSteamCondenserEfficiency01 = clamp(extractJsonDouble(defaultSteamObj, "condenserEfficiency01", 0.55), 0.0, 0.98);
            double defaultSteamBurnRate01 = clamp(extractJsonDouble(defaultSteamObj, "burnRate01", 1.0), 0.10, 2.5);
            double defaultSteamWaterMassKg = clamp(extractJsonDouble(defaultSteamObj, "waterMassKg", 60.0), 5.0, 1200.0);
            double defaultSteamMaxSteamTempC = clamp(extractJsonDouble(defaultSteamObj, "maxSteamTempC", 320.0), 100.0, 900.0);
            Material defaultBuilderMaterial = EngineMaterials.deriveBuilderEngineMaterial(
                    extractJsonString(defaultMaterialsObj, "primary"),
                    extractJsonString(defaultMaterialsObj, "block"),
                    extractJsonString(defaultMaterialsObj, "head"),
                    extractJsonString(defaultMaterialsObj, "pistons"),
                    extractJsonString(defaultMaterialsObj, "connectingRods"),
                    extractJsonString(defaultMaterialsObj, "crankshaft"),
                    extractJsonStringInNamedObject(engineObj, "exhaust", "material", null),
                    new Material("Aluminum Alloy", 2700.0, 170.0, 590.0, 0.15)
            );
            double defaultMaterialStrength = EngineMaterials.engineMaterialStrengthFactor(defaultBuilderMaterial);
            String body = extractNamedArrayBody(json, "powerUnits");
            if (body == null || body.isBlank()) return out;
            List<String> objs = splitTopLevelObjects(body);
            for (String obj : objs) {
                if (obj == null || obj.isBlank()) continue;
                String type = firstNonBlank(extractJsonString(obj, "type"), "piston").toLowerCase(Locale.ROOT);
                int count = Math.max(1, extractJsonIntOrStringNumber(obj, "count", 1));
                int drivenWheels = extractJsonIntOrStringNumber(obj, "drivenWheels", 2);
                drivenWheels = drivenWheels <= 1 ? 1 : (drivenWheels >= 4 ? 4 : 2);
                String driveTarget = firstNonBlank(extractJsonString(obj, "driveTarget"), "rear").toLowerCase(Locale.ROOT);
                String txObj = extractNamedObject(obj, "unitTransmission");
                String txScope = (txObj != null && !txObj.isBlank()) ? txObj : obj;
                String localTransmissionType = firstNonBlank(
                        extractJsonString(txScope, "transmissionType"),
                        extractJsonString(json, "transmissionType"),
                        "manual"
                ).toLowerCase(Locale.ROOT);
                boolean localCvtLike = localTransmissionType.contains("cvt");
                String ueObj = extractNamedObject(obj, "unitEngine");
                String ueScope = (ueObj != null && !ueObj.isBlank()) ? ueObj : obj;
                String steamObj = extractNamedObject(ueScope, "steam");
                String unitMaterialsObj = extractNamedObject(ueScope, "materials");
                double[] localRatiosRaw = parseJsonNumberArray(txScope, "gearRatios");
                int localGearCount = Math.max(1, extractJsonIntOrStringNumber(txScope, "gearCount", localRatiosRaw != null ? localRatiosRaw.length : defaultRatios.length));
                double[] localRatios = (localRatiosRaw != null && localRatiosRaw.length > 0) ? TransmissionRatios.sanitizeGearRatios(localRatiosRaw) : Arrays.copyOf(defaultRatios, defaultRatios.length);
                if (localRatios.length < localGearCount) {
                    double last = localRatios.length > 0 ? localRatios[localRatios.length - 1] : 1.0;
                    double[] grow = Arrays.copyOf(localRatios, localGearCount);
                    for (int i = localRatios.length; i < grow.length; i++) grow[i] = last;
                    localRatios = grow;
                } else if (localRatios.length > localGearCount) {
                    localRatios = Arrays.copyOf(localRatios, localGearCount);
                }
                if (localCvtLike) {
                    localRatios = TransmissionRatios.cvtUnitRatioRangeFrom(localRatios);
                }
                double localFinalDrive = clamp(extractJsonDouble(txScope, "finalDriveRatio", defaultFinalDrive), 0.1, 12.0);
                double localShiftS = localCvtLike ? 0.0 : clamp(extractJsonDouble(txScope, "shiftTimeSeconds", defaultShiftS), 0.03, 0.60);
                int animCount = 1;
                if (type.contains("rot")) animCount = extractBuilderRotorCount(ueScope, ueScope, defaultRotors);
                else if (type.contains("elec") || type.contains("ev") || type.contains("motor")) animCount = 1;
                else animCount = extractBuilderCylinders(ueScope, ueScope, defaultCyl);
                int unitCyl = extractBuilderCylinders(ueScope, ueScope, defaultCyl);
                int unitRotors = type.contains("rot") ? extractBuilderRotorCount(ueScope, ueScope, defaultRotors) : 0;
                double unitDispL = extractBuilderDisplacementL(ueScope, ueScope, unitCyl, defaultDispL, 0.1, 20.0);
                String unitPowerTorqueObj = extractNamedObject(ueScope, "powerTorque");
                double unitPeakPowerKw = clamp(
                        extractJsonDouble(unitPowerTorqueObj, "peakPowerKw",
                                extractJsonDoubleInNamedObject(ueScope, "powerTorque", "peakPowerKw",
                                        extractJsonDouble(ueScope, "peakPowerKw", Math.max(1.0, defaultPeakTorque * defaultRedline / 9549.0)))),
                        1.0, 20000.0);
                double unitPeakPowerRpm = clamp(
                        extractJsonDouble(unitPowerTorqueObj, "peakPowerRpm",
                                extractJsonDoubleInNamedObject(ueScope, "powerTorque", "peakPowerRpm",
                                        extractJsonDouble(ueScope, "peakPowerRpm", defaultRedline * 0.82))),
                        500.0, 120000.0);
                double unitPeakTorque = clamp(firstFiniteDouble(
                        extractJsonDouble(ueScope, "peakTorqueNm", Double.NaN),
                        extractJsonDouble(unitPowerTorqueObj, "peakTorqueNm", Double.NaN),
                        inferTorqueNmFromPowerKw(unitPeakPowerKw, unitPeakPowerRpm, Double.NaN),
                        defaultPeakTorque
                ), 20.0, 50000.0);
                double unitPeakTorqueStart = clamp(
                        extractJsonDoubleInNamedObject(ueScope, "powerTorque", "peakTorqueRpmStart",
                                extractJsonDouble(ueScope, "peakTorqueRpmStart", defaultIdle + 1200.0)),
                        0.0, 120000.0);
                double unitPeakTorqueEnd = clamp(
                        extractJsonDoubleInNamedObject(ueScope, "powerTorque", "peakTorqueRpmEnd",
                                extractJsonDouble(ueScope, "peakTorqueRpmEnd", defaultIdle + 2600.0)),
                        0.0, 120000.0);
                String unitInductionObj = extractNamedObject(ueScope, "induction");
                String unitInductionType = firstNonBlank(
                        extractInductionTypeFromObject(unitInductionObj, null),
                        extractJsonStringInNamedObject(ueScope, "induction", "type", null),
                        extractJsonString(ueScope, "induction_type"),
                        defaultInductionType,
                        "na"
                ).toLowerCase(Locale.ROOT);
                if (unitInductionObj == null || unitInductionObj.isBlank()) unitInductionObj = defaultInductionObj;
                String unitSuperObj = extractNamedObject(unitInductionObj, "supercharger");
                String unitTurboArrayBody = extractNamedArrayBody(unitInductionObj, "turbos");
                String turboObj = null;
                if (unitTurboArrayBody != null && !unitTurboArrayBody.isBlank()) {
                    List<String> turboObjs = splitTopLevelObjects(unitTurboArrayBody);
                    if (turboObjs != null && !turboObjs.isEmpty()) turboObj = turboObjs.get(0);
                }
                String fiMaterialDescriptor = "high-nickel cast iron";
                double fiHousingThicknessMm = 4.0;
                double fiShaftDiameterMm = 9.0;
                double fiWheelOrRotorDiameterMm = 58.0;
                double fiDriveRatio = 1.0;
                double fiMaxRotorRpm = 22_000.0;
                if (unitInductionType.contains("turbo")) {
                    String tMaterial = firstNonBlank(
                            extractJsonString(turboObj, "material"),
                            extractJsonString(unitInductionObj, "material"),
                            "high-nickel cast iron"
                    );
                    String tBlend = firstNonBlank(
                            extractJsonString(turboObj, "materialBlend"),
                            extractJsonString(unitInductionObj, "materialBlend"),
                            ""
                    );
                    fiMaterialDescriptor = tBlend.isBlank() ? tMaterial : (tMaterial + ", " + tBlend);
                    fiHousingThicknessMm = Math.max(1.0,
                            extractJsonDouble(turboObj, "housingThicknessMm",
                                    extractJsonDouble(unitInductionObj, "housingThicknessMm", 4.0))
                    );
                    fiShaftDiameterMm = Math.max(2.0,
                            extractJsonDouble(turboObj, "shaftDiameterMm",
                                    extractJsonDouble(unitInductionObj, "shaftDiameterMm", 9.0))
                    );
                    fiWheelOrRotorDiameterMm = Math.max(20.0,
                            extractJsonDouble(turboObj, "wheelDiameterMm",
                                    extractJsonDouble(unitInductionObj, "wheelDiameterMm", 58.0))
                    );
                } else if (unitInductionType.contains("super")) {
                    String sMaterial = firstNonBlank(extractJsonString(unitSuperObj, "material"), "forged aluminum");
                    String sBlend = firstNonBlank(extractJsonString(unitSuperObj, "materialBlend"), "");
                    fiMaterialDescriptor = sBlend.isBlank() ? sMaterial : (sMaterial + ", " + sBlend);
                    fiHousingThicknessMm = Math.max(1.0, extractJsonDouble(unitSuperObj, "casingThicknessMm", 5.0));
                    fiShaftDiameterMm = Math.max(2.0, extractJsonDouble(unitSuperObj, "shaftDiameterMm", 12.0));
                    fiWheelOrRotorDiameterMm = Math.max(20.0, extractJsonDouble(unitSuperObj, "rotorDiameterMm", 78.0));
                    fiDriveRatio = clamp(extractJsonDouble(unitSuperObj, "driveRatio", 1.8), 0.5, 4.5);
                    fiMaxRotorRpm = clamp(extractJsonDouble(unitSuperObj, "maxRotorRpm", 22_000.0), 5_000.0, 120_000.0);
                }
                String steamFuelType = firstNonBlank(extractJsonString(steamObj, "fuelType"), defaultSteamFuelType).toLowerCase(Locale.ROOT);
                double steamBoilerPressureBar = clamp(extractJsonDouble(steamObj, "boilerPressureBar", defaultSteamBoilerPressureBar), 0.5, 220.0);
                double steamBoilerVolumeL = clamp(extractJsonDouble(steamObj, "boilerVolumeL", defaultSteamBoilerVolumeL), 1.0, 900.0);
                double steamSuperheatC = clamp(extractJsonDouble(steamObj, "superheatC", defaultSteamSuperheatC), 0.0, 700.0);
                double steamCutoff01 = clamp(extractJsonDouble(steamObj, "cutoff01", defaultSteamCutoff01), 0.05, 0.95);
                double steamExpanderEfficiency01 = clamp(extractJsonDouble(steamObj, "expanderEfficiency01", defaultSteamExpanderEfficiency01), 0.10, 0.95);
                double steamMechanicalEfficiency01 = clamp(extractJsonDouble(steamObj, "mechanicalEfficiency01", defaultSteamMechanicalEfficiency01), 0.10, 0.98);
                double steamCondenserEfficiency01 = clamp(extractJsonDouble(steamObj, "condenserEfficiency01", defaultSteamCondenserEfficiency01), 0.0, 0.98);
                double steamBurnRate01 = clamp(extractJsonDouble(steamObj, "burnRate01", defaultSteamBurnRate01), 0.10, 2.5);
                double steamWaterMassKg = clamp(extractJsonDouble(steamObj, "waterMassKg", defaultSteamWaterMassKg), 5.0, 1200.0);
                double steamMaxSteamTempC = clamp(extractJsonDouble(steamObj, "maxSteamTempC", defaultSteamMaxSteamTempC), 100.0, 900.0);
                Material unitBuilderMaterial = EngineMaterials.deriveBuilderEngineMaterial(
                        extractJsonString(unitMaterialsObj, "primary"),
                        extractJsonString(unitMaterialsObj, "block"),
                        extractJsonString(unitMaterialsObj, "head"),
                        extractJsonString(unitMaterialsObj, "pistons"),
                        extractJsonString(unitMaterialsObj, "connectingRods"),
                        extractJsonString(unitMaterialsObj, "crankshaft"),
                        extractJsonStringInNamedObject(ueScope, "exhaust", "material",
                                extractJsonStringInNamedObject(engineObj, "exhaust", "material", null)),
                        defaultBuilderMaterial
                );
                double unitMaterialStrength = EngineMaterials.engineMaterialStrengthFactor(unitBuilderMaterial);
                if (!Double.isFinite(unitMaterialStrength)) unitMaterialStrength = defaultMaterialStrength;
                double unitComp = clamp(extractJsonDouble(ueScope, "compressionRatio", defaultComp), 5.0, 20.0);
                boolean isElectricUnit = type.contains("elec") || type.contains("ev") || type.contains("motor");
                boolean isSteamUnit = type.contains("steam");
                double unitIdle;
                double unitRedline;
                double unitLimiter;
                double unitTorqueStart;
                double evBatteryKWh = defaultEvBatteryKWh;
                double evNominalVdc = defaultEvVdc;
                double evMotorEfficiency01 = defaultEvEff;
                double evPeakPowerKw = defaultEvPeakPowerKw;
                double evPeakTorqueNm = defaultEvPeakTorqueNm;
                double evBaseRpm = defaultEvBaseRpm;
                double evMaxRpm = defaultEvMaxRpm;
                double evRegenTorqueNm = defaultEvRegenNm;
                // Purpose-built racecar assumption: fixed driveline efficiency (not user-configurable).
                double evTransmissionEfficiency01 = 0.94;
                double evMaxBatteryCurrentA = Math.max(60.0, extractJsonDouble(ueScope, "derivedBatteryCurrentA",
                        (evBatteryKWh * 1000.0 * 8.0) / Math.max(100.0, evNominalVdc)));
                double evKtNmPerA = Math.max(0.05, evPeakTorqueNm / Math.max(1.0, evMaxBatteryCurrentA));
                double evInternalResistanceOhm = clamp(
                        0.010 + 0.045 * (100.0 / Math.max(100.0, evNominalVdc)) + 0.020 * (90.0 / Math.max(5.0, evBatteryKWh)),
                        0.005, 0.25);
                if (isElectricUnit) {
                    // EV units should key shift/telemetry scaling to motor RPM envelope, not combustion redline fields.
                    evBatteryKWh = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "batteryCapacityKWh", defaultEvBatteryKWh), 1.0, 400.0);
                    evNominalVdc = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "dcBusVoltageV", defaultEvVdc), 100.0, 2000.0);
                    evMotorEfficiency01 = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "motorEfficiency01", defaultEvEff), 0.5, 1.0);
                    evPeakPowerKw = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "derivedPeakMotorPowerKw", defaultEvPeakPowerKw), 5.0, 4000.0);
                    evPeakTorqueNm = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "derivedPeakMotorTorqueNm", defaultEvPeakTorqueNm), 40.0, 12000.0);
                    evBaseRpm = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "baseRpm", defaultEvBaseRpm), 0.0, 30_000.0);
                    evMaxRpm = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "maxRpm", defaultEvMaxRpm), evBaseRpm + 500.0, realisticEvMaxRpmCap(evPeakTorqueNm, evPeakPowerKw));
                    evRegenTorqueNm = clamp(extractJsonDoubleInNamedObject(ueScope, "ev", "regenTorqueNm", defaultEvRegenNm), 0.0, 12000.0);
                    evMaxBatteryCurrentA = Math.max(60.0, extractJsonDoubleInNamedObject(ueScope, "ev", "derivedBatteryCurrentA",
                            (evBatteryKWh * 1000.0 * 8.0) / Math.max(100.0, evNominalVdc)));
                    evKtNmPerA = Math.max(0.05, evPeakTorqueNm / Math.max(1.0, evMaxBatteryCurrentA));
                    evInternalResistanceOhm = clamp(
                            0.010 + 0.045 * (100.0 / Math.max(100.0, evNominalVdc)) + 0.020 * (90.0 / Math.max(5.0, evBatteryKWh)),
                            0.005, 0.25);
                    // For clutch/gear control, EV idle should be a low control floor, not base torque rpm.
                    unitIdle = clamp(extractJsonDouble(ueScope, "idleRpm", 500.0), 0.0, 5000.0);
                    unitRedline = clamp(evMaxRpm, Math.max(1200.0, unitIdle + 500.0), realisticEvMaxRpmCap(evPeakTorqueNm, evPeakPowerKw));
                    unitLimiter = clamp(extractJsonDouble(ueScope, "limiterRpm", unitRedline), unitRedline, unitRedline + 1400.0);
                    unitTorqueStart = clamp(extractJsonDouble(ueScope, "peakTorqueRpmStart", 0.0), 0.0, unitLimiter);
                } else if (isSteamUnit) {
                    unitIdle = clamp(extractJsonDouble(ueScope, "idleRpm", Math.min(850.0, defaultIdle)), 250.0, 4000.0);
                    double steamRpmCap = realisticSteamRpmCap(unitDispL, unitCyl, steamBoilerPressureBar);
                    unitRedline = clamp(extractJsonDouble(ueScope, "redlineRpm", Math.min(defaultRedline, steamRpmCap)), 700.0, steamRpmCap);
                    unitLimiter = clamp(extractJsonDouble(ueScope, "limiterRpm", Math.max(unitRedline, unitRedline + 300.0)), unitRedline, unitRedline + 1000.0);
                    double torqueStartFallback = unitIdle + 0.12 * (unitRedline - unitIdle);
                    unitTorqueStart = clamp(extractJsonDouble(ueScope, "peakTorqueRpmStart", torqueStartFallback), unitIdle, unitLimiter);
                } else {
                    unitIdle = clamp(extractJsonDouble(ueScope, "idleRpm", defaultIdle), 300.0, 5000.0);
                    double rpmCap = type.contains("rot") ? realisticRotaryRedlineCap(unitDispL, unitRotors) : realisticIceRedlineCap(unitDispL, unitCyl);
                    unitRedline = clamp(extractJsonDouble(ueScope, "redlineRpm", defaultRedline), 1200.0, rpmCap);
                    unitLimiter = clamp(extractJsonDouble(ueScope, "limiterRpm", Math.max(unitRedline, defaultLimiter)), unitRedline, unitRedline + 1600.0);
                    double torqueStartFallback = unitIdle + 0.22 * (unitRedline - unitIdle);
                    unitTorqueStart = clamp(extractJsonDouble(ueScope, "peakTorqueRpmStart", torqueStartFallback), unitIdle, unitLimiter);
                }
                if (unitLimiter < unitRedline) unitLimiter = unitRedline;
                out.add(new PowerUnitInput(
                        type,
                        count,
                        drivenWheels,
                        driveTarget,
                        localRatios,
                        localFinalDrive,
                        localShiftS,
                        localCvtLike,
                        animCount,
                        unitCyl,
                        unitRotors,
                        unitDispL,
                        unitPeakTorque,
                        unitPeakPowerKw,
                        unitPeakPowerRpm,
                        unitPeakTorqueStart,
                        unitPeakTorqueEnd,
                        unitInductionType,
                        unitComp,
                        unitIdle,
                        unitTorqueStart,
                        unitRedline,
                        unitLimiter,
                        evBatteryKWh,
                        evNominalVdc,
                        evMotorEfficiency01,
                        evMaxBatteryCurrentA,
                        evKtNmPerA,
                        evPeakTorqueNm,
                        evPeakPowerKw,
                        evBaseRpm,
                        evMaxRpm,
                        evRegenTorqueNm,
                        evInternalResistanceOhm,
                        evTransmissionEfficiency01,
                        steamFuelType,
                        steamBoilerPressureBar,
                        steamBoilerVolumeL,
                        steamSuperheatC,
                        steamCutoff01,
                        steamExpanderEfficiency01,
                        steamMechanicalEfficiency01,
                        steamCondenserEfficiency01,
                        steamBurnRate01,
                        steamWaterMassKg,
                        steamMaxSteamTempC,
                        unitMaterialStrength,
                        fiMaterialDescriptor,
                        fiHousingThicknessMm,
                        fiShaftDiameterMm,
                        fiWheelOrRotorDiameterMm,
                        fiDriveRatio,
                        fiMaxRotorRpm
                ));
            }
            return out;
        }

        private static TurboSpecSet parseTurboSpecSet(String json,
                                                      double fallbackBoostBar,
                                                      double displacementL,
                                                      double redlineRpm,
                                                      String exhaustSystem,
                                                      double exhaustDepth01,
                                                      double exhaustRing01,
                                                      double exhaustSpace01) {
            if (json == null || json.isBlank()) return new TurboSpecSet(null, null, null);
            Pattern pArr = Pattern.compile("\"turbos\"\\s*:\\s*\\[(.*?)\\]", Pattern.DOTALL);
            Matcher mArr = pArr.matcher(json);
            if (!mArr.find()) return new TurboSpecSet(null, null, null);
            String body = mArr.group(1);
            if (body == null || body.isBlank()) return new TurboSpecSet(null, null, null);
            Pattern pObj = Pattern.compile("\\{([^\\{\\}]*)\\}", Pattern.DOTALL);
            Matcher mObj = pObj.matcher(body);
            ArrayList<Double> boosts = new ArrayList<>();
            ArrayList<Double> spools = new ArrayList<>();
            ArrayList<Double> weights = new ArrayList<>();
            int turboCount = Math.max(1, extractJsonIntOrStringNumber(json, "turboCount", 1));
            while (mObj.find()) {
                String obj = mObj.group(1);
                if (obj == null || obj.isBlank()) continue;
                double diaMm = Math.max(30.0, extractJsonDouble(obj, "wheelDiameterMm", 58.0));
                double boost = clamp(extractBoostTargetOrMaxBar(obj, fallbackBoostBar), 0.0, 6.0);
                double compAR = clamp(extractJsonDouble(obj, "compressorAOverR", 0.70), 0.25, 1.60);
                double turbAR = clamp(extractJsonDouble(obj, "turbineAOverR", 0.82), 0.25, 1.80);
                double spool = derivedTurboSpoolTimeSeconds(
                        displacementL, redlineRpm, diaMm, compAR, turbAR, boost, turboCount,
                        exhaustSystem, exhaustDepth01, exhaustRing01, exhaustSpace01
                );
                boosts.add(boost);
                spools.add(spool);
                weights.add(diaMm * diaMm);
            }
            if (boosts.isEmpty()) return new TurboSpecSet(null, null, null);
            double[] b = new double[boosts.size()];
            double[] s = new double[spools.size()];
            double[] w = new double[weights.size()];
            for (int i = 0; i < boosts.size(); i++) {
                b[i] = boosts.get(i);
                s[i] = spools.get(i);
                w[i] = weights.get(i);
            }
            return new TurboSpecSet(b, s, w);
        }

        private static int extractBuilderCylinders(String scope, String engineObj, int fallback) {
            String cfg = extractNamedObject(engineObj != null ? engineObj : scope, "configuration");
            double v = firstFiniteDouble(
                    extractJsonDouble(cfg, "cylinders", Double.NaN),
                    extractJsonDouble(engineObj, "cylinders", Double.NaN),
                    extractJsonDouble(scope, "cylinders", Double.NaN),
                    fallback
            );
            return (int) Math.round(clamp(v, 1.0, 24.0));
        }

        private static int extractBuilderRotorCount(String scope, String engineObj, int fallback) {
            String cfg = extractNamedObject(engineObj != null ? engineObj : scope, "configuration");
            double v = firstFiniteDouble(
                    extractJsonDouble(cfg, "rotorCount", Double.NaN),
                    extractJsonDouble(engineObj, "rotorCount", Double.NaN),
                    extractJsonDouble(scope, "rotorCount", Double.NaN),
                    fallback
            );
            return (int) Math.round(clamp(v, 1.0, 16.0));
        }

        private static double extractBuilderDisplacementL(String scope,
                                                          String engineObj,
                                                          int cylinders,
                                                          double fallback,
                                                          double min,
                                                          double max) {
            String cfg = extractNamedObject(engineObj != null ? engineObj : scope, "configuration");
            double direct = firstFiniteDouble(
                    extractJsonDouble(engineObj, "displacementL", Double.NaN),
                    extractJsonDouble(scope, "displacementL", Double.NaN)
            );
            if (Double.isFinite(direct) && direct > 0.0) return clamp(direct, min, max);
            double perCylinderCc = firstFiniteDouble(
                    extractJsonDouble(cfg, "perCylinderDisplacementCc", Double.NaN),
                    extractJsonDouble(engineObj, "perCylinderDisplacementCc", Double.NaN),
                    extractJsonDouble(scope, "perCylinderDisplacementCc", Double.NaN)
            );
            if (Double.isFinite(perCylinderCc) && perCylinderCc > 0.0) {
                return clamp(perCylinderCc * Math.max(1, cylinders) / 1000.0, min, max);
            }
            return clamp(fallback, min, max);
        }

        private static Fuel fuelForBuilderType(String rawFuelType, Fuel fallback) {
            String f = rawFuelType == null ? "" : rawFuelType.trim().toLowerCase(Locale.ROOT);
            if (f.contains("gunpowder")) return new Fuel("Gunpowder", 3.0e6, 2.30, 0.90, 2620.0);
            if (f.contains("diesel")) return new Fuel("Diesel", 42.5e6, 0.42, 14.5, 2200.0);
            if (f.contains("ethanol")) return new Fuel("Ethanol Blend", 30.0e6, 0.70, 9.8, 2180.0);
            if (f.contains("race")) return new Fuel("Race Fuel", 43.5e6, 0.62, 14.1, 2330.0);
            if (f.contains("gasoline") || f.contains("petrol")) return new Fuel("Gasoline", 44.0e6, 0.58, 14.7, 2290.0);
            return fallback != null ? fallback : new Fuel("Gasoline", 44.0e6, 0.58, 14.7, 2290.0);
        }

        private static String extractInductionType(String json) {
            if (json == null || json.isBlank()) return null;
            String inductionObj = extractNamedObject(json, "induction");
            String topLevelType = extractInductionTypeFromObject(inductionObj, null);
            if (topLevelType != null && !topLevelType.isBlank()) return topLevelType;
            // fallback for flatter legacy payloads
            Pattern flat = Pattern.compile("\"inductionType\"\\s*:\\s*\"([^\"]+)\"");
            Matcher mFlat = flat.matcher(json);
            return mFlat.find() ? mFlat.group(1) : null;
        }

        private static double clamp(double v, double lo, double hi) {
            return Math.max(lo, Math.min(hi, v));
        }

        private static double wrapAngle(double rad) {
            while (rad > Math.PI) rad -= 2.0 * Math.PI;
            while (rad < -Math.PI) rad += 2.0 * Math.PI;
            return rad;
        }

        private static String pistonPositionJson(EngineModel model) {
            int count = model != null ? model.getCylinderCount() : 0;
            StringBuilder out = new StringBuilder(Math.max(16, count * 10));
            for (int i = 0; i < count; i++) {
                if (i > 0) out.append(',');
                RaceStateJson.appendDecimal(out, model.getCylinderPistonPosition01(i), 1_000_000);
            }
            return out.toString();
        }

        private static String pistonFireJson(EngineModel model) {
            int count = model != null ? model.getCylinderCount() : 0;
            StringBuilder out = new StringBuilder(Math.max(16, count * 6));
            for (int i = 0; i < count; i++) {
                if (i > 0) out.append(',');
                out.append(model != null && model.isCylinderFiring(i) ? "true" : "false");
            }
            return out.toString();
        }

        private static double finiteOr(double v, double fallback) {
            return Double.isFinite(v) ? v : fallback;
        }

        private static double finiteHz(double hz, double fallback, double lo, double hi) {
            double h = finiteOr(hz, fallback);
            if (!Double.isFinite(h)) h = fallback;
            double loSafe = finiteOr(lo, 0.0);
            double hiSafe = finiteOr(hi, Math.max(loSafe, loSafe + 1.0));
            if (hiSafe < loSafe) {
                double tmp = loSafe;
                loSafe = hiSafe;
                hiSafe = tmp;
            }
            return clamp(h, loSafe, hiSafe);
        }

    private record CarPreset(String displayName,
                             EngineKind engineKind,
                             double startX,
                             double startY,
                             double startHeadingRad) {}

    private record WankelStepResult(
            double rpm,
            double shaftTorqueNm,
            double netTorqueNm,
            boolean fuelCut
    ) {}

    private record SteamStepResult(
            double rpm,
            double shaftTorqueNm,
            double netTorqueNm,
            boolean fuelCut
    ) {}

    private record PowerUnitInput(
            String type,
            int count,
            int drivenWheels,
            String driveTarget,
            double[] gearRatios,
            double finalDriveRatio,
            double shiftTimeSeconds,
            boolean cvtLike,
            int animElementCount,
            int cylinders,
            int rotorCount,
            double displacementL,
            double peakTorqueNm,
            double peakPowerKw,
            double peakPowerRpm,
            double peakTorqueRpmStart,
            double peakTorqueRpmEnd,
            String inductionType,
            double compressionRatio,
            double idleRpm,
            double torqueStartRpm,
            double redlineRpm,
            double limiterRpm,
            double evBatteryKWh,
            double evNominalVdc,
            double evMotorEfficiency01,
            double evMaxBatteryCurrentA,
            double evKtNmPerA,
            double evPeakTorqueNm,
            double evPeakPowerKw,
            double evBaseRpm,
            double evMaxRpm,
            double evRegenTorqueNm,
            double evInternalResistanceOhm,
            double evTransmissionEfficiency01,
            String steamFuelType,
            double steamBoilerPressureBar,
            double steamBoilerVolumeL,
            double steamSuperheatC,
            double steamCutoff01,
            double steamExpanderEfficiency01,
            double steamMechanicalEfficiency01,
            double steamCondenserEfficiency01,
            double steamBurnRate01,
            double steamWaterMassKg,
            double steamMaxSteamTempC,
            double materialStrengthFactor,
            String forcedInductionMaterialDescriptor,
            double forcedInductionHousingThicknessMm,
            double forcedInductionShaftDiameterMm,
            double forcedInductionWheelOrRotorDiameterMm,
            double forcedInductionDriveRatio,
            double forcedInductionMaxRotorRpm
    ) {}

    private record TurboDynamicResult(
            double torqueScale,
            double spool01,
            double boostBar
    ) {}

    private static final class TurboSpecSet {
        final double[] maxBoostBar;
        final double[] spoolTimeS;
        final double[] weight;

        TurboSpecSet(double[] maxBoostBar, double[] spoolTimeS, double[] weight) {
            this.maxBoostBar = maxBoostBar;
            this.spoolTimeS = spoolTimeS;
            this.weight = weight;
        }
    }

    private static final class ExhaustAcousticTuning {
        final double pipeLenBiasM;
        final double neckDiameterM;
        final double neckLengthM;
        final double cavityVolumeM3;
        final double damping01;
        final double w1;
        final double w3;
        final double w5;
        final double wh;

        ExhaustAcousticTuning(double pipeLenBiasM,
                              double neckDiameterM,
                              double neckLengthM,
                              double cavityVolumeM3,
                              double damping01,
                              double w1,
                              double w3,
                              double w5,
                              double wh) {
            this.pipeLenBiasM = pipeLenBiasM;
            this.neckDiameterM = neckDiameterM;
            this.neckLengthM = neckLengthM;
            this.cavityVolumeM3 = cavityVolumeM3;
            this.damping01 = Math.max(0.0, Math.min(1.0, damping01));
            double s = Math.max(1e-9, w1 + w3 + w5 + wh);
            this.w1 = w1 / s;
            this.w3 = w3 / s;
            this.w5 = w5 / s;
            this.wh = wh / s;
        }
    }

    private record CustomRuntimeConfig(
            boolean valid,
            String modelName,
            EngineSpec engineSpec,
            EngineParameters engineParams,
            VehicleConfig vehicleConfig,
            DrivetrainConfig drivetrainConfig,
            boolean electricMode,
            boolean hybridAssist,
            double evPeakPowerKw,
            double evPeakTorqueNm,
            double evBaseRpm,
            double evMaxRpm,
            double evRegenTorqueNm,
            double evNominalVdc,
            double evMotorEfficiency01,
            double evMaxBatteryCurrentA,
            double evKtNmPerA,
            double evBatteryKWh,
            double evInternalResistanceOhm,
            double evTransmissionRatio,
            double evTransmissionEfficiency01,
            String vvtMode,
            String exhaustSystem,
            double cylinderImbalance01,
            double ecuTorqueRateLimitNmPerS,
            int cylinders,
            boolean rotaryMode,
            int rotorCount,
            double rotaryPeakTorqueNm,
            DrivetrainModel.DurabilityProfile durabilityProfile,
            PowerUnitInput[] powerUnits,
            double[] turboMaxBoostBar,
            double[] turboSpoolTimeS,
            double[] turboWeight
    ) {}
}
