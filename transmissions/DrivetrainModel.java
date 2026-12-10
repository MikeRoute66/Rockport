public final class DrivetrainModel {
    private static final double ENGINE_TORQUE_AVG_WINDOW_S = 0.10;
    private static final double MAX_ABS_YAW_RATE_RAD_PER_SEC = 8.0;
    private static final double CHIRON_HANDLING_CD = 0.40;
    private static final double CHIRON_HANDLING_DOWNFORCE_CDA = 0.53;
    private static final double CHIRON_HANDLING_DRAG_COUPLING = 0.30;
    private static final double CHIRON_TOP_SPEED_CD = 0.35;
    private static final double CHIRON_TOP_SPEED_DOWNFORCE_CDA = 0.08;
    private static final double CHIRON_TOP_SPEED_DRAG_COUPLING = 0.05;

    private final DrivetrainConfig drivetrain;
    private final VehicleConfig vehicle;

    private int gear = 1; // -1 = reverse, 0 = neutral, 1..N = forward
    private static final int NO_PENDING_GEAR = Integer.MIN_VALUE;
    private static final double DIRECTION_CHANGE_SPEED_MPS = 0.35;
    private int pendingGear = NO_PENDING_GEAR;
    private boolean pendingGearApplied;
    private double shiftDurationS;
    private double shiftTimer;
    private double vehicleSpeedMps;
    private double clutchPedal01 = 1.0; // 1 = engaged (pedal up), 0 = disengaged (pedal down)
    private double brakePedal01;
    private double handbrake01;
    private double clutchEngagement01 = 1.0;
    private double torqueConverterLockup01;
    private double torqueConverterBufferedNm;
    private double lastClutchTorqueNm;
    private double lastWheelTorqueNm;
    private double lastRoadLoadN;
    private double lastDriveForceN;
    private double lastSlipOmegaRadPerSec;
    private double lastEngineOmegaRadPerSec;
    private double wheelOmegaRadPerSec;
    private double wheelOmegaFlRadPerSec;
    private double wheelOmegaFrRadPerSec;
    private double wheelOmegaRlRadPerSec;
    private double wheelOmegaRrRadPerSec;
    private double lastAccelMps2;
    private double lastFrontLoadN;
    private double lastRearLoadN;
    private double lastSlipRatio;
    private double lastTractionUtilization01;
    private double lastLateralForceN;
    private double lastYawRateRadPerSec;
    private double lateralVelocityMps;
    private double yawRateRadPerSec;
    private double steeringInput01;
    private double steeringApplied01;
    private double tireTempK = 300.0;
    private double tireWear01;
    private double tirePressureKPa = 220.0;
    private double slipRatioState;
    private double slipRatioStateFl;
    private double slipRatioStateFr;
    private double slipRatioStateRl;
    private double slipRatioStateRr;
    private double alphaStateFlRad;
    private double alphaStateFrRad;
    private double alphaStateRlRad;
    private double alphaStateRrRad;
    private double surfaceMuScaleOverride = Double.NaN;
    private double clutchTempK = 330.0;
    private double lastTcReduction01;
    private double lastAbsReduction01;
    private double lastEscReduction01;
    private double tcControlState01;
    private double absControlState01;
    private double absWheelFlState01;
    private double absWheelFrState01;
    private double absWheelRlState01;
    private double absWheelRrState01;
    private double lastAbsFlReduction01;
    private double lastAbsFrReduction01;
    private double lastAbsRlReduction01;
    private double lastAbsRrReduction01;
    private double lastSteeringApplied01;
    private double lastSteeringRoadWheelRad;
    private double lastFzFlN;
    private double lastFzFrN;
    private double lastFzRlN;
    private double lastFzRrN;
    private double lastFxFlN;
    private double lastFxFrN;
    private double lastFxRlN;
    private double lastFxRrN;
    private double lastDriveFxFlN;
    private double lastDriveFxFrN;
    private double lastDriveFxRlN;
    private double lastDriveFxRrN;
    private double lastFyFlN;
    private double lastFyFrN;
    private double lastFyRlN;
    private double lastFyRrN;
    private double lastAlphaFlRad;
    private double lastAlphaFrRad;
    private double lastAlphaRlRad;
    private double lastAlphaRrRad;
    private boolean tractionControlEnabled;
    private boolean absEnabled;
    private boolean chironAssistProfile;
    private boolean chironTopSpeedMode;
    private boolean electricDriveMode;
    private boolean rotationalMotionEnabled = true;
    private double[] runtimeDriveTorqueDistribution;
    private double tcSlipThreshold = 0.12;
    private double absSlipThreshold = 0.15;
    private final SuspensionModel suspension = new SuspensionModel();
    private boolean suspensionEnabled = true;
    private double engineShaftTorqueAvailableNm;
    private double engineTorqueAvgNm;
    private final java.util.ArrayDeque<TorqueSample> engineTorqueSamples = new java.util.ArrayDeque<>();
    private double engineTorqueWindowTimeS;
    private double engineTorqueWindowIntegralNmS;
    private final CvtRatioController cvt = new CvtRatioController();
    private double driverThrottle01;
    private boolean engineFuelCutActive;
    private double engineIdleRpmTarget = 850.0;
    private double engineRedlineRpmTarget = 6700.0;
    private double brakeTempFrontK = 320.0;
    private double brakeTempRearK = 320.0;
    private double drivelineTwistRad;
    private double tcSlipObserver01;
    private double tcSlipRateObserver;
    private double chironWheelTorqueFilteredNm;
    private boolean tireFlBroken;
    private boolean tireFrBroken;
    private boolean tireRlBroken;
    private boolean tireRrBroken;
    private boolean suspensionFrontBroken;
    private boolean suspensionRearBroken;
    private boolean chassisBroken;
    private double tireFlStress01;
    private double tireFrStress01;
    private double tireRlStress01;
    private double tireRrStress01;
    private double tireFlOverload01;
    private double tireFrOverload01;
    private double tireRlOverload01;
    private double tireRrOverload01;
    private double suspensionFrontStress01;
    private double suspensionRearStress01;
    private double chassisStress01;
    private double suspensionFrontOverload01;
    private double suspensionRearOverload01;
    private double tireFrontLimitN;
    private double tireRearLimitN;
    private double suspensionFrontLimitN;
    private double suspensionRearLimitN;
    private double chassisTorsionLimitNm;
    private double tireFrontSpeedLimitMps;
    private double tireRearSpeedLimitMps;
    private double tireFrontGripMuScale = 1.0;
    private double tireRearGripMuScale = 1.0;
    private double tireFrontSectionWidthMm = 245.0;
    private double tireRearSectionWidthMm = 275.0;
    private double tireFrontPressureBar = 2.4;
    private double tireRearPressureBar = 2.5;
    private double tireFlSurfaceMuScale = 1.0;
    private double tireFrSurfaceMuScale = 1.0;
    private double tireRlSurfaceMuScale = 1.0;
    private double tireRrSurfaceMuScale = 1.0;
    private double clutchBurstLimitNm;
    private double gearboxBurstLimitNm;
    private double gearboxInputRpmLimit = 13_500.0;
    private double differentialBurstLimitNm;
    private double driveshaftBurstLimitNm;
    private double driveshaftRpmLimit = 12_800.0;
    private double axleFrontBurstLimitNm;
    private double axleRearBurstLimitNm;
    private double bearingFrontMaxWheelRpm;
    private double bearingRearMaxWheelRpm;
    private double brakeDiscFrontFailTempK;
    private double brakeDiscRearFailTempK;
    private double brakeFrontForceLimitN;
    private double brakeRearForceLimitN;
    private double tireFrontThermalLimitK;
    private double tireRearThermalLimitK;
    private double suspensionFrontThermalLimitK;
    private double suspensionRearThermalLimitK;
    private double chassisThermalLimitK;
    private double clutchThermalLimitK;
    private double gearboxThermalLimitK;
    private double differentialThermalLimitK;
    private double driveshaftThermalLimitK;
    private double axleFrontThermalLimitK;
    private double axleRearThermalLimitK;
    private double bearingFrontThermalLimitK;
    private double bearingRearThermalLimitK;
    private boolean clutchBroken;
    private boolean gearboxBroken;
    private boolean differentialBroken;
    private boolean driveshaftBroken;
    private boolean axleFrontBroken;
    private boolean axleRearBroken;
    private boolean wheelBearingFrontBroken;
    private boolean wheelBearingRearBroken;
    private boolean brakeFrontBroken;
    private boolean brakeRearBroken;
    private double clutchStress01;
    private double gearboxStress01;
    private double differentialStress01;
    private double driveshaftStress01;
    private double axleFrontStress01;
    private double axleRearStress01;
    private double bearingFrontStress01;
    private double bearingRearStress01;
    private double brakeFrontStress01;
    private double brakeRearStress01;
    private double clutchOverload01;
    private double gearboxOverload01;
    private double differentialOverload01;
    private double driveshaftOverload01;
    private double axleFrontOverload01;
    private double axleRearOverload01;
    private double bearingFrontOverload01;
    private double bearingRearOverload01;
    private double brakeFrontOverload01;
    private double brakeRearOverload01;
    private double tuningFrontTrackWidthM = Double.NaN;
    private double tuningRearTrackWidthM = Double.NaN;
    private double tuningSteeringRatio = 14.2;
    private double tuningMaxRoadWheelPerSideDeg = 34.0;
    private double tuningAckermann01 = Double.NaN;
    private double tuningSteeringInputRateDegPerS = 600.0;
    private double tuningSteeringReturnGain = 1.0;
    private double tuningCasterDeg = 6.0;
    private double tuningKpiDeg = 10.0;
    private double tuningAntiDive01 = 0.10;
    private double tuningAntiSquat01 = 0.10;
    private double tuningFrontSpringRateNPerM = 65_000.0;
    private double tuningRearSpringRateNPerM = 70_000.0;
    private double tuningFrontArbRateNmPerDeg = 900.0;
    private double tuningRearArbRateNmPerDeg = 1_000.0;
    private double tuningFrontDamperBumpNPerMps = 3_200.0;
    private double tuningFrontDamperReboundNPerMps = 4_200.0;
    private double tuningRearDamperBumpNPerMps = 3_300.0;
    private double tuningRearDamperReboundNPerMps = 4_300.0;
    private double tuningFrontDragFraction01 = Double.NaN;
    private double tuningFrontDownforceFraction01 = Double.NaN;
    private double tuningBrakeBiasFront = Double.NaN;
    private double tuningBrakeFadeStartFrontK = Double.NaN;
    private double tuningBrakeFadeFullFrontK = Double.NaN;
    private double tuningBrakeFadeStartRearK = Double.NaN;
    private double tuningBrakeFadeFullRearK = Double.NaN;
    private double tuningAbsCycleHz = 15.0;
    private double tuningParkingBrakeGain = 1.0;
    private String tuningParkingBrakeType = "mechanical";
    private String tuningFrontSuspensionType = "macpherson";
    private String tuningRearSuspensionType = "multi-link";
    private String tuningChassisMaterial = "high-strength steel";
    private String tuningSubframeMaterial = "steel";
    private boolean treadContactMode;
    private double treadRollingResistanceScale = 1.0;
    private double treadLongitudinalMuScale = 1.0;
    private double treadLateralMuScale = 1.0;
    private double treadLongitudinalStiffnessScale = 1.0;
    private double treadLateralStiffnessScale = 1.0;
    private double treadSlipRelaxTauScale = 1.0;
    private double treadYawDampingScale = 1.0;
    private double handbrakeRearForceStateN;

    private record BrakeSolve(double flN, double frN, double rlN, double rrN,
                              double capFlN, double capFrN, double capRlN, double capRrN) {}

    private record WheelContact(double omega, double forceN) {}

    public static final class DurabilityProfile {
        public final String tireType;
        public final double frontSectionWidthMm;
        public final double rearSectionWidthMm;
        public final double frontPressureBar;
        public final double rearPressureBar;
        public final String frontSuspensionType;
        public final String rearSuspensionType;
        public final double frontSpringRateNPerM;
        public final double rearSpringRateNPerM;
        public final String chassisMaterial;
        public final double frameThicknessMm;
        public final java.util.Map<String, String> partMaterials;
        public final java.util.Map<String, Double> partDimensions;

        public DurabilityProfile(String tireType,
                                 double frontSectionWidthMm,
                                 double rearSectionWidthMm,
                                 double frontPressureBar,
                                 double rearPressureBar,
                                 String frontSuspensionType,
                                 String rearSuspensionType,
                                 double frontSpringRateNPerM,
                                 double rearSpringRateNPerM,
                                 String chassisMaterial,
                                 double frameThicknessMm) {
            this(tireType, frontSectionWidthMm, rearSectionWidthMm, frontPressureBar, rearPressureBar,
                    frontSuspensionType, rearSuspensionType, frontSpringRateNPerM, rearSpringRateNPerM,
                    chassisMaterial, frameThicknessMm, null, null);
        }

        public DurabilityProfile(String tireType,
                                 double frontSectionWidthMm,
                                 double rearSectionWidthMm,
                                 double frontPressureBar,
                                 double rearPressureBar,
                                 String frontSuspensionType,
                                 String rearSuspensionType,
                                 double frontSpringRateNPerM,
                                 double rearSpringRateNPerM,
                                 String chassisMaterial,
                                 double frameThicknessMm,
                                 java.util.Map<String, String> partMaterials,
                                 java.util.Map<String, Double> partDimensions) {
            this.tireType = tireType;
            this.frontSectionWidthMm = frontSectionWidthMm;
            this.rearSectionWidthMm = rearSectionWidthMm;
            this.frontPressureBar = frontPressureBar;
            this.rearPressureBar = rearPressureBar;
            this.frontSuspensionType = frontSuspensionType;
            this.rearSuspensionType = rearSuspensionType;
            this.frontSpringRateNPerM = frontSpringRateNPerM;
            this.rearSpringRateNPerM = rearSpringRateNPerM;
            this.chassisMaterial = chassisMaterial;
            this.frameThicknessMm = frameThicknessMm;
            this.partMaterials = partMaterials;
            this.partDimensions = partDimensions;
        }

        public String materialFor(String key, String fallback) {
            if (partMaterials == null || key == null || key.isBlank()) return fallback;
            String v = partMaterials.get(key);
            if (v == null || v.isBlank()) return fallback;
            return v;
        }

        public double dimensionFor(String key, double fallback) {
            if (partDimensions == null || key == null || key.isBlank()) return fallback;
            Double v = partDimensions.get(key);
            if (v == null || !Double.isFinite(v)) return fallback;
            return v;
        }
    }

    public DrivetrainModel(DrivetrainConfig drivetrain, VehicleConfig vehicle) {
        this.drivetrain = drivetrain;
        this.vehicle = vehicle;
        configureDurabilityProfile(null);
    }

    public int getGear() {
        return gear;
    }

    public void setGear(int gear) {
        if (isCvtLike()) {
            this.gear = (gear < 0) ? -1 : ((gear <= 0) ? 0 : 1);
            this.pendingGear = NO_PENDING_GEAR;
            this.pendingGearApplied = false;
            this.shiftDurationS = 0.0;
            this.shiftTimer = 0.0;
            return;
        }
        this.gear = Math.max(-1, Math.min(drivetrain.maxGear(), gear));
        this.pendingGear = NO_PENDING_GEAR;
        this.pendingGearApplied = false;
        this.shiftDurationS = 0.0;
        this.shiftTimer = 0.0;
    }

    public void shiftUp() {
        if (isCvtLike()) return;
        if (gear < 0) {
            requestShift(0);
            return;
        }
        if (gear == 0) {
            requestShift(1);
            return;
        }
        if (gear < drivetrain.maxGear()) requestShift(gear + 1);
    }

    public void shiftDown() {
        if (isCvtLike()) return;
        if (gear > 1) requestShift(gear - 1);
        else if (gear == 1) requestShift(0);
        else if (gear == 0) requestShift(-1);
    }

    public void toggleNeutral() {
        if (isCvtLike()) {
            int targetGear = gear == 0 ? 1 : 0;
            if (canEngageGear(targetGear)) setGear(targetGear);
            return;
        }
        if (gear == 0) requestShift(1);
        else requestShift(0);
    }

    public boolean canEngageGear(int targetGear) {
        return targetGear == 0 || Integer.signum(targetGear) * vehicleSpeedMps >= -DIRECTION_CHANGE_SPEED_MPS;
    }

    private void requestShift(int targetGear) {
        targetGear = Math.max(-1, Math.min(drivetrain.maxGear(), targetGear));
        if (targetGear == gear || targetGear == pendingGear || !canEngageGear(targetGear)) return;
        pendingGear = targetGear;
        pendingGearApplied = false;
        double base = Math.max(0.02, drivetrain.shiftTimeSeconds());
        shiftDurationS = base;
        shiftTimer = shiftDurationS;
    }

    public double getVehicleSpeedMps() {
        return vehicleSpeedMps;
    }

    public void setVehicleSpeedMps(double vehicleSpeedMps) {
        if (!Double.isFinite(vehicleSpeedMps)) vehicleSpeedMps = 0.0;
        this.vehicleSpeedMps = clamp(vehicleSpeedMps, -250.0, 250.0);
        synchronizeWheelOmegasToVehicleSpeed();
    }

    public double getVehicleSpeedKph() {
        return vehicleSpeedMps * 3.6;
    }

    public double getVehicleSpeedMph() {
        return vehicleSpeedMps * 2.2369362921;
    }

    public double getDrivenWheelOmegaRadPerSec() {
        wheelOmegaRadPerSec = transmissionWheelOmegaReference(driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01));
        return wheelOmegaRadPerSec;
    }

    public double getRawDrivenWheelOmegaRadPerSec() {
        double[] w = driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01);
        double driven = drivenWheelOmegaAverage(w);
        return Double.isFinite(driven) ? driven : wheelOmegaRadPerSec;
    }

    public double getClutchEngagement01() {
        return clutchEngagement01;
    }

    public void setClutchPedal01(double clutchPedal01) {
        if (!Double.isFinite(clutchPedal01)) clutchPedal01 = 1.0;
        this.clutchPedal01 = clamp(clutchPedal01, 0.0, 1.0);
    }

    public double getClutchPedal01() {
        return clutchPedal01;
    }

    public void setBrakePedal01(double brakePedal01) {
        if (!Double.isFinite(brakePedal01)) brakePedal01 = 0.0;
        this.brakePedal01 = clamp(brakePedal01, 0.0, 1.0);
    }

    public double getBrakePedal01() {
        return brakePedal01;
    }

    public void setHandbrake01(double handbrake01) {
        if (!Double.isFinite(handbrake01)) handbrake01 = 0.0;
        this.handbrake01 = clamp(handbrake01, 0.0, 1.0);
    }

    public double getHandbrake01() {
        return handbrake01;
    }

    public double getLastSlipOmegaRadPerSec() {
        return lastSlipOmegaRadPerSec;
    }

    public double getLastClutchTorqueNm() {
        return lastClutchTorqueNm;
    }

    public double getLastWheelTorqueNm() {
        return lastWheelTorqueNm;
    }

    public double getTorqueConverterLockup01() {
        return torqueConverterLockup01;
    }

    public double getLastRoadLoadN() {
        return lastRoadLoadN;
    }

    public double getLastDriveForceN() {
        return lastDriveForceN;
    }

    public double getLastSlipRatio() {
        return lastSlipRatio;
    }

    public double getLastFrontLoadN() {
        return lastFrontLoadN;
    }

    public double getLastRearLoadN() {
        return lastRearLoadN;
    }

    public double getLastTractionUtilization01() {
        return lastTractionUtilization01;
    }

    public double getLastAccelMps2() {
        return lastAccelMps2;
    }

    public double getLastLateralForceN() {
        return lastLateralForceN;
    }

    public double getLastYawRateRadPerSec() {
        return lastYawRateRadPerSec;
    }

    public double getEffectiveDragCdA() {
        return dragCdAEffective(vehicleSpeedMps);
    }

    public double getEffectiveDownforceCdA() {
        return downforceCdAEffective(vehicleSpeedMps);
    }

    public double getEffectiveDrivenWheelRadiusM() {
        return speedReferenceRadiusM();
    }

    public double theoreticalVehicleSpeedMpsForEngineRpm(double engineRpm, int gearIndex) {
        if (!Double.isFinite(engineRpm) || engineRpm <= 0.0) return 0.0;
        double ratio = isCvtLike()
                ? getCurrentTotalDriveRatio()
                : drivetrain.totalRatioForGear(Math.max(1, gearIndex));
        if (!Double.isFinite(ratio) || ratio <= 1e-9) return 0.0;
        double wheelOmega = engineRpm * (2.0 * Math.PI) / 60.0 / ratio;
        return wheelOmega * Math.max(1e-6, speedReferenceRadiusM());
    }

    public double getCurrentTotalDriveRatio() {
        if (isCvtLike()) {
            double currentRatio = cvt.currentRatioOr(Double.NaN);
            if (Double.isFinite(currentRatio)) return currentRatio;
            double[] gears = drivetrain.gearRatios();
            if (gears != null && gears.length > 1) {
                double maxG = 0.0;
                for (int i = 1; i < gears.length; i++) {
                    double g = gears[i];
                    if (!Double.isFinite(g) || g <= 0.0) continue;
                    maxG = Math.max(maxG, g);
                }
                if (maxG > 1e-9) return maxG * drivetrain.finalDrive();
            }
        }
        return drivetrain.totalRatioForGear(Math.max(1, gear));
    }

    public double getLateralVelocityMps() {
        return lateralVelocityMps;
    }

    public boolean isRotationalMotionEnabled() {
        return rotationalMotionEnabled;
    }

    public void setRotationalMotionEnabled(boolean rotationalMotionEnabled) {
        this.rotationalMotionEnabled = rotationalMotionEnabled;
        if (!rotationalMotionEnabled) {
            resetRotationalDynamicsState();
        }
    }

    public double getTireTempK() {
        return tireTempK;
    }

    public double getTireWear01() {
        return tireWear01;
    }

    public double getTirePressureKPa() {
        return tirePressureKPa;
    }

    public void setSteeringInput01(double steer) {
        if (!Double.isFinite(steer)) steer = 0.0;
        steeringInput01 = clamp(steer, -1.0, 1.0);
    }

    private void resetRotationalDynamicsState() {
        lateralVelocityMps = 0.0;
        yawRateRadPerSec = 0.0;
        lastLateralForceN = 0.0;
        lastYawRateRadPerSec = 0.0;
        steeringApplied01 = 0.0;
        lastSteeringApplied01 = 0.0;
        lastSteeringRoadWheelRad = 0.0;
        alphaStateFlRad = 0.0;
        alphaStateFrRad = 0.0;
        alphaStateRlRad = 0.0;
        alphaStateRrRad = 0.0;
        lastAlphaFlRad = 0.0;
        lastAlphaFrRad = 0.0;
        lastAlphaRlRad = 0.0;
        lastAlphaRrRad = 0.0;
        lastFyFlN = 0.0;
        lastFyFrN = 0.0;
        lastFyRlN = 0.0;
        lastFyRrN = 0.0;
    }

    private void synchronizeWheelOmegasToVehicleSpeed() {
        wheelOmegaFlRadPerSec = vehicleSpeedMps / Math.max(1e-6, frontWheelRadiusM());
        wheelOmegaFrRadPerSec = wheelOmegaFlRadPerSec;
        wheelOmegaRlRadPerSec = vehicleSpeedMps / Math.max(1e-6, rearWheelRadiusM());
        wheelOmegaRrRadPerSec = wheelOmegaRlRadPerSec;
        wheelOmegaRadPerSec = vehicleSpeedMps / Math.max(1e-6, speedReferenceRadiusM());
    }

    private void ensureWheelOmegasInitialized() {
        if (!Double.isFinite(wheelOmegaFlRadPerSec) || !Double.isFinite(wheelOmegaFrRadPerSec)
                || !Double.isFinite(wheelOmegaRlRadPerSec) || !Double.isFinite(wheelOmegaRrRadPerSec)) {
            synchronizeWheelOmegasToVehicleSpeed();
            return;
        }
        if (Math.abs(wheelOmegaFlRadPerSec) + Math.abs(wheelOmegaFrRadPerSec)
                + Math.abs(wheelOmegaRlRadPerSec) + Math.abs(wheelOmegaRrRadPerSec) < 1e-9
                && Math.abs(vehicleSpeedMps) > 0.05) {
            synchronizeWheelOmegasToVehicleSpeed();
        }
    }

    private double drivenWheelOmegaAverage(double[] weights) {
        if (weights == null || weights.length < 4) return wheelOmegaRadPerSec;
        double sum = Math.max(0.0, weights[0]) + Math.max(0.0, weights[1]) + Math.max(0.0, weights[2]) + Math.max(0.0, weights[3]);
        if (sum <= 1e-9) return wheelOmegaRadPerSec;
        return (Math.max(0.0, weights[0]) * wheelOmegaFlRadPerSec
                + Math.max(0.0, weights[1]) * wheelOmegaFrRadPerSec
                + Math.max(0.0, weights[2]) * wheelOmegaRlRadPerSec
                + Math.max(0.0, weights[3]) * wheelOmegaRrRadPerSec) / sum;
    }

    private double roadWheelOmegaReference() {
        return vehicleSpeedMps / Math.max(1e-6, speedReferenceRadiusM());
    }

    private double transmissionWheelOmegaReference(double[] weights) {
        double roadOmega = roadWheelOmegaReference();
        double rawOmega = drivenWheelOmegaAverage(weights);
        if (!Double.isFinite(rawOmega)) return roadOmega;
        if (gear == 0 || shiftTimer > 1e-6 || clutchEngagement01 < 0.10) return rawOmega;

        double speedAbs = Math.abs(vehicleSpeedMps);
        double roadAbs = Math.abs(roadOmega);
        double slipHeadroom = Math.max(9.0, 0.18 * roadAbs + 22.0);
        if (driverThrottle01 > 0.25 && brakePedal01 < 0.05) {
            slipHeadroom = Math.max(slipHeadroom, 0.32 * roadAbs + 32.0);
        }
        if (brakePedal01 > 0.05 || handbrake01 > 0.05) {
            slipHeadroom = Math.max(7.0, 0.12 * roadAbs + 12.0);
        }
        if (speedAbs < 2.0) {
            slipHeadroom = Math.max(slipHeadroom, 65.0);
        }
        return clamp(rawOmega, roadOmega - slipHeadroom, roadOmega + slipHeadroom);
    }

    private boolean isFrontAxleTractionUnavailable() {
        return axleFrontBroken || suspensionFrontBroken || chassisBroken;
    }

    private boolean isRearAxleTractionUnavailable() {
        return axleRearBroken || suspensionRearBroken || chassisBroken;
    }

    private void enforceCatastrophicChassisFailureState() {
        chassisBroken = true;
        tireFlBroken = tireFrBroken = tireRlBroken = tireRrBroken = true;
        suspensionFrontBroken = true;
        suspensionRearBroken = true;
        clutchBroken = gearboxBroken = differentialBroken = driveshaftBroken = true;
        axleFrontBroken = axleRearBroken = true;
        wheelBearingFrontBroken = wheelBearingRearBroken = true;
        brakeFrontBroken = brakeRearBroken = true;
    }

    private void immobilizeFromCatastrophicFailure() {
        vehicleSpeedMps = 0.0;
        wheelOmegaRadPerSec = 0.0;
        wheelOmegaFlRadPerSec = 0.0;
        wheelOmegaFrRadPerSec = 0.0;
        wheelOmegaRlRadPerSec = 0.0;
        wheelOmegaRrRadPerSec = 0.0;
        lastWheelTorqueNm = 0.0;
        lastClutchTorqueNm = 0.0;
        lastDriveForceN = 0.0;
        lastRoadLoadN = 0.0;
        lastSlipRatio = 0.0;
        slipRatioState = 0.0;
        slipRatioStateFl = slipRatioStateFr = slipRatioStateRl = slipRatioStateRr = 0.0;
        lastSlipOmegaRadPerSec = 0.0;
        torqueConverterLockup01 = 0.0;
        torqueConverterBufferedNm = 0.0;
        lastTractionUtilization01 = 0.0;
        lastAccelMps2 = 0.0;
        tcSlipObserver01 = 0.0;
        tcSlipRateObserver = 0.0;
        resetRotationalDynamicsState();
        lastFxFlN = lastFxFrN = lastFxRlN = lastFxRrN = 0.0;
        lastDriveFxFlN = lastDriveFxFrN = lastDriveFxRlN = lastDriveFxRrN = 0.0;
        lastFzFlN = lastFzFrN = lastFzRlN = lastFzRrN = 0.0;
        lastFrontLoadN = 0.0;
        lastRearLoadN = 0.0;
    }

    public void setDriverThrottle01(double throttle01) {
        if (!Double.isFinite(throttle01)) throttle01 = 0.0;
        driverThrottle01 = clamp(throttle01, 0.0, 1.0);
    }

    public void setEngineFuelCutActive(boolean active) {
        engineFuelCutActive = active;
    }

    public void setEngineIdleRpmTarget(double idleRpm) {
        if (!Double.isFinite(idleRpm)) return;
        engineIdleRpmTarget = clamp(idleRpm, 450.0, 2500.0);
    }

    public void setEngineRedlineRpmTarget(double redlineRpm) {
        if (!Double.isFinite(redlineRpm)) return;
        engineRedlineRpmTarget = clamp(redlineRpm, 1200.0, 30_000.0);
    }

    public void setEngineShaftTorqueAvailableNm(double torqueNm) {
        if (!Double.isFinite(torqueNm)) torqueNm = 0.0;
        engineShaftTorqueAvailableNm = clamp(torqueNm, -250_000.0, 250_000.0);
    }

    public void setRuntimeDriveTorqueDistribution(double[] distribution) {
        if (distribution == null || distribution.length < 4) {
            runtimeDriveTorqueDistribution = null;
            return;
        }
        double fl = finiteOr(distribution[0], 0.0);
        double fr = finiteOr(distribution[1], 0.0);
        double rl = finiteOr(distribution[2], 0.0);
        double rr = finiteOr(distribution[3], 0.0);
        fl = Math.max(0.0, fl);
        fr = Math.max(0.0, fr);
        rl = Math.max(0.0, rl);
        rr = Math.max(0.0, rr);
        double sum = fl + fr + rl + rr;
        if (sum <= 1e-9) {
            runtimeDriveTorqueDistribution = null;
            return;
        }
        runtimeDriveTorqueDistribution = new double[] { fl / sum, fr / sum, rl / sum, rr / sum };
    }

    public double getEngineShaftTorqueAvailableNm() {
        return engineShaftTorqueAvailableNm;
    }

    public double getEngineTorqueAvgNm() {
        return engineTorqueAvgNm;
    }

    public boolean isShiftActive() {
        if (isCvtLike()) return false;
        return shiftTimer > 1e-6;
    }

    public double getShiftTimerSeconds() {
        if (isCvtLike()) return 0.0;
        return Math.max(0.0, shiftTimer);
    }

    public boolean isCvtLike() {
        if (!drivetrain.torqueConverterEnabled()) return false;
        // Gear count is not a CVT signal. Conventional 8+ speed automatics/manuals
        // still need discrete shift logic; CVT imports are normalized to near-zero
        // shift time by the JSON reader.
        return drivetrain.shiftTimeSeconds() <= 0.02 && drivetrain.maxGear() >= 2;
    }

    public double getLastTcReduction01() {
        return lastTcReduction01;
    }

    public double getLastAbsReduction01() {
        return lastAbsReduction01;
    }

    public double getLastAbsFlReduction01() { return lastAbsFlReduction01; }
    public double getLastAbsFrReduction01() { return lastAbsFrReduction01; }
    public double getLastAbsRlReduction01() { return lastAbsRlReduction01; }
    public double getLastAbsRrReduction01() { return lastAbsRrReduction01; }

    public double getLastSteeringApplied01() {
        return lastSteeringApplied01;
    }

    public double getLastSteeringRoadWheelRad() {
        return lastSteeringRoadWheelRad;
    }

    public double getLastFzFlN() { return lastFzFlN; }
    public double getLastFzFrN() { return lastFzFrN; }
    public double getLastFzRlN() { return lastFzRlN; }
    public double getLastFzRrN() { return lastFzRrN; }

    public double getLastFxFlN() { return lastFxFlN; }
    public double getLastFxFrN() { return lastFxFrN; }
    public double getLastFxRlN() { return lastFxRlN; }
    public double getLastFxRrN() { return lastFxRrN; }

    public double getLastFyFlN() { return lastFyFlN; }
    public double getLastFyFrN() { return lastFyFrN; }
    public double getLastFyRlN() { return lastFyRlN; }
    public double getLastFyRrN() { return lastFyRrN; }

    public double getLastAlphaFlRad() { return lastAlphaFlRad; }
    public double getLastAlphaFrRad() { return lastAlphaFrRad; }
    public double getLastAlphaRlRad() { return lastAlphaRlRad; }
    public double getLastAlphaRrRad() { return lastAlphaRrRad; }

    public boolean isTireFlBroken() { return tireFlBroken; }
    public boolean isTireFrBroken() { return tireFrBroken; }
    public boolean isTireRlBroken() { return tireRlBroken; }
    public boolean isTireRrBroken() { return tireRrBroken; }
    public boolean isSuspensionFrontBroken() { return suspensionFrontBroken; }
    public boolean isSuspensionRearBroken() { return suspensionRearBroken; }
    public boolean isChassisBroken() { return chassisBroken; }

    // Bit 1 is reserved for the engine. The garage stores these bits on the fitted parts.
    int careerDamage() {
        boolean[] failed = { chassisBroken, false, clutchBroken, gearboxBroken, differentialBroken,
                driveshaftBroken, axleFrontBroken, axleRearBroken, wheelBearingFrontBroken,
                wheelBearingRearBroken, tireFlBroken, tireFrBroken, tireRlBroken, tireRrBroken,
                suspensionFrontBroken, suspensionRearBroken, brakeFrontBroken, brakeRearBroken };
        int mask = 0;
        for (int bit = 0; bit < failed.length; bit++) {
            if (failed[bit]) mask |= 1 << bit;
        }
        return mask;
    }

    void restoreCareerDamage(int mask) {
        chassisBroken = (mask & 1) != 0;
        clutchBroken = (mask & (1 << 2)) != 0;
        gearboxBroken = (mask & (1 << 3)) != 0;
        differentialBroken = (mask & (1 << 4)) != 0;
        driveshaftBroken = (mask & (1 << 5)) != 0;
        axleFrontBroken = (mask & (1 << 6)) != 0;
        axleRearBroken = (mask & (1 << 7)) != 0;
        wheelBearingFrontBroken = (mask & (1 << 8)) != 0;
        wheelBearingRearBroken = (mask & (1 << 9)) != 0;
        tireFlBroken = (mask & (1 << 10)) != 0;
        tireFrBroken = (mask & (1 << 11)) != 0;
        tireRlBroken = (mask & (1 << 12)) != 0;
        tireRrBroken = (mask & (1 << 13)) != 0;
        suspensionFrontBroken = (mask & (1 << 14)) != 0;
        suspensionRearBroken = (mask & (1 << 15)) != 0;
        brakeFrontBroken = (mask & (1 << 16)) != 0;
        brakeRearBroken = (mask & (1 << 17)) != 0;
    }
    public boolean isClutchBroken() { return clutchBroken; }
    public boolean isGearboxBroken() { return gearboxBroken; }
    public boolean isDifferentialBroken() { return differentialBroken; }
    public boolean isDriveshaftBroken() { return driveshaftBroken; }
    public boolean isAxleFrontBroken() { return axleFrontBroken; }
    public boolean isAxleRearBroken() { return axleRearBroken; }
    public boolean isWheelBearingFrontBroken() { return wheelBearingFrontBroken; }
    public boolean isWheelBearingRearBroken() { return wheelBearingRearBroken; }
    public boolean isBrakeFrontBroken() { return brakeFrontBroken; }
    public boolean isBrakeRearBroken() { return brakeRearBroken; }
    public double getTireFlStress01() { return tireFlStress01; }
    public double getTireFrStress01() { return tireFrStress01; }
    public double getTireRlStress01() { return tireRlStress01; }
    public double getTireRrStress01() { return tireRrStress01; }
    public double getSuspensionFrontStress01() { return suspensionFrontStress01; }
    public double getSuspensionRearStress01() { return suspensionRearStress01; }
    public double getChassisStress01() { return chassisStress01; }
    public double getClutchStress01() { return clutchStress01; }
    public double getGearboxStress01() { return gearboxStress01; }
    public double getDifferentialStress01() { return differentialStress01; }
    public double getDriveshaftStress01() { return driveshaftStress01; }
    public double getAxleFrontStress01() { return axleFrontStress01; }
    public double getAxleRearStress01() { return axleRearStress01; }
    public double getBearingFrontStress01() { return bearingFrontStress01; }
    public double getBearingRearStress01() { return bearingRearStress01; }
    public double getBrakeFrontStress01() { return brakeFrontStress01; }
    public double getBrakeRearStress01() { return brakeRearStress01; }

    public void configureDurabilityProfile(DurabilityProfile profile) {
        configureDurabilityProfile(profile, 1.0);
    }

    void configureDurabilityProfile(DurabilityProfile profile, double springScale) {
        treadContactMode = false;
        treadRollingResistanceScale = 1.0;
        treadLongitudinalMuScale = 1.0;
        treadLateralMuScale = 1.0;
        treadLongitudinalStiffnessScale = 1.0;
        treadLateralStiffnessScale = 1.0;
        treadSlipRelaxTauScale = 1.0;
        treadYawDampingScale = 1.0;

        double defaultFrontWidth = clamp(frontWheelRadiusM() * 700.0, 180.0, 380.0);
        double defaultRearWidth = clamp(rearWheelRadiusM() * 750.0, 200.0, 420.0);
        String tireType = profile != null ? String.valueOf(profile.tireType) : "";
        double frontWidthMm = profile != null ? profile.frontSectionWidthMm : defaultFrontWidth;
        double rearWidthMm = profile != null ? profile.rearSectionWidthMm : defaultRearWidth;
        double frontPressureBar = profile != null ? profile.frontPressureBar : (chironAssistProfile ? 2.8 : 2.4);
        double rearPressureBar = profile != null ? profile.rearPressureBar : (chironAssistProfile ? 2.9 : 2.5);
        tireFrontSectionWidthMm = clamp(frontWidthMm, 160.0, 460.0);
        tireRearSectionWidthMm = clamp(rearWidthMm, 160.0, 460.0);
        tireFrontPressureBar = clamp(frontPressureBar, 1.4, 4.2);
        tireRearPressureBar = clamp(rearPressureBar, 1.4, 4.2);
        String frontTireMat = profile != null ? profile.materialFor("tire_front_material", "steel-belted radial") : "steel-belted radial";
        String rearTireMat = profile != null ? profile.materialFor("tire_rear_material", "steel-belted radial") : "steel-belted radial";
        double frontTreadDepthMm = profile != null ? profile.dimensionFor("tire_front_tread_depth_mm", 8.0) : 8.0;
        double rearTreadDepthMm = profile != null ? profile.dimensionFor("tire_rear_tread_depth_mm", 8.0) : 8.0;
        double frontTireMatStrength = tireMaterialStrengthFactor(frontTireMat);
        double rearTireMatStrength = tireMaterialStrengthFactor(rearTireMat);
        double frontTireFactor = tireTypeStrengthFactor(tireType)
                * frontTireMatStrength
                * tireTreadDepthStrengthFactor(frontTreadDepthMm);
        double rearTireFactor = tireTypeStrengthFactor(tireType)
                * rearTireMatStrength
                * tireTreadDepthStrengthFactor(rearTreadDepthMm);
        tireFrontLimitN = tireLoadLimitN(tireFrontSectionWidthMm, tireFrontPressureBar, frontWheelRadiusM(), frontTireFactor);
        tireRearLimitN = tireLoadLimitN(tireRearSectionWidthMm, tireRearPressureBar, rearWheelRadiusM(), rearTireFactor);

        String frontSuspType = profile != null ? String.valueOf(profile.frontSuspensionType) : "";
        String rearSuspType = profile != null ? String.valueOf(profile.rearSuspensionType) : "";
        double frontSpring = profile != null ? profile.frontSpringRateNPerM : (chironAssistProfile ? 95_000.0 : 65_000.0);
        double rearSpring = profile != null ? profile.rearSpringRateNPerM : (chironAssistProfile ? 105_000.0 : 70_000.0);
        String frontSuspMat = profile != null ? profile.materialFor("suspension_front_material", "forged aluminum") : "forged aluminum";
        String rearSuspMat = profile != null ? profile.materialFor("suspension_rear_material", "forged aluminum") : "forged aluminum";
        double frontStrutDiaMm = profile != null ? profile.dimensionFor("suspension_front_strut_diameter_mm", 22.0) : 22.0;
        double rearStrutDiaMm = profile != null ? profile.dimensionFor("suspension_rear_strut_diameter_mm", 22.0) : 22.0;
        double frontAxleStatic = vehicle.massKg() * 9.80665 * clamp(vehicle.staticFrontWeightFrac(), 0.2, 0.8);
        double rearAxleStatic = vehicle.massKg() * 9.80665 - frontAxleStatic;
        double frontSuspensionMatFactor = suspensionMaterialStrengthFactor(frontSuspMat);
        double rearSuspensionMatFactor = suspensionMaterialStrengthFactor(rearSuspMat);
        double frontStrutFactor = strutDiameterStrengthFactor(frontStrutDiaMm);
        double rearStrutFactor = strutDiameterStrengthFactor(rearStrutDiaMm);
        suspensionFrontLimitN = suspensionLoadLimitN(frontAxleStatic, frontSpring, frontSuspType)
                * frontSuspensionMatFactor * frontStrutFactor;
        suspensionRearLimitN = suspensionLoadLimitN(rearAxleStatic, rearSpring, rearSuspType)
                * rearSuspensionMatFactor * rearStrutFactor;

        String chassisMat = profile != null ? String.valueOf(profile.chassisMaterial) : (chironAssistProfile ? "carbon fiber monocoque" : "high-strength steel");
        double frameThicknessMm = profile != null ? profile.frameThicknessMm : (chironAssistProfile ? 5.8 : 2.1);
        chassisTorsionLimitNm = chassisTorsionLimitNm(chassisMat, frameThicknessMm);
        double chassisMatFactor = chassisMaterialStrengthFactor(chassisMat);
        String clutchMaterial = profile != null ? profile.materialFor("clutch_material", "organic friction composite") : "organic friction composite";
        String gearboxMaterial = profile != null ? profile.materialFor("gearbox_material", "forged steel") : "forged steel";
        String differentialMaterial = profile != null ? profile.materialFor("differential_material", "forged steel") : "forged steel";
        String driveshaftMaterial = profile != null ? profile.materialFor("driveshaft_material", "steel") : "steel";
        String axleFrontMaterial = profile != null ? profile.materialFor("axle_front_material", "forged steel") : "forged steel";
        String axleRearMaterial = profile != null ? profile.materialFor("axle_rear_material", "forged steel") : "forged steel";
        String bearingFrontMaterial = profile != null ? profile.materialFor("bearing_front_material", "hardened steel") : "hardened steel";
        String bearingRearMaterial = profile != null ? profile.materialFor("bearing_rear_material", "hardened steel") : "hardened steel";
        String brakeFrontMaterial = profile != null ? profile.materialFor("brake_front_material", "cast iron") : "cast iron";
        String brakeRearMaterial = profile != null ? profile.materialFor("brake_rear_material", "cast iron") : "cast iron";
        String exhaustMaterial = profile != null ? profile.materialFor("exhaust_material", "steel") : "steel";

        double clutchDiscDiaMm = profile != null ? profile.dimensionFor("clutch_disc_diameter_mm", 240.0) : 240.0;
        double clutchDiscCount = profile != null ? profile.dimensionFor("clutch_disc_count", 1.0) : 1.0;
        double gearboxFaceWidthMm = profile != null ? profile.dimensionFor("gearbox_face_width_mm", 24.0) : 24.0;
        double differentialRingDiaMm = profile != null ? profile.dimensionFor("differential_ring_diameter_mm", 210.0) : 210.0;
        double driveshaftOuterDiaMm = profile != null ? profile.dimensionFor("driveshaft_outer_diameter_mm", 70.0) : 70.0;
        double driveshaftWallMm = profile != null ? profile.dimensionFor("driveshaft_wall_thickness_mm", 3.2) : 3.2;
        double axleFrontDiaMm = profile != null ? profile.dimensionFor("axle_front_diameter_mm", 30.0) : 30.0;
        double axleRearDiaMm = profile != null ? profile.dimensionFor("axle_rear_diameter_mm", 32.0) : 32.0;
        double bearingFrontBoreMm = profile != null ? profile.dimensionFor("bearing_front_bore_mm", 42.0) : 42.0;
        double bearingRearBoreMm = profile != null ? profile.dimensionFor("bearing_rear_bore_mm", 44.0) : 44.0;
        double bearingFrontElementMm = profile != null ? profile.dimensionFor("bearing_front_element_mm", 9.0) : 9.0;
        double bearingRearElementMm = profile != null ? profile.dimensionFor("bearing_rear_element_mm", 9.5) : 9.5;
        double brakeFrontDiscDiaMm = profile != null ? profile.dimensionFor("brake_front_disc_diameter_mm", 300.0) : 300.0;
        double brakeRearDiscDiaMm = profile != null ? profile.dimensionFor("brake_rear_disc_diameter_mm", 280.0) : 280.0;
        double brakeFrontDiscThicknessMm = profile != null ? profile.dimensionFor("brake_front_disc_thickness_mm", 30.0) : 30.0;
        double brakeRearDiscThicknessMm = profile != null ? profile.dimensionFor("brake_rear_disc_thickness_mm", 22.0) : 22.0;
        double exhaustPipeOuterMm = profile != null ? profile.dimensionFor("exhaust_pipe_outer_diameter_mm", 63.5) : 63.5;
        double exhaustPipeWallMm = profile != null ? profile.dimensionFor("exhaust_pipe_wall_thickness_mm", 1.6) : 1.6;
        double exhaustLengthM = profile != null ? profile.dimensionFor("exhaust_total_length_m", 4.2) : 4.2;
        double exhaustMufflerVolL = profile != null ? profile.dimensionFor("exhaust_muffler_volume_l", 18.0) : 18.0;
        String subframeMat = profile != null ? profile.materialFor("chassis_subframe_material", "steel") : "steel";
        String parkingBrakeType = profile != null ? profile.materialFor("parking_brake_type", "mechanical") : "mechanical";
        double contactTreads01 = profile != null ? profile.dimensionFor("contact_system_treads_01", 0.0) : 0.0;
        treadContactMode = contactTreads01 >= 0.5;
        if (treadContactMode) {
            double treadWidthMm = profile != null ? profile.dimensionFor("tread_width_mm", 320.0) : 320.0;
            double treadThicknessMm = profile != null ? profile.dimensionFor("tread_thickness_mm", 18.0) : 18.0;
            double bogieCountPerSide = profile != null ? profile.dimensionFor("tread_bogie_count_per_side", 4.0) : 4.0;
            String treadMaterial = profile != null ? profile.materialFor("tread_material", "thermoplastic") : "thermoplastic";
            String treadDriveGearMaterial = profile != null ? profile.materialFor("tread_drive_gear_material", "forged steel") : "forged steel";
            double treadGripFactor = tireMaterialGripFactor(treadMaterial);
            double treadStrengthFactor = tireMaterialStrengthFactor(treadMaterial);
            MaterialProfile gearProfile = materialProfileForToken(treadDriveGearMaterial);
            double widthScale = clamp(Math.sqrt(clamp(treadWidthMm, 120.0, 1800.0) / 320.0), 0.65, 2.5);
            double thicknessScale = clamp(Math.pow(clamp(treadThicknessMm, 2.0, 120.0) / 18.0, 0.24), 0.70, 2.0);
            double bogieScale = clamp(0.84 + 0.04 * clamp(bogieCountPerSide, 1.0, 64.0), 0.88, 3.0);
            double gearDensityScale = clamp(gearProfile.densityKgPerM3 / 7850.0, 0.25, 2.2);
            treadLongitudinalMuScale = clamp(
                    1.08 * treadGripFactor * Math.pow(widthScale, 0.24) * Math.pow(thicknessScale, 0.10),
                    0.85, 1.45
            );
            treadLateralMuScale = clamp(
                    0.84 * treadGripFactor * Math.pow(widthScale, 0.08),
                    0.55, 1.05
            );
            treadLongitudinalStiffnessScale = clamp(
                    1.10 * Math.pow(widthScale, 0.20) * Math.pow(bogieScale, 0.08),
                    0.90, 1.80
            );
            treadLateralStiffnessScale = clamp(
                    0.72 * Math.pow(widthScale, 0.08) * Math.pow(bogieScale, 0.05),
                    0.45, 1.10
            );
            treadRollingResistanceScale = clamp(
                    1.44
                            + 0.16 * (thicknessScale - 1.0)
                            + 0.08 * (bogieScale - 1.0)
                            + 0.12 * (gearDensityScale - 1.0)
                            + 0.06 * (1.0 - treadStrengthFactor),
                    1.12, 3.2
            );
            treadSlipRelaxTauScale = clamp(
                    0.84 - 0.06 * (bogieScale - 1.0),
                    0.55, 1.00
            );
            treadYawDampingScale = clamp(
                    1.24 + 0.10 * (bogieScale - 1.0) + 0.04 * (widthScale - 1.0),
                    1.08, 2.00
            );
        }

        tuningFrontSuspensionType = String.valueOf(frontSuspType == null ? "" : frontSuspType);
        tuningRearSuspensionType = String.valueOf(rearSuspType == null ? "" : rearSuspType);
        tuningChassisMaterial = String.valueOf(chassisMat == null ? "" : chassisMat);
        tuningSubframeMaterial = String.valueOf(subframeMat == null ? "" : subframeMat);

        double derivedTrackFrontM = clamp(vehicle.wheelbaseM() * suspensionTypeTrackWidthFactor(frontSuspType), 1.35, 2.25);
        double derivedTrackRearM = clamp(vehicle.wheelbaseM() * suspensionTypeTrackWidthFactor(rearSuspType), 1.35, 2.30);
        tuningFrontTrackWidthM = profile != null ? profile.dimensionFor("track_width_front_m", derivedTrackFrontM) : derivedTrackFrontM;
        tuningRearTrackWidthM = profile != null ? profile.dimensionFor("track_width_rear_m", derivedTrackRearM) : derivedTrackRearM;
        tuningFrontTrackWidthM = clamp(tuningFrontTrackWidthM, 1.2, 2.4);
        tuningRearTrackWidthM = clamp(tuningRearTrackWidthM, 1.2, 2.4);

        double derivedSteeringRatio = clamp(12.5 + 2.8 * Math.max(0.0, vehicle.wheelbaseM() - 2.4), 9.0, 24.0);
        tuningSteeringRatio = profile != null ? profile.dimensionFor("steering_ratio", derivedSteeringRatio) : derivedSteeringRatio;
        tuningSteeringRatio = clamp(tuningSteeringRatio, 6.0, 30.0);

        double derivedMaxRoadDeg = clamp(38.0 - 0.55 * (tuningSteeringRatio - 12.0), 16.0, 50.0);
        tuningMaxRoadWheelPerSideDeg = profile != null ? profile.dimensionFor("steering_max_road_wheel_deg", derivedMaxRoadDeg) : derivedMaxRoadDeg;
        tuningMaxRoadWheelPerSideDeg = clamp(tuningMaxRoadWheelPerSideDeg, 8.0, 55.0);

        double derivedAckPct = deriveAckermannPct(frontSuspType, rearSuspType);
        double ackPct = profile != null ? profile.dimensionFor("steering_ackermann_pct", derivedAckPct) : derivedAckPct;
        tuningAckermann01 = clamp(ackPct / 100.0, 0.35, 1.20);

        double derivedSteerRate = clamp(520.0 * (14.2 / Math.max(7.0, tuningSteeringRatio)), 120.0, 1400.0);
        tuningSteeringInputRateDegPerS = profile != null ? profile.dimensionFor("steering_input_rate_deg_per_s", derivedSteerRate) : derivedSteerRate;
        tuningSteeringInputRateDegPerS = clamp(tuningSteeringInputRateDegPerS, 60.0, 2000.0);

        double derivedReturnGain = clamp(0.90 + 0.14 * chassisRigidityFactor(chassisMat), 0.5, 2.2);
        tuningSteeringReturnGain = profile != null ? profile.dimensionFor("steering_return_gain", derivedReturnGain) : derivedReturnGain;
        tuningSteeringReturnGain = clamp(tuningSteeringReturnGain, 0.2, 3.5);

        double derivedCasterDeg = deriveCasterDeg(frontSuspType, rearSuspType);
        double derivedKpiDeg = deriveKpiDeg(frontSuspType);
        tuningCasterDeg = profile != null ? profile.dimensionFor("kin_caster_deg", derivedCasterDeg) : derivedCasterDeg;
        tuningKpiDeg = profile != null ? profile.dimensionFor("kin_kpi_deg", derivedKpiDeg) : derivedKpiDeg;
        tuningCasterDeg = clamp(tuningCasterDeg, 0.0, 18.0);
        tuningKpiDeg = clamp(tuningKpiDeg, 0.0, 18.0);

        double derivedAntiDivePct = deriveAntiDivePct(frontSuspType, chassisMat);
        double derivedAntiSquatPct = deriveAntiSquatPct(rearSuspType, chassisMat);
        double antiDivePct = profile != null ? profile.dimensionFor("kin_anti_dive_pct", derivedAntiDivePct) : derivedAntiDivePct;
        double antiSquatPct = profile != null ? profile.dimensionFor("kin_anti_squat_pct", derivedAntiSquatPct) : derivedAntiSquatPct;
        tuningAntiDive01 = clamp(antiDivePct / 100.0, 0.0, 0.95);
        tuningAntiSquat01 = clamp(antiSquatPct / 100.0, 0.0, 0.95);

        double derivedFrontSpring = deriveAxleSpringRateNPerM(frontAxleStatic, frontSuspType, chassisMat, true);
        double derivedRearSpring = deriveAxleSpringRateNPerM(rearAxleStatic, rearSuspType, chassisMat, false);
        tuningFrontSpringRateNPerM = profile != null ? profile.dimensionFor("kin_spring_front_n_per_m", derivedFrontSpring) : derivedFrontSpring;
        tuningRearSpringRateNPerM = profile != null ? profile.dimensionFor("kin_spring_rear_n_per_m", derivedRearSpring) : derivedRearSpring;
        tuningFrontSpringRateNPerM = clamp(tuningFrontSpringRateNPerM * springScale, 15_000.0, 300_000.0);
        tuningRearSpringRateNPerM = clamp(tuningRearSpringRateNPerM * springScale, 15_000.0, 300_000.0);

        double derivedFrontArb = deriveArbRateNmPerDeg(tuningFrontSpringRateNPerM, frontSuspType, true);
        double derivedRearArb = deriveArbRateNmPerDeg(tuningRearSpringRateNPerM, rearSuspType, false);
        tuningFrontArbRateNmPerDeg = profile != null ? profile.dimensionFor("kin_arb_front_nm_per_deg", derivedFrontArb) : derivedFrontArb;
        tuningRearArbRateNmPerDeg = profile != null ? profile.dimensionFor("kin_arb_rear_nm_per_deg", derivedRearArb) : derivedRearArb;
        tuningFrontArbRateNmPerDeg = clamp(tuningFrontArbRateNmPerDeg, 120.0, 12_000.0);
        tuningRearArbRateNmPerDeg = clamp(tuningRearArbRateNmPerDeg, 120.0, 12_000.0);

        double derivedFrontBump = deriveDamperBumpNPerMps(tuningFrontSpringRateNPerM, frontSuspType);
        double derivedRearBump = deriveDamperBumpNPerMps(tuningRearSpringRateNPerM, rearSuspType);
        double derivedFrontRebound = derivedFrontBump * 1.28;
        double derivedRearRebound = derivedRearBump * 1.30;
        tuningFrontDamperBumpNPerMps = profile != null ? profile.dimensionFor("kin_damper_front_bump_n_per_mps", derivedFrontBump) : derivedFrontBump;
        tuningFrontDamperReboundNPerMps = profile != null ? profile.dimensionFor("kin_damper_front_rebound_n_per_mps", derivedFrontRebound) : derivedFrontRebound;
        tuningRearDamperBumpNPerMps = profile != null ? profile.dimensionFor("kin_damper_rear_bump_n_per_mps", derivedRearBump) : derivedRearBump;
        tuningRearDamperReboundNPerMps = profile != null ? profile.dimensionFor("kin_damper_rear_rebound_n_per_mps", derivedRearRebound) : derivedRearRebound;
        tuningFrontDamperBumpNPerMps = clamp(tuningFrontDamperBumpNPerMps, 600.0, 25_000.0);
        tuningFrontDamperReboundNPerMps = clamp(tuningFrontDamperReboundNPerMps, 800.0, 30_000.0);
        tuningRearDamperBumpNPerMps = clamp(tuningRearDamperBumpNPerMps, 600.0, 25_000.0);
        tuningRearDamperReboundNPerMps = clamp(tuningRearDamperReboundNPerMps, 800.0, 30_000.0);

        double frontDragFracRaw = profile != null ? profile.dimensionFor("aero_front_drag_frac", Double.NaN) : Double.NaN;
        double frontDownforceFracRaw = profile != null ? profile.dimensionFor("aero_front_downforce_frac", Double.NaN) : Double.NaN;
        tuningFrontDragFraction01 = Double.isFinite(frontDragFracRaw) ? clamp(frontDragFracRaw, 0.05, 0.95) : Double.NaN;
        tuningFrontDownforceFraction01 = Double.isFinite(frontDownforceFracRaw) ? clamp(frontDownforceFracRaw, 0.05, 0.95) : Double.NaN;

        double brakeBiasRaw = profile != null ? profile.dimensionFor("brake_bias_front_frac", Double.NaN) : Double.NaN;
        tuningBrakeBiasFront = Double.isFinite(brakeBiasRaw) ? clamp(brakeBiasRaw, 0.35, 0.90) : Double.NaN;

        double fadeStartC = profile != null ? profile.dimensionFor("brake_fade_start_c", Double.NaN) : Double.NaN;
        double fadeFullC = profile != null ? profile.dimensionFor("brake_fade_full_c", Double.NaN) : Double.NaN;
        if (Double.isFinite(fadeStartC) && Double.isFinite(fadeFullC)) {
            tuningBrakeFadeStartFrontK = clamp(fadeStartC + 273.15 - 8.0, 380.0, 1900.0);
            tuningBrakeFadeFullFrontK = clamp(Math.max(tuningBrakeFadeStartFrontK + 40.0, fadeFullC + 273.15 - 10.0), tuningBrakeFadeStartFrontK + 40.0, 2200.0);
            tuningBrakeFadeStartRearK = clamp(fadeStartC + 273.15 + 8.0, 380.0, 1950.0);
            tuningBrakeFadeFullRearK = clamp(Math.max(tuningBrakeFadeStartRearK + 40.0, fadeFullC + 273.15 + 10.0), tuningBrakeFadeStartRearK + 40.0, 2200.0);
        } else {
            tuningBrakeFadeStartFrontK = Double.NaN;
            tuningBrakeFadeFullFrontK = Double.NaN;
            tuningBrakeFadeStartRearK = Double.NaN;
            tuningBrakeFadeFullRearK = Double.NaN;
        }

        double absCycleRaw = profile != null ? profile.dimensionFor("brake_abs_cycle_hz", 15.0) : 15.0;
        tuningAbsCycleHz = clamp(absCycleRaw, 4.0, 40.0);
        double absEnabledRaw = profile != null ? profile.dimensionFor("brake_abs_enabled_01", Double.NaN) : Double.NaN;
        if (Double.isFinite(absEnabledRaw)) {
            absEnabled = absEnabledRaw >= 0.5;
        }
        double absSlipRaw = profile != null ? profile.dimensionFor("brake_abs_slip_target", Double.NaN) : Double.NaN;
        if (Double.isFinite(absSlipRaw)) {
            absSlipThreshold = clamp(absSlipRaw, 0.04, 0.30);
        }
        tuningParkingBrakeType = String.valueOf(parkingBrakeType == null ? "mechanical" : parkingBrakeType);
        tuningParkingBrakeGain = parkingBrakeGainForType(parkingBrakeType);

        double frontCornerMass = Math.max(75.0, 0.5 * frontAxleStatic / 9.80665);
        double rearCornerMass = Math.max(75.0, 0.5 * rearAxleStatic / 9.80665);
        double frontEffectiveRate = effectiveAxleWheelRateNPerM(tuningFrontSpringRateNPerM, tuningFrontArbRateNmPerDeg, frontSuspType, true);
        double rearEffectiveRate = effectiveAxleWheelRateNPerM(tuningRearSpringRateNPerM, tuningRearArbRateNmPerDeg, rearSuspType, false);
        double pitchFreqHz = deriveSuspensionPitchFreqHz(frontEffectiveRate, rearEffectiveRate, frontCornerMass, rearCornerMass, chassisMat, frameThicknessMm);
        double rollFreqHz = deriveSuspensionRollFreqHz(frontEffectiveRate, rearEffectiveRate, frontCornerMass, rearCornerMass, chassisMat, frameThicknessMm, frontSuspType, rearSuspType);
        double pitchZeta = deriveDampingRatio(0.5 * (tuningFrontDamperBumpNPerMps + tuningFrontDamperReboundNPerMps),
                2.0 * frontCornerMass, frontEffectiveRate, tuningAntiDive01, true);
        double rollZeta = deriveDampingRatio(0.5 * (tuningRearDamperBumpNPerMps + tuningRearDamperReboundNPerMps),
                2.0 * rearCornerMass, rearEffectiveRate, tuningAntiSquat01, false);
        double heaveK = deriveHeaveStiffnessNPerM(frontEffectiveRate, rearEffectiveRate, chassisMat, subframeMat);
        double heaveC = deriveHeaveDampingNsPerM(tuningFrontDamperBumpNPerMps, tuningRearDamperBumpNPerMps, chassisMat);
        suspension.configure(
                pitchFreqHz,
                pitchZeta,
                rollFreqHz,
                rollZeta,
                heaveK,
                heaveC,
                deriveSuspensionLongAccelTauS(pitchFreqHz, tuningAntiDive01, tuningAntiSquat01),
                deriveSuspensionLatAccelTauS(rollFreqHz, frontSuspType, rearSuspType),
                derivePitchLimitRad(chassisMat, frameThicknessMm),
                deriveRollLimitRad(chassisMat, frameThicknessMm, frontSuspType, rearSuspType)
        );

        tireFrontSpeedLimitMps = tireSpeedLimitMps(tireType, true) * clamp(0.90 + 0.15 * frontTireMatStrength, 0.72, 1.25);
        tireRearSpeedLimitMps = tireSpeedLimitMps(tireType, false) * clamp(0.90 + 0.15 * rearTireMatStrength, 0.72, 1.25);
        if (chironAssistProfile) {
            // Bugatti-specific Michelin BG tires are validated for the Chiron's 420 km/h envelope.
            tireFrontSpeedLimitMps = Math.max(tireFrontSpeedLimitMps, 125.0);
            tireRearSpeedLimitMps = Math.max(tireRearSpeedLimitMps, 128.0);
        }
        tireFrontGripMuScale = clamp(tireMaterialGripFactor(frontTireMat), 0.78, 1.28);
        tireRearGripMuScale = clamp(tireMaterialGripFactor(rearTireMat), 0.78, 1.28);

        double clutchMatFactor = clutchMaterialStrengthFactor(clutchMaterial);
        double clutchDiaFactor = clamp(Math.pow(clamp(clutchDiscDiaMm, 120.0, 400.0) / 240.0, 1.10), 0.55, 2.3);
        double clutchCountFactor = clamp(Math.pow(clamp(clutchDiscCount, 1.0, 8.0), 0.34), 1.0, 2.2);
        clutchBurstLimitNm = Math.max(120.0,
                drivetrain.clutchCapacityNm() * (1.02 + 0.30 * clutchMatFactor) * clutchDiaFactor * clutchCountFactor);

        double gearboxMatFactor = drivelineMaterialStrengthFactor(gearboxMaterial);
        double gearFaceFactor = clamp(Math.pow(clamp(gearboxFaceWidthMm, 5.0, 80.0) / 24.0, 0.70), 0.45, 2.2);
        gearboxBurstLimitNm = Math.max(300.0,
                drivetrain.gearboxTorqueLimitNm() * (0.92 + 0.32 * gearboxMatFactor) * gearFaceFactor);
        double rpmMatFactor = clamp(0.84 + 0.20 * gearboxMatFactor, 0.80, 1.25);
        double rpmFaceFactor = clamp(Math.pow(clamp(gearboxFaceWidthMm, 5.0, 80.0) / 24.0, 0.18), 0.82, 1.25);
        gearboxInputRpmLimit = clamp(14_500.0 * rpmMatFactor * rpmFaceFactor, 12_000.0, 22_000.0);

        double diffMatFactor = drivelineMaterialStrengthFactor(differentialMaterial);
        double diffRingFactor = clamp(Math.pow(clamp(differentialRingDiaMm, 80.0, 420.0) / 210.0, 0.62), 0.55, 2.0);
        differentialBurstLimitNm = Math.max(220.0,
                gearboxBurstLimitNm * (0.52 + 0.28 * diffMatFactor) * diffRingFactor);

        double driveshaftMatFactor = drivelineMaterialStrengthFactor(driveshaftMaterial);
        double shaftOuterFactor = clamp(Math.pow(clamp(driveshaftOuterDiaMm, 20.0, 180.0) / 70.0, 2.45), 0.20, 6.5);
        double shaftWallFactor = clamp(Math.pow(clamp(driveshaftWallMm, 1.0, 12.0) / 3.2, 0.85), 0.40, 2.2);
        driveshaftBurstLimitNm = Math.max(220.0,
                gearboxBurstLimitNm * (0.38 + 0.20 * driveshaftMatFactor) * shaftOuterFactor * shaftWallFactor);
        double shaftRpmMatFactor = clamp(0.86 + 0.16 * driveshaftMatFactor, 0.80, 1.28);
        double shaftRpmGeoFactor = clamp(
                Math.pow(shaftOuterFactor, 0.20) * Math.pow(shaftWallFactor, 0.16),
                0.78, 1.70
        );
        driveshaftRpmLimit = clamp(12_800.0 * shaftRpmMatFactor * shaftRpmGeoFactor, 10_000.0, 24_000.0);

        double axleFrontMatFactor = axleMaterialStrengthFactor(axleFrontMaterial);
        double axleRearMatFactor = axleMaterialStrengthFactor(axleRearMaterial);
        double axleFrontDiaFactor = clamp(Math.pow(clamp(axleFrontDiaMm, 12.0, 90.0) / 30.0, 1.85), 0.35, 4.0);
        double axleRearDiaFactor = clamp(Math.pow(clamp(axleRearDiaMm, 12.0, 90.0) / 32.0, 1.85), 0.35, 4.0);
        axleFrontBurstLimitNm = Math.max(180.0,
                frontAxleStatic * Math.max(0.20, frontWheelRadiusM()) * 0.58 * axleFrontMatFactor * axleFrontDiaFactor);
        axleRearBurstLimitNm = Math.max(180.0,
                rearAxleStatic * Math.max(0.20, rearWheelRadiusM()) * 0.58 * axleRearMatFactor * axleRearDiaFactor);

        double frontRadius = Math.max(0.20, frontWheelRadiusM());
        double rearRadius = Math.max(0.20, rearWheelRadiusM());
        double frontBearingMatFactor = bearingMaterialStrengthFactor(bearingFrontMaterial);
        double rearBearingMatFactor = bearingMaterialStrengthFactor(bearingRearMaterial);
        double frontBearingBoreFactor = clamp(Math.pow(42.0 / clamp(bearingFrontBoreMm, 12.0, 120.0), 0.12), 0.82, 1.35);
        double rearBearingBoreFactor = clamp(Math.pow(44.0 / clamp(bearingRearBoreMm, 12.0, 120.0), 0.12), 0.82, 1.35);
        double frontBearingElementFactor = clamp(Math.pow(clamp(bearingFrontElementMm, 2.0, 30.0) / 9.0, 0.25), 0.70, 1.45);
        double rearBearingElementFactor = clamp(Math.pow(clamp(bearingRearElementMm, 2.0, 30.0) / 9.5, 0.25), 0.70, 1.45);
        bearingFrontMaxWheelRpm = 60.0 * (tireFrontSpeedLimitMps / frontRadius) / (2.0 * Math.PI)
                * (0.94 + 0.20 * frontBearingMatFactor) * frontBearingBoreFactor * frontBearingElementFactor;
        bearingRearMaxWheelRpm = 60.0 * (tireRearSpeedLimitMps / rearRadius) / (2.0 * Math.PI)
                * (0.94 + 0.20 * rearBearingMatFactor) * rearBearingBoreFactor * rearBearingElementFactor;

        double frontBrakeMat = brakeMaterialStrengthFactor(brakeFrontMaterial);
        double rearBrakeMat = brakeMaterialStrengthFactor(brakeRearMaterial);
        double frontBrakeThermalMass = clamp(
                Math.pow(clamp(brakeFrontDiscDiaMm, 150.0, 520.0) / 300.0, 0.46)
                        * Math.pow(clamp(brakeFrontDiscThicknessMm, 4.0, 80.0) / 30.0, 0.54),
                0.45, 2.3
        );
        double rearBrakeThermalMass = clamp(
                Math.pow(clamp(brakeRearDiscDiaMm, 150.0, 520.0) / 280.0, 0.46)
                        * Math.pow(clamp(brakeRearDiscThicknessMm, 4.0, 80.0) / 22.0, 0.54),
                0.45, 2.3
        );
        brakeDiscFrontFailTempK = clamp((960.0 + 230.0 * frontBrakeMat + 90.0 * chassisMatFactor) * frontBrakeThermalMass, 900.0, 2000.0);
        brakeDiscRearFailTempK = clamp((930.0 + 210.0 * rearBrakeMat + 70.0 * chassisMatFactor) * rearBrakeThermalMass, 860.0, 1950.0);
        brakeFrontForceLimitN = Math.max(1.0, 0.94 * vehicle.brakeMaxForceN() * clamp(frontBrakeThermalMass, 0.70, 1.85));
        brakeRearForceLimitN = Math.max(1.0, 0.94 * vehicle.brakeMaxForceN() * clamp(rearBrakeThermalMass, 0.70, 1.85));

        double tireFrontMatThermal = materialThermalLimitK(frontTireMat, 430.0);
        double tireRearMatThermal = materialThermalLimitK(rearTireMat, 430.0);
        tireFrontThermalLimitK = clamp(tireFrontMatThermal + 35.0 * clamp(frontTreadDepthMm / 8.0, 0.5, 2.0), 360.0, 780.0);
        tireRearThermalLimitK = clamp(tireRearMatThermal + 35.0 * clamp(rearTreadDepthMm / 8.0, 0.5, 2.0), 360.0, 780.0);

        double frontSuspMatThermal = materialThermalLimitK(frontSuspMat, 760.0);
        double rearSuspMatThermal = materialThermalLimitK(rearSuspMat, 760.0);
        suspensionFrontThermalLimitK = clamp(frontSuspMatThermal + 28.0 * clamp(frontStrutDiaMm / 22.0, 0.6, 2.0), 420.0, 1650.0);
        suspensionRearThermalLimitK = clamp(rearSuspMatThermal + 28.0 * clamp(rearStrutDiaMm / 22.0, 0.6, 2.0), 420.0, 1650.0);

        chassisThermalLimitK = clamp(materialThermalLimitK(chassisMat, 760.0) + 120.0 * clamp(frameThicknessMm / 2.1, 0.5, 3.0), 450.0, 1900.0);

        clutchThermalLimitK = clamp(materialThermalLimitK(clutchMaterial, 700.0) + 55.0 * clamp(clutchDiscDiaMm / 240.0, 0.5, 2.0), 420.0, 1600.0);
        gearboxThermalLimitK = clamp(materialThermalLimitK(gearboxMaterial, 860.0) + 45.0 * clamp(gearboxFaceWidthMm / 24.0, 0.5, 2.0), 520.0, 1800.0);
        differentialThermalLimitK = clamp(materialThermalLimitK(differentialMaterial, 840.0) + 35.0 * clamp(differentialRingDiaMm / 210.0, 0.5, 2.0), 520.0, 1800.0);
        driveshaftThermalLimitK = clamp(materialThermalLimitK(driveshaftMaterial, 820.0) + 22.0 * clamp(driveshaftWallMm / 3.2, 0.4, 2.5), 500.0, 1750.0);
        axleFrontThermalLimitK = clamp(materialThermalLimitK(axleFrontMaterial, 830.0) + 20.0 * clamp(axleFrontDiaMm / 30.0, 0.5, 2.0), 500.0, 1750.0);
        axleRearThermalLimitK = clamp(materialThermalLimitK(axleRearMaterial, 830.0) + 20.0 * clamp(axleRearDiaMm / 32.0, 0.5, 2.0), 500.0, 1750.0);
        bearingFrontThermalLimitK = clamp(materialThermalLimitK(bearingFrontMaterial, 880.0) + 18.0 * clamp(bearingFrontElementMm / 9.0, 0.4, 2.0), 520.0, 1800.0);
        bearingRearThermalLimitK = clamp(materialThermalLimitK(bearingRearMaterial, 880.0) + 18.0 * clamp(bearingRearElementMm / 9.5, 0.4, 2.0), 520.0, 1800.0);

        double exhaustThermal = materialThermalLimitK(exhaustMaterial, 860.0);
        double exhaustGeo = clamp(
                Math.pow(clamp(exhaustPipeOuterMm, 10.0, 400.0) / 63.5, 0.24)
                        * Math.pow(clamp(exhaustPipeWallMm, 0.5, 40.0) / 1.6, 0.30)
                        * Math.pow(Math.max(0.1, exhaustLengthM) / 4.2, 0.10)
                        * Math.pow((Math.max(0.0, exhaustMufflerVolL) + 2.0) / 20.0, 0.10),
                0.55, 2.2
        );
        double exhaustLimitScale = clamp((exhaustThermal / 860.0) * exhaustGeo, 0.55, 2.4);
        gearboxThermalLimitK *= clamp(0.94 + 0.14 * exhaustLimitScale, 0.82, 1.42);
        differentialThermalLimitK *= clamp(0.93 + 0.16 * exhaustLimitScale, 0.80, 1.45);
        driveshaftThermalLimitK *= clamp(0.92 + 0.14 * exhaustLimitScale, 0.80, 1.42);

        tireFlBroken = tireFrBroken = tireRlBroken = tireRrBroken = false;
        suspensionFrontBroken = suspensionRearBroken = false;
        chassisBroken = false;
        clutchBroken = gearboxBroken = differentialBroken = driveshaftBroken = false;
        torqueConverterLockup01 = 0.0;
        torqueConverterBufferedNm = 0.0;
        axleFrontBroken = axleRearBroken = false;
        wheelBearingFrontBroken = wheelBearingRearBroken = false;
        brakeFrontBroken = brakeRearBroken = false;
        tireFlStress01 = tireFrStress01 = tireRlStress01 = tireRrStress01 = 0.0;
        tireFlOverload01 = tireFrOverload01 = tireRlOverload01 = tireRrOverload01 = 0.0;
        suspensionFrontStress01 = suspensionRearStress01 = chassisStress01 = 0.0;
        clutchStress01 = gearboxStress01 = differentialStress01 = driveshaftStress01 = 0.0;
        axleFrontStress01 = axleRearStress01 = 0.0;
        bearingFrontStress01 = bearingRearStress01 = 0.0;
        brakeFrontStress01 = brakeRearStress01 = 0.0;
        suspensionFrontOverload01 = suspensionRearOverload01 = 0.0;
        clutchOverload01 = gearboxOverload01 = differentialOverload01 = driveshaftOverload01 = 0.0;
        axleFrontOverload01 = axleRearOverload01 = 0.0;
        bearingFrontOverload01 = bearingRearOverload01 = 0.0;
        brakeFrontOverload01 = brakeRearOverload01 = 0.0;
    }

    public void setSurfaceMuScale(double muScale) {
        if (!Double.isFinite(muScale)) return;
        surfaceMuScaleOverride = clamp(muScale, 0.2, 2.0);
    }

    public void setTireSurfaceMuScales(double fl, double fr, double rl, double rr) {
        if (Double.isFinite(fl)) tireFlSurfaceMuScale = clamp(fl, 0.05, 3.0);
        if (Double.isFinite(fr)) tireFrSurfaceMuScale = clamp(fr, 0.05, 3.0);
        if (Double.isFinite(rl)) tireRlSurfaceMuScale = clamp(rl, 0.05, 3.0);
        if (Double.isFinite(rr)) tireRrSurfaceMuScale = clamp(rr, 0.05, 3.0);
    }

    public void resetTireSurfaceMuScales() {
        tireFlSurfaceMuScale = 1.0;
        tireFrSurfaceMuScale = 1.0;
        tireRlSurfaceMuScale = 1.0;
        tireRrSurfaceMuScale = 1.0;
    }

    public void setTractionControlEnabled(boolean enabled) {
        this.tractionControlEnabled = enabled;
    }

    public boolean isTractionControlEnabled() {
        return tractionControlEnabled;
    }

    public void setAbsEnabled(boolean enabled) {
        this.absEnabled = enabled;
    }

    public void setChironAssistProfile(boolean enabled) {
        this.chironAssistProfile = enabled;
    }

    public void setElectricDriveMode(boolean enabled) {
        this.electricDriveMode = enabled;
    }

    public void setChironTopSpeedMode(boolean enabled) {
        this.chironTopSpeedMode = enabled;
    }

    public boolean isChironTopSpeedMode() {
        return chironTopSpeedMode;
    }

    public void setSuspensionEnabled(boolean enabled) {
        this.suspensionEnabled = enabled;
        suspension.setEnabled(enabled);
    }

    public void setTcSlipThreshold(double slipRatio) {
        if (Double.isFinite(slipRatio)) {
            this.tcSlipThreshold = clamp(Math.abs(slipRatio), 0.02, 0.35);
        }
    }

    public void setAbsSlipThreshold(double slipRatio) {
        if (Double.isFinite(slipRatio)) {
            this.absSlipThreshold = clamp(Math.abs(slipRatio), 0.02, 0.35);
        }
    }

    /**
     * Steps the drivetrain and returns the signed load torque applied to the engine (Nm).
     * Positive torque opposes engine rotation (engine driving the wheels). Negative torque back-drives the engine.
     */
    public double step(double dtSeconds, double engineOmegaRadPerSec) {
        if (!Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return 0.0;
        if (!Double.isFinite(engineOmegaRadPerSec)) engineOmegaRadPerSec = 0.0;
        if (!Double.isFinite(wheelOmegaRadPerSec)) {
            wheelOmegaRadPerSec = vehicleSpeedMps / Math.max(1e-6, drivenWheelRadiusM());
        }
        suspension.setEnabled(suspensionEnabled);

        // Sub-step for stability when dt is large.
        double maxStep = 1.0 / 400.0;
        int steps = (int) Math.ceil(dtSeconds / maxStep);
        steps = Math.max(1, Math.min(20, steps));
        double subDt = dtSeconds / steps;
        double load = 0.0;
        double loadFirst = 0.0;
        double loadSum = 0.0;
        for (int i = 0; i < steps; i++) {
            load = stepOnce(subDt, engineOmegaRadPerSec);
            if (i == 0) loadFirst = load;
            loadSum += load;
        }
        double loadAvg = loadSum / steps;
        if (Math.signum(loadAvg) != Math.signum(loadFirst) && Math.abs(loadFirst) > 1e-9) {
            return loadFirst;
        }
        return loadAvg;
    }

    private double stepOnce(double dtSeconds, double engineOmegaRadPerSec) {
        if (!Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return 0.0;
        if (!Double.isFinite(engineOmegaRadPerSec)) engineOmegaRadPerSec = 0.0;
        double engineTorqueAvailNm = finiteOr(engineShaftTorqueAvailableNm, 0.0);
        lastTcReduction01 = 0.0;
        lastAbsReduction01 = 0.0;
        lastAbsFlReduction01 = 0.0;
        lastAbsFrReduction01 = 0.0;
        lastAbsRlReduction01 = 0.0;
        lastAbsRrReduction01 = 0.0;
        updateEngineTorqueAverage(engineShaftTorqueAvailableNm, dtSeconds);
        if (chassisBroken) {
            // Catastrophic chassis failure: vehicle is no longer mechanically operable.
            enforceCatastrophicChassisFailureState();
            immobilizeFromCatastrophicFailure();
            return 0.0;
        }

        // Shift/clutch behavior: during a shift, briefly open the clutch.
        if (!isCvtLike() && shiftTimer > 0.0) {
            shiftTimer = Math.max(0.0, shiftTimer - dtSeconds);
            double progress = 1.0 - shiftTimer / Math.max(1e-6, shiftDurationS);
            if (!pendingGearApplied && pendingGear != NO_PENDING_GEAR && progress >= 0.50) {
                if (canEngageGear(pendingGear)) gear = pendingGear;
                pendingGearApplied = true;
            }
            if (shiftTimer <= 1e-6) {
                pendingGear = NO_PENDING_GEAR;
                pendingGearApplied = false;
                shiftDurationS = 0.0;
            }
        }
        double shiftEngagement = 1.0;
        if (!isCvtLike() && shiftTimer > 0.0) {
            double progress = 1.0 - shiftTimer / Math.max(1e-6, shiftDurationS);
            // DCT-like overlap: unload around the midpoint, then re-engage.
            shiftEngagement = DualClutchTransmission.shiftEngagement(progress);
        }
        boolean useTorqueConverter = drivetrain.torqueConverterEnabled();
        // Launch behavior override:
        // for non-CVT automatics, 1st gear uses manual-style clutch dynamics.
        boolean tcManualFirstOverride = useTorqueConverter && !isCvtLike() && !electricDriveMode && gear <= 1;
        boolean useTorqueConverterEffective = useTorqueConverter && !tcManualFirstOverride;
        // Global brake->clutch override behavior:
        // any meaningful brake input fully decouples driveline from engine.
        // This applies to all vehicle types (manual, DCT, torque-converter, CVT-like, EV gearboxes).
        boolean brakeClutchOverride = brakePedal01 > 0.02;
        double brakeRelease01 = brakeClutchOverride ? 1.0 : 0.0;
        double clutchTarget = electricDriveMode
                ? 1.0
                : shiftEngagement * (useTorqueConverterEffective ? 1.0 : clutchPedal01) * (1.0 - brakeRelease01);
        if (useTorqueConverterEffective) {
            // Keep torque-converter coupling stateful (do not hard-reset each frame),
            // so anti-stall release can accumulate on automatics.
            double tcTarget = electricDriveMode ? 1.0 : clamp(1.0 - brakeRelease01, 0.0, 1.0);
            clutchEngagement01 = TorqueConverterCoupling.step(clutchEngagement01, tcTarget, dtSeconds);
        } else {
            torqueConverterLockup01 = Math.max(0.0, torqueConverterLockup01 - 8.0 * dtSeconds);
            torqueConverterBufferedNm += (0.0 - torqueConverterBufferedNm)
                    * (1.0 - Math.exp(-dtSeconds / 0.080));
            // Progressive engagement so clutch cannot "snap" fully in one frame.
            clutchEngagement01 = SingleClutchCoupling.step(clutchEngagement01, clutchTarget, dtSeconds);
        }
        if (brakeClutchOverride) {
            // Hard override: brake must fully release clutch immediately.
            clutchEngagement01 = 0.0;
            torqueConverterLockup01 = 0.0;
            torqueConverterBufferedNm = 0.0;
        }
        if (clutchBroken) {
            // Burned clutch can no longer transmit meaningful torque.
            clutchEngagement01 = Math.min(clutchEngagement01, 0.04);
        }
        double engineRpmNow = Math.max(0.0, engineOmegaRadPerSec * 60.0 / (2.0 * Math.PI));
        double idleTargetRpmGlobal = Math.max(450.0, engineIdleRpmTarget);
        double underIdle01Global = (!electricDriveMode)
                ? clamp((idleTargetRpmGlobal - engineRpmNow) / Math.max(1.0, idleTargetRpmGlobal), 0.0, 1.0)
                : 0.0;
        boolean clutchDisengagedByDriver = clutchPedal01 <= 0.10;
        boolean clutchAlreadyOpen = clutchEngagement01 <= 0.10;
        boolean antiStallAllowed = !clutchDisengagedByDriver && !clutchAlreadyOpen;
        if (!electricDriveMode && !brakeClutchOverride && antiStallAllowed && underIdle01Global > 1e-6) {
            // Active anti-stall release:
            // while RPM is below idle, keep reducing engagement every tick until RPM recovers.
            double releaseRatePerSec = (useTorqueConverter ? 9.0 : 7.0) + 18.0 * underIdle01Global;
            clutchEngagement01 = Math.max(0.05, clutchEngagement01 - releaseRatePerSec * dtSeconds);
        }
        if (!electricDriveMode && !useTorqueConverterEffective && !brakeClutchOverride && gear > 0
                && driverThrottle01 > 0.18 && handbrake01 < 0.05 && Math.abs(vehicleSpeedMps) < 18.0) {
            // Launch slip control for manual-style clutches. Without this, high-load/tall-gear
            // launches can drag peaky engines below idle, then the driveline spring backdrives the
            // tires. Slip enough to keep the motor near a plausible launch RPM, then fade out.
            double redlineRpm = Math.max(engineIdleRpmTarget + 1200.0, finiteOr(engineRedlineRpmTarget, 6700.0));
            double launchTargetRpm = clamp(
                    Math.max(engineIdleRpmTarget + 650.0, 0.34 * redlineRpm),
                    engineIdleRpmTarget + 450.0,
                    3600.0
            );
            double rpmShortfall01 = clamp(
                    (launchTargetRpm - engineRpmNow) / Math.max(1.0, launchTargetRpm - 0.55 * engineIdleRpmTarget),
                    0.0,
                    1.0
            );
            double speedFade01 = clamp((18.0 - Math.abs(vehicleSpeedMps)) / 18.0, 0.0, 1.0);
            double throttle01 = clamp((driverThrottle01 - 0.18) / 0.82, 0.0, 1.0);
            double launchCap = 1.0 - 0.72 * rpmShortfall01 * speedFade01 * throttle01;
            clutchEngagement01 = Math.min(clutchEngagement01, clamp(launchCap, 0.20, 1.0));
        }

        double totalRatio = gear < 0
                ? Math.max(1e-6, drivetrain.finalDrive()) // reverse gear is fixed 1:1 before final drive
                : (isCvtLike()
                ? cvtTotalRatioForStep(dtSeconds)
                : drivetrain.totalRatioForGear(gear));
        double gearSign = gear < 0 ? -1.0 : 1.0;
        totalRatio = Math.abs(totalRatio);
        if (totalRatio <= 1e-9 || clutchEngagement01 <= 1e-6) {
            lastClutchTorqueNm = 0.0;
            lastWheelTorqueNm = 0.0;
            lastSlipOmegaRadPerSec = 0.0;
            lastTractionUtilization01 = 0.0;
            // Driveline decoupled does not mean tires stop generating longitudinal/lateral force.
            // Keep per-wheel brake slip and yaw dynamics active while the engine is disconnected.
            double baseWeightN = vehicle.massKg() * 9.80665;
            double frontFrac = clamp(vehicle.staticFrontWeightFrac(), 0.0, 1.0);
            double frontLoad = baseWeightN * frontFrac + frontDownforceN(vehicleSpeedMps);
            double rearLoad = baseWeightN * (1.0 - frontFrac) + rearDownforceN(vehicleSpeedMps);
            rearLoad += airbrakeExtraDownforceN(vehicleSpeedMps, brakePedal01);
            double normalLoad = frontLoad + rearLoad;
            double transfer = longitudinalTransferN(normalLoad);
            frontLoad = clamp(frontLoad - transfer, 0.0, normalLoad);
            rearLoad = clamp(rearLoad + transfer, 0.0, normalLoad);
            lastFrontLoadN = frontLoad;
            lastRearLoadN = rearLoad;
            double brakeFrontBias = brakeBiasFront();
            double muEff = effectiveMu();
            double brakeForceFront = brakePedal01 * vehicle.brakeMaxForceN() * brakeFrontBias * brakeFade(brakeTempFrontK, true);
            double brakeForceRear = brakePedal01 * vehicle.brakeMaxForceN() * (1.0 - brakeFrontBias) * brakeFade(brakeTempRearK, false);
            brakeForceRear += computeHandbrakeRearForceN(dtSeconds, rearLoad, muEff, vehicleSpeedMps);
            if (brakeFrontBroken) brakeForceFront = 0.0;
            if (brakeRearBroken) brakeForceRear = 0.0;
            ensureWheelOmegasInitialized();
            double[] brakeCornerLoads = estimateCornerNormalLoads(frontLoad, rearLoad);
            BrakeSolve freewheelBrake = solvePerWheelBrakeForces(
                    dtSeconds, vehicleSpeedMps,
                    wheelOmegaFlRadPerSec * Math.max(1e-6, frontWheelRadiusM()),
                    wheelOmegaFrRadPerSec * Math.max(1e-6, frontWheelRadiusM()),
                    wheelOmegaRlRadPerSec * Math.max(1e-6, rearWheelRadiusM()),
                    wheelOmegaRrRadPerSec * Math.max(1e-6, rearWheelRadiusM()),
                    brakeCornerLoads[0], brakeCornerLoads[1], brakeCornerLoads[2], brakeCornerLoads[3], muEff,
                    Math.abs(steeringInput01), brakeForceFront, brakeForceRear
            );
            double vBeforeBrake = vehicleSpeedMps;
            double yawFront = yawRateRadPerSec * 0.5 * frontTrackWidthM();
            double yawRear = yawRateRadPerSec * 0.5 * rearTrackWidthM();
            double inertia = Math.max(0.05, vehicle.drivelineInertiaKgM2() / 4.0);
            double rf = frontWheelRadiusM();
            double rr = rearWheelRadiusM();
            double frontStiffness = frontTireStiffness();
            double rearStiffness = rearTireStiffness();
            WheelContact fl = solveWheelContact(wheelOmegaFlRadPerSec, vBeforeBrake - yawFront,
                    rf, inertia, 0.0, freewheelBrake.flN, freewheelBrake.capFlN, frontStiffness, dtSeconds);
            WheelContact fr = solveWheelContact(wheelOmegaFrRadPerSec, vBeforeBrake + yawFront,
                    rf, inertia, 0.0, freewheelBrake.frN, freewheelBrake.capFrN, frontStiffness, dtSeconds);
            WheelContact rl = solveWheelContact(wheelOmegaRlRadPerSec, vBeforeBrake - yawRear,
                    rr, inertia, 0.0, freewheelBrake.rlN, freewheelBrake.capRlN, rearStiffness, dtSeconds);
            WheelContact rearRight = solveWheelContact(wheelOmegaRrRadPerSec, vBeforeBrake + yawRear,
                    rr, inertia, 0.0, freewheelBrake.rrN, freewheelBrake.capRrN, rearStiffness, dtSeconds);
            wheelOmegaFlRadPerSec = fl.omega;
            wheelOmegaFrRadPerSec = fr.omega;
            wheelOmegaRlRadPerSec = rl.omega;
            wheelOmegaRrRadPerSec = rearRight.omega;
            double contactForce = fl.forceN + fr.forceN + rl.forceN + rearRight.forceN;
            lastDriveForceN = contactForce;
            double roadLoad = roadLoadForceN(vehicleSpeedMps);
            lastRoadLoadN = roadLoad;
            double longitudinalAccel = (contactForce - roadLoad * Math.signum(vBeforeBrake)) / vehicle.massKg();
            double accel = longitudinalAccel + lateralVelocityMps * yawRateRadPerSec;
            if (!Double.isFinite(accel)) accel = 0.0;
            if (!Double.isFinite(longitudinalAccel)) longitudinalAccel = 0.0;
            lastAccelMps2 = longitudinalAccel;
            suspension.updateLongitudinal(longitudinalAccel, dtSeconds, vehicle.wheelbaseM(), vehicle.cgHeightM());
            suspension.updateHeave(aeroDownforceN(vBeforeBrake), dtSeconds, vehicle.massKg());
            vehicleSpeedMps = clamp(vBeforeBrake + accel * dtSeconds, -250.0, 250.0);
            if (shouldClampServiceBrakeStop(vBeforeBrake, vehicleSpeedMps)) {
                vehicleSpeedMps = 0.0;
                slipRatioState = 0.0;
                slipRatioStateFl = slipRatioStateFr = slipRatioStateRl = slipRatioStateRr = 0.0;
            }
            if (vehicleSpeedMps == 0.0 && brakePedal01 > 0.05) {
                synchronizeWheelOmegasToVehicleSpeed();
            }
            wheelOmegaRadPerSec = transmissionWheelOmegaReference(driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01));
            double wheelLinear = wheelOmegaRadPerSec * drivenWheelRadiusM();
            lastSlipRatio = relaxSlipRatio((wheelLinear - vehicleSpeedMps)
                    / lowSpeedSlipReferenceMps(vehicleSpeedMps, wheelLinear), dtSeconds, vehicleSpeedMps);
            tcSlipObserver01 += (lastSlipRatio - tcSlipObserver01) * 0.45;
            tcSlipRateObserver *= Math.exp(-dtSeconds * 10.0);
            updateLateralDynamics(dtSeconds, vehicleSpeedMps, frontLoad, rearLoad, contactForce,
                    fl.forceN, fr.forceN, rl.forceN, rearRight.forceN, 0.0, 0.0, 0.0, 0.0);
            wheelOmegaRadPerSec = transmissionWheelOmegaReference(driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01));
            evaluateDrivelineMechanicalFailures(
                    dtSeconds, engineOmegaRadPerSec, wheelOmegaRadPerSec, 0.0, 0.0,
                    freewheelBrake.flN + freewheelBrake.frN, freewheelBrake.rlN + freewheelBrake.rrN, totalRatio
            );
            lastEngineOmegaRadPerSec = engineOmegaRadPerSec;
            return 0.0;
        }

        ensureWheelOmegasInitialized();
        double[] driveWForOmega = driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01);
        double wheelOmega = transmissionWheelOmegaReference(driveWForOmega);
        if (!Double.isFinite(wheelOmega)) wheelOmega = wheelOmegaRadPerSec;
        wheelOmegaRadPerSec = wheelOmega;
        double signedTotalRatio = totalRatio * gearSign;
        double drivelineOmegaAtEngine = wheelOmega * signedTotalRatio;
        double slipOmega = engineOmegaRadPerSec - drivelineOmegaAtEngine;
        boolean coastNoPedal = driverThrottle01 < 0.02 && brakePedal01 < 0.02 && handbrake01 < 0.02;
        if (!electricDriveMode && !useTorqueConverterEffective && clutchEngagement01 > 0.0) {
            double engineRpm = engineRpmNow;
            // Anti-bog clutch modulation: at low speed, limit engagement when RPM nears stall.
            double launch01 = clamp((14.0 - Math.abs(vehicleSpeedMps)) / 14.0, 0.0, 1.0);
            double rpmProtect01 = clamp((engineRpm - 700.0) / 900.0, 0.0, 1.0);
            if (slipOmega > 0.0 && launch01 > 0.0) {
                double antiBogCap = 1.0 - 0.80 * launch01 * (1.0 - rpmProtect01);
                antiBogCap = clamp(antiBogCap, 0.18, 1.0);
                clutchEngagement01 = Math.min(clutchEngagement01, antiBogCap);
            }
        }
        lastSlipOmegaRadPerSec = slipOmega;
        double vForSlip = vehicleSpeedMps;
        double wheelLinearForSlip = wheelOmega * Math.max(1e-6, drivenWheelRadiusM());
        double slipDenom = Math.max(1.0, Math.abs(vForSlip));
        lastSlipRatio = relaxSlipRatio((wheelLinearForSlip - vForSlip) / slipDenom, dtSeconds, vForSlip);

        boolean managedLaunch = !electricDriveMode && !drivetrain.torqueConverterEnabled() && !isCvtLike()
                && !isIndependentMultiUnitMode() && gear >= 1 && gear <= 2
                && driverThrottle01 > 0.65 && vehicleSpeedMps >= 0.0
                && brakePedal01 < 1e-4 && handbrake01 < 1e-4 && Math.abs(steeringInput01) < 0.15;
        double clutchTorque;
        if (managedLaunch) {
            // A launch clutch meters torque to hold the engine in its power band.
            // Use road speed for the target so a wheel-speed excursion cannot back-drive the engine.
            double coupledOmega = vehicleSpeedMps / drivenWheelRadiusM() * totalRatio;
            double launchRpm = Math.max(engineIdleRpmTarget + 500.0, 0.493 * engineRedlineRpmTarget);
            double targetOmega = Math.max(launchRpm * Math.PI / 30.0, coupledOmega * 1.045);
            double launchLoadNm = Math.max(0.0, engineTorqueAvailNm) + 7.0 * (engineOmegaRadPerSec - targetOmega);
            double cap = drivetrain.clutchCapacityNm() * clutchEngagement01 * clutchFade();
            clutchTorque = clamp(launchLoadNm, 0.0, cap);
            if (engineOmegaRadPerSec < coupledOmega) clutchTorque = 0.0;
            drivelineTwistRad *= Math.exp(-dtSeconds * 18.0);
            updateClutchTemp(Math.abs(clutchTorque * slipOmega), dtSeconds);
        } else if (useTorqueConverterEffective) {
            double capTc = drivetrain.clutchCapacityNm() * drivetrain.torqueConverterStallRatio();
            // Brake-driven coupling release for all torque-converter drivetrains.
            capTc *= clamp(1.0 - 0.96 * brakeRelease01, 0.02, 1.0);
            // Anti-stall release for torque-converter coupling near/below idle.
            double stallSoft01 = clamp(1.0 - underIdle01Global, 0.0, 1.0);
            double stallCoupling = clamp(0.02 + 0.98 * stallSoft01 * stallSoft01, 0.02, 1.0);
            capTc *= stallCoupling;
            double tcKeff = drivetrain.torqueConverterK() * (0.25 + 0.75 * stallSoft01 * stallSoft01);
            // Feed-forward engine torque so wheel drive authority scales with commanded shaft torque,
            // not only with slip-coupling error.
            double feedForwardNm = engineTorqueAvailNm * clamp(0.10 + 0.90 * clutchEngagement01, 0.0, 1.0);
            double tcTau = torqueConverterLockup01 > 0.60 ? 0.120 : 0.070;
            double tcAvgA = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tcTau));
            torqueConverterBufferedNm += (feedForwardNm - torqueConverterBufferedNm) * tcAvgA;
            if (hasActiveDriveDemand(engineShaftTorqueAvailableNm, gearSign)) {
                // The converter/lockup assembly damps pulse-to-pulse combustion variation.
                // Keep positive drive authority from disappearing on a single low-torque frame.
                torqueConverterBufferedNm = Math.max(torqueConverterBufferedNm, 0.72 * feedForwardNm);
            } else if (coastNoPedal) {
                torqueConverterBufferedNm += (feedForwardNm - torqueConverterBufferedNm)
                        * (1.0 - Math.exp(-dtSeconds / 0.045));
            }
            double slipRpmAbs = Math.abs(slipOmega) * 60.0 / (2.0 * Math.PI);
            double slipCouplingNm = slipOmega * tcKeff;
            double redlineRpmForConverter = Math.max(engineIdleRpmTarget + 1200.0, finiteOr(engineRedlineRpmTarget, 6700.0));
            double converterPowerBandRpm = Math.max(engineIdleRpmTarget + 900.0, 0.88 * redlineRpmForConverter);
            double powerBandShortfall01 = clamp(
                    (converterPowerBandRpm - engineRpmNow)
                            / Math.max(1.0, converterPowerBandRpm - engineIdleRpmTarget),
                    0.0,
                    1.0
            );
            double converterDriveDemand01 = hasActiveDriveDemand(engineTorqueAvailNm, gearSign)
                    ? clamp((driverThrottle01 - 0.18) / 0.82, 0.0, 1.0)
                    : 0.0;
            double positiveSlip01 = slipOmega > 0.0 ? clamp(slipRpmAbs / 2200.0, 0.0, 1.0) : 0.0;
            double bogUnlock01 = converterDriveDemand01 * powerBandShortfall01;
            double converterMultiplier01 = Math.max(positiveSlip01, bogUnlock01);
            double converterTorqueMultiplier = 1.0
                    + Math.max(0.0, drivetrain.torqueConverterStallRatio() - 1.0)
                    * converterMultiplier01
                    * (0.35 + 0.65 * converterDriveDemand01);
            double fluidFeedForwardNm = (0.70 * feedForwardNm + 0.30 * torqueConverterBufferedNm)
                    * converterTorqueMultiplier;
            double blendedTcNm = fluidFeedForwardNm + slipCouplingNm;
            if (coastNoPedal) {
                // Closed-throttle coast should not self-propel due slip-coupling oscillation.
                double ffMag = Math.abs(feedForwardNm);
                double coastCap = Math.max(120.0, ffMag + 180.0);
                blendedTcNm = clamp(blendedTcNm, -coastCap, coastCap);
                if (ffMag > 30.0 && Math.signum(blendedTcNm) != Math.signum(feedForwardNm)) {
                    blendedTcNm = Math.copySign(Math.min(120.0, 0.35 * ffMag), feedForwardNm);
                } else if (ffMag <= 30.0) {
                    blendedTcNm *= 0.20;
                }
            }
            // Launch coherence: near standstill under active drive request, do not let coupling
            // dynamics flip transmitted torque opposite to commanded drive direction.
            if (Math.abs(vehicleSpeedMps) < 1.4
                    && driverThrottle01 > 0.06
                    && brakePedal01 < 0.20
                    && Math.abs(feedForwardNm) > 40.0) {
                double minDriveNm = 0.18 * Math.abs(feedForwardNm);
                if (Math.signum(blendedTcNm) != Math.signum(feedForwardNm) && Math.abs(blendedTcNm) > minDriveNm) {
                    blendedTcNm = Math.copySign(minDriveNm, feedForwardNm);
                }
            }

            double speedAbs = Math.abs(vehicleSpeedMps);
            double throttle01 = clamp(driverThrottle01, 0.0, 1.0);
            double speedLock01 = isCvtLike()
                    ? clamp((speedAbs - 6.0) / 16.0, 0.0, 1.0)
                    : clamp((speedAbs - 10.0) / 18.0, 0.0, 1.0);
            double rpmLock01 = clamp((engineRpmNow - (idleTargetRpmGlobal + 250.0)) / 1100.0, 0.0, 1.0);
            double slipLock01 = 1.0 - clamp((slipRpmAbs - 850.0) / 2600.0, 0.0, 1.0);
            double shiftLock01 = (isCvtLike() || shiftTimer <= 1e-6) ? 1.0 : 0.0;
            double throttleLock01 = throttle01 > 0.03 ? (0.62 + 0.38 * throttle01) : 0.48;
            double lockupTarget01 = speedLock01 * rpmLock01 * slipLock01 * shiftLock01 * throttleLock01;
            double loadUnlock01 = Math.max(
                    converterDriveDemand01 * clamp((slipRpmAbs - 120.0) / 1100.0, 0.0, 1.0),
                    clamp(3.2 * bogUnlock01, 0.0, 1.0) * clamp((speedAbs - 8.0) / 28.0, 0.0, 1.0)
            );
            lockupTarget01 *= 1.0 - 0.85 * clamp(loadUnlock01, 0.0, 1.0);
            if (brakePedal01 > 0.02 || handbrake01 > 0.02 || gear <= 0 || clutchBroken) lockupTarget01 = 0.0;
            double lockRate = lockupTarget01 >= torqueConverterLockup01 ? 2.8 : 9.0;
            double lockDelta = lockupTarget01 - torqueConverterLockup01;
            double lockMaxDelta = lockRate * dtSeconds;
            if (Math.abs(lockDelta) <= lockMaxDelta) torqueConverterLockup01 = lockupTarget01;
            else torqueConverterLockup01 += Math.signum(lockDelta) * lockMaxDelta;
            torqueConverterLockup01 = clamp(torqueConverterLockup01, 0.0, 1.0);

            // Once the converter clutch is locked, torque transfer should be mostly mechanical.
            // Keep a small slip correction for synchronization, but do not let fluid slip cancel
            // large amounts of positive engine torque at speed.
            double lockCap = drivetrain.clutchCapacityNm() * clamp(0.40 + 0.60 * clutchEngagement01, 0.0, 1.0);
            double slipCorrectionCap = 80.0 + 0.28 * Math.abs(feedForwardNm);
            double lockSlipCorrectionNm = clamp(
                    slipOmega * Math.max(2.0, drivetrain.clutchSlipK() * 0.18),
                    -slipCorrectionCap,
                    slipCorrectionCap
            );
            double lockedFeedForwardNm = torqueConverterBufferedNm;
            if (hasActiveDriveDemand(engineShaftTorqueAvailableNm, gearSign)) {
                lockedFeedForwardNm = Math.max(lockedFeedForwardNm, 0.90 * feedForwardNm);
            }
            double lockedTcNm = clamp(lockedFeedForwardNm + lockSlipCorrectionNm, -lockCap, lockCap);
            if (hasActiveDriveDemand(engineTorqueAvailNm, gearSign)
                    && Math.signum(lockedTcNm) != Math.signum(gearSign)
                    && Math.abs(feedForwardNm) > 20.0) {
                lockedTcNm = Math.copySign(0.80 * Math.abs(feedForwardNm), gearSign);
            }
            double unlockedTcNm = clamp(blendedTcNm, -capTc, capTc);
            clutchTorque = (1.0 - torqueConverterLockup01) * unlockedTcNm + torqueConverterLockup01 * lockedTcNm;
            double combinedCap = Math.max(capTc, lockCap);
            clutchTorque = clamp(clutchTorque, -combinedCap, combinedCap);
            drivelineTwistRad *= Math.exp(-dtSeconds * 8.0);
        } else {
            // Driveline torsional compliance + viscous clutch:
            // captures launch/shift wind-up and release transients.
            double fade = clutchFade();
            double cap = drivetrain.clutchCapacityNm() * clutchEngagement01 * fade;
            drivelineTwistRad += slipOmega * dtSeconds;
            drivelineTwistRad = clamp(drivelineTwistRad, -0.28, 0.28);
            double twistSpringNm = drivelineTwistRad * drivelineTorsionalStiffnessNmPerRad();
            double twistDampNm = slipOmega * drivelineTorsionalDampingNmPerRadPerSec();
            double viscousNm = slipOmega * drivetrain.clutchSlipK();
            // Feed-forward engine torque through the clutch path, while retaining slip/twist coupling
            // for synchronization and driveline compliance transients.
            double feedForwardNm = engineTorqueAvailNm * clamp(clutchEngagement01, 0.0, 1.0);
            double blendedNm = feedForwardNm + viscousNm + twistSpringNm + twistDampNm;
            if (coastNoPedal) {
                // Closed-throttle coast should not self-propel due slip-coupling oscillation.
                double ffMag = Math.abs(feedForwardNm);
                double coastCap = Math.max(120.0, ffMag + 180.0);
                blendedNm = clamp(blendedNm, -coastCap, coastCap);
                if (ffMag > 30.0 && Math.signum(blendedNm) != Math.signum(feedForwardNm)) {
                    blendedNm = Math.copySign(Math.min(120.0, 0.35 * ffMag), feedForwardNm);
                } else if (ffMag <= 30.0) {
                    blendedNm *= 0.20;
                }
            }
            // Launch coherence: at very low road speed and positive drive demand, prevent
            // oscillatory sign reversals from viscous/spring terms from inverting wheel force.
            if (Math.abs(vehicleSpeedMps) < 1.4
                    && driverThrottle01 > 0.06
                    && brakePedal01 < 0.20
                    && Math.abs(feedForwardNm) > 40.0) {
                double minDriveNm = 0.18 * Math.abs(feedForwardNm);
                if (Math.signum(blendedNm) != Math.signum(feedForwardNm) && Math.abs(blendedNm) > minDriveNm) {
                    blendedNm = Math.copySign(minDriveNm, feedForwardNm);
                }
            }
            clutchTorque = clamp(blendedNm, -cap, cap);
            double unwind = clamp(Math.abs(clutchTorque) / Math.max(1e-6, cap), 0.0, 1.0);
            drivelineTwistRad *= Math.exp(-dtSeconds * (2.2 + 3.8 * unwind));
            updateClutchTemp(Math.abs(clutchTorque * slipOmega), dtSeconds);
        }

        // Engine sees opposite torque equal to clutch torque (positive opposes engine if engine is ahead).
        lastClutchTorqueNm = clutchTorque;

        double wheelTorque = clutchTorque * signedTotalRatio * vehicle.drivetrainEfficiency();
        // Simple driveline viscous loss (wheel-side).
        double lossTorque = drivetrain.drivelineLossNmPerRadPerSec() * Math.abs(wheelOmega);
        wheelTorque -= lossTorque * Math.signum(wheelOmega == 0.0 ? wheelTorque : wheelOmega);
        if (isCvtLike()) {
            // Corolla-style CVT creep at low speed with light/no brake.
            double v = Math.max(0.0, vehicleSpeedMps);
            if (driverThrottle01 < 0.08 && v < 2.2) {
                double creep01 = clamp((2.2 - v) / 2.2, 0.0, 1.0);
                double brakeGate = 1.0 - clamp(brakePedal01 / 0.20, 0.0, 1.0);
                double creepWheelTorqueNm = 90.0 * creep01 * brakeGate;
                wheelTorque = Math.max(wheelTorque, creepWheelTorqueNm);
            }
        }
        chironWheelTorqueFilteredNm = wheelTorque;
        if (hasActiveDriveDemand(engineTorqueAvailNm, gearSign) && Math.signum(wheelTorque) != Math.signum(gearSign)) {
            // Under positive driver demand, clutch/torsional synchronization may unload the driveline,
            // but it must not turn into powered braking. That creates launch oscillation and makes
            // light high-power cars feel like they are towing a massive load.
            double feedForwardWheelTorque = Math.max(0.0, engineTorqueAvailNm)
                    * Math.max(1e-6, totalRatio)
                    * Math.max(0.0, vehicle.drivetrainEfficiency())
                    * clamp(clutchEngagement01, 0.0, 1.0);
            wheelTorque = Math.copySign(0.55 * feedForwardWheelTorque, gearSign);
            drivelineTwistRad *= Math.exp(-dtSeconds * 18.0);
        }
        double limit = mechanicalWheelTorqueTransferLimitNm();
        if (Double.isFinite(limit) && limit > 0.0) {
            wheelTorque = clamp(wheelTorque, -limit, limit);
        }
        boolean standstillNoPedal = isStandstillNoPedalState(vehicleSpeedMps);
        if (standstillNoPedal) {
            // No-pedal standstill: do not inject idle/creep driveline torque into tire/slip solve.
            wheelTorque = 0.0;
        }

        // Precompute load terms used by per-wheel tire force, TC and ABS.
        double r = Math.max(1e-6, drivenWheelRadiusM());
        double rf = Math.max(1e-6, frontWheelRadiusM());
        double rr = Math.max(1e-6, rearWheelRadiusM());
        double v = vehicleSpeedMps;
        boolean holdSlipAtStandstill = shouldHoldStandstillSlipZero(v, wheelTorque);
        double baseWeightN = vehicle.massKg() * 9.80665;
        double frontFrac = clamp(vehicle.staticFrontWeightFrac(), 0.0, 1.0);
        double frontLoad = baseWeightN * frontFrac + frontDownforceN(v);
        double rearLoad = baseWeightN * (1.0 - frontFrac) + rearDownforceN(v);
        // Chiron rear wing airbrake: additional rear axle load under hard/high-speed braking.
        rearLoad += airbrakeExtraDownforceN(v, brakePedal01);
        double normalLoad = frontLoad + rearLoad;
        // Longitudinal weight transfer using suspension pitch response (filtered).
        double transfer = longitudinalTransferN(normalLoad);
        frontLoad = clamp(frontLoad - transfer, 0.0, normalLoad);
        rearLoad = clamp(rearLoad + transfer, 0.0, normalLoad);
        lastFrontLoadN = frontLoad;
        lastRearLoadN = rearLoad;

        double[] driveW = driveTorqueWeights(v, steeringApplied01);
        double[] cornerLoads = estimateCornerNormalLoads(frontLoad, rearLoad);
        double wheelInertia = Math.max(0.05, vehicle.drivelineInertiaKgM2() / 4.0);
        lastWheelTorqueNm = wheelTorque;
        double preTcWheelTorqueFl = wheelTorque * driveW[0];
        double preTcWheelTorqueFr = wheelTorque * driveW[1];
        double preTcWheelTorqueRl = wheelTorque * driveW[2];
        double preTcWheelTorqueRr = wheelTorque * driveW[3];
        double halfTrackFrontForLong = 0.5 * frontTrackWidthM();
        double halfTrackRearForLong = 0.5 * rearTrackWidthM();
        double vFlLong = v - yawRateRadPerSec * halfTrackFrontForLong;
        double vFrLong = v + yawRateRadPerSec * halfTrackFrontForLong;
        double vRlLong = v - yawRateRadPerSec * halfTrackRearForLong;
        double vRrLong = v + yawRateRadPerSec * halfTrackRearForLong;
        double predictedWheelOmegaFl = wheelOmegaFlRadPerSec + preTcWheelTorqueFl / wheelInertia * dtSeconds;
        double predictedWheelOmegaFr = wheelOmegaFrRadPerSec + preTcWheelTorqueFr / wheelInertia * dtSeconds;
        double predictedWheelOmegaRl = wheelOmegaRlRadPerSec + preTcWheelTorqueRl / wheelInertia * dtSeconds;
        double predictedWheelOmegaRr = wheelOmegaRrRadPerSec + preTcWheelTorqueRr / wheelInertia * dtSeconds;
        double wheelLinearFl = (managedLaunch ? wheelOmegaFlRadPerSec : predictedWheelOmegaFl) * rf;
        double wheelLinearFr = (managedLaunch ? wheelOmegaFrRadPerSec : predictedWheelOmegaFr) * rf;
        double wheelLinearRl = (managedLaunch ? wheelOmegaRlRadPerSec : predictedWheelOmegaRl) * rr;
        double wheelLinearRr = (managedLaunch ? wheelOmegaRrRadPerSec : predictedWheelOmegaRr) * rr;
        double slipFl = holdSlipAtStandstill ? relaxSlipRatioWheel(0, 0.0, dtSeconds, vFlLong)
                : relaxSlipRatioWheel(0, (wheelLinearFl - vFlLong) / lowSpeedSlipReferenceMps(vFlLong, wheelLinearFl), dtSeconds, vFlLong);
        double slipFr = holdSlipAtStandstill ? relaxSlipRatioWheel(1, 0.0, dtSeconds, vFrLong)
                : relaxSlipRatioWheel(1, (wheelLinearFr - vFrLong) / lowSpeedSlipReferenceMps(vFrLong, wheelLinearFr), dtSeconds, vFrLong);
        double slipRl = holdSlipAtStandstill ? relaxSlipRatioWheel(2, 0.0, dtSeconds, vRlLong)
                : relaxSlipRatioWheel(2, (wheelLinearRl - vRlLong) / lowSpeedSlipReferenceMps(vRlLong, wheelLinearRl), dtSeconds, vRlLong);
        double slipRr = holdSlipAtStandstill ? relaxSlipRatioWheel(3, 0.0, dtSeconds, vRrLong)
                : relaxSlipRatioWheel(3, (wheelLinearRr - vRrLong) / lowSpeedSlipReferenceMps(vRrLong, wheelLinearRr), dtSeconds, vRrLong);
        if (!isIndependentMultiUnitMode() && !hasPositiveMotorDriveDemand(engineTorqueAvailNm, wheelTorque)) {
            if (slipFl > 0.0 && driveW[0] > 1e-6) slipFl = slipRatioStateFl = 0.0;
            if (slipFr > 0.0 && driveW[1] > 1e-6) slipFr = slipRatioStateFr = 0.0;
            if (slipRl > 0.0 && driveW[2] > 1e-6) slipRl = slipRatioStateRl = 0.0;
            if (slipRr > 0.0 && driveW[3] > 1e-6) slipRr = slipRatioStateRr = 0.0;
        }
        double drivenSlipWeight = Math.max(1e-9, driveW[0] + driveW[1] + driveW[2] + driveW[3]);
        double slipRatio = (driveW[0] * slipFl + driveW[1] * slipFr + driveW[2] * slipRl + driveW[3] * slipRr) / drivenSlipWeight;
        if (!Double.isFinite(slipRatio)) slipRatio = 0.25 * (slipFl + slipFr + slipRl + slipRr);
        lastSlipRatio = slipRatio;
        slipRatioState = slipRatio;
        double prevSlipObs = tcSlipObserver01;
        double slipObsTau = 0.060;
        double slipObsA = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, slipObsTau));
        tcSlipObserver01 += (slipRatio - tcSlipObserver01) * slipObsA;
        double slipRateNow = (tcSlipObserver01 - prevSlipObs) / Math.max(1e-6, dtSeconds);
        tcSlipRateObserver += (slipRateNow - tcSlipRateObserver) * 0.18;
        if (!Double.isFinite(tcSlipObserver01)) tcSlipObserver01 = slipRatio;
        if (!Double.isFinite(tcSlipRateObserver)) tcSlipRateObserver = 0.0;
        double frontDriveFrac = clamp(driveW[0] + driveW[1], 0.0, 1.0);
        double rearDriveFrac = clamp(driveW[2] + driveW[3], 0.0, 1.0);
        double drivenLoad = frontLoad * frontDriveFrac + rearLoad * rearDriveFrac;
        double muEff = effectiveMu();
        double drivelineFailureGripScale = drivelineGripScaleForFailures();
        double maxForce = muAtLoad(muEff * tireMuScaleForWheel(0, cornerLoads[0], v), cornerLoads[0]) * cornerLoads[0] * driveW[0]
                + muAtLoad(muEff * tireMuScaleForWheel(1, cornerLoads[1], v), cornerLoads[1]) * cornerLoads[1] * driveW[1]
                + muAtLoad(muEff * tireMuScaleForWheel(2, cornerLoads[2], v), cornerLoads[2]) * cornerLoads[2] * driveW[2]
                + muAtLoad(muEff * tireMuScaleForWheel(3, cornerLoads[3], v), cornerLoads[3]) * cornerLoads[3] * driveW[3];
        maxForce *= drivelineFailureGripScale;

        double steerMag = Math.abs(steeringApplied01);
        double speed01 = clamp(v / 95.0, 0.0, 1.0);
        double drivenWheels = 0.0;
        if (driveW[0] > 1e-6) drivenWheels += 1.0;
        if (driveW[1] > 1e-6) drivenWheels += 1.0;
        if (driveW[2] > 1e-6) drivenWheels += 1.0;
        if (driveW[3] > 1e-6) drivenWheels += 1.0;
        if (drivenWheels < 1.0) drivenWheels = 2.0;
        double drivenWheelLoadN = drivenLoad / Math.max(1.0, drivenWheels);
        double gripTorquePerDrivenWheelNm = muEff * Math.max(1.0, drivenWheelLoadN) * r;
        double torquePerDrivenWheelNm = Math.abs(wheelTorque) / Math.max(1.0, drivenWheels);
        double torqueDemand01 = gripTorquePerDrivenWheelNm > 1e-6
                ? clamp(torquePerDrivenWheelNm / gripTorquePerDrivenWheelNm, 0.0, 3.0)
                : 0.0;

        // Grip-aware torque allocation: cap total drive torque by per-wheel friction-circle budget.
        if (tractionControlEnabled && wheelTorque > 0.0) {
            double tcTorqueCap = driveTorqueGripCapNm(frontLoad, rearLoad, muEff, r);
            double launch01 = clamp((22.0 - v) / 22.0, 0.0, 1.0);
            double targetFrac = clamp(0.96 - 0.03 * launch01, 0.90, 0.99);
            wheelTorque = Math.min(wheelTorque, tcTorqueCap * targetFrac);
        }

        double wheelTorqueFl = wheelTorque * driveW[0];
        double wheelTorqueFr = wheelTorque * driveW[1];
        double wheelTorqueRl = wheelTorque * driveW[2];
        double wheelTorqueRr = wheelTorque * driveW[3];

        // Traction control: reduce wheel torque if slip exceeds threshold (drive only).
        double tcSlipTarget = tcSlipThreshold;
        tcControlState01 = Math.max(0.0, tcControlState01 - dtSeconds * 2.8);
        double tcSignal = tcSlipObserver01 + 0.012 * Math.max(0.0, tcSlipRateObserver);
        if (tractionControlEnabled && tcSignal > tcSlipTarget && wheelTorque > 0.0) {
            double over = (tcSignal - tcSlipTarget) / Math.max(1e-6, tcSlipTarget);
            tcControlState01 = clamp(tcControlState01 + dtSeconds * (1.8 + 2.4 * over), 0.0, 1.0);
            double scale = clamp(tcSlipTarget / Math.max(1e-6, tcSignal), 0.2, 1.0);
            scale = Math.min(scale, 1.0 - tcControlState01 * 0.55);
            scale = clamp(scale, 0.12, 1.0);
            lastTcReduction01 = Math.max(lastTcReduction01, clamp(1.0 - scale, 0.0, 1.0));
            if (managedLaunch) {
                wheelTorqueFl *= scale;
                wheelTorqueFr *= scale;
                wheelTorqueRl *= scale;
                wheelTorqueRr *= scale;
            }
        }

        // Axle-specific brakes with thermal fade; solved once and reused by both longitudinal and lateral paths.
        double brakeFrontBias = brakeBiasFront();
        double brakeForceFront = brakePedal01 * vehicle.brakeMaxForceN() * brakeFrontBias;
        double brakeForceRear = brakePedal01 * vehicle.brakeMaxForceN() * (1.0 - brakeFrontBias);
        // Rear parking brake is traction-capped and rate-limited to avoid impossible one-frame torsion spikes.
        double handbrakeRearForce = computeHandbrakeRearForceN(dtSeconds, rearLoad, muEff, v);
        brakeForceRear += handbrakeRearForce;
        double brakeFadeFront = brakeFade(brakeTempFrontK, true);
        double brakeFadeRear = brakeFade(brakeTempRearK, false);
        brakeForceFront *= brakeFadeFront;
        brakeForceRear *= brakeFadeRear;
        if (brakeFrontBroken) brakeForceFront = 0.0;
        if (brakeRearBroken) brakeForceRear = 0.0;
        updateBrakeTemps(brakeForceFront, brakeForceRear, v, dtSeconds);
        BrakeSolve brakeSolve = solvePerWheelBrakeForces(
                dtSeconds, v, wheelLinearFl, wheelLinearFr, wheelLinearRl, wheelLinearRr,
                cornerLoads[0], cornerLoads[1], cornerLoads[2], cornerLoads[3], muEff, steerMag, brakeForceFront, brakeForceRear
        );
        double brakeForceFrontEff = brakeSolve.flN + brakeSolve.frN;
        double brakeForceRearEff = brakeSolve.rlN + brakeSolve.rrN;
        double fzFlLong = cornerLoads[0];
        double fzFrLong = cornerLoads[1];
        double fzRlLong = cornerLoads[2];
        double fzRrLong = cornerLoads[3];
        double muFlLong = muAtLoad(effectiveMu() * tireMuScaleForWheel(0, fzFlLong, v), fzFlLong);
        double muFrLong = muAtLoad(effectiveMu() * tireMuScaleForWheel(1, fzFrLong, v), fzFrLong);
        double muRlLong = muAtLoad(effectiveMu() * tireMuScaleForWheel(2, fzRlLong, v), fzRlLong);
        double muRrLong = muAtLoad(effectiveMu() * tireMuScaleForWheel(3, fzRrLong, v), fzRrLong);
        if (isFrontAxleTractionUnavailable()) {
            muFlLong = 0.0;
            muFrLong = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            muRlLong = 0.0;
            muRrLong = 0.0;
        }
        double fxFlDrive;
        double fxFrDrive;
        double fxRlDrive;
        double fxRrDrive;
        if (managedLaunch) {
            WheelContact fl = solveWheelContact(wheelOmegaFlRadPerSec, vFlLong, rf, wheelInertia,
                    wheelTorqueFl, brakeSolve.flN, brakeSolve.capFlN * drivelineFailureGripScale, frontTireStiffness(), dtSeconds);
            WheelContact fr = solveWheelContact(wheelOmegaFrRadPerSec, vFrLong, rf, wheelInertia,
                    wheelTorqueFr, brakeSolve.frN, brakeSolve.capFrN * drivelineFailureGripScale, frontTireStiffness(), dtSeconds);
            WheelContact rl = solveWheelContact(wheelOmegaRlRadPerSec, vRlLong, rr, wheelInertia,
                    wheelTorqueRl, brakeSolve.rlN, brakeSolve.capRlN * drivelineFailureGripScale, rearTireStiffness(), dtSeconds);
            WheelContact rearRight = solveWheelContact(wheelOmegaRrRadPerSec, vRrLong, rr, wheelInertia,
                    wheelTorqueRr, brakeSolve.rrN, brakeSolve.capRrN * drivelineFailureGripScale, rearTireStiffness(), dtSeconds);
            wheelOmegaFlRadPerSec = fl.omega;
            wheelOmegaFrRadPerSec = fr.omega;
            wheelOmegaRlRadPerSec = rl.omega;
            wheelOmegaRrRadPerSec = rearRight.omega;
            fxFlDrive = fl.forceN;
            fxFrDrive = fr.forceN;
            fxRlDrive = rl.forceN;
            fxRrDrive = rearRight.forceN;
        } else {
            fxFlDrive = standstillNoPedal ? 0.0 : wheelLongitudinalForce(slipFl, fzFlLong, muFlLong, frontTireStiffness(), wheelTorqueFl, rf, driveW[0], drivelineFailureGripScale, v, gearSign);
            fxFrDrive = standstillNoPedal ? 0.0 : wheelLongitudinalForce(slipFr, fzFrLong, muFrLong, frontTireStiffness(), wheelTorqueFr, rf, driveW[1], drivelineFailureGripScale, v, gearSign);
            fxRlDrive = standstillNoPedal ? 0.0 : wheelLongitudinalForce(slipRl, fzRlLong, muRlLong, rearTireStiffness(), wheelTorqueRl, rr, driveW[2], drivelineFailureGripScale, v, gearSign);
            fxRrDrive = standstillNoPedal ? 0.0 : wheelLongitudinalForce(slipRr, fzRrLong, muRrLong, rearTireStiffness(), wheelTorqueRr, rr, driveW[3], drivelineFailureGripScale, v, gearSign);
        }
        double tireForce = clampNoPedalPropulsiveForce(fxFlDrive + fxFrDrive + fxRlDrive + fxRrDrive, v);
        lastDriveForceN = tireForce;
        lastTractionUtilization01 = standstillNoPedal
                ? 0.0
                : (maxForce > 1e-6 ? Math.abs(tireForce) / maxForce : 0.0);

        if (!managedLaunch) {
            // Wheel dynamics.
            if (holdSlipAtStandstill && Math.abs(tireForce) < 250.0) {
                // Prevent idle/no-demand wheel spin at standstill from creating artificial slip.
                wheelTorqueFl = 0.0;
                wheelTorqueFr = 0.0;
                wheelTorqueRl = 0.0;
                wheelTorqueRr = 0.0;
            }
            double wheelAlphaFl = (wheelTorqueFl - brakeSolve.flN * rf - fxFlDrive * rf) / wheelInertia;
            double wheelAlphaFr = (wheelTorqueFr - brakeSolve.frN * rf - fxFrDrive * rf) / wheelInertia;
            double wheelAlphaRl = (wheelTorqueRl - brakeSolve.rlN * rr - fxRlDrive * rr) / wheelInertia;
            double wheelAlphaRr = (wheelTorqueRr - brakeSolve.rrN * rr - fxRrDrive * rr) / wheelInertia;
            if (!Double.isFinite(wheelAlphaFl)) wheelAlphaFl = 0.0;
            if (!Double.isFinite(wheelAlphaFr)) wheelAlphaFr = 0.0;
            if (!Double.isFinite(wheelAlphaRl)) wheelAlphaRl = 0.0;
            if (!Double.isFinite(wheelAlphaRr)) wheelAlphaRr = 0.0;
            wheelOmegaFlRadPerSec = clamp(wheelOmegaFlRadPerSec + wheelAlphaFl * dtSeconds, -4_000.0, 4_000.0);
            wheelOmegaFrRadPerSec = clamp(wheelOmegaFrRadPerSec + wheelAlphaFr * dtSeconds, -4_000.0, 4_000.0);
            wheelOmegaRlRadPerSec = clamp(wheelOmegaRlRadPerSec + wheelAlphaRl * dtSeconds, -4_000.0, 4_000.0);
            wheelOmegaRrRadPerSec = clamp(wheelOmegaRrRadPerSec + wheelAlphaRr * dtSeconds, -4_000.0, 4_000.0);
        }
        if (holdSlipAtStandstill && Math.abs(tireForce) < 250.0) {
            synchronizeWheelOmegasToVehicleSpeed();
            slipRatioState = 0.0;
            slipRatioStateFl = slipRatioStateFr = slipRatioStateRl = slipRatioStateRr = 0.0;
            lastSlipRatio = 0.0;
        }
        wheelOmegaRadPerSec = transmissionWheelOmegaReference(driveW);

        // Update vehicle speed from net longitudinal force (tire force minus road load).
        double roadLoad = roadLoadForceN(v);
        lastRoadLoadN = roadLoad;
        double escBrakeForce = 0.0;
        lastEscReduction01 = Math.max(0.0, lastEscReduction01 - dtSeconds * 5.0);
        double longitudinalAccel = (tireForce - (roadLoad + escBrakeForce) * Math.signum(v == 0.0 ? tireForce : v)) / Math.max(1e-6, vehicle.massKg());
        double accel = longitudinalAccel;
        // Body-frame coupling: u_dot includes +v_lat * yaw_rate.
        accel += lateralVelocityMps * yawRateRadPerSec;
        if (!Double.isFinite(accel)) accel = 0.0;
        if (!Double.isFinite(longitudinalAccel)) longitudinalAccel = 0.0;
        lastAccelMps2 = longitudinalAccel;
        suspension.updateLongitudinal(longitudinalAccel, dtSeconds, vehicle.wheelbaseM(), vehicle.cgHeightM());
        suspension.updateHeave(aeroDownforceN(v), dtSeconds, vehicle.massKg());
        double vBeforeUpdate = v;
        v = v + accel * dtSeconds;
        if (shouldClampServiceBrakeStop(vBeforeUpdate, v)) {
            v = 0.0;
            slipRatioState = 0.0;
            slipRatioStateFl = slipRatioStateFr = slipRatioStateRl = slipRatioStateRr = 0.0;
        }
        vehicleSpeedMps = clamp(v, -250.0, 250.0);
        if (v == 0.0 && brakePedal01 > 0.05 && driverThrottle01 < 0.05 && handbrake01 < 0.05) {
            synchronizeWheelOmegasToVehicleSpeed();
        }
        updateLateralDynamics(dtSeconds, v, frontLoad, rearLoad, tireForce,
                fxFlDrive, fxFrDrive, fxRlDrive, fxRrDrive,
                brakeSolve.flN, brakeSolve.frN, brakeSolve.rlN, brakeSolve.rrN);
        evaluateDrivelineMechanicalFailures(
                dtSeconds, engineOmegaRadPerSec, wheelOmegaRadPerSec, lastWheelTorqueNm, lastClutchTorqueNm,
                brakeForceFrontEff, brakeForceRearEff, totalRatio
        );

        lastEngineOmegaRadPerSec = engineOmegaRadPerSec;
        return stabilizedEngineLoad(clutchTorque, engineOmegaRadPerSec);
    }

    private void coastVehicle(double dtSeconds, double driveForceN, double brakeForceN) {
        double v = vehicleSpeedMps;
        double roadLoad = roadLoadForceN(v) + brakeForceN;
        lastRoadLoadN = roadLoad;

        // Effective mass includes wheel/driveline rotational inertia: J/r^2.
        double r = Math.max(1e-6, drivenWheelRadiusM());
        double equivMass = vehicle.massKg() + vehicle.drivelineInertiaKgM2() / (r * r);
        double longitudinalAccel = (driveForceN - roadLoad * Math.signum(v == 0.0 ? driveForceN : v)) / Math.max(1e-6, equivMass);
        double accel = longitudinalAccel;
        // Preserve body-frame momentum coupling while coasting/freewheeling.
        accel += lateralVelocityMps * yawRateRadPerSec;
        if (!Double.isFinite(accel)) accel = 0.0;
        if (!Double.isFinite(longitudinalAccel)) longitudinalAccel = 0.0;
        lastAccelMps2 = longitudinalAccel;
        suspension.updateLongitudinal(longitudinalAccel, dtSeconds, vehicle.wheelbaseM(), vehicle.cgHeightM());
        suspension.updateHeave(aeroDownforceN(v), dtSeconds, vehicle.massKg());
        v = v + accel * dtSeconds;
        vehicleSpeedMps = clamp(v, -250.0, 250.0);
    }

    private double clampNoPedalPropulsiveForce(double tireForceN, double speedMps) {
        boolean noPedal = driverThrottle01 < 0.02 && brakePedal01 < 0.02 && handbrake01 < 0.02;
        if (!noPedal || gear == 0) return tireForceN;
        if (Math.abs(speedMps) < 0.35) {
            // No-pedal standstill should not self-propel from driveline artifacts.
            return 0.0;
        }
        // With no pedal input and no grade model, driveline force must oppose motion.
        if (Math.signum(tireForceN) == Math.signum(speedMps)) return 0.0;
        return tireForceN;
    }

    private boolean shouldHoldStandstillSlipZero(double speedMps, double wheelTorqueNm) {
        boolean noPedal = driverThrottle01 < 0.02 && brakePedal01 < 0.02 && handbrake01 < 0.02;
        if (!noPedal) return false;
        if (Math.abs(speedMps) >= 0.35) return false;
        // In very low-demand standstill states, contact-patch slip should settle to zero.
        return Math.abs(wheelTorqueNm) < 65.0;
    }

    private boolean shouldClampServiceBrakeStop(double beforeMps, double afterMps) {
        if (brakePedal01 <= 0.05 || driverThrottle01 >= 0.05 || handbrake01 >= 0.05) return false;
        if (Math.abs(beforeMps) < 0.35) return Math.abs(afterMps) < 2.0;
        double beforeSign = Math.signum(beforeMps);
        double afterSign = Math.signum(afterMps);
        return afterSign != 0.0 && afterSign != beforeSign;
    }

    private boolean isStandstillNoPedalState(double speedMps) {
        return driverThrottle01 < 0.02
                && brakePedal01 < 0.02
                && handbrake01 < 0.02
                && Math.abs(speedMps) < 0.35;
    }

    private boolean isIndependentMultiUnitMode() {
        return runtimeDriveTorqueDistribution != null;
    }

    private boolean hasPositiveMotorDriveDemand(double engineTorqueAvailNm, double wheelTorqueNm) {
        if (driverThrottle01 < 0.02) return false;
        // Keep this threshold low enough for small-displacement engines (e.g., karts),
        // while still filtering idle/coast numerical noise.
        return engineTorqueAvailNm > 3.0 && wheelTorqueNm > 5.0;
    }

    private boolean hasActiveDriveDemand(double engineTorqueAvailNm, double gearSign) {
        if (gear == 0) return false;
        if (driverThrottle01 < 0.06 || brakePedal01 > 0.05 || handbrake01 > 0.05) return false;
        if (!Double.isFinite(gearSign) || Math.abs(gearSign) < 0.5) return false;
        // Keep this threshold above idle noise while still covering small engines.
        return engineTorqueAvailNm > 10.0;
    }

    private void integrateUnforcedLateralYaw(double dtSeconds) {
        if (!Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return;
        if (!rotationalMotionEnabled) {
            resetRotationalDynamicsState();
            return;
        }
        double v = Math.abs(vehicleSpeedMps);
        // With negligible tire forcing, lateral/yaw states decay due to scrub and brake-induced damping.
        double latDamp = 0.15 + 0.010 * v + 1.25 * brakePedal01;
        double yawDamp = 0.12 + 0.012 * v + 2.40 * brakePedal01;
        if (treadContactMode) {
            latDamp *= treadYawDampingScale;
            yawDamp *= treadYawDampingScale;
        }
        lateralVelocityMps *= Math.exp(-dtSeconds * latDamp);
        yawRateRadPerSec *= Math.exp(-dtSeconds * yawDamp);
        if (!Double.isFinite(lateralVelocityMps)) lateralVelocityMps = 0.0;
        if (!Double.isFinite(yawRateRadPerSec)) yawRateRadPerSec = 0.0;
        if (v < 0.5) {
            // Near standstill, contact patch scrub rapidly extinguishes residual yaw.
            double k = Math.exp(-dtSeconds * (6.0 + 8.0 * brakePedal01));
            yawRateRadPerSec *= k;
            lateralVelocityMps *= k;
            if (Math.abs(yawRateRadPerSec) < 0.005) yawRateRadPerSec = 0.0;
            if (Math.abs(lateralVelocityMps) < 0.005) lateralVelocityMps = 0.0;
        }
        yawRateRadPerSec = clamp(yawRateRadPerSec, -MAX_ABS_YAW_RATE_RAD_PER_SEC, MAX_ABS_YAW_RATE_RAD_PER_SEC);
        lastLateralForceN = 0.0;
        lastYawRateRadPerSec = yawRateRadPerSec;
    }

    private double roadLoadForceN(double speedMps) {
        return frontRoadLoadForceN(speedMps) + rearRoadLoadForceN(speedMps);
    }

    private double frontRoadLoadForceN(double speedMps) {
        double g = 9.80665;
        double v = Math.abs(speedMps);
        double frontWeightFrac = clamp(vehicle.staticFrontWeightFrac(), 0.0, 1.0);
        double fRoll = vehicle.rollingResistanceCoeff() * vehicle.massKg() * g * frontWeightFrac;
        if (treadContactMode) {
            fRoll *= treadRollingResistanceScale;
            fRoll += 0.24 * frontWeightFrac * vehicle.massKg() * clamp(v / 55.0, 0.0, 4.0);
        }
        if (wheelBearingFrontBroken) {
            double bind = frontWeightFrac * vehicle.massKg() * g * 0.18;
            double viscous = 1800.0 * clamp(v / 80.0, 0.0, 3.0);
            fRoll += bind + viscous;
        }
        double fAero = 0.5 * vehicle.airDensityKgPerM3() * dragCdAEffective(speedMps) * v * v;
        return fRoll + fAero * frontDragBalance01(speedMps);
    }

    private double rearRoadLoadForceN(double speedMps) {
        double g = 9.80665;
        double v = Math.abs(speedMps);
        double rearWeightFrac = 1.0 - clamp(vehicle.staticFrontWeightFrac(), 0.0, 1.0);
        double fRoll = vehicle.rollingResistanceCoeff() * vehicle.massKg() * g * rearWeightFrac;
        if (treadContactMode) {
            fRoll *= treadRollingResistanceScale;
            fRoll += 0.24 * rearWeightFrac * vehicle.massKg() * clamp(v / 55.0, 0.0, 4.0);
        }
        if (wheelBearingRearBroken) {
            double bind = rearWeightFrac * vehicle.massKg() * g * 0.18;
            double viscous = 1800.0 * clamp(v / 80.0, 0.0, 3.0);
            fRoll += bind + viscous;
        }
        double fAero = 0.5 * vehicle.airDensityKgPerM3() * dragCdAEffective(speedMps) * v * v;
        return fRoll + fAero * (1.0 - frontDragBalance01(speedMps));
    }

    private double staticFrontLoadN(double totalLoadN) {
        double frac = clamp(vehicle.staticFrontWeightFrac(), 0.0, 1.0);
        return totalLoadN * frac;
    }

    private double longitudinalTransferN(double totalNormalLoadN) {
        double longAccel = suspensionEnabled ? suspension.getFilteredLongAccelMps2() : lastAccelMps2;
        if (!Double.isFinite(longAccel)) longAccel = lastAccelMps2;
        // Positive acceleration transfers load rearward; braking transfers it forward.
        double transfer = vehicle.massKg() * longAccel * vehicle.cgHeightM()
                / Math.max(1e-6, vehicle.wheelbaseM());
        if (longAccel < -0.15) {
            transfer *= (1.0 - 0.68 * clamp(tuningAntiDive01, 0.0, 0.95));
        } else if (longAccel > 0.15) {
            transfer *= (1.0 - 0.68 * clamp(tuningAntiSquat01, 0.0, 0.95));
        }
        return clamp(transfer, -0.32 * totalNormalLoadN, 0.32 * totalNormalLoadN);
    }

    private double aeroDownforceN(double speedMps) {
        if (speedMps <= 0.0) return 0.0;
        double v = speedMps;
        double base = 0.5 * vehicle.airDensityKgPerM3() * downforceCdAEffective(v) * v * v;
        // Simple ride-height coupling proxy.
        double heaveM = suspension.getHeaveM();
        double rideScale = clamp(1.0 + (-heaveM) * 1.0, 0.95, 1.08);
        return base * rideScale;
    }

    private double frontDownforceN(double speedMps) {
        return aeroDownforceN(speedMps) * frontDownforceBalance01(speedMps);
    }

    private double rearDownforceN(double speedMps) {
        return aeroDownforceN(speedMps) * (1.0 - frontDownforceBalance01(speedMps));
    }

    private double frontDragBalance01(double speedMps) {
        if (Double.isFinite(tuningFrontDragFraction01)) return clamp(tuningFrontDragFraction01, 0.05, 0.95);
        return frontAeroBalance01(speedMps);
    }

    private double frontDownforceBalance01(double speedMps) {
        if (Double.isFinite(tuningFrontDownforceFraction01)) return clamp(tuningFrontDownforceFraction01, 0.05, 0.95);
        return frontAeroBalance01(speedMps);
    }

    private double frontAeroBalance01(double speedMps) {
        double baseFront = clamp(vehicle.staticFrontWeightFrac(), 0.30, 0.78);
        double speed01 = clamp(Math.abs(speedMps) / 95.0, 0.0, 1.0);
        // High speed aero balance should shift rearward for straight-line stability.
        double rearwardShift = switch (vehicle.driveType()) {
            case FWD -> 0.03 * speed01;
            case AWD -> 0.06 * speed01;
            case RWD -> 0.07 * speed01;
        };
        return clamp(baseFront - rearwardShift, 0.30, 0.78);
    }

    private double airbrakeExtraDownforceN(double speedMps, double brake01) {
        if (!chironAssistProfile) return 0.0;
        double v = Math.abs(speedMps);
        // Official Bugatti figures: up to ~900 kg additional downforce from deployed airbrake.
        double maxExtraN = 900.0 * 9.80665;
        double speedRef = 111.11; // 400 km/h
        double speed01 = clamp((v / speedRef) * (v / speedRef), 0.0, 1.0);
        double brakeDeploy01 = clamp((brake01 - 0.35) / 0.65, 0.0, 1.0);
        return maxExtraN * speed01 * brakeDeploy01;
    }

    private WheelContact solveWheelContact(double omega, double roadSpeed, double radius,
                                                   double inertia, double driveTorqueNm, double brakeN, double gripN,
                                                   double stiffness, double dt) {
        // Solve tire reaction and brake torque together. The implicit step stays stable
        // when a light wheel and stiff contact patch reach rolling speed within one step.
        omega += driveTorqueNm / inertia * dt;
        double rollingOmega = roadSpeed / radius;
        double low = Math.min(0.0, Math.min(omega, rollingOmega));
        double high = Math.max(0.0, Math.max(omega, rollingOmega));
        double torqueStep = radius * dt / inertia;
        double brakeStep = brakeN * torqueStep;
        double zeroForce = longitudinalContactForce(0.0, roadSpeed, gripN, stiffness);
        if (Math.abs(omega - zeroForce * torqueStep) <= brakeStep) {
            return new WheelContact(0.0, zeroForce);
        }
        for (int i = 0; i < 18; i++) {
            double candidate = 0.5 * (low + high);
            double force = longitudinalContactForce(candidate * radius, roadSpeed, gripN, stiffness);
            double unbrakedOmega = omega - force * torqueStep;
            double brakedOmega = Math.copySign(Math.max(0.0, Math.abs(unbrakedOmega) - brakeStep), unbrakedOmega);
            if (candidate < brakedOmega) low = candidate;
            else high = candidate;
        }
        double nextOmega = 0.5 * (low + high);
        return new WheelContact(nextOmega, longitudinalContactForce(nextOmega * radius, roadSpeed, gripN, stiffness));
    }

    private double longitudinalContactForce(double wheelSpeed, double roadSpeed, double gripN, double stiffness) {
        double slip = (wheelSpeed - roadSpeed) / lowSpeedSlipReferenceMps(roadSpeed, wheelSpeed);
        return TireModel.longitudinalForce(slip, gripN, 1.0, stiffness);
    }

    private BrakeSolve solvePerWheelBrakeForces(double dtSeconds,
                                                double speedMps,
                                                double wheelLinearFlMps,
                                                double wheelLinearFrMps,
                                                double wheelLinearRlMps,
                                                double wheelLinearRrMps,
                                                double fzFl,
                                                double fzFr,
                                                double fzRl,
                                                double fzRr,
                                                double muEff,
                                                double steerMag01,
                                                double brakeFrontAxleN,
                                                double brakeRearAxleN) {
        double fl = Math.max(0.0, 0.5 * brakeFrontAxleN);
        double fr = Math.max(0.0, 0.5 * brakeFrontAxleN);
        double rl = Math.max(0.0, 0.5 * brakeRearAxleN);
        double rr = Math.max(0.0, 0.5 * brakeRearAxleN);
        // Axle fracture: tires on that axle have no contact grip authority.
        if (isFrontAxleTractionUnavailable()) {
            fl = 0.0;
            fr = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            rl = 0.0;
            rr = 0.0;
        }
        double halfTrackFront = 0.5 * frontTrackWidthM();
        double halfTrackRear = 0.5 * rearTrackWidthM();
        double vFl = speedMps - yawRateRadPerSec * halfTrackFront;
        double vFr = speedMps + yawRateRadPerSec * halfTrackFront;
        double vRl = speedMps - yawRateRadPerSec * halfTrackRear;
        double vRr = speedMps + yawRateRadPerSec * halfTrackRear;
        double sFl = (wheelLinearFlMps - vFl) / lowSpeedSlipReferenceMps(vFl, wheelLinearFlMps);
        double sFr = (wheelLinearFrMps - vFr) / lowSpeedSlipReferenceMps(vFr, wheelLinearFrMps);
        double sRl = (wheelLinearRlMps - vRl) / lowSpeedSlipReferenceMps(vRl, wheelLinearRlMps);
        double sRr = (wheelLinearRrMps - vRr) / lowSpeedSlipReferenceMps(vRr, wheelLinearRrMps);

        fzFl = Math.max(1.0, fzFl);
        fzFr = Math.max(1.0, fzFr);
        fzRl = Math.max(1.0, fzRl);
        fzRr = Math.max(1.0, fzRr);
        double muFl = muAtLoad(muEff * tireMuScaleForWheel(0, fzFl, speedMps), fzFl);
        double muFr = muAtLoad(muEff * tireMuScaleForWheel(1, fzFr, speedMps), fzFr);
        double muRl = muAtLoad(muEff * tireMuScaleForWheel(2, fzRl, speedMps), fzRl);
        double muRr = muAtLoad(muEff * tireMuScaleForWheel(3, fzRr, speedMps), fzRr);
        if (isFrontAxleTractionUnavailable()) {
            muFl = 0.0;
            muFr = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            muRl = 0.0;
            muRr = 0.0;
        }

        // Steering-aware brake reserve (ABS+ESC/EBD style):
        // reserve part of each tire's friction circle for lateral authority under braking.
        double speed01 = clamp(Math.abs(speedMps) / 95.0, 0.0, 1.0);
        double steer01 = clamp(Math.abs(steerMag01), 0.0, 1.0);
        double reserveBase = 0.10;
        double reserveGain = 0.24;
        double reserveTarget01 = clamp(reserveBase + reserveGain * steer01 * (0.45 + 0.55 * speed01), 0.08, 0.48);

        double fyPredFl = Math.abs(lastFyFlN);
        double fyPredFr = Math.abs(lastFyFrN);
        double fyPredRl = Math.abs(lastFyRlN);
        double fyPredRr = Math.abs(lastFyRrN);
        double fyReqFl = Math.max(fyPredFl, reserveTarget01 * muFl * fzFl);
        double fyReqFr = Math.max(fyPredFr, reserveTarget01 * muFr * fzFr);
        double fyReqRl = Math.max(fyPredRl, 0.85 * reserveTarget01 * muRl * fzRl);
        double fyReqRr = Math.max(fyPredRr, 0.85 * reserveTarget01 * muRr * fzRr);
        double capFxFl = longitudinalReserveCap(fzFl, muFl, fyReqFl);
        double capFxFr = longitudinalReserveCap(fzFr, muFr, fyReqFr);
        double capFxRl = longitudinalReserveCap(fzRl, muRl, fyReqRl);
        double capFxRr = longitudinalReserveCap(fzRr, muRr, fyReqRr);
        fl = Math.min(fl, capFxFl);
        fr = Math.min(fr, capFxFr);
        rl = Math.min(rl, capFxRl);
        rr = Math.min(rr, capFxRr);

        boolean absActive = absEnabled && handbrake01 < 0.05;
        if (!absActive || brakePedal01 < 1e-4 || Math.abs(speedMps) < 0.8) {
            absWheelFlState01 = Math.max(0.0, absWheelFlState01 - dtSeconds * 5.0);
            absWheelFrState01 = Math.max(0.0, absWheelFrState01 - dtSeconds * 5.0);
            absWheelRlState01 = Math.max(0.0, absWheelRlState01 - dtSeconds * 5.0);
            absWheelRrState01 = Math.max(0.0, absWheelRrState01 - dtSeconds * 5.0);
            absControlState01 = 0.25 * (absWheelFlState01 + absWheelFrState01 + absWheelRlState01 + absWheelRrState01);
            return new BrakeSolve(fl, fr, rl, rr, capFxFl, capFxFr, capFxRl, capFxRr);
        }

        double demandFl = fl / Math.max(1.0, muFl * fzFl);
        double demandFr = fr / Math.max(1.0, muFr * fzFr);
        double demandRl = rl / Math.max(1.0, muRl * fzRl);
        double demandRr = rr / Math.max(1.0, muRr * fzRr);

        double frontTarget = clamp(absSlipThreshold * 0.95 * (1.0 - 0.18 * clamp(steerMag01, 0.0, 1.0)), 0.045, 0.18);
        double rearTarget = clamp(absSlipThreshold * 1.04, 0.05, 0.22);
        double decay = 3.0;
        absWheelFlState01 = updateAbsWheelState(absWheelFlState01, sFl * Math.signum(vFl), demandFl, frontTarget, dtSeconds, decay);
        absWheelFrState01 = updateAbsWheelState(absWheelFrState01, sFr * Math.signum(vFr), demandFr, frontTarget, dtSeconds, decay);
        absWheelRlState01 = updateAbsWheelState(absWheelRlState01, sRl * Math.signum(vRl), demandRl, rearTarget, dtSeconds, decay);
        absWheelRrState01 = updateAbsWheelState(absWheelRrState01, sRr * Math.signum(vRr), demandRr, rearTarget, dtSeconds, decay);

        double scaleFl = clamp(1.0 - absWheelFlState01 * 0.86, 0.05, 1.0);
        double scaleFr = clamp(1.0 - absWheelFrState01 * 0.86, 0.05, 1.0);
        double scaleRl = clamp(1.0 - absWheelRlState01 * 0.82, 0.08, 1.0);
        double scaleRr = clamp(1.0 - absWheelRrState01 * 0.82, 0.08, 1.0);
        double outFl = fl * scaleFl;
        double outFr = fr * scaleFr;
        double outRl = rl * scaleRl;
        double outRr = rr * scaleRr;

        lastAbsFlReduction01 = clamp(1.0 - scaleFl, 0.0, 1.0);
        lastAbsFrReduction01 = clamp(1.0 - scaleFr, 0.0, 1.0);
        lastAbsRlReduction01 = clamp(1.0 - scaleRl, 0.0, 1.0);
        lastAbsRrReduction01 = clamp(1.0 - scaleRr, 0.0, 1.0);
        lastAbsReduction01 = Math.max(Math.max(lastAbsFlReduction01, lastAbsFrReduction01),
                Math.max(lastAbsRlReduction01, lastAbsRrReduction01));
        absControlState01 = 0.25 * (absWheelFlState01 + absWheelFrState01 + absWheelRlState01 + absWheelRrState01);
        return new BrakeSolve(outFl, outFr, outRl, outRr, capFxFl, capFxFr, capFxRl, capFxRr);
    }

    private double longitudinalReserveCap(double fzN, double mu, double fyReserveN) {
        double cap = Math.max(0.0, mu * Math.max(1.0, fzN));
        double fy = clamp(Math.abs(fyReserveN), 0.0, 0.995 * cap);
        return Math.sqrt(Math.max(0.0, cap * cap - fy * fy));
    }

    private double updateAbsWheelState(double currentState01,
                                       double slipRatio,
                                       double brakeDemand01,
                                       double slipTarget,
                                       double dtSeconds,
                                       double decayPerSec) {
        double cycleScale = clamp(tuningAbsCycleHz / 15.0, 0.45, 2.4);
        double state = Math.max(0.0, currentState01 - dtSeconds * Math.max(0.1, decayPerSec) * cycleScale);
        double demandGate = clamp((brakeDemand01 - 0.35) / 0.65, 0.0, 1.0);
        if (demandGate <= 1e-6) return state;
        if (slipRatio < -Math.max(1e-6, slipTarget)) {
            double over = (Math.abs(slipRatio) - slipTarget) / Math.max(1e-6, slipTarget);
            double rise = 2.6 + 2.0 * clamp(over, 0.0, 3.0);
            state = clamp(state + dtSeconds * rise * demandGate * cycleScale, 0.0, 1.0);
        }
        return state;
    }

    private boolean hasCustomDriveDistribution() {
        double[] d = runtimeDriveTorqueDistribution != null ? runtimeDriveTorqueDistribution : drivetrain.driveTorqueDistribution();
        return d != null && d.length >= 4;
    }

    private double[] driveTorqueWeights(double speedMpsAbs, double steer01) {
        double[] custom = runtimeDriveTorqueDistribution != null ? runtimeDriveTorqueDistribution : drivetrain.driveTorqueDistribution();
        if (custom != null && custom.length >= 4) {
            double fl = Math.max(0.0, custom[0]);
            double fr = Math.max(0.0, custom[1]);
            double rl = Math.max(0.0, custom[2]);
            double rr = Math.max(0.0, custom[3]);
            double sum = fl + fr + rl + rr;
            if (sum > 1e-9) return applyAxleFailureToDriveWeights(new double[] { fl / sum, fr / sum, rl / sum, rr / sum });
        }
        if (vehicle.driveType() == DriveType.FWD) return applyAxleFailureToDriveWeights(new double[] { 0.5, 0.5, 0.0, 0.0 });
        if (vehicle.driveType() == DriveType.RWD) return applyAxleFailureToDriveWeights(new double[] { 0.0, 0.0, 0.5, 0.5 });
        double bias = awdFrontBiasDynamic(Math.max(0.0, speedMpsAbs), steer01);
        double frontEach = 0.5 * bias;
        double rearEach = 0.5 * (1.0 - bias);
        return applyAxleFailureToDriveWeights(new double[] { frontEach, frontEach, rearEach, rearEach });
    }

    private double[] applyAxleFailureToDriveWeights(double[] w) {
        if (w == null || w.length < 4) return new double[] { 0.0, 0.0, 0.0, 0.0 };
        double fl = Math.max(0.0, w[0]);
        double fr = Math.max(0.0, w[1]);
        double rl = Math.max(0.0, w[2]);
        double rr = Math.max(0.0, w[3]);
        if (isFrontAxleTractionUnavailable()) {
            fl = 0.0;
            fr = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            rl = 0.0;
            rr = 0.0;
        }
        double sum = fl + fr + rl + rr;
        if (sum <= 1e-9) return new double[] { 0.0, 0.0, 0.0, 0.0 };
        return new double[] { fl / sum, fr / sum, rl / sum, rr / sum };
    }

    private void updateLateralDynamics(double dtSeconds,
                                       double speedMps,
                                       double frontLoadN,
                                       double rearLoadN,
                                       double totalLongForceN,
                                       double driveFlN,
                                       double driveFrN,
                                       double driveRlN,
                                       double driveRrN,
                                       double brakeFlN,
                                       double brakeFrN,
                                       double brakeRlN,
                                       double brakeRrN) {
        if (!rotationalMotionEnabled) {
            lastFrontLoadN = Math.max(0.0, frontLoadN);
            lastRearLoadN = Math.max(0.0, rearLoadN);
            lastFzFlN = 0.5 * lastFrontLoadN;
            lastFzFrN = 0.5 * lastFrontLoadN;
            lastFzRlN = 0.5 * lastRearLoadN;
            lastFzRrN = 0.5 * lastRearLoadN;
            resetRotationalDynamicsState();
            return;
        }
        double vLong = finiteOr(speedMps, 0.0);
        double vAbs = Math.abs(vLong);
        double v = Math.max(0.5, vAbs);
        double steerMax = steeringRoadWheelMaxRad(vAbs);
        double steerTarget = clamp(steeringInput01, -1.0, 1.0) * steerMax;
        double steerPrev = finiteOr(lastSteeringRoadWheelRad, 0.0);
        double driverRate = Math.max(0.05, steeringDriverRateRadPerSec(vAbs));
        double steerDelta = clamp(steerTarget - steerPrev, -driverRate * dtSeconds, driverRate * dtSeconds);
        double steer = steerPrev + steerDelta;
        if (Math.abs(steeringInput01) < 1e-3) {
            double alignRate = Math.max(0.05, steeringSelfAlignRateRadPerSec(vAbs));
            double returnDelta = clamp(-steer, -alignRate * dtSeconds, alignRate * dtSeconds);
            steer += returnDelta;
            if (Math.abs(steer) < 1e-4) steer = 0.0;
        }
        if (suspensionFrontBroken) steer *= 0.45;
        if (chassisBroken) steer *= 0.70;
        steer = clamp(steer, -steerMax, steerMax);
        if (Math.abs(steer) < 1e-4 && Math.abs(steeringInput01) < 1e-4) steer = 0.0;
        double travelSign;
        if (Math.abs(vLong) > 0.8) {
            travelSign = Math.signum(vLong);
        } else {
            travelSign = gear < 0 ? -1.0 : 1.0;
        }
        if (travelSign == 0.0) travelSign = 1.0;
        lastSteeringRoadWheelRad = steer;
        steeringApplied01 = steerMax > 1e-6 ? clamp(steer / steerMax, -1.0, 1.0) : 0.0;
        lastSteeringApplied01 = steeringApplied01;

        double wb = Math.max(1e-6, vehicle.wheelbaseM());
        double frontFrac = clamp(vehicle.staticFrontWeightFrac(), 0.35, 0.75);
        double a = wb * (1.0 - frontFrac);
        double b = wb - a;
        double halfTrackFront = 0.5 * frontTrackWidthM();
        double halfTrackRear = 0.5 * rearTrackWidthM();
        double halfTrackAvg = 0.5 * (halfTrackFront + halfTrackRear);
        double mass = Math.max(200.0, vehicle.massKg());
        double yawInertia = Math.max(100.0, vehicle.yawInertiaKgM2());

        // Lateral load transfer estimate with per-wheel normal loads.
        double turnDriver = steer * travelSign + 0.12 * yawRateRadPerSec;
        double turnSign = Math.abs(turnDriver) < 1e-4 ? 0.0 : Math.signum(turnDriver);
        double ayKinematic = Math.abs(vLong * yawRateRadPerSec) + 0.40 * Math.abs(lateralVelocityMps);
        double aySusp = Math.abs(suspension.getFilteredLatAccelMps2());
        double ayEst = 0.35 * ayKinematic + 0.65 * aySusp;
        double latTransferTotal = clamp(mass * ayEst * vehicle.cgHeightM() / Math.max(0.8, 2.0 * halfTrackAvg), 0.0, 0.75 * (frontLoadN + rearLoadN));
        double frontShare = frontLoadN / Math.max(1e-6, frontLoadN + rearLoadN);
        double rearShare = 1.0 - frontShare;
        double frontTransfer = latTransferTotal * frontShare;
        double rearTransfer = latTransferTotal * rearShare;

        double fzFl = clamp(0.5 * frontLoadN - 0.5 * turnSign * frontTransfer, 80.0, frontLoadN);
        double fzFr = clamp(0.5 * frontLoadN + 0.5 * turnSign * frontTransfer, 80.0, frontLoadN);
        double fzRl = clamp(0.5 * rearLoadN - 0.5 * turnSign * rearTransfer, 80.0, rearLoadN);
        double fzRr = clamp(0.5 * rearLoadN + 0.5 * turnSign * rearTransfer, 80.0, rearLoadN);
        lastFrontLoadN = fzFl + fzFr;
        lastRearLoadN = fzRl + fzRr;

        // Per-wheel slip angles from wheel-center local velocity.
        double vx = Math.max(0.05, vAbs);
        double vyF = lateralVelocityMps + a * yawRateRadPerSec;
        double vyR = lateralVelocityMps - b * yawRateRadPerSec;
        double vyFl = vyF - yawRateRadPerSec * halfTrackFront;
        double vyFr = vyF + yawRateRadPerSec * halfTrackFront;
        double vyRl = vyR - yawRateRadPerSec * halfTrackRear;
        double vyRr = vyR + yawRateRadPerSec * halfTrackRear;
        double[] steerPair = ackermannFrontSteerAngles(steer, wb, halfTrackFront, ackermannFraction());
        double steerFl = steerPair[0];
        double steerFr = steerPair[1];
        double toeFl = frontToePerWheelRad(vAbs, true);
        double toeFr = frontToePerWheelRad(vAbs, false);
        double toeRl = rearToePerWheelRad(vAbs, true);
        double toeRr = rearToePerWheelRad(vAbs, false);
        double alphaFlRaw = travelSign * (steerFl + toeFl) - Math.atan2(vyFl, vx);
        double alphaFrRaw = travelSign * (steerFr + toeFr) - Math.atan2(vyFr, vx);
        double alphaRlRaw = travelSign * (toeRl) - Math.atan2(vyRl, vx);
        double alphaRrRaw = travelSign * (toeRr) - Math.atan2(vyRr, vx);
        alphaStateFlRad = relaxSlipAngle(alphaStateFlRad, alphaFlRaw, dtSeconds, vx, true);
        alphaStateFrRad = relaxSlipAngle(alphaStateFrRad, alphaFrRaw, dtSeconds, vx, true);
        alphaStateRlRad = relaxSlipAngle(alphaStateRlRad, alphaRlRaw, dtSeconds, vx, false);
        alphaStateRrRad = relaxSlipAngle(alphaStateRrRad, alphaRrRaw, dtSeconds, vx, false);
        double alphaFl = alphaStateFlRad;
        double alphaFr = alphaStateFrRad;
        double alphaRl = alphaStateRlRad;
        double alphaRr = alphaStateRrRad;
        lastAlphaFlRad = alphaFl;
        lastAlphaFrRad = alphaFr;
        lastAlphaRlRad = alphaRl;
        lastAlphaRrRad = alphaRr;

        // Drive force split to individual tires.
        double fxFl = 0.0, fxFr = 0.0, fxRl = 0.0, fxRr = 0.0;
        if (Double.isFinite(driveFlN) && Double.isFinite(driveFrN) && Double.isFinite(driveRlN) && Double.isFinite(driveRrN)) {
            fxFl = driveFlN;
            fxFr = driveFrN;
            fxRl = driveRlN;
            fxRr = driveRrN;
        } else if (hasCustomDriveDistribution()) {
            double[] custom = driveTorqueWeights(vAbs, steeringApplied01);
            fxFl = totalLongForceN * custom[0];
            fxFr = totalLongForceN * custom[1];
            fxRl = totalLongForceN * custom[2];
            fxRr = totalLongForceN * custom[3];
        } else {
            if (vehicle.driveType() == DriveType.FWD) {
                fxFl = 0.5 * totalLongForceN;
                fxFr = 0.5 * totalLongForceN;
            } else if (vehicle.driveType() == DriveType.RWD) {
                double lock = rearLockDemand(vAbs, steeringApplied01, driverThrottle01);
                double leftFrac = rearTorqueSplitLeftFraction(fzRl, fzRr, lock);
                fxRl = totalLongForceN * leftFrac;
                fxRr = totalLongForceN * (1.0 - leftFrac);
            } else {
                double bias = awdFrontBiasDynamic(vAbs, steeringApplied01);
                double frontLong = totalLongForceN * bias;
                double rearLong = totalLongForceN * (1.0 - bias);
                fxFl = 0.5 * frontLong;
                fxFr = 0.5 * frontLong;
                double lock = rearLockDemand(vAbs, steeringApplied01, driverThrottle01);
                double leftFrac = rearTorqueSplitLeftFraction(fzRl, fzRr, lock);
                fxRl = rearLong * leftFrac;
                fxRr = rearLong * (1.0 - leftFrac);
            }
        }
        // Include effective (already ABS-modulated) brake longitudinal forces
        // in per-wheel friction-circle coupling.
        double brakeDir = Math.signum(Math.abs(vLong) > 0.2 ? vLong : totalLongForceN);
        double fxFlEff = fxFl - brakeFlN * brakeDir;
        double fxFrEff = fxFr - brakeFrN * brakeDir;
        double fxRlEff = fxRl - brakeRlN * brakeDir;
        double fxRrEff = fxRr - brakeRrN * brakeDir;
        if (isFrontAxleTractionUnavailable()) {
            fxFlEff = 0.0;
            fxFrEff = 0.0;
            fxFl = 0.0;
            fxFr = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            fxRlEff = 0.0;
            fxRrEff = 0.0;
            fxRl = 0.0;
            fxRr = 0.0;
        }
        lastFxFlN = fxFlEff;
        lastFxFrN = fxFrEff;
        lastFxRlN = fxRlEff;
        lastFxRrN = fxRrEff;
        lastDriveFxFlN = fxFl;
        lastDriveFxFrN = fxFr;
        lastDriveFxRlN = fxRl;
        lastDriveFxRrN = fxRr;
        // Coasting (no throttle/no brake): driveline drag should not consume most of the
        // tire friction circle, otherwise lateral slide resistance collapses unrealistically.
        double coastNoPedal01 = clamp((0.02 - driverThrottle01) / 0.02, 0.0, 1.0)
                * clamp((0.02 - brakePedal01) / 0.02, 0.0, 1.0);
        double coastFxCoupling = 1.0 - 0.75 * coastNoPedal01;
        double fxFlForCircle = fxFlEff * coastFxCoupling;
        double fxFrForCircle = fxFrEff * coastFxCoupling;
        double fxRlForCircle = fxRlEff * coastFxCoupling;
        double fxRrForCircle = fxRrEff * coastFxCoupling;

        // Per-tire lateral with friction-circle coupling and load-sensitive mu.
        double muBase = effectiveMu();
        double muFl = muAtLoad(muBase * tireMuScaleForWheel(0, fzFl, speedMps), fzFl);
        double muFr = muAtLoad(muBase * tireMuScaleForWheel(1, fzFr, speedMps), fzFr);
        double muRl = muAtLoad(muBase * tireMuScaleForWheel(2, fzRl, speedMps), fzRl);
        double muRr = muAtLoad(muBase * tireMuScaleForWheel(3, fzRr, speedMps), fzRr);
        double latMuScale = treadContactMode ? treadLateralMuScale : 1.0;
        double muFlLat = muFl * latMuScale;
        double muFrLat = muFr * latMuScale;
        double muRlLat = muRl * latMuScale;
        double muRrLat = muRr * latMuScale;
        if (isFrontAxleTractionUnavailable()) {
            muFl = 0.0;
            muFr = 0.0;
            muFlLat = 0.0;
            muFrLat = 0.0;
        }
        if (isRearAxleTractionUnavailable()) {
            muRl = 0.0;
            muRr = 0.0;
            muRlLat = 0.0;
            muRrLat = 0.0;
        }
        double rearBrakeUtilRl = muRl * fzRl > 1e-6 ? clamp(Math.abs(brakeRlN) / (muRl * fzRl), 0.0, 1.6) : 0.0;
        double rearBrakeUtilRr = muRr * fzRr > 1e-6 ? clamp(Math.abs(brakeRrN) / (muRr * fzRr), 0.0, 1.6) : 0.0;
        double handbrakeDemand01 = clamp(handbrake01, 0.0, 1.0);
        double handbrakeSlideRl01 = smoothStep01(clamp((rearBrakeUtilRl - 0.20) / 0.56, 0.0, 1.0)) * handbrakeDemand01;
        double handbrakeSlideRr01 = smoothStep01(clamp((rearBrakeUtilRr - 0.20) / 0.56, 0.0, 1.0)) * handbrakeDemand01;
        double handbrakeSlideRear01 = Math.max(handbrakeSlideRl01, handbrakeSlideRr01);
        if (handbrakeSlideRear01 > 1e-6) {
            muRlLat *= 1.0 - 0.82 * handbrakeSlideRl01;
            muRrLat *= 1.0 - 0.82 * handbrakeSlideRr01;
        }
        if (tireFlBroken) muFl *= 0.05;
        if (tireFrBroken) muFr *= 0.05;
        if (tireRlBroken) muRl *= 0.05;
        if (tireRrBroken) muRr *= 0.05;
        if (tireFlBroken) muFlLat *= 0.05;
        if (tireFrBroken) muFrLat *= 0.05;
        if (tireRlBroken) muRlLat *= 0.05;
        if (tireRrBroken) muRrLat *= 0.05;

        double fyFl = TireModel.lateralForce(alphaFl, fzFl, muFlLat, frontTireStiffness());
        double fyFr = TireModel.lateralForce(alphaFr, fzFr, muFrLat, frontTireStiffness());
        double fyRl = TireModel.lateralForce(alphaRl, fzRl, muRlLat, rearTireStiffness());
        double fyRr = TireModel.lateralForce(alphaRr, fzRr, muRrLat, rearTireStiffness());
        double rollRad = suspension.getRollRad();
        double camberFl = frontCamberRad(rollRad, true);
        double camberFr = frontCamberRad(rollRad, false);
        double camberRl = rearCamberRad(rollRad, true);
        double camberRr = rearCamberRad(rollRad, false);
        fyFl += camberThrustForceN(camberFl, fzFl, true);
        fyFr += camberThrustForceN(camberFr, fzFr, false);
        fyRl += camberThrustForceN(camberRl, fzRl, true);
        fyRr += camberThrustForceN(camberRr, fzRr, false);
        // Per-wheel slide resistance based on local lateral slip velocity.
        fyFl += TireModel.lateralScrubForce(vyFl, vx, fzFl, muFlLat);
        fyFr += TireModel.lateralScrubForce(vyFr, vx, fzFr, muFrLat);
        fyRl += TireModel.lateralScrubForce(vyRl, vx, fzRl, muRlLat) * (1.0 - 0.90 * handbrakeSlideRl01);
        fyRr += TireModel.lateralScrubForce(vyRr, vx, fzRr, muRrLat) * (1.0 - 0.90 * handbrakeSlideRr01);
        // Physical low-speed behavior: at near-zero contact speed, slip-angle generated lateral/yaw force collapses.
        double vContact = vAbs + 0.35 * Math.abs(lateralVelocityMps) + 0.20 * Math.abs(yawRateRadPerSec) * wb;
        double lowSpeedGain = clamp(vContact / (vContact + 1.2), 0.0, 1.0);
        fyFl *= lowSpeedGain;
        fyFr *= lowSpeedGain;
        fyRl *= lowSpeedGain;
        fyRr *= lowSpeedGain;

        double capFl = muFlLat * fzFl;
        double capFr = muFrLat * fzFr;
        double capRl = muRlLat * fzRl;
        double capRr = muRrLat * fzRr;
        fyFl = clamp(fyFl, -Math.sqrt(Math.max(0.0, capFl * capFl - fxFlForCircle * fxFlForCircle)), Math.sqrt(Math.max(0.0, capFl * capFl - fxFlForCircle * fxFlForCircle)));
        fyFr = clamp(fyFr, -Math.sqrt(Math.max(0.0, capFr * capFr - fxFrForCircle * fxFrForCircle)), Math.sqrt(Math.max(0.0, capFr * capFr - fxFrForCircle * fxFrForCircle)));
        fyRl = clamp(fyRl, -Math.sqrt(Math.max(0.0, capRl * capRl - fxRlForCircle * fxRlForCircle)), Math.sqrt(Math.max(0.0, capRl * capRl - fxRlForCircle * fxRlForCircle)));
        fyRr = clamp(fyRr, -Math.sqrt(Math.max(0.0, capRr * capRr - fxRrForCircle * fxRrForCircle)), Math.sqrt(Math.max(0.0, capRr * capRr - fxRrForCircle * fxRrForCircle)));
        lastFyFlN = fyFl;
        lastFyFrN = fyFr;
        lastFyRlN = fyRl;
        lastFyRrN = fyRr;
        lastFzFlN = fzFl;
        lastFzFrN = fzFr;
        lastFzRlN = fzRl;
        lastFzRrN = fzRr;

        double fyF = fyFl + fyFr;
        double fyR = fyRl + fyRr;
        lastLateralForceN = fyF + fyR;
        double mzFl = TireModel.aligningTorque(alphaFl, fzFl, muFlLat, frontTireStiffness(), frontWheelRadiusM());
        double mzFr = TireModel.aligningTorque(alphaFr, fzFr, muFrLat, frontTireStiffness(), frontWheelRadiusM());
        double mzRl = TireModel.aligningTorque(alphaRl, fzRl, muRlLat, rearTireStiffness(), rearWheelRadiusM());
        double mzRr = TireModel.aligningTorque(alphaRr, fzRr, muRrLat, rearTireStiffness(), rearWheelRadiusM());
        double trailScale = clamp(steeringPneumaticTrailM() / 0.050, 0.55, 1.8);
        mzFl *= trailScale;
        mzFr *= trailScale;
        mzRl *= trailScale;
        mzRr *= trailScale;
        mzFl *= lowSpeedGain;
        mzFr *= lowSpeedGain;
        mzRl *= lowSpeedGain;
        mzRr *= lowSpeedGain;
        double mzSum = mzFl + mzFr + mzRl + mzRr;

        double vLatDot = (fyF + fyR) / mass - vLong * yawRateRadPerSec;
        double yawDot = (a * fyF - b * fyR + mzSum) / yawInertia;
        if (chassisBroken) {
            // Cracked chassis loses torsional rigidity, causing sluggish and unstable yaw response.
            yawDot *= 0.72;
        }
        lateralVelocityMps += vLatDot * dtSeconds;
        yawRateRadPerSec += yawDot * dtSeconds;
        double latAccelNow = (fyF + fyR) / Math.max(1e-6, mass);
        if (!Double.isFinite(latAccelNow)) latAccelNow = 0.0;
        suspension.updateLateral(latAccelNow, dtSeconds, frontTrackWidthM(), rearTrackWidthM(), vehicle.cgHeightM());

        // Heating/wear based on per-wheel force utilization.
        double forceSum = Math.hypot(fxFlEff, fyFl) + Math.hypot(fxFrEff, fyFr) + Math.hypot(fxRlEff, fyRl) + Math.hypot(fxRrEff, fyRr);
        double capSum = Math.max(1e-6, capFl + capFr + capRl + capRr);
        double wearRate = clamp(forceSum / capSum, 0.0, 2.2);
        lastTractionUtilization01 = Math.max(lastTractionUtilization01, wearRate);
        // User request: keep tires permanently at optimal condition (no thermal simulation).
        tireTempK = chironAssistProfile ? 346.0 : 330.0;
        tirePressureKPa = chironAssistProfile ? 285.0 : 230.0;
        // Wear model disabled by request. Keep stress/failure systems elsewhere unchanged.
        tireWear01 = 0.0;

        // Physical damping proxies (aero/scrub), independent of brake input to avoid brake-induced steering lock.
        double lowSpeedScrub = clamp((0.9 - vContact) / 0.9, 0.0, 1.0);
        double latDamp = 0.10 + 0.003 * v + 2.2 * lowSpeedScrub;
        double yawDamp = 0.08 + 0.003 * v + 2.6 * lowSpeedScrub;
        if (treadContactMode) {
            latDamp *= treadYawDampingScale;
            yawDamp *= treadYawDampingScale;
        }
        lateralVelocityMps *= Math.exp(-dtSeconds * latDamp);
        yawRateRadPerSec *= Math.exp(-dtSeconds * yawDamp);
        if (!Double.isFinite(lateralVelocityMps)) lateralVelocityMps = 0.0;
        if (!Double.isFinite(yawRateRadPerSec)) yawRateRadPerSec = 0.0;
        yawRateRadPerSec = clamp(yawRateRadPerSec, -MAX_ABS_YAW_RATE_RAD_PER_SEC, MAX_ABS_YAW_RATE_RAD_PER_SEC);
        lateralVelocityMps = clamp(lateralVelocityMps, -35.0, 35.0);
        if (v < 0.4 && Math.abs(steeringInput01) < 0.02) {
            lateralVelocityMps *= Math.exp(-dtSeconds * 1.6);
            yawRateRadPerSec *= Math.exp(-dtSeconds * 1.9);
            if (Math.abs(lateralVelocityMps) < 0.01) lateralVelocityMps = 0.0;
            if (Math.abs(yawRateRadPerSec) < 0.01) yawRateRadPerSec = 0.0;
        }
        yawRateRadPerSec = clamp(yawRateRadPerSec, -MAX_ABS_YAW_RATE_RAD_PER_SEC, MAX_ABS_YAW_RATE_RAD_PER_SEC);
        evaluateDurabilityFailures(
                fxFlEff, fxFrEff, fxRlEff, fxRrEff,
                fyFl, fyFr, fyRl, fyRr,
                fzFl, fzFr, fzRl, fzRr,
                wb,
                dtSeconds
        );
        lastYawRateRadPerSec = yawRateRadPerSec;
    }

    private double diffSlipScale(double slipRatio) {
        double s = Math.abs(slipRatio);
        double over = clamp((s - 0.08) / 0.4, 0.0, 1.0);
        return switch (drivetrain.diffType()) {
            case OPEN -> 1.0 - 0.30 * over;
            case LSD -> 1.0 - 0.15 * over;
            case LOCKED -> 1.0;
        };
    }

    private double awdFrontBiasDynamic(double speedMps,
                                       double steerCmd01) {
        double bias = drivetrain.awdFrontBias();
        double active = drivetrain.awdActiveCoupling();
        if (active <= 1e-6) return bias;
        double speed01 = clamp(speedMps / 75.0, 0.0, 1.0);
        double launch01 = clamp((22.0 - speedMps) / 22.0, 0.0, 1.0)
                * clamp(driverThrottle01, 0.0, 1.0)
                * (1.0 - clamp(brakePedal01, 0.0, 1.0));
        double straight01 = 1.0 - clamp(Math.abs(steerCmd01) / 0.20, 0.0, 1.0);
        double frontUtil = axleUtilization(true);
        double rearUtil = axleUtilization(false);
        double utilAdjust = clamp(-(frontUtil - rearUtil) * 0.20, -0.12, 0.12) * active;
        double turnRearBias = 0.10 * Math.abs(steerCmd01) * active * (0.35 + 0.65 * speed01);
        double launchFrontTarget = 0.48;
        double launchAdjust = (launchFrontTarget - bias) * launch01 * straight01 * active;
        return clamp(bias + utilAdjust - turnRearBias + launchAdjust, 0.18, 0.82);
    }

    private double[] estimateCornerNormalLoads(double frontLoadN, double rearLoadN) {
        double front = Math.max(0.0, frontLoadN);
        double rear = Math.max(0.0, rearLoadN);
        double total = front + rear;
        if (total <= 1e-6) return new double[] { 1.0, 1.0, 1.0, 1.0 };
        double halfTrackAvg = 0.25 * (frontTrackWidthM() + rearTrackWidthM());
        double turnDriver = lastSteeringRoadWheelRad + 0.12 * yawRateRadPerSec;
        double turnSign = Math.abs(turnDriver) < 1e-4 ? 0.0 : Math.signum(turnDriver);
        double ayKinematic = Math.abs(vehicleSpeedMps * yawRateRadPerSec) + 0.40 * Math.abs(lateralVelocityMps);
        double aySusp = Math.abs(suspension.getFilteredLatAccelMps2());
        double ayEst = 0.35 * ayKinematic + 0.65 * aySusp;
        double latTransferTotal = clamp(vehicle.massKg() * ayEst * vehicle.cgHeightM() / Math.max(0.8, 2.0 * halfTrackAvg), 0.0, 0.75 * total);
        double frontShare = front / Math.max(1e-6, total);
        double frontTransfer = latTransferTotal * frontShare;
        double rearTransfer = latTransferTotal * (1.0 - frontShare);
        return new double[] {
                Math.max(1.0, 0.5 * front - 0.5 * turnSign * frontTransfer),
                Math.max(1.0, 0.5 * front + 0.5 * turnSign * frontTransfer),
                Math.max(1.0, 0.5 * rear - 0.5 * turnSign * rearTransfer),
                Math.max(1.0, 0.5 * rear + 0.5 * turnSign * rearTransfer)
        };
    }

    private double effectiveMu() {
        if (chassisBroken) return 0.0;
        double surface = Double.isFinite(surfaceMuScaleOverride) ? surfaceMuScaleOverride : vehicle.surfaceMuScale();
        double base = vehicle.tractionMu() * surface;
        double tempOpt = chironAssistProfile ? 346.0 : 330.0;
        double tempWindow = chironAssistProfile ? 160.0 : 220.0;
        double tempFactor = 1.0 - Math.abs(tireTempK - tempOpt) / tempWindow;
        tempFactor = clamp(tempFactor, chironAssistProfile ? 0.76 : 0.70, 1.05);
        double pressureOpt = chironAssistProfile ? 285.0 : 230.0;
        double pressureWindow = chironAssistProfile ? 130.0 : 200.0;
        double pressureFactor = 1.0 - Math.abs(tirePressureKPa - pressureOpt) / pressureWindow;
        pressureFactor = clamp(pressureFactor, chironAssistProfile ? 0.84 : 0.80, 1.05);
        // Wear model disabled by request.
        double wearFactor = 1.0;
        // High-speed tire capability falls off with load/speed due to carcass and thermal effects.
        double speed = Math.max(0.0, vehicleSpeedMps);
        double speedNorm = clamp((speed - 55.0) / 80.0, 0.0, 1.0);
        double speedFactor = 1.0 - (chironAssistProfile ? 0.20 : 0.26) * speedNorm * speedNorm;
        speedFactor = clamp(speedFactor, 0.72, 1.0);
        double contactScale = treadContactMode
                ? Math.sqrt(Math.max(1e-6, treadLongitudinalMuScale * treadLateralMuScale))
                : 1.0;
        return clamp(base * tempFactor * pressureFactor * wearFactor * speedFactor * contactScale, 0.2, 2.5);
    }

    private double muAtLoad(double muBase, double normalLoadN) {
        double refLoadN = 3500.0;
        double load = Math.max(300.0, normalLoadN);
        // Stronger load sensitivity to prevent unrealistic grip growth at high aero loads.
        double scale = Math.pow(refLoadN / load, 0.22);
        return clamp(muBase * scale, 0.16, muBase);
    }

    private double frontTrackWidthM() {
        if (Double.isFinite(tuningFrontTrackWidthM)) return clamp(tuningFrontTrackWidthM, 1.2, 2.4);
        if (chironAssistProfile) return 1.749;
        return clamp(vehicle.wheelbaseM() * 0.62, 1.35, 2.2);
    }

    private double rearTrackWidthM() {
        if (Double.isFinite(tuningRearTrackWidthM)) return clamp(tuningRearTrackWidthM, 1.2, 2.4);
        if (chironAssistProfile) return 1.661;
        return clamp(vehicle.wheelbaseM() * 0.64, 1.35, 2.25);
    }

    private double computeHandbrakeRearForceN(double dtSeconds, double rearLoadN, double muEff, double speedMps) {
        if (chassisBroken || brakeRearBroken || axleRearBroken || suspensionRearBroken || handbrake01 <= 1e-4) {
            handbrakeRearForceStateN = approach(handbrakeRearForceStateN, 0.0, dtSeconds, 28_000.0);
            return handbrakeRearForceStateN;
        }
        double speed = Math.abs(speedMps);
        String type = String.valueOf(tuningParkingBrakeType == null ? "mechanical" : tuningParkingBrakeType).toLowerCase();
        double rearMu = muAtLoad(muEff, Math.max(400.0, rearLoadN * 0.5));
        double tireLimitedCapN = rearMu * Math.max(0.0, rearLoadN) * 1.12;
        boolean electronicParkingBrake = type.contains("electronic");
        double lockAuthority = electronicParkingBrake ? 1.0 : 1.65;
        double hardwareDemandN = handbrake01 * vehicle.brakeMaxForceN() * tuningParkingBrakeGain * lockAuthority * (chironAssistProfile ? 1.02 : 1.0);
        double axleLoadFracCap = 0.86;
        double riseRateNPerS = 28_000.0;
        if (type.contains("hydraulic")) {
            axleLoadFracCap = 1.05;
            riseRateNPerS = 48_000.0;
        } else if (type.contains("drift")) {
            axleLoadFracCap = 1.12;
            riseRateNPerS = 56_000.0;
        } else if (type.contains("electronic")) {
            axleLoadFracCap = 0.44;
            riseRateNPerS = 24_000.0;
        } else if (type.contains("cable")) {
            axleLoadFracCap = 0.72;
            riseRateNPerS = 22_000.0;
        }
        double lowSpeedHold = clamp(1.0 + 0.30 * clamp((8.0 - speed) / 8.0, 0.0, 1.0), 1.0, 1.30);
        double highSpeedFade = type.contains("electronic")
                ? 1.0 - 0.55 * clamp((speed - 12.0) / 60.0, 0.0, 1.0)
                : 1.0 - 0.22 * clamp((speed - 35.0) / 70.0, 0.0, 1.0);
        double loadLimitedCapN = axleLoadFracCap * Math.max(0.0, rearLoadN) * lowSpeedHold * highSpeedFade;
        double targetN = Math.min(hardwareDemandN, Math.min(tireLimitedCapN, loadLimitedCapN));
        handbrakeRearForceStateN = approach(handbrakeRearForceStateN, targetN, dtSeconds, riseRateNPerS);
        return handbrakeRearForceStateN;
    }

    private double frontWheelRadiusM() {
        if (chironAssistProfile) return 0.343;
        return vehicle.wheelRadiusM();
    }

    private double rearWheelRadiusM() {
        if (chironAssistProfile) return 0.357;
        return vehicle.wheelRadiusM();
    }

    private double drivenWheelRadiusM() {
        return switch (vehicle.driveType()) {
            case FWD -> frontWheelRadiusM();
            case RWD -> rearWheelRadiusM();
            case AWD -> chironAssistProfile ? rearWheelRadiusM() : 0.5 * (frontWheelRadiusM() + rearWheelRadiusM());
        };
    }

    private double speedReferenceRadiusM() {
        if (Double.isFinite(vehicle.speedReferenceRadiusM()) && vehicle.speedReferenceRadiusM() > 0.0) {
            return vehicle.speedReferenceRadiusM();
        }
        return drivenWheelRadiusM();
    }

    private double frontTireStiffness() {
        double springScale = clamp(Math.pow(Math.max(1.0, tuningFrontSpringRateNPerM) / 65_000.0, 0.11), 0.82, 1.24);
        double arbScale = clamp(Math.pow(Math.max(1.0, tuningFrontArbRateNmPerDeg) / 900.0, 0.04), 0.90, 1.16);
        double typeScale = clamp(suspensionTypeRollRigidityFactor(tuningFrontSuspensionType), 0.82, 1.26);
        double base = vehicle.tireStiffness() * springScale * arbScale * typeScale;
        if (treadContactMode) base *= treadLateralStiffnessScale;
        return clamp(base, 6.0, 25.0);
    }

    private double rearTireStiffness() {
        double springScale = clamp(Math.pow(Math.max(1.0, tuningRearSpringRateNPerM) / 70_000.0, 0.11), 0.82, 1.24);
        double arbScale = clamp(Math.pow(Math.max(1.0, tuningRearArbRateNmPerDeg) / 1_000.0, 0.04), 0.90, 1.16);
        double typeScale = clamp(suspensionTypeRollRigidityFactor(tuningRearSuspensionType), 0.82, 1.26);
        double base = vehicle.tireStiffness() * springScale * arbScale * typeScale;
        if (treadContactMode) base *= treadLateralStiffnessScale;
        return clamp(base, 6.0, 25.0);
    }

    private double drivenTireStiffness() {
        double base = switch (vehicle.driveType()) {
            case FWD -> frontTireStiffness();
            case RWD -> rearTireStiffness();
            case AWD -> 0.5 * (frontTireStiffness() + rearTireStiffness());
        };
        if (treadContactMode) {
            base *= clamp(treadLongitudinalStiffnessScale / Math.max(1e-6, treadLateralStiffnessScale), 0.70, 1.95);
        }
        return base;
    }

    private double drivenLongitudinalTireStiffness() {
        double base = drivenTireStiffness();
        double scale = chironAssistProfile ? 4.8 : 4.0;
        double out = base * scale;
        if (treadContactMode) {
            out *= clamp(treadLongitudinalStiffnessScale / Math.max(1e-6, treadLateralStiffnessScale), 0.85, 2.50);
        }
        return clamp(out, 22.0, 90.0);
    }

    private double contactPatchGripScale(double sectionWidthMm,
                                         double pressureBar,
                                         double normalLoadN,
                                         double wheelRadiusM,
                                         double speedMps) {
        double widthM = clamp(sectionWidthMm, 160.0, 460.0) / 1000.0;
        double pressurePa = clamp(pressureBar, 1.4, 4.2) * 100_000.0;
        double perWheelLoadN = Math.max(400.0, normalLoadN);
        double areaM2 = perWheelLoadN / Math.max(120_000.0, pressurePa);
        double patchLengthM = areaM2 / Math.max(0.12, widthM);

        double widthRefM = chironAssistProfile ? 0.305 : 0.255;
        double areaRefM2 = chironAssistProfile ? 0.0180 : 0.0150;
        double lengthRefM = chironAssistProfile ? 0.060 : 0.064;

        double widthScale = Math.pow(widthM / widthRefM, 0.22);
        double areaScale = Math.pow(areaM2 / areaRefM2, 0.12);
        double lengthScale = Math.pow(patchLengthM / lengthRefM, 0.08);
        double lowSpeed01 = 1.0 - clamp(Math.abs(speedMps) / 80.0, 0.0, 1.0);
        double launchBoost = 1.0 + lowSpeed01 * (widthScale - 1.0) * 0.55;
        double combined = widthScale * areaScale * lengthScale * launchBoost;
        return clamp(combined, 0.92, chironAssistProfile ? 1.18 : 1.12);
    }

    private double tireMuScaleForWheel(int wheelIndex, double normalLoadN, double speedMps) {
        return switch (wheelIndex) {
            case 0 -> clamp(tireFrontGripMuScale * tireFlSurfaceMuScale
                    * contactPatchGripScale(tireFrontSectionWidthMm, tireFrontPressureBar, normalLoadN, frontWheelRadiusM(), speedMps), 0.05, 3.0);
            case 1 -> clamp(tireFrontGripMuScale * tireFrSurfaceMuScale
                    * contactPatchGripScale(tireFrontSectionWidthMm, tireFrontPressureBar, normalLoadN, frontWheelRadiusM(), speedMps), 0.05, 3.0);
            case 2 -> clamp(tireRearGripMuScale * tireRlSurfaceMuScale
                    * contactPatchGripScale(tireRearSectionWidthMm, tireRearPressureBar, normalLoadN, rearWheelRadiusM(), speedMps), 0.05, 3.0);
            default -> clamp(tireRearGripMuScale * tireRrSurfaceMuScale
                    * contactPatchGripScale(tireRearSectionWidthMm, tireRearPressureBar, normalLoadN, rearWheelRadiusM(), speedMps), 0.05, 3.0);
        };
    }

    private double steeringRoadWheelMaxRad(double speedMps) {
        double baseDeg = clamp(tuningMaxRoadWheelPerSideDeg, 8.0, 55.0);
        return Math.toRadians(baseDeg);
    }

    private double steeringDriverRateRadPerSec(double speedMps) {
        double handWheelRate = Math.toRadians(clamp(tuningSteeringInputRateDegPerS, 60.0, 2000.0));
        double ratioFactor = clamp(14.2 / Math.max(6.0, tuningSteeringRatio), 0.45, 1.8);
        double roadWheelRate = handWheelRate / Math.max(6.0, tuningSteeringRatio);
        return Math.max(Math.toRadians(7.0), roadWheelRate * ratioFactor);
    }

    private double steeringSelfAlignRateRadPerSec(double speedMps) {
        double base = 0.9 + 0.018 * Math.max(0.0, speedMps);
        double gain = clamp(tuningSteeringReturnGain, 0.2, 3.5);
        return clamp(base * gain, 0.35, 8.0);
    }

    private double steeringPneumaticTrailM() {
        double kpiInfluence = clamp((tuningKpiDeg - 8.0) / 8.0, -0.6, 1.0);
        double casterInfluence = clamp((tuningCasterDeg - 5.0) / 10.0, -0.5, 1.0);
        double typePrecision = suspensionTypeSteeringPrecisionFactor(tuningFrontSuspensionType);
        double trail = 0.046 * typePrecision * (1.0 + 0.10 * kpiInfluence + 0.08 * casterInfluence);
        return clamp(trail, 0.020, 0.090);
    }

    private double frontToePerWheelRad(double speedMps, boolean leftWheel) {
        double baseTotalToeOutDeg = isCorollaProfile() ? 0.06 : 0.10;
        baseTotalToeOutDeg *= clamp(0.94 + 0.02 * (tuningKpiDeg - 10.0) + 0.01 * (tuningCasterDeg - 6.0), 0.70, 1.40);
        double speedScale = 1.0 - 0.35 * clamp(speedMps / 95.0, 0.0, 1.0);
        double perWheel = 0.5 * Math.toRadians(baseTotalToeOutDeg) * speedScale;
        return leftWheel ? perWheel : -perWheel;
    }

    private double rearToePerWheelRad(double speedMps, boolean leftWheel) {
        double baseTotalToeInDeg = isCorollaProfile() ? 0.22 : 0.20;
        baseTotalToeInDeg *= clamp(0.92 + 0.03 * suspensionTypeRollRigidityFactor(tuningRearSuspensionType), 0.78, 1.30);
        double speedScale = 1.0 + 0.20 * clamp(speedMps / 95.0, 0.0, 1.0);
        double perWheel = 0.5 * Math.toRadians(baseTotalToeInDeg) * speedScale;
        return leftWheel ? -perWheel : perWheel;
    }

    private double frontCamberRad(double rollRad, boolean leftWheel) {
        double staticDeg = isCorollaProfile() ? -0.8 : -0.9;
        double staticScale = clamp(0.94 + 0.03 * suspensionTypeCamberGainFactor(tuningFrontSuspensionType, true), 0.75, 1.35);
        staticScale *= clamp(1.0 + 0.015 * (tuningKpiDeg - 10.0), 0.80, 1.25);
        staticDeg *= staticScale;
        double gainDegPerRad = 6.0;
        gainDegPerRad *= suspensionTypeCamberGainFactor(tuningFrontSuspensionType, true);
        gainDegPerRad *= clamp(1.0 + 0.020 * (tuningKpiDeg - 10.0) + 0.010 * (tuningCasterDeg - 6.0), 0.65, 1.55);
        double dynamic = gainDegPerRad * rollRad;
        double camberDeg = staticDeg + (leftWheel ? -dynamic : dynamic);
        return Math.toRadians(camberDeg);
    }

    private double rearCamberRad(double rollRad, boolean leftWheel) {
        double staticDeg = isCorollaProfile() ? -1.0 : -1.2;
        double staticScale = clamp(0.94 + 0.03 * suspensionTypeCamberGainFactor(tuningRearSuspensionType, false), 0.75, 1.35);
        staticDeg *= staticScale;
        double gainDegPerRad = 4.5;
        gainDegPerRad *= suspensionTypeCamberGainFactor(tuningRearSuspensionType, false);
        gainDegPerRad *= clamp(1.0 + 0.012 * (tuningKpiDeg - 10.0), 0.68, 1.52);
        double dynamic = gainDegPerRad * rollRad;
        double camberDeg = staticDeg + (leftWheel ? -dynamic : dynamic);
        return Math.toRadians(camberDeg);
    }

    private double camberThrustForceN(double camberRad, double normalLoadN, boolean leftWheel) {
        double coeffPerRad = 0.24;
        // Mirror camber thrust across vehicle centerline so equal static camber does not create a net lateral pull.
        double sideSign = leftWheel ? 1.0 : -1.0;
        return clamp(coeffPerRad * camberRad * normalLoadN * sideSign, -0.10 * normalLoadN, 0.10 * normalLoadN);
    }

    private double ackermannFraction() {
        if (Double.isFinite(tuningAckermann01)) return clamp(tuningAckermann01, 0.30, 1.20);
        return isCorollaProfile() ? 0.78 : 0.82;
    }

    private double[] ackermannFrontSteerAngles(double steerAvgRad, double wheelbaseM, double halfTrackFrontM, double ackermann01) {
        double steer = clamp(steerAvgRad, -1.2, 1.2);
        double ack = clamp(ackermann01, 0.0, 1.2);
        double absSteer = Math.abs(steer);
        if (absSteer < 1e-6) return new double[]{0.0, 0.0};
        double wb = Math.max(1e-6, wheelbaseM);
        double halfTrack = Math.max(0.2, halfTrackFrontM);
        double radiusCenter = wb / Math.max(1e-6, Math.tan(absSteer));
        double inner = Math.atan(wb / Math.max(0.25, radiusCenter - halfTrack));
        double outer = Math.atan(wb / Math.max(0.25, radiusCenter + halfTrack));
        double leftAbs;
        double rightAbs;
        if (steer > 0.0) {
            leftAbs = absSteer + (inner - absSteer) * ack;
            rightAbs = absSteer + (outer - absSteer) * ack;
        } else {
            leftAbs = absSteer + (outer - absSteer) * ack;
            rightAbs = absSteer + (inner - absSteer) * ack;
        }
        double sign = Math.signum(steer);
        return new double[]{sign * leftAbs, sign * rightAbs};
    }

    private double brakeBiasFront() {
        if (Double.isFinite(tuningBrakeBiasFront)) return clamp(tuningBrakeBiasFront, 0.35, 0.90);
        if (isCorollaProfile()) return 0.64;
        return 0.62;
    }

    private double brakeFade(double tempK, boolean frontAxle) {
        if (Double.isFinite(tuningBrakeFadeStartFrontK) && Double.isFinite(tuningBrakeFadeFullFrontK)
                && Double.isFinite(tuningBrakeFadeStartRearK) && Double.isFinite(tuningBrakeFadeFullRearK)) {
            double start = frontAxle ? tuningBrakeFadeStartFrontK : tuningBrakeFadeStartRearK;
            double end = frontAxle ? tuningBrakeFadeFullFrontK : tuningBrakeFadeFullRearK;
            if (tempK <= start) return 1.0;
            double t = clamp((tempK - start) / Math.max(1e-6, end - start), 0.0, 1.0);
            double floor = frontAxle ? 0.45 : 0.42;
            return clamp(1.0 - 0.56 * t, floor, 1.0);
        }
        double start = chironAssistProfile ? 900.0 : 650.0;
        double end = chironAssistProfile ? 1450.0 : 900.0;
        if (frontAxle) {
            start -= chironAssistProfile ? 20.0 : 10.0;
            end -= chironAssistProfile ? 25.0 : 15.0;
        }
        if (tempK <= start) return 1.0;
        double t = clamp((tempK - start) / Math.max(1e-6, end - start), 0.0, 1.0);
        if (chironAssistProfile) {
            return clamp(1.0 - 0.35 * t, 0.65, 1.0);
        }
        return clamp(1.0 - 0.58 * t, 0.42, 1.0);
    }

    private void updateBrakeTemps(double brakeForceFrontN, double brakeForceRearN, double speedMps, double dtSeconds) {
        double v = Math.max(0.0, speedMps);
        double frontHeat = Math.abs(brakeForceFrontN) * (6.0 + 0.11 * v);
        double rearHeat = Math.abs(brakeForceRearN) * (5.0 + 0.09 * v);
        double coolFront = (brakeTempFrontK - 320.0) * (0.65 + 0.015 * v);
        double coolRear = (brakeTempRearK - 320.0) * (0.58 + 0.012 * v);
        brakeTempFrontK += (frontHeat * 0.00006 - coolFront) * dtSeconds;
        brakeTempRearK += (rearHeat * 0.00006 - coolRear) * dtSeconds;
        brakeTempFrontK = clamp(brakeTempFrontK, 280.0, 1400.0);
        brakeTempRearK = clamp(brakeTempRearK, 280.0, 1400.0);
    }

    private double drivelineTorsionalStiffnessNmPerRad() {
        if (chironAssistProfile) return 7600.0;
        return isCorollaProfile() ? 2800.0 : 4200.0;
    }

    private double drivelineTorsionalDampingNmPerRadPerSec() {
        if (chironAssistProfile) return 95.0;
        return isCorollaProfile() ? 35.0 : 55.0;
    }

    private double dynamicTcSlipTarget(double drivenWheelLoadN, double torqueDemand01, double speed01, double steerMag01) {
        double loadFactor = clamp(drivenWheelLoadN / 3500.0, 0.45, 1.35);
        double torqueFactor = 1.10 - 0.48 * clamp(torqueDemand01, 0.0, 2.0);
        double speedFactor = 0.92 + 0.16 * speed01;
        double steerFactor = 1.0 - 0.20 * clamp(steerMag01, 0.0, 1.0);
        double out = tcSlipThreshold * (0.80 + 0.28 * loadFactor) * torqueFactor * speedFactor * steerFactor;
        return clamp(out, 0.040, 0.16);
    }

    private double driveTorqueGripCapNm(double frontLoadN, double rearLoadN, double muEff, double wheelRadiusM) {
        double[] cornerLoads = estimateCornerNormalLoads(frontLoadN, rearLoadN);
        double steer01 = clamp(Math.abs(steeringApplied01), 0.0, 1.0);
        double speed01 = clamp(Math.abs(vehicleSpeedMps) / 95.0, 0.0, 1.0);
        double lateralReserve01 = clamp(0.06 + 0.34 * steer01 * (0.35 + 0.65 * speed01), 0.05, 0.42);

        double capFlN = longitudinalForceCapPerWheel(cornerLoads[0], Math.abs(lastFyFlN),
                muAtLoad(muEff * tireMuScaleForWheel(0, cornerLoads[0], vehicleSpeedMps), cornerLoads[0]), lateralReserve01);
        double capFrN = longitudinalForceCapPerWheel(cornerLoads[1], Math.abs(lastFyFrN),
                muAtLoad(muEff * tireMuScaleForWheel(1, cornerLoads[1], vehicleSpeedMps), cornerLoads[1]), lateralReserve01);
        double capRlN = longitudinalForceCapPerWheel(cornerLoads[2], Math.abs(lastFyRlN),
                muAtLoad(muEff * tireMuScaleForWheel(2, cornerLoads[2], vehicleSpeedMps), cornerLoads[2]), 0.90 * lateralReserve01);
        double capRrN = longitudinalForceCapPerWheel(cornerLoads[3], Math.abs(lastFyRrN),
                muAtLoad(muEff * tireMuScaleForWheel(3, cornerLoads[3], vehicleSpeedMps), cornerLoads[3]), 0.90 * lateralReserve01);
        double[] weights = driveTorqueWeights(Math.abs(vehicleSpeedMps), steeringApplied01);
        double totalForceCapN = Double.POSITIVE_INFINITY;
        if (weights[0] > 1e-6) totalForceCapN = Math.min(totalForceCapN, capFlN / weights[0]);
        if (weights[1] > 1e-6) totalForceCapN = Math.min(totalForceCapN, capFrN / weights[1]);
        if (weights[2] > 1e-6) totalForceCapN = Math.min(totalForceCapN, capRlN / weights[2]);
        if (weights[3] > 1e-6) totalForceCapN = Math.min(totalForceCapN, capRrN / weights[3]);
        if (!Double.isFinite(totalForceCapN)) {
            totalForceCapN = capFlN + capFrN + capRlN + capRrN;
        }
        return Math.max(0.0, totalForceCapN * Math.max(1e-6, wheelRadiusM));
    }

    private double longitudinalForceCapPerWheel(double fzN, double currentFyN, double mu, double reserve01) {
        double cap = Math.max(0.0, mu * Math.max(1.0, fzN));
        double fy = Math.max(Math.abs(currentFyN), clamp(reserve01, 0.0, 0.95) * cap);
        fy = clamp(fy, 0.0, 0.995 * cap);
        return Math.sqrt(Math.max(0.0, cap * cap - fy * fy));
    }

    private double longitudinalTorqueCapPerWheel(double fzN, double fyDemandN, double muBase, double wheelRadiusM) {
        double mu = muAtLoad(muBase, fzN);
        double totalCapN = mu * Math.max(1.0, fzN);
        double fy = clamp(Math.abs(fyDemandN), 0.0, totalCapN * 0.995);
        double fxCapN = Math.sqrt(Math.max(0.0, totalCapN * totalCapN - fy * fy));
        return fxCapN * Math.max(1e-6, wheelRadiusM);
    }

    private double wheelLongitudinalForce(double slipRatio,
                                          double normalLoadN,
                                          double mu,
                                          double stiffness,
                                          double wheelTorqueNm,
                                          double wheelRadiusM,
                                          double driveWeight,
                                          double failureGripScale,
                                          double speedMps,
                                          double gearSign) {
        double maxForce = Math.max(0.0, mu * Math.max(1.0, normalLoadN)) * Math.max(0.0, failureGripScale);
        if (maxForce <= 1e-6) return 0.0;
        double force;
        if (Math.abs(speedMps) < 0.5 && Math.abs(wheelTorqueNm) > 1e-6) {
            force = clamp(wheelTorqueNm / Math.max(1e-6, wheelRadiusM), -maxForce, maxForce);
        } else {
            force = TireModel.longitudinalForce(slipRatio, normalLoadN, mu, stiffness) * Math.max(0.0, failureGripScale);
        }
        force *= diffSlipScale(slipRatio);
        if (driveWeight > 1e-6 && Math.abs(wheelTorqueNm) > 30.0 && Math.abs(speedMps) > 0.8) {
            if (!hasActiveDriveDemand(engineShaftTorqueAvailableNm, gearSign)
                    && Math.signum(force) != 0.0 && Math.signum(wheelTorqueNm) != 0.0
                    && Math.signum(force) != Math.signum(wheelTorqueNm)) {
                force = 0.0;
            }
        }
        return clamp(force, -maxForce, maxForce);
    }

    private double relaxSlipRatio(double rawSlipRatio, double dtSeconds, double speedMps) {
        double raw = clamp(rawSlipRatio, -2.0, 2.0);
        double vx = Math.max(2.0, Math.abs(speedMps));
        double relaxLengthM = 0.48;
        double tau = clamp(relaxLengthM / vx, 0.010, 0.12);
        if (treadContactMode) tau = clamp(tau * treadSlipRelaxTauScale, 0.006, 0.20);
        double a = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tau));
        slipRatioState += (raw - slipRatioState) * a;
        return slipRatioState;
    }

    private double relaxSlipRatioWheel(int wheelIndex, double rawSlipRatio, double dtSeconds, double speedMps) {
        double raw = clamp(rawSlipRatio, -2.0, 2.0);
        double vx = Math.max(2.0, Math.abs(speedMps));
        double relaxLengthM = 0.48;
        double tau = clamp(relaxLengthM / vx, 0.010, 0.12);
        if (treadContactMode) tau = clamp(tau * treadSlipRelaxTauScale, 0.006, 0.20);
        double a = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tau));
        switch (wheelIndex) {
            case 0 -> {
                slipRatioStateFl += (raw - slipRatioStateFl) * a;
                return slipRatioStateFl;
            }
            case 1 -> {
                slipRatioStateFr += (raw - slipRatioStateFr) * a;
                return slipRatioStateFr;
            }
            case 2 -> {
                slipRatioStateRl += (raw - slipRatioStateRl) * a;
                return slipRatioStateRl;
            }
            default -> {
                slipRatioStateRr += (raw - slipRatioStateRr) * a;
                return slipRatioStateRr;
            }
        }
    }

    private double lowSpeedSlipReferenceMps(double vehicleMps, double wheelLinearMps) {
        double vAbs = Math.abs(vehicleMps);
        double wAbs = Math.abs(wheelLinearMps);
        double mixed = 0.55 * vAbs + 0.45 * wAbs;
        double floor = isCorollaProfile() ? 1.8 : 2.2;
        if (treadContactMode) floor = Math.max(floor, 3.2);
        return Math.max(floor, mixed);
    }

    /**
     * A real driven tire at high speed and modest traction demand does not sit at a large
     * persistent positive slip ratio. The wheel should remain very close to road speed once
     * the clutch is fully coupled and the tire is no longer traction-limited.
     */
    private double stabilizeHighSpeedRollingCoupling(double wheelOmega,
                                                     double vehicleSpeedMps,
                                                     double wheelRadiusM,
                                                     double tireForceN,
                                                     double maxTireForceN,
                                                     double torqueDemand01,
                                                     double dtSeconds) {
        if (!Double.isFinite(wheelOmega)) return 0.0;
        if (!Double.isFinite(vehicleSpeedMps) || !Double.isFinite(wheelRadiusM) || wheelRadiusM <= 1e-6) return wheelOmega;
        if (shiftTimer > 1e-6 || clutchEngagement01 < 0.985) return wheelOmega;
        if (brakePedal01 > 0.02 || handbrake01 > 0.02) return wheelOmega;

        double speedAbs = Math.abs(vehicleSpeedMps);
        if (speedAbs < 45.0) return wheelOmega;

        double tractionUtil = maxTireForceN > 1e-6 ? Math.abs(tireForceN) / maxTireForceN : 0.0;
        if (tractionUtil > 0.35 || torqueDemand01 > 0.40) return wheelOmega;

        double targetSlipRatio = tractionUtil < 0.02
                ? 0.0
                : clamp(0.0008 + 0.018 * tractionUtil * tractionUtil, 0.0, 0.0045);
        double slipSign = Math.signum(tireForceN);
        if (slipSign == 0.0) slipSign = Math.signum(vehicleSpeedMps);
        double targetWheelLinear = vehicleSpeedMps + slipSign * targetSlipRatio * Math.max(1.0, speedAbs);
        double targetWheelOmega = targetWheelLinear / wheelRadiusM;
        double speed01 = clamp((speedAbs - 45.0) / 55.0, 0.0, 1.0);
        double rate = 18.0 + 40.0 * speed01 + 28.0 * clamp(0.35 - tractionUtil, 0.0, 0.35) / 0.35;
        return approach(wheelOmega, targetWheelOmega, dtSeconds, rate);
    }

    private double relaxSlipAngle(double state, double rawSlipAngle, double dtSeconds, double vxMps, boolean frontAxle) {
        double raw = clamp(rawSlipAngle, -0.9, 0.9);
        double vx = Math.max(2.0, Math.abs(vxMps));
        double relaxLengthM = frontAxle ? 0.35 : 0.42;
        if (isCorollaProfile()) relaxLengthM *= 1.15;
        double tau = clamp(relaxLengthM / vx, 0.008, 0.18);
        double reversal01 = clamp((-raw * state) / 0.010, 0.0, 1.0);
        tau *= (1.0 - 0.75 * reversal01);
        tau = clamp(tau, 0.003, 0.18);
        double a = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tau));
        return state + (raw - state) * a;
    }

    private double downforceCdAEffective(double speedMps) {
        double v = Math.max(0.0, speedMps);
        double coeff = vehicle.downforceCdA();
        if (chironAssistProfile) {
            return chironTopSpeedMode ? CHIRON_TOP_SPEED_DOWNFORCE_CDA : CHIRON_HANDLING_DOWNFORCE_CDA;
        }
        if (vehicle.activeAeroSpeedMps() > 0.0 && v >= vehicle.activeAeroSpeedMps()) {
            coeff *= vehicle.activeAeroMultiplier();
        }
        if (!Double.isFinite(coeff)) coeff = 0.0;
        return clamp(coeff, -6.0, 18.0);
    }

    private double dragCdAEffective(double speedMps) {
        double baseCdA = Math.max(0.05, vehicle.cdA());
        double coupled = Math.abs(downforceCdAEffective(speedMps));
        double coupling = 0.24;
        if (chironAssistProfile) {
            double frontalAreaM2 = vehicle.hasFrontalArea() ? vehicle.frontalAreaM2() : 2.142;
            double cd = chironTopSpeedMode ? CHIRON_TOP_SPEED_CD : CHIRON_HANDLING_CD;
            baseCdA = cd * frontalAreaM2;
            coupling = chironTopSpeedMode ? CHIRON_TOP_SPEED_DRAG_COUPLING : CHIRON_HANDLING_DRAG_COUPLING;
        }
        double cda = baseCdA + coupling * coupled;
        // Reverse aero is highly inefficient: approximate doubled drag when moving backward.
        if (speedMps < -0.5) cda *= 2.0;
        return Math.max(0.05, cda);
    }

    private double rearLockDemand(double speedMps, double steerCmd01, double throttle01) {
        double speed01 = clamp(speedMps / 95.0, 0.0, 1.0);
        double demand = 0.18 + 0.38 * clamp(throttle01, 0.0, 1.0) + 0.20 * Math.abs(steerCmd01);
        demand *= (1.0 - 0.25 * speed01);
        demand = clamp(demand, 0.05, 0.95);
        return switch (drivetrain.diffType()) {
            case OPEN -> 0.20 * demand;
            case LSD -> demand;
            case LOCKED -> 1.0;
        };
    }

    private double rearTorqueSplitLeftFraction(double fzLeftN, double fzRightN, double lock01) {
        double total = Math.max(1e-6, fzLeftN + fzRightN);
        double loadDelta01 = clamp((fzLeftN - fzRightN) / total, -1.0, 1.0);
        double authority = clamp(lock01, 0.0, 1.0);
        double maxShift = 0.01 + 0.06 * authority;
        return clamp(0.5 + 0.5 * loadDelta01 * maxShift, 0.08, 0.92);
    }

    private double axleUtilization(boolean frontAxle) {
        if (frontAxle && isFrontAxleTractionUnavailable()) return 0.0;
        if (!frontAxle && isRearAxleTractionUnavailable()) return 0.0;
        double fxL = frontAxle ? lastFxFlN : lastFxRlN;
        double fxR = frontAxle ? lastFxFrN : lastFxRrN;
        double fyL = frontAxle ? lastFyFlN : lastFyRlN;
        double fyR = frontAxle ? lastFyFrN : lastFyRrN;
        double fzL = Math.max(1.0, frontAxle ? lastFzFlN : lastFzRlN);
        double fzR = Math.max(1.0, frontAxle ? lastFzFrN : lastFzRrN);
        double muBase = effectiveMu();
        double muL = muAtLoad(muBase * tireMuScaleForWheel(frontAxle ? 0 : 2, fzL, vehicleSpeedMps), fzL);
        double muR = muAtLoad(muBase * tireMuScaleForWheel(frontAxle ? 1 : 3, fzR, vehicleSpeedMps), fzR);
        double capL = muL * fzL;
        double capR = muR * fzR;
        double utilL = Math.hypot(fxL, fyL) / Math.max(1e-6, capL);
        double utilR = Math.hypot(fxR, fyR) / Math.max(1e-6, capR);
        return clamp(0.5 * (utilL + utilR), 0.0, 2.5);
    }

    private double cvtTotalRatioForStep(double dtSeconds) {
        double ratio = cvt.step(drivetrain, gear, dtSeconds, wheelOmegaRadPerSec,
                engineRedlineRpmTarget, engineIdleRpmTarget, driverThrottle01, brakePedal01);
        gear = cvt.normalizedGear();
        return ratio;
    }

    private double stabilizedEngineLoad(double rawLoadTorqueNm, double engineOmegaRadPerSec) {
        double rpm = Math.max(0.0, engineOmegaRadPerSec * 60.0 / (2.0 * Math.PI));
        double throttle = driverThrottle01;
        double load = rawLoadTorqueNm;
        // Protect launch/anti-stall: do not let positive driveline load exceed available engine drive by a large margin.
        double launchLoadCapRpm = isCvtLike()
                ? 2200.0
                : clamp(Math.max(engineIdleRpmTarget + 900.0, 0.34 * Math.max(engineRedlineRpmTarget, engineIdleRpmTarget + 1200.0)),
                        engineIdleRpmTarget + 500.0,
                        3600.0);
        if (throttle > 0.12 && brakePedal01 < 0.05 && rpm < launchLoadCapRpm && load > 0.0) {
            double allowed = Math.max(70.0, Math.max(0.0, engineTorqueAvgNm) + (isCvtLike() ? 120.0 : 150.0));
            load = Math.min(load, allowed);
        }
        // On closed-throttle braking/coast, aggressively limit positive load reflection to prevent RPM climb.
        if (throttle < 0.08 && brakePedal01 > 0.10 && load > 0.0) {
            double coastCap = 35.0 + 0.02 * rpm;
            load = Math.min(load, coastCap);
        }
        return load;
    }

    private static double finiteOr(double v, double fallback) {
        return Double.isFinite(v) ? v : fallback;
    }

    private double updateEngineTorqueAverage(double torqueNm, double dtSeconds) {
        if (dtSeconds <= 0.0) {
            return engineTorqueAvgNm;
        }
        engineTorqueSamples.addLast(new TorqueSample(torqueNm, dtSeconds));
        engineTorqueWindowTimeS += dtSeconds;
        engineTorqueWindowIntegralNmS += torqueNm * dtSeconds;

        while (engineTorqueWindowTimeS > ENGINE_TORQUE_AVG_WINDOW_S + 1e-12 && !engineTorqueSamples.isEmpty()) {
            double overflow = engineTorqueWindowTimeS - ENGINE_TORQUE_AVG_WINDOW_S;
            TorqueSample oldest = engineTorqueSamples.peekFirst();
            if (oldest == null) break;
            if (oldest.durationS <= overflow + 1e-12) {
                engineTorqueSamples.removeFirst();
                engineTorqueWindowTimeS -= oldest.durationS;
                engineTorqueWindowIntegralNmS -= oldest.torqueNm * oldest.durationS;
            } else {
                oldest.durationS -= overflow;
                engineTorqueWindowTimeS -= overflow;
                engineTorqueWindowIntegralNmS -= oldest.torqueNm * overflow;
            }
        }
        if (engineTorqueWindowTimeS <= 1e-9) {
            engineTorqueAvgNm = torqueNm;
        } else {
            engineTorqueAvgNm = engineTorqueWindowIntegralNmS / engineTorqueWindowTimeS;
        }
        if (!Double.isFinite(engineTorqueAvgNm)) {
            engineTorqueAvgNm = 0.0;
        }
        return engineTorqueAvgNm;
    }

    private void updateClutchTemp(double slipPower, double dtSeconds) {
        double ambient = 330.0;
        double heatRate = slipPower * 0.00008;
        double cooling = (clutchTempK - ambient) * 0.8;
        clutchTempK += (heatRate - cooling) * dtSeconds;
        clutchTempK = clamp(clutchTempK, 300.0, 800.0);
    }

    private double clutchFade() {
        double start = 480.0;
        double end = 700.0;
        if (clutchTempK <= start) return 1.0;
        double t = clamp((clutchTempK - start) / (end - start), 0.0, 1.0);
        return clamp(1.0 - 0.5 * t, 0.5, 1.0);
    }

    private static boolean containsAny(String haystackLower, String... needlesLower) {
        if (haystackLower == null || needlesLower == null) return false;
        for (String needle : needlesLower) {
            if (needle != null && !needle.isBlank() && haystackLower.contains(needle)) return true;
        }
        return false;
    }

    private static String suspensionFamily(String suspensionType) {
        String s = String.valueOf(suspensionType == null ? "" : suspensionType).toLowerCase();
        if (containsAny(s, "pushrod", "inboard")) return "pushrod";
        if (containsAny(s, "double", "wishbone", "sla")) return "double";
        if (containsAny(s, "multi", "five-link", "5-link")) return "multi";
        if (containsAny(s, "macpherson", "strut")) return "macpherson";
        if (containsAny(s, "torsion", "twist beam", "twist-beam", "semi-independent", "beam")) return "torsion";
        if (containsAny(s, "solid", "live", "de dion", "de-dion", "leaf", "trailing arm", "semi-trailing")) return "solid";
        return "default";
    }

    private static double suspensionTypeTrackWidthFactor(String suspensionType) {
        return switch (suspensionFamily(suspensionType)) {
            case "pushrod" -> 0.61;
            case "double" -> 0.615;
            case "multi" -> 0.62;
            case "macpherson" -> 0.625;
            case "torsion" -> 0.63;
            case "solid" -> 0.64;
            default -> 0.62;
        };
    }

    private static double suspensionTypeSteeringPrecisionFactor(String suspensionType) {
        return switch (suspensionFamily(suspensionType)) {
            case "pushrod" -> 1.12;
            case "double" -> 1.08;
            case "multi" -> 1.04;
            case "macpherson" -> 1.0;
            case "torsion" -> 0.94;
            case "solid" -> 0.86;
            default -> 1.0;
        };
    }

    private static double suspensionTypeRollRigidityFactor(String suspensionType) {
        return switch (suspensionFamily(suspensionType)) {
            case "pushrod" -> 1.24;
            case "double" -> 1.14;
            case "multi" -> 1.08;
            case "macpherson" -> 1.0;
            case "torsion" -> 0.88;
            case "solid" -> 0.80;
            default -> 1.0;
        };
    }

    private static double suspensionTypePitchControlFactor(String suspensionType) {
        return switch (suspensionFamily(suspensionType)) {
            case "pushrod" -> 1.18;
            case "double" -> 1.10;
            case "multi" -> 1.06;
            case "macpherson" -> 1.0;
            case "torsion" -> 0.90;
            case "solid" -> 0.82;
            default -> 1.0;
        };
    }

    private static double suspensionTypeCamberGainFactor(String suspensionType, boolean frontAxle) {
        return switch (suspensionFamily(suspensionType)) {
            case "pushrod" -> frontAxle ? 1.25 : 1.18;
            case "double" -> frontAxle ? 1.20 : 1.12;
            case "multi" -> frontAxle ? 1.08 : 1.06;
            case "macpherson" -> frontAxle ? 1.0 : 0.94;
            case "torsion" -> frontAxle ? 0.92 : 0.85;
            case "solid" -> 0.70;
            default -> 1.0;
        };
    }

    private static double deriveCasterDeg(String frontSuspType, String rearSuspType) {
        double base = 6.0;
        base += 1.1 * (suspensionTypeSteeringPrecisionFactor(frontSuspType) - 1.0);
        base += 0.3 * (suspensionTypePitchControlFactor(rearSuspType) - 1.0);
        return clamp(base, 2.0, 12.0);
    }

    private static double deriveKpiDeg(String frontSuspType) {
        String s = String.valueOf(frontSuspType == null ? "" : frontSuspType).toLowerCase();
        double base = 10.0;
        if (s.contains("double")) base = 9.0;
        else if (s.contains("pushrod")) base = 8.5;
        else if (s.contains("multi")) base = 10.5;
        else if (s.contains("torsion")) base = 11.0;
        else if (s.contains("solid") || s.contains("live")) base = 11.5;
        return clamp(base, 4.0, 16.0);
    }

    private static double deriveAckermannPct(String frontSuspType, String rearSuspType) {
        double base = 82.0;
        base += 6.0 * (suspensionTypeSteeringPrecisionFactor(frontSuspType) - 1.0);
        base += 3.0 * (suspensionTypeRollRigidityFactor(rearSuspType) - 1.0);
        return clamp(base, 55.0, 110.0);
    }

    private static double deriveAntiDivePct(String frontSuspType, String chassisMaterial) {
        double base = 10.0 + 16.0 * (suspensionTypePitchControlFactor(frontSuspType) - 1.0);
        base += 8.0 * (chassisRigidityFactor(chassisMaterial) - 1.0);
        return clamp(base, 0.0, 75.0);
    }

    private static double deriveAntiSquatPct(String rearSuspType, String chassisMaterial) {
        double base = 10.0 + 18.0 * (suspensionTypePitchControlFactor(rearSuspType) - 1.0);
        base += 6.0 * (chassisRigidityFactor(chassisMaterial) - 1.0);
        return clamp(base, 0.0, 80.0);
    }

    private static double deriveAxleSpringRateNPerM(double staticAxleLoadN, String suspType, String chassisMaterial, boolean frontAxle) {
        double loadScale = Math.sqrt(Math.max(1.0, staticAxleLoadN) / 7000.0);
        double typeScale = suspensionTypeRollRigidityFactor(suspType);
        double chassisScale = Math.pow(chassisRigidityFactor(chassisMaterial), 0.35);
        double base = frontAxle ? 60_000.0 : 65_000.0;
        return clamp(base * loadScale * typeScale * chassisScale, 18_000.0, 260_000.0);
    }

    private static double deriveArbRateNmPerDeg(double springRateNPerM, String suspType, boolean frontAxle) {
        double baseRatio = frontAxle ? 0.014 : 0.015;
        double typeScale = suspensionTypeRollRigidityFactor(suspType);
        double rate = springRateNPerM * baseRatio * Math.pow(typeScale, 0.75);
        return clamp(rate, 150.0, 10_000.0);
    }

    private static double deriveDamperBumpNPerMps(double springRateNPerM, String suspType) {
        double typeScale = suspensionTypePitchControlFactor(suspType);
        double rate = 12.0 * Math.sqrt(Math.max(1.0, springRateNPerM)) * typeScale;
        return clamp(rate, 900.0, 22_000.0);
    }

    private static double effectiveAxleWheelRateNPerM(double springRateNPerM,
                                                      double arbRateNmPerDeg,
                                                      String suspType,
                                                      boolean frontAxle) {
        double spring = clamp(springRateNPerM, 15_000.0, 300_000.0);
        double arb = clamp(arbRateNmPerDeg, 120.0, 12_000.0);
        double typeRoll = suspensionTypeRollRigidityFactor(suspType);
        double arbAsLinear = arb * 56.0 * (frontAxle ? 1.0 : 1.08);
        return clamp((spring + arbAsLinear) * typeRoll, 18_000.0, 500_000.0);
    }

    private static double deriveSuspensionPitchFreqHz(double frontRateNPerM,
                                                      double rearRateNPerM,
                                                      double frontCornerMassKg,
                                                      double rearCornerMassKg,
                                                      String chassisMaterial,
                                                      double frameThicknessMm) {
        double fFront = Math.sqrt(Math.max(1.0, frontRateNPerM) / Math.max(40.0, frontCornerMassKg)) / (2.0 * Math.PI);
        double fRear = Math.sqrt(Math.max(1.0, rearRateNPerM) / Math.max(40.0, rearCornerMassKg)) / (2.0 * Math.PI);
        double rigidity = chassisRigidityFactor(chassisMaterial) * Math.pow(clamp(frameThicknessMm, 1.0, 8.0) / 2.1, 0.18);
        return clamp(0.5 * (fFront + fRear) * Math.pow(rigidity, 0.20), 1.0, 4.2);
    }

    private static double deriveSuspensionRollFreqHz(double frontRateNPerM,
                                                     double rearRateNPerM,
                                                     double frontCornerMassKg,
                                                     double rearCornerMassKg,
                                                     String chassisMaterial,
                                                     double frameThicknessMm,
                                                     String frontSuspType,
                                                     String rearSuspType) {
        double fFront = Math.sqrt(Math.max(1.0, frontRateNPerM) / Math.max(40.0, frontCornerMassKg)) / (2.0 * Math.PI);
        double fRear = Math.sqrt(Math.max(1.0, rearRateNPerM) / Math.max(40.0, rearCornerMassKg)) / (2.0 * Math.PI);
        double suspScale = 0.5 * (suspensionTypeRollRigidityFactor(frontSuspType) + suspensionTypeRollRigidityFactor(rearSuspType));
        double rigidity = chassisRigidityFactor(chassisMaterial) * Math.pow(clamp(frameThicknessMm, 1.0, 8.0) / 2.1, 0.22);
        return clamp(0.5 * (fFront + fRear) * Math.pow(suspScale * rigidity, 0.26), 1.1, 4.8);
    }

    private static double deriveDampingRatio(double equivalentDamperNPerMps,
                                             double effectiveAxleMassKg,
                                             double effectiveRateNPerM,
                                             double antiGeom01,
                                             boolean frontAxle) {
        double cCrit = 2.0 * Math.sqrt(Math.max(1.0, effectiveRateNPerM) * Math.max(30.0, effectiveAxleMassKg));
        double zeta = equivalentDamperNPerMps / Math.max(1e-6, cCrit);
        zeta *= 1.0 + 0.18 * clamp(antiGeom01, 0.0, 0.95);
        if (!frontAxle) zeta *= 1.04;
        return clamp(zeta, 0.45, 1.8);
    }

    private static double deriveHeaveStiffnessNPerM(double frontRateNPerM,
                                                    double rearRateNPerM,
                                                    String chassisMaterial,
                                                    String subframeMaterial) {
        double combined = frontRateNPerM + rearRateNPerM;
        double structure = Math.pow(chassisRigidityFactor(chassisMaterial), 0.22)
                * Math.pow(drivelineMaterialStrengthFactor(subframeMaterial), 0.10);
        return clamp(combined * 1.45 * structure, 120_000.0, 700_000.0);
    }

    private static double deriveHeaveDampingNsPerM(double frontBumpNPerMps,
                                                   double rearBumpNPerMps,
                                                   String chassisMaterial) {
        double base = 2.2 * (frontBumpNPerMps + rearBumpNPerMps);
        double structure = Math.pow(chassisRigidityFactor(chassisMaterial), 0.20);
        return clamp(base * structure, 8_000.0, 90_000.0);
    }

    private static double deriveSuspensionLongAccelTauS(double pitchFreqHz, double antiDive01, double antiSquat01) {
        double avgAnti = 0.5 * (clamp(antiDive01, 0.0, 0.95) + clamp(antiSquat01, 0.0, 0.95));
        double tau = 0.030 / Math.max(0.6, pitchFreqHz) * (1.0 - 0.35 * avgAnti);
        return clamp(tau, 0.008, 0.090);
    }

    private static double deriveSuspensionLatAccelTauS(double rollFreqHz, String frontSuspType, String rearSuspType) {
        double avgRigidity = 0.5 * (suspensionTypeRollRigidityFactor(frontSuspType) + suspensionTypeRollRigidityFactor(rearSuspType));
        double tau = 0.050 / Math.max(0.7, rollFreqHz) / Math.pow(avgRigidity, 0.22);
        return clamp(tau, 0.012, 0.110);
    }

    private static double derivePitchLimitRad(String chassisMaterial, double frameThicknessMm) {
        double rigid = chassisRigidityFactor(chassisMaterial) * Math.pow(clamp(frameThicknessMm, 1.0, 8.0) / 2.1, 0.22);
        return clamp(0.50 / Math.max(0.65, rigid), 0.16, 0.58);
    }

    private static double deriveRollLimitRad(String chassisMaterial,
                                             double frameThicknessMm,
                                             String frontSuspType,
                                             String rearSuspType) {
        double rigid = chassisRigidityFactor(chassisMaterial) * Math.pow(clamp(frameThicknessMm, 1.0, 8.0) / 2.1, 0.24);
        double susp = 0.5 * (suspensionTypeRollRigidityFactor(frontSuspType) + suspensionTypeRollRigidityFactor(rearSuspType));
        return clamp(0.42 / Math.max(0.6, rigid * Math.pow(susp, 0.24)), 0.13, 0.50);
    }

    private static double chassisArchitectureRigidityFactor(String chassisDescriptor) {
        String s = String.valueOf(chassisDescriptor == null ? "" : chassisDescriptor).toLowerCase();
        if (containsAny(s, "monocoque", "unibody", "uni-body")) return 1.12;
        if (containsAny(s, "spaceframe", "space frame", "tubular")) return 1.06;
        if (containsAny(s, "backbone")) return 0.94;
        if (containsAny(s, "ladder")) return 0.88;
        return 1.0;
    }

    private static double chassisRigidityFactor(String chassisDescriptor) {
        return chassisMaterialStrengthFactor(chassisDescriptor) * chassisArchitectureRigidityFactor(chassisDescriptor);
    }

    private static double parkingBrakeGainForType(String parkingBrakeType) {
        String p = String.valueOf(parkingBrakeType == null ? "" : parkingBrakeType).toLowerCase();
        if (p.contains("hydraulic")) return 1.25;
        if (p.contains("drift")) return 1.30;
        if (p.contains("electronic")) return 0.78;
        if (p.contains("cable")) return 1.0;
        if (p.contains("mechanical")) return 1.0;
        return 1.0;
    }

    private static double approach(double current, double target, double dtSeconds, double ratePerSecond) {
        if (!Double.isFinite(current)) current = 0.0;
        if (!Double.isFinite(target)) target = 0.0;
        double maxStep = Math.max(0.0, ratePerSecond) * clamp(finiteOr(dtSeconds, 0.0), 0.0, 0.1);
        if (target > current) return Math.min(target, current + maxStep);
        return Math.max(target, current - maxStep);
    }

    private static double tireTypeStrengthFactor(String tireType) {
        String t = String.valueOf(tireType == null ? "" : tireType).toLowerCase();
        if (t.contains("slick")) return 1.28;
        if (t.contains("semi")) return 1.18;
        if (t.contains("track")) return 1.14;
        if (t.contains("ultra")) return 1.10;
        if (t.contains("all-season")) return 0.90;
        if (t.contains("wet")) return 0.95;
        return 1.0;
    }

    private interface MaterialFactorResolver {
        double resolve(String materialTerm);
    }

    private static final class MaterialBlendTerm {
        final String material;
        final double weight;

        MaterialBlendTerm(String material, double weight) {
            this.material = material;
            this.weight = weight;
        }
    }

    private static final class MaterialProfile {
        final double densityKgPerM3;
        final double costUsdPerKg;
        final double stressLimitMpa;
        final double gripFactor;

        MaterialProfile(double densityKgPerM3, double costUsdPerKg, double stressLimitMpa, double gripFactor) {
            this.densityKgPerM3 = densityKgPerM3;
            this.costUsdPerKg = costUsdPerKg;
            this.stressLimitMpa = stressLimitMpa;
            this.gripFactor = gripFactor;
        }
    }

    private static final java.util.Map<String, MaterialProfile> MATERIAL_PROFILE_TABLE = buildMaterialProfileTable();

    private static java.util.Map<String, MaterialProfile> buildMaterialProfileTable() {
        java.util.Map<String, MaterialProfile> m = new java.util.HashMap<>();
        putMaterialProfile(m, "mild steel", 7850, 1.6, 300, 1.00);
        putMaterialProfile(m, "high-strength steel", 7800, 2.5, 520, 1.00);
        putMaterialProfile(m, "steel", 7850, 1.9, 350, 1.00);
        putMaterialProfile(m, "stamped steel", 7800, 2.4, 320, 1.00);
        putMaterialProfile(m, "cast iron", 7200, 1.4, 240, 0.99);
        putMaterialProfile(m, "high-carbon iron", 7250, 2.4, 280, 0.99);
        putMaterialProfile(m, "compacted graphite iron", 7100, 3.4, 320, 1.00);
        putMaterialProfile(m, "cast steel", 7750, 2.6, 420, 1.00);
        putMaterialProfile(m, "forged steel", 7850, 3.8, 620, 1.00);
        putMaterialProfile(m, "billet steel", 7850, 5.8, 680, 1.00);
        putMaterialProfile(m, "chromoly steel", 7850, 4.6, 760, 1.00);
        putMaterialProfile(m, "case-hardened steel", 7850, 4.2, 720, 1.00);
        putMaterialProfile(m, "tool steel", 7850, 4.8, 820, 1.00);
        putMaterialProfile(m, "hardened steel", 7850, 3.8, 760, 1.00);
        putMaterialProfile(m, "powdered metal steel", 7600, 4.1, 540, 1.00);
        putMaterialProfile(m, "aluminum alloy", 2700, 5.0, 260, 0.99);
        putMaterialProfile(m, "cast aluminum", 2700, 4.3, 190, 0.99);
        putMaterialProfile(m, "forged aluminum", 2720, 6.7, 330, 1.00);
        putMaterialProfile(m, "hypereutectic aluminum", 2680, 5.4, 290, 0.99);
        putMaterialProfile(m, "magnesium alloy", 1800, 9.8, 170, 0.98);
        putMaterialProfile(m, "titanium alloy", 4500, 34.0, 900, 1.00);
        putMaterialProfile(m, "titanium", 4500, 34.0, 900, 1.00);
        putMaterialProfile(m, "carbon fiber composite", 1600, 48.0, 820, 1.01);
        putMaterialProfile(m, "carbon composite", 1650, 48.0, 700, 1.01);
        putMaterialProfile(m, "glass fiber composite", 1900, 8.6, 360, 1.00);
        putMaterialProfile(m, "carbon-carbon", 1750, 120.0, 420, 1.01);
        putMaterialProfile(m, "carbon-ceramic", 2350, 145.0, 520, 1.00);
        putMaterialProfile(m, "hybrid ceramic", 6200, 58.0, 620, 1.00);
        putMaterialProfile(m, "full ceramic", 3900, 72.0, 430, 1.00);
        putMaterialProfile(m, "ceramic", 3900, 26.0, 430, 1.00);
        putMaterialProfile(m, "aramid", 1440, 24.0, 360, 1.02);
        putMaterialProfile(m, "kevlar", 1440, 26.0, 390, 1.03);
        putMaterialProfile(m, "nylon", 1140, 4.2, 95, 0.97);
        putMaterialProfile(m, "plastic", 1050, 2.2, 70, 0.94);
        putMaterialProfile(m, "polyester", 1380, 3.6, 80, 0.95);
        putMaterialProfile(m, "steel-belted radial", 1300, 7.2, 130, 1.00);
        putMaterialProfile(m, "aramid reinforced radial", 1280, 15.0, 165, 1.03);
        putMaterialProfile(m, "nylon reinforced radial", 1220, 6.5, 120, 0.98);
        putMaterialProfile(m, "bias-ply nylon", 1180, 5.8, 105, 0.94);
        putMaterialProfile(m, "organic friction composite", 1450, 14.0, 170, 1.00);
        putMaterialProfile(m, "kevlar friction composite", 1500, 28.0, 230, 1.02);
        putMaterialProfile(m, "ceramic puck", 2700, 22.0, 320, 1.00);
        putMaterialProfile(m, "sintered metallic", 7300, 18.0, 520, 1.00);
        putMaterialProfile(m, "thermoplastic", 1150, 3.2, 65, 0.95);
        putMaterialProfile(m, "mixed-material", 3200, 12.0, 260, 1.00);
        putMaterialProfile(m, "silicon steel + ndfeb", 7600, 18.0, 420, 1.00);
        putMaterialProfile(m, "silicon steel + ferrite", 7450, 10.5, 390, 1.00);
        putMaterialProfile(m, "amorphous steel + ndfeb", 7520, 20.5, 430, 1.00);
        putMaterialProfile(m, "steel + copper (induction)", 8000, 11.5, 360, 1.00);
        putMaterialProfile(m, "other/custom", 3000, 8.0, 240, 1.00);
        return m;
    }

    private static void putMaterialProfile(java.util.Map<String, MaterialProfile> map,
                                           String token,
                                           double densityKgPerM3,
                                           double costUsdPerKg,
                                           double stressLimitMpa,
                                           double gripFactor) {
        if (map == null || token == null || token.isBlank()) return;
        String k = token.trim().toLowerCase();
        map.put(k, new MaterialProfile(
                clamp(densityKgPerM3, 600.0, 22_000.0),
                clamp(costUsdPerKg, 0.1, 5000.0),
                clamp(stressLimitMpa, 20.0, 3000.0),
                clamp(gripFactor, 0.60, 1.40)
        ));
    }

    private static MaterialProfile fallbackMaterialProfile() {
        return new MaterialProfile(3000.0, 8.0, 240.0, 1.0);
    }

    private static MaterialProfile materialProfileForToken(String material) {
        String m = String.valueOf(material == null ? "" : material).trim().toLowerCase();
        if (m.isBlank()) return fallbackMaterialProfile();
        MaterialProfile p = MATERIAL_PROFILE_TABLE.get(m);
        if (p != null) return p;
        if (m.contains("chromoly")) return MATERIAL_PROFILE_TABLE.get("chromoly steel");
        if (m.contains("high-strength steel")) return MATERIAL_PROFILE_TABLE.get("high-strength steel");
        if (m.contains("forged steel")) return MATERIAL_PROFILE_TABLE.get("forged steel");
        if (m.contains("steel")) return MATERIAL_PROFILE_TABLE.get("steel");
        if (m.contains("titanium")) return MATERIAL_PROFILE_TABLE.get("titanium alloy");
        if (m.contains("magnesium")) return MATERIAL_PROFILE_TABLE.get("magnesium alloy");
        if (m.contains("forged aluminum")) return MATERIAL_PROFILE_TABLE.get("forged aluminum");
        if (m.contains("cast aluminum")) return MATERIAL_PROFILE_TABLE.get("cast aluminum");
        if (m.contains("aluminum")) return MATERIAL_PROFILE_TABLE.get("aluminum alloy");
        if (m.contains("carbon-ceramic") || (m.contains("carbon") && m.contains("ceramic"))) return MATERIAL_PROFILE_TABLE.get("carbon-ceramic");
        if (m.contains("carbon")) return MATERIAL_PROFILE_TABLE.get("carbon composite");
        if (m.contains("ceramic")) return MATERIAL_PROFILE_TABLE.get("ceramic");
        if (m.contains("aramid")) return MATERIAL_PROFILE_TABLE.get("aramid");
        if (m.contains("kevlar")) return MATERIAL_PROFILE_TABLE.get("kevlar");
        if (m.contains("nylon")) return MATERIAL_PROFILE_TABLE.get("nylon");
        if (m.contains("plastic")) return MATERIAL_PROFILE_TABLE.get("plastic");
        if (m.contains("polyester")) return MATERIAL_PROFILE_TABLE.get("polyester");
        if (m.contains("iron")) return MATERIAL_PROFILE_TABLE.get("cast iron");
        return fallbackMaterialProfile();
    }

    private static double stressFactorFromMaterial(String material, double referenceStressMpa, double exponent) {
        MaterialProfile p = materialProfileForToken(material);
        double ref = Math.max(25.0, referenceStressMpa);
        double ratio = clamp(p.stressLimitMpa / ref, 0.35, 3.0);
        return Math.pow(ratio, Math.max(0.1, exponent));
    }

    private static double materialThermalLimitKSingle(String material) {
        String m = String.valueOf(material == null ? "" : material).toLowerCase();
        if (m.contains("carbon-ceramic")) return 1700.0;
        if (m.contains("hybrid ceramic")) return 1600.0;
        if (m.contains("ceramic")) return 1500.0;
        if (m.contains("carbon-carbon")) return 1650.0;
        if (m.contains("titanium")) return 1260.0;
        if (m.contains("chromoly")) return 1080.0;
        if (m.contains("steel")) return 1040.0;
        if (m.contains("iron")) return 980.0;
        if (m.contains("forged aluminum") || m.contains("hypereutectic")) return 760.0;
        if (m.contains("aluminum") || m.contains("aluminium")) return 730.0;
        if (m.contains("magnesium")) return 650.0;
        if (m.contains("aramid") || m.contains("kevlar")) return 520.0;
        if (m.contains("glass fiber")) return 600.0;
        if (m.contains("carbon")) return 680.0;
        if (m.contains("organic friction")) return 720.0;
        if (m.contains("sintered")) return 930.0;
        if (m.contains("nylon")) return 440.0;
        if (m.contains("plastic") || m.contains("thermoplastic") || m.contains("polyester")) return 430.0;
        return 860.0;
    }

    private static double materialThermalLimitK(String materialDescriptor, double fallbackK) {
        String descriptor = String.valueOf(materialDescriptor == null ? "" : materialDescriptor).trim();
        if (descriptor.isBlank()) return fallbackK;
        java.util.ArrayList<String> rawTerms = splitMaterialBlendTerms(descriptor);
        if (rawTerms.isEmpty()) return clamp(materialThermalLimitKSingle(descriptor), 300.0, 2200.0);
        double sumW = 0.0;
        double sumV = 0.0;
        for (String rawTerm : rawTerms) {
            MaterialBlendTerm term = parseMaterialBlendTerm(rawTerm);
            if (term == null || term.material == null || term.material.isBlank()) continue;
            double w = clamp(term.weight, 1e-4, 100.0);
            double v = materialThermalLimitKSingle(term.material);
            if (!Double.isFinite(v)) continue;
            sumW += w;
            sumV += w * v;
        }
        if (sumW <= 1e-9) return fallbackK;
        return clamp(sumV / sumW, 300.0, 2200.0);
    }

    private static double tireMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::tireMaterialStrengthFactorSingle, 0.80, 1.32);
    }

    private static double tireMaterialGripFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::tireMaterialGripFactorSingle, 0.76, 1.22);
    }

    private static double tireMaterialStrengthFactorSingle(String material) {
        double base = stressFactorFromMaterial(material, 140.0, 0.48);
        String m = String.valueOf(material == null ? "" : material).toLowerCase();
        if (m.contains("reinforced")) base *= 1.02;
        if (m.contains("bias")) base *= 0.96;
        return clamp(base, 0.70, 1.45);
    }

    private static double tireMaterialGripFactorSingle(String material) {
        MaterialProfile p = materialProfileForToken(material);
        String m = String.valueOf(material == null ? "" : material).toLowerCase();
        double g = p.gripFactor;
        if (m.contains("slick")) g *= 1.02;
        return clamp(g, 0.84, 1.18);
    }

    private static double tireTreadDepthStrengthFactor(double treadDepthMm) {
        double d = clamp(treadDepthMm, 0.5, 20.0);
        return clamp(Math.pow(d / 8.0, 0.20), 0.88, 1.18);
    }

    private static double suspensionTypeStrengthFactor(String suspensionType) {
        String s = String.valueOf(suspensionType == null ? "" : suspensionType).toLowerCase();
        if (s.contains("reinforced")) return 1.45;
        if (s.contains("double")) return 1.14;
        if (s.contains("multi")) return 1.10;
        if (s.contains("pushrod")) return 1.18;
        if (s.contains("macpherson")) return 1.0;
        if (s.contains("torsion")) return 0.92;
        return 1.0;
    }

    private static double suspensionMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::suspensionMaterialStrengthFactorSingle, 0.72, 1.28);
    }

    private static double suspensionMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 420.0, 0.44), 0.66, 1.42);
    }

    private static double strutDiameterStrengthFactor(double diameterMm) {
        double d = clamp(diameterMm, 5.0, 60.0);
        return clamp(Math.pow(d / 22.0, 0.55), 0.45, 1.95);
    }

    private static double chassisMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::chassisMaterialStrengthFactorSingle, 0.65, 1.55);
    }

    private static double chassisMaterialStrengthFactorSingle(String material) {
        double stress = stressFactorFromMaterial(material, 340.0, 0.40);
        MaterialProfile p = materialProfileForToken(material);
        double densityPenalty = Math.pow(clamp(p.densityKgPerM3 / 7800.0, 0.35, 1.30), 0.08);
        return clamp(stress * densityPenalty, 0.60, 1.60);
    }

    private static double drivelineMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::drivelineMaterialStrengthFactorSingle, 0.66, 1.42);
    }

    private static double drivelineMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 560.0, 0.46), 0.64, 1.54);
    }

    private static double axleMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::axleMaterialStrengthFactorSingle, 0.62, 1.36);
    }

    private static double axleMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 600.0, 0.46), 0.60, 1.50);
    }

    private static double bearingMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::bearingMaterialStrengthFactorSingle, 0.74, 1.30);
    }

    private static double bearingMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 700.0, 0.42), 0.70, 1.45);
    }

    private static double brakeMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::brakeMaterialStrengthFactorSingle, 0.70, 1.40);
    }

    private static double brakeMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 320.0, 0.40), 0.66, 1.58);
    }

    private static double clutchMaterialStrengthFactor(String materialDescriptor) {
        return blendedMaterialFactor(materialDescriptor, DrivetrainModel::clutchMaterialStrengthFactorSingle, 0.76, 1.28);
    }

    private static double clutchMaterialStrengthFactorSingle(String material) {
        return clamp(stressFactorFromMaterial(material, 220.0, 0.36), 0.72, 1.42);
    }

    private static double blendedMaterialFactor(String materialDescriptor,
                                                MaterialFactorResolver resolver,
                                                double minFactor,
                                                double maxFactor) {
        if (resolver == null) return 1.0;
        String descriptor = String.valueOf(materialDescriptor == null ? "" : materialDescriptor).trim();
        if (descriptor.isEmpty()) return clamp(resolver.resolve(""), minFactor, maxFactor);
        java.util.ArrayList<String> rawTerms = splitMaterialBlendTerms(descriptor);
        if (rawTerms.isEmpty()) return clamp(resolver.resolve(descriptor), minFactor, maxFactor);
        double weightSum = 0.0;
        double weightedFactorSum = 0.0;
        for (String rawTerm : rawTerms) {
            MaterialBlendTerm term = parseMaterialBlendTerm(rawTerm);
            if (term == null || term.material == null || term.material.isBlank()) continue;
            if (!Double.isFinite(term.weight) || term.weight <= 0.0) continue;
            double factor = resolver.resolve(term.material);
            if (!Double.isFinite(factor)) continue;
            weightedFactorSum += factor * term.weight;
            weightSum += term.weight;
        }
        if (weightSum <= 1e-9) return clamp(resolver.resolve(descriptor), minFactor, maxFactor);
        return clamp(weightedFactorSum / weightSum, minFactor, maxFactor);
    }

    private static java.util.ArrayList<String> splitMaterialBlendTerms(String descriptor) {
        java.util.ArrayList<String> out = new java.util.ArrayList<>();
        if (descriptor == null || descriptor.isBlank()) return out;
        StringBuilder cur = new StringBuilder();
        for (int i = 0; i < descriptor.length(); i++) {
            char c = descriptor.charAt(i);
            if (c == ',' || c == ';' || c == '|' || c == '+') {
                String token = cur.toString().trim();
                if (!token.isBlank()) out.add(token);
                cur.setLength(0);
            } else {
                cur.append(c);
            }
        }
        String tail = cur.toString().trim();
        if (!tail.isBlank()) out.add(tail);
        return out;
    }

    private static MaterialBlendTerm parseMaterialBlendTerm(String rawTerm) {
        if (rawTerm == null) return null;
        String term = rawTerm.trim();
        if (term.isBlank()) return null;
        double weight = Double.NaN;
        String material = term;

        int sep = Math.max(term.lastIndexOf(':'), term.lastIndexOf('='));
        if (sep > 0 && sep < term.length() - 1) {
            String wText = term.substring(sep + 1).trim();
            double w = parseBlendWeight(wText);
            if (Double.isFinite(w) && w > 0.0) {
                weight = w;
                material = term.substring(0, sep).trim();
            }
        }

        int star = term.indexOf('*');
        if (!Double.isFinite(weight) && star > 0 && star < term.length() - 1) {
            double w = parseBlendWeight(term.substring(0, star));
            if (Double.isFinite(w) && w > 0.0) {
                weight = w;
                material = term.substring(star + 1).trim();
            }
        }

        int firstSpace = term.indexOf(' ');
        if (!Double.isFinite(weight) && firstSpace > 0 && firstSpace < term.length() - 1) {
            double w = parseBlendWeight(term.substring(0, firstSpace));
            String m = term.substring(firstSpace + 1).trim();
            if (Double.isFinite(w) && w > 0.0 && !m.isBlank()) {
                weight = w;
                material = m;
            }
        }

        int lastSpace = term.lastIndexOf(' ');
        if (!Double.isFinite(weight) && lastSpace > 0 && lastSpace < term.length() - 1) {
            double w = parseBlendWeight(term.substring(lastSpace + 1));
            String m = term.substring(0, lastSpace).trim();
            if (Double.isFinite(w) && w > 0.0 && !m.isBlank()) {
                weight = w;
                material = m;
            }
        }

        if (!Double.isFinite(weight) || weight <= 0.0) weight = 1.0;
        if (material == null || material.isBlank()) return null;
        return new MaterialBlendTerm(material, clamp(weight, 1e-4, 100.0));
    }

    private static double parseBlendWeight(String rawWeight) {
        if (rawWeight == null) return Double.NaN;
        String w = rawWeight.trim().toLowerCase();
        if (w.isBlank()) return Double.NaN;
        boolean percent = false;
        if (w.endsWith("%")) {
            percent = true;
            w = w.substring(0, w.length() - 1).trim();
        } else if (w.endsWith("pct")) {
            percent = true;
            w = w.substring(0, w.length() - 3).trim();
        }
        if (w.endsWith("parts")) w = w.substring(0, w.length() - 5).trim();
        else if (w.endsWith("part")) w = w.substring(0, w.length() - 4).trim();
        if (w.endsWith("x") || w.endsWith("*")) {
            w = w.substring(0, w.length() - 1).trim();
        }
        if (w.isBlank()) return Double.NaN;
        try {
            double parsed = Double.parseDouble(w);
            if (!Double.isFinite(parsed) || parsed <= 0.0) return Double.NaN;
            if (percent) parsed *= 0.01;
            if (!percent && parsed > 100.0) return Double.NaN;
            return parsed;
        } catch (Exception ignored) {
            return Double.NaN;
        }
    }

    private static double tireSpeedLimitMps(String tireType, boolean rearAxle) {
        String t = String.valueOf(tireType == null ? "" : tireType).toLowerCase();
        double base;
        if (t.contains("slick")) base = rearAxle ? 128.0 : 124.0;
        else if (t.contains("semi")) base = rearAxle ? 120.0 : 116.0;
        else if (t.contains("track")) base = rearAxle ? 112.0 : 108.0;
        else if (t.contains("ultra")) base = rearAxle ? 106.0 : 102.0;
        else if (t.contains("all-season")) base = rearAxle ? 92.0 : 88.0;
        else if (t.contains("wet")) base = rearAxle ? 98.0 : 94.0;
        else base = rearAxle ? 102.0 : 98.0;
        return base;
    }

    private static double tireLoadLimitN(double widthMm, double pressureBar, double radiusM, double typeFactor) {
        double w = clamp(widthMm, 160.0, 460.0);
        double p = clamp(pressureBar, 1.2, 3.8);
        double r = clamp(radiusM, 0.20, 0.45);
        double base = w * 15.0 + p * 1150.0 + r * 16_000.0;
        return Math.max(3500.0, base * clamp(typeFactor, 0.75, 1.5));
    }

    private static double suspensionLoadLimitN(double staticAxleLoadN, double springRateNPerM, String suspensionType) {
        double spring = clamp(springRateNPerM, 15_000.0, 250_000.0);
        double typeFactor = suspensionTypeStrengthFactor(suspensionType);
        double base = 2.35 * Math.max(1500.0, staticAxleLoadN);
        double springBoost = 0.030 * spring;
        return (base + springBoost) * typeFactor;
    }

    private double chassisTorsionLimitNm(String material, double frameThicknessMm) {
        double mat = chassisRigidityFactor(material);
        double thick = clamp(frameThicknessMm, 1.0, 8.0);
        double wb = clamp(vehicle.wheelbaseM(), 1.6, 4.5);
        return 16_000.0 * mat * (thick / 2.0) * (wb / 2.7);
    }

    private double mechanicalWheelTorqueTransferLimitNm() {
        if (chassisBroken) return 0.0;
        double base = Math.min(Math.max(120.0, drivetrain.gearboxTorqueLimitNm()), Math.max(120.0, gearboxBurstLimitNm));
        // Hard driveline failures must fully sever torque transfer.
        if (clutchBroken || gearboxBroken || driveshaftBroken || differentialBroken) return 0.0;
        if (vehicle.driveType() == DriveType.FWD) {
            if (isFrontAxleTractionUnavailable()) return 0.0;
            return Math.max(35.0, base);
        }
        if (vehicle.driveType() == DriveType.RWD) {
            if (isRearAxleTractionUnavailable()) return 0.0;
            return Math.max(35.0, base);
        }
        // AWD: if one axle is broken, remaining torque can only pass through the intact axle.
        boolean frontOk = !isFrontAxleTractionUnavailable();
        boolean rearOk = !isRearAxleTractionUnavailable();
        if (!frontOk && !rearOk) return 0.0;
        if (frontOk && rearOk) return Math.max(35.0, base);
        double frontBias = clamp(drivetrain.awdFrontBias(), 0.05, 0.95);
        double remainingShare = frontOk ? frontBias : (1.0 - frontBias);
        return Math.max(20.0, base * clamp(remainingShare, 0.05, 0.95));
    }

    private void evaluateDrivelineMechanicalFailures(double dtSeconds,
                                                     double engineOmegaRadPerSec,
                                                     double wheelOmegaDrivenRadPerSec,
                                                     double wheelTorqueNm,
                                                     double clutchTorqueNm,
                                                     double brakeFrontN,
                                                     double brakeRearN,
                                                     double totalRatioAbs) {
        double dt = clamp(finiteOr(dtSeconds, 0.0), 0.0, 0.1);
        if (dt <= 0.0) return;
        double rawTotalRatioAbs = Math.abs(finiteOr(totalRatioAbs, 0.0));
        // During shift-neutral windows gear ratio can be ~0; avoid dividing wheel torque by near-zero
        // because that creates non-physical gearbox stress spikes.
        boolean gearboxCoupledToWheels = rawTotalRatioAbs > 0.20;
        double ratio = gearboxCoupledToWheels
                ? Math.max(1e-6, rawTotalRatioAbs)
                : Math.max(1.0, Math.abs(finiteOr(drivetrain.finalDrive(), 1.0)));
        double finalDriveAbs = Math.max(1e-6, Math.abs(finiteOr(drivetrain.finalDrive(), 1.0)));
        double wheelRpmDriven = Math.abs(finiteOr(wheelOmegaDrivenRadPerSec, wheelOmegaRadPerSec)) * 60.0 / (2.0 * Math.PI);
        double speedAbs = Math.abs(finiteOr(vehicleSpeedMps, 0.0));
        double wheelRpmFront = speedAbs * 60.0 / (2.0 * Math.PI * Math.max(1e-6, frontWheelRadiusM()));
        double wheelRpmRear = speedAbs * 60.0 / (2.0 * Math.PI * Math.max(1e-6, rearWheelRadiusM()));
        double gearboxInputRpm = Math.abs(finiteOr(engineOmegaRadPerSec, 0.0)) * 60.0 / (2.0 * Math.PI);
        double wheelTorqueAbsNm = Math.abs(finiteOr(wheelTorqueNm, 0.0));
        double shaftTorqueNominalNm = wheelTorqueAbsNm / finalDriveAbs;
        // Convert wheel-domain torque back to gearbox input domain before durability checks.
        // Using wheel torque directly overstates gearbox tooth torsion by roughly the total ratio.
        double drivelineEff = Math.max(1e-3, finiteOr(vehicle.drivetrainEfficiency(), 1.0));
        double clutchTorqueAbsNm = Math.abs(finiteOr(clutchTorqueNm, 0.0));
        double gearboxInputTorqueFromWheelNm = gearboxCoupledToWheels
                ? wheelTorqueAbsNm / Math.max(1e-6, ratio * drivelineEff)
                : 0.0;
        // Gearbox durability should follow sustained transmitted torsion.
        // Blend wheel-derived and clutch-side torque when coupled; in shift-neutral only a small
        // fraction of clutch torque should load gears/synchronizers.
        double gearboxInputTorqueNm;
        if (gearboxCoupledToWheels) {
            double blendedNm = 0.70 * gearboxInputTorqueFromWheelNm + 0.30 * clutchTorqueAbsNm;
            double spikeCapNm = Math.max(250.0, gearboxInputTorqueFromWheelNm * 2.2 + 220.0);
            gearboxInputTorqueNm = Math.min(blendedNm, spikeCapNm);
        } else {
            gearboxInputTorqueNm = 0.22 * clutchTorqueAbsNm;
        }
        double shaftDistributionScale = switch (vehicle.driveType()) {
            case FWD -> 0.70;
            case AWD -> 0.65;
            case RWD -> 1.0;
        };
        double driveshaftTorqueStressNm = shaftTorqueNominalNm * shaftDistributionScale;
        double drivelineThermalProxyK = clamp(
                0.58 * clutchTempK + 0.22 * brakeTempRearK + 0.20 * brakeTempFrontK,
                280.0, 2200.0
        );

        double clutchTorqueAbsNmForStress = Math.abs(finiteOr(clutchTorqueNm, 0.0));
        if (drivetrain.torqueConverterEnabled()) {
            // Torque converter launch multiplication is largely hydrodynamic and should not map
            // 1:1 into clutch friction-plate torsion stress.
            double stall = Math.max(1.0, finiteOr(drivetrain.torqueConverterStallRatio(), 1.0));
            double lockup01 = clamp((clutchEngagement01 - 0.70) / 0.30, 0.0, 1.0);
            double hydroEquivalentNm = clutchTorqueAbsNmForStress / stall;
            double lockupEquivalentNm = clutchTorqueAbsNmForStress * (0.30 + 0.70 * lockup01);
            clutchTorqueAbsNmForStress = Math.max(hydroEquivalentNm, lockupEquivalentNm);
        }
        clutchStress01 = Math.max(
                clutchTorqueAbsNmForStress / Math.max(1.0, clutchBurstLimitNm),
                clutchTempK / Math.max(1.0, clutchThermalLimitK)
        );
        clutchOverload01 = updateMechanicalOverload01(clutchOverload01, clutchStress01, dt);
        if (!clutchBroken && (clutchOverload01 >= 1.0 || clutchStress01 > 2.1)) clutchBroken = true;

        double gearboxStressInstant01 = Math.max(
                Math.max(
                        gearboxInputTorqueNm / Math.max(1.0, gearboxBurstLimitNm),
                        gearboxInputRpm / Math.max(1.0, gearboxInputRpmLimit)
                ),
                drivelineThermalProxyK / Math.max(1.0, gearboxThermalLimitK)
        );
        // Filter short torsional spikes; gearbox failures should represent sustained overload,
        // not one-frame clutch/solver impulses.
        double gearboxStressTauS = 0.10;
        double gearboxStressA = 1.0 - Math.exp(-dt / Math.max(1e-6, gearboxStressTauS));
        if (!Double.isFinite(gearboxStress01) || gearboxStress01 <= 0.0) {
            gearboxStress01 = gearboxStressInstant01;
        } else {
            gearboxStress01 += (gearboxStressInstant01 - gearboxStress01) * gearboxStressA;
        }
        // Gearbox damage accumulates slower than consumables/bearings.
        gearboxOverload01 = updateMechanicalOverload01(gearboxOverload01, gearboxStress01, dt * 0.28);
        if (!gearboxBroken && (gearboxOverload01 >= 1.0 || gearboxStressInstant01 > 4.50)) gearboxBroken = true;

        double diffTorqueStress = Math.abs(finiteOr(wheelTorqueNm, 0.0)) / Math.max(1.0, differentialBurstLimitNm);
        double diffSlipStress = Math.abs(finiteOr(lastSlipRatio, 0.0)) / 0.85;
        // Differential shock loading from wheel slip should matter mainly when torque is high.
        double diffShockGate = clamp((diffTorqueStress - 0.55) / 0.65, 0.0, 1.5);
        double diffShockStress = diffSlipStress * diffShockGate;
        differentialStress01 = Math.max(
                Math.max(diffTorqueStress, diffShockStress),
                drivelineThermalProxyK / Math.max(1.0, differentialThermalLimitK)
        );
        differentialOverload01 = updateMechanicalOverload01(differentialOverload01, differentialStress01, dt);
        if (!differentialBroken && (differentialOverload01 >= 1.0 || differentialStress01 > 2.1)) differentialBroken = true;

        double drivenRoadRpm = speedAbs * 60.0 / (2.0 * Math.PI * Math.max(1e-6, drivenWheelRadiusM()));
        double slipAbs = Math.abs(finiteOr(lastSlipRatio, 0.0));
        double slipAllowance = 1.0 + 0.45 * clamp(slipAbs, 0.0, 1.2) + 0.22 * clamp(driverThrottle01, 0.0, 1.0);
        if (driverThrottle01 < 0.05 || brakePedal01 > 0.05) {
            // Lift-off/brake phases should stay closer to road-coupled shaft speed.
            slipAllowance = Math.min(slipAllowance, 1.20 + 0.18 * clamp(slipAbs, 0.0, 1.0));
        }
        double wheelRpmDrivenForShaft = Math.min(
                wheelRpmDriven,
                Math.max(drivenRoadRpm * slipAllowance, drivenRoadRpm + 220.0)
        );
        driveshaftStress01 = Math.max(
                Math.max(
                        driveshaftTorqueStressNm / Math.max(1.0, driveshaftBurstLimitNm),
                        // Propshaft speed is wheel speed scaled by final drive only (not by selected gear ratio).
                        (wheelRpmDrivenForShaft * finalDriveAbs) / Math.max(1.0, driveshaftRpmLimit)
                ),
                drivelineThermalProxyK / Math.max(1.0, driveshaftThermalLimitK)
        );
        driveshaftOverload01 = updateMechanicalOverload01(driveshaftOverload01, driveshaftStress01, dt);
        if (!driveshaftBroken && (driveshaftOverload01 >= 1.0 || driveshaftStress01 > 2.0)) driveshaftBroken = true;

        // Axle shaft torsion should follow torque transferred through the driveline to the wheel,
        // not service-brake reaction torque generated at outboard brake hardware.
        double frontAxleTorqueNm = 0.5 * (Math.abs(lastDriveFxFlN) + Math.abs(lastDriveFxFrN)) * Math.max(1e-6, frontWheelRadiusM());
        double rearAxleTorqueNm = 0.5 * (Math.abs(lastDriveFxRlN) + Math.abs(lastDriveFxRrN)) * Math.max(1e-6, rearWheelRadiusM());
        axleFrontStress01 = Math.max(
                frontAxleTorqueNm / Math.max(1.0, axleFrontBurstLimitNm),
                drivelineThermalProxyK / Math.max(1.0, axleFrontThermalLimitK)
        );
        axleRearStress01 = Math.max(
                rearAxleTorqueNm / Math.max(1.0, axleRearBurstLimitNm),
                drivelineThermalProxyK / Math.max(1.0, axleRearThermalLimitK)
        );
        axleFrontOverload01 = updateMechanicalOverload01(axleFrontOverload01, axleFrontStress01, dt);
        axleRearOverload01 = updateMechanicalOverload01(axleRearOverload01, axleRearStress01, dt);
        if (!axleFrontBroken && (axleFrontOverload01 >= 1.0 || axleFrontStress01 > 2.0)) axleFrontBroken = true;
        if (!axleRearBroken && (axleRearOverload01 >= 1.0 || axleRearStress01 > 2.0)) axleRearBroken = true;

        bearingFrontStress01 = Math.max(
                Math.max(
                        wheelRpmFront / Math.max(1.0, bearingFrontMaxWheelRpm),
                        speedAbs / Math.max(1.0, tireFrontSpeedLimitMps)
                ),
                brakeTempFrontK / Math.max(1.0, bearingFrontThermalLimitK)
        );
        bearingRearStress01 = Math.max(
                Math.max(
                        wheelRpmRear / Math.max(1.0, bearingRearMaxWheelRpm),
                        speedAbs / Math.max(1.0, tireRearSpeedLimitMps)
                ),
                brakeTempRearK / Math.max(1.0, bearingRearThermalLimitK)
        );
        bearingFrontOverload01 = updateMechanicalOverload01(bearingFrontOverload01, bearingFrontStress01, dt);
        bearingRearOverload01 = updateMechanicalOverload01(bearingRearOverload01, bearingRearStress01, dt);
        if (!wheelBearingFrontBroken && (bearingFrontOverload01 >= 1.0 || bearingFrontStress01 > 1.8)) wheelBearingFrontBroken = true;
        if (!wheelBearingRearBroken && (bearingRearOverload01 >= 1.0 || bearingRearStress01 > 1.8)) wheelBearingRearBroken = true;

        brakeFrontStress01 = Math.max(
                brakeTempFrontK / Math.max(1.0, brakeDiscFrontFailTempK),
                Math.abs(brakeFrontN) / Math.max(1.0, brakeFrontForceLimitN)
        );
        brakeRearStress01 = Math.max(
                brakeTempRearK / Math.max(1.0, brakeDiscRearFailTempK),
                Math.abs(brakeRearN) / Math.max(1.0, brakeRearForceLimitN)
        );
        brakeFrontOverload01 = updateMechanicalOverload01(brakeFrontOverload01, brakeFrontStress01, dt);
        brakeRearOverload01 = updateMechanicalOverload01(brakeRearOverload01, brakeRearStress01, dt);
        if (!brakeFrontBroken && (brakeFrontOverload01 >= 1.0 || brakeFrontStress01 > 1.7)) brakeFrontBroken = true;
        if (!brakeRearBroken && (brakeRearOverload01 >= 1.0 || brakeRearStress01 > 1.7)) brakeRearBroken = true;
    }

    private double drivelineGripScaleForFailures() {
        if (chassisBroken) return 0.0;
        if (clutchBroken || gearboxBroken || driveshaftBroken || differentialBroken) return 0.0;
        double scale = 1.0;
        if (vehicle.driveType() == DriveType.FWD) {
            if (isFrontAxleTractionUnavailable()) return 0.0;
            if (tireFlBroken) scale *= 0.18;
            if (tireFrBroken) scale *= 0.18;
        } else if (vehicle.driveType() == DriveType.RWD) {
            if (isRearAxleTractionUnavailable()) return 0.0;
            if (tireRlBroken) scale *= 0.18;
            if (tireRrBroken) scale *= 0.18;
        } else {
            if (tireFlBroken) scale *= 0.30;
            if (tireFrBroken) scale *= 0.30;
            if (tireRlBroken) scale *= 0.30;
            if (tireRrBroken) scale *= 0.30;
            boolean frontOk = !isFrontAxleTractionUnavailable();
            boolean rearOk = !isRearAxleTractionUnavailable();
            if (!frontOk && !rearOk) return 0.0;
            if (frontOk ^ rearOk) {
                double frontBias = clamp(drivetrain.awdFrontBias(), 0.05, 0.95);
                double remainingShare = frontOk ? frontBias : (1.0 - frontBias);
                scale *= clamp(remainingShare, 0.05, 0.95);
            }
        }
        if (wheelBearingFrontBroken || wheelBearingRearBroken) scale *= 0.72;
        return clamp(scale, 0.0, 1.0);
    }

    private void evaluateDurabilityFailures(double fxFl, double fxFr, double fxRl, double fxRr,
                                            double fyFl, double fyFr, double fyRl, double fyRr,
                                            double fzFl, double fzFr, double fzRl, double fzRr,
                                            double wheelbaseM,
                                            double dtSeconds) {
        double tireFlLoad = Math.hypot(fxFl, fyFl);
        double tireFrLoad = Math.hypot(fxFr, fyFr);
        double tireRlLoad = Math.hypot(fxRl, fyRl);
        double tireRrLoad = Math.hypot(fxRr, fyRr);
        double speedAbs = Math.abs(vehicleSpeedMps);
        double frontSpeedStress = speedAbs / Math.max(1.0, tireFrontSpeedLimitMps);
        double rearSpeedStress = speedAbs / Math.max(1.0, tireRearSpeedLimitMps);
        double tireFrontThermalStress = tireTempK / Math.max(1.0, tireFrontThermalLimitK);
        double tireRearThermalStress = tireTempK / Math.max(1.0, tireRearThermalLimitK);
        tireFlStress01 = Math.max(Math.max(tireFlLoad / Math.max(1.0, tireFrontLimitN), frontSpeedStress), tireFrontThermalStress);
        tireFrStress01 = Math.max(Math.max(tireFrLoad / Math.max(1.0, tireFrontLimitN), frontSpeedStress), tireFrontThermalStress);
        tireRlStress01 = Math.max(Math.max(tireRlLoad / Math.max(1.0, tireRearLimitN), rearSpeedStress), tireRearThermalStress);
        tireRrStress01 = Math.max(Math.max(tireRrLoad / Math.max(1.0, tireRearLimitN), rearSpeedStress), tireRearThermalStress);
        tireFlOverload01 = updateMechanicalOverload01(tireFlOverload01, tireFlStress01, dtSeconds);
        tireFrOverload01 = updateMechanicalOverload01(tireFrOverload01, tireFrStress01, dtSeconds);
        tireRlOverload01 = updateMechanicalOverload01(tireRlOverload01, tireRlStress01, dtSeconds);
        tireRrOverload01 = updateMechanicalOverload01(tireRrOverload01, tireRrStress01, dtSeconds);
        if (!tireFlBroken && (tireFlOverload01 >= 1.0 || tireFlStress01 > 1.8)) tireFlBroken = true;
        if (!tireFrBroken && (tireFrOverload01 >= 1.0 || tireFrStress01 > 1.8)) tireFrBroken = true;
        if (!tireRlBroken && (tireRlOverload01 >= 1.0 || tireRlStress01 > 1.8)) tireRlBroken = true;
        if (!tireRrBroken && (tireRrOverload01 >= 1.0 || tireRrStress01 > 1.8)) tireRrBroken = true;

        double suspFrontLoad = Math.hypot(Math.hypot(fxFl + fxFr, fyFl + fyFr), 0.55 * (fzFl + fzFr));
        double suspRearLoad = Math.hypot(Math.hypot(fxRl + fxRr, fyRl + fyRr), 0.55 * (fzRl + fzRr));
        double suspFrontThermalStress = brakeTempFrontK / Math.max(1.0, suspensionFrontThermalLimitK);
        double suspRearThermalStress = brakeTempRearK / Math.max(1.0, suspensionRearThermalLimitK);
        suspensionFrontStress01 = Math.max(suspFrontLoad / Math.max(1.0, suspensionFrontLimitN), suspFrontThermalStress);
        suspensionRearStress01 = Math.max(suspRearLoad / Math.max(1.0, suspensionRearLimitN), suspRearThermalStress);
        suspensionFrontOverload01 = updateSuspensionOverload01(suspensionFrontOverload01, suspensionFrontStress01, dtSeconds);
        suspensionRearOverload01 = updateSuspensionOverload01(suspensionRearOverload01, suspensionRearStress01, dtSeconds);
        if (!suspensionFrontBroken && (suspensionFrontOverload01 >= 1.0 || suspensionFrontStress01 > 1.9)) suspensionFrontBroken = true;
        if (!suspensionRearBroken && (suspensionRearOverload01 >= 1.0 || suspensionRearStress01 > 1.9)) suspensionRearBroken = true;

        double trackAvg = 0.5 * (frontTrackWidthM() + rearTrackWidthM());
        double torsionNm = Math.abs(lastLateralForceN) * 0.5 * trackAvg
                + Math.abs(lastDriveForceN) * clamp(vehicle.cgHeightM(), 0.2, 1.2) * 0.35
                + Math.abs(lastYawRateRadPerSec) * Math.max(100.0, vehicle.yawInertiaKgM2()) / Math.max(0.8, wheelbaseM);
        double chassisThermalProxyK = clamp(0.52 * brakeTempFrontK + 0.48 * brakeTempRearK, 280.0, 2200.0);
        chassisStress01 = Math.max(
                torsionNm / Math.max(1.0, chassisTorsionLimitNm),
                chassisThermalProxyK / Math.max(1.0, chassisThermalLimitK)
        );
        if (!chassisBroken && chassisStress01 > 1.0) {
            enforceCatastrophicChassisFailureState();
            immobilizeFromCatastrophicFailure();
        }
    }

    private static double updateMechanicalOverload01(double overload01, double stress01, double dtSeconds) {
        double dt = clamp(finiteOr(dtSeconds, 0.0), 0.0, 0.1);
        double stress = Math.max(0.0, finiteOr(stress01, 0.0));
        if (stress <= 1.0) {
            return clamp(overload01 - dt * 0.55, 0.0, 3.0);
        }
        double over = stress - 1.0;
        double rate = 0.32 + 1.7 * over * over;
        if (stress > 1.25) rate += 2.5 * (stress - 1.25);
        return clamp(overload01 + dt * rate, 0.0, 3.0);
    }

    private static double updateSuspensionOverload01(double overload01, double stress01, double dtSeconds) {
        double dt = clamp(finiteOr(dtSeconds, 0.0), 0.0, 0.1);
        double stress = Math.max(0.0, finiteOr(stress01, 0.0));
        if (stress <= 1.0) {
            return clamp(overload01 - dt * 0.9, 0.0, 3.0);
        }
        double over = stress - 1.0;
        double rate = 0.55 + 2.4 * over * over;
        if (stress > 1.35) rate += 5.0 * (stress - 1.35);
        return clamp(overload01 + dt * rate, 0.0, 3.0);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private static double smoothStep01(double v) {
        double x = clamp(v, 0.0, 1.0);
        return x * x * (3.0 - 2.0 * x);
    }

    private boolean isCorollaProfile() {
        return isCvtLike()
                && vehicle.driveType() == DriveType.FWD
                && vehicle.massKg() > 1200.0
                && vehicle.massKg() < 1650.0;
    }

    private static final class TorqueSample {
        private final double torqueNm;
        private double durationS;

        private TorqueSample(double torqueNm, double durationS) {
            this.torqueNm = torqueNm;
            this.durationS = Math.max(0.0, durationS);
        }
    }
}
