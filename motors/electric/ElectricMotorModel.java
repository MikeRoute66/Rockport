final class ElectricMotorModel {
    private ElectricMotorModel() {}

    record Config(double evNominalVdc,
                  double evInternalResistanceOhm,
                  double evMaxBatteryCurrentA,
                  double evKtNmPerA,
                  double evPeakTorqueNm,
                  double evPeakPowerKw,
                  double evMotorEfficiency01,
                  double evBaseRpm,
                  double evMaxRpm,
                  double evRegenTorqueNm,
                  double evBatteryKWh) {}

    static final class State {
        double evSoc01;
        double evPackTempC;
        double evInverterTempC;
        double evMotorTempC;

        State() {
            reset();
        }

        void reset() {
            evSoc01 = 0.98;
            evPackTempC = 30.0;
            evInverterTempC = 35.0;
            evMotorTempC = 45.0;
        }
    }

    record Result(double motorTorqueNm, double mechanicalPowerW) {}

    static Result step(State state, Config config, double dt, double motorRpmAbs,
                       double throttle01, double brake01, double handbrake01) {
        double omega = Math.max(1e-3, motorRpmAbs * (2.0 * Math.PI) / 60.0);

        double socAvail = clamp((state.evSoc01 - 0.05) / 0.45, 0.25, 1.0);
        double packTempDerate = 1.0 - 0.55 * clamp((state.evPackTempC - 45.0) / 25.0, 0.0, 1.0);
        double invTempDerate = 1.0 - 0.60 * clamp((state.evInverterTempC - 85.0) / 30.0, 0.0, 1.0);
        double motTempDerate = 1.0 - 0.50 * clamp((state.evMotorTempC - 120.0) / 45.0, 0.0, 1.0);
        double thermalDerate = clamp(packTempDerate * invTempDerate * motTempDerate, 0.20, 1.0);
        double nominalV = Math.max(120.0, config.evNominalVdc());
        double internalR = clamp(config.evInternalResistanceOhm(), 0.001, 0.40);
        double openCircuitV = nominalV * (0.88 + 0.12 * state.evSoc01);
        double maxBatteryCurrent = Math.max(60.0, config.evMaxBatteryCurrentA()) * socAvail * thermalDerate;
        double sagAtMaxCurrent = Math.min(openCircuitV * 0.55, maxBatteryCurrent * internalR);
        double terminalVAtMaxCurrent = Math.max(80.0, openCircuitV - sagAtMaxCurrent);
        double electricPowerCapW = terminalVAtMaxCurrent * maxBatteryCurrent;
        double maxTorqueByCurrent = maxBatteryCurrent * Math.max(0.05, config.evKtNmPerA());
        double maxTorque = Math.max(40.0, config.evPeakTorqueNm()) * thermalDerate;
        double powerTorqueCap = (Math.max(5.0, config.evPeakPowerKw()) * 1000.0 * thermalDerate) / omega;
        double electricalTorqueCap = (electricPowerCapW * Math.max(0.5, config.evMotorEfficiency01())) / omega;
        double rpmFade = motorRpmAbs <= config.evBaseRpm() ? 1.0 :
                clamp(1.0 - (motorRpmAbs - config.evBaseRpm()) / Math.max(1.0, config.evMaxRpm() - config.evBaseRpm()), 0.10, 1.0);
        double driveCap = Math.max(0.0, Math.min(Math.min(Math.min(maxTorque, maxTorqueByCurrent), powerTorqueCap), electricalTorqueCap)) * rpmFade;
        double driveReq = throttle01 * driveCap;
        double regenSocGate = clamp((0.985 - state.evSoc01) / 0.2, 0.0, 1.0);
        double regenCap = Math.max(0.0, config.evRegenTorqueNm()) * regenSocGate * thermalDerate;
        double regenReq = (brake01 + 0.5 * handbrake01) * regenCap;
        double regenPowerTorqueCap = electricPowerCapW / Math.max(1e-3, omega * Math.max(0.4, config.evMotorEfficiency01()));
        regenReq = Math.min(regenReq, regenPowerTorqueCap);
        double evTorqueNm = driveReq - regenReq;

        double evCurrentA = Math.abs(evTorqueNm) / Math.max(0.05, config.evKtNmPerA());
        double sagV = Math.min(openCircuitV * 0.55, evCurrentA * internalR);
        double terminalV = Math.max(80.0, openCircuitV - sagV);
        double mechPowerW = evTorqueNm * omega;
        double battPowerW = mechPowerW >= 0.0 ?
                mechPowerW / Math.max(0.5, config.evMotorEfficiency01()) :
                mechPowerW * Math.max(0.4, config.evMotorEfficiency01());
        double battPowerCapW = terminalV * maxBatteryCurrent;
        battPowerW = clamp(battPowerW, -battPowerCapW, battPowerCapW);
        double capJ = Math.max(1.0, config.evBatteryKWh()) * 3_600_000.0;
        state.evSoc01 = clamp(state.evSoc01 - (battPowerW * dt) / capJ, 0.02, 1.0);

        double currentFrac = clamp(evCurrentA / Math.max(1.0, maxBatteryCurrent), 0.0, 2.0);
        state.evPackTempC += dt * (2.4 * currentFrac * currentFrac - 0.045 * Math.max(0.0, state.evPackTempC - 30.0));
        state.evInverterTempC += dt * (4.8 * currentFrac * currentFrac - 0.065 * Math.max(0.0, state.evInverterTempC - 35.0));
        state.evMotorTempC += dt * (5.4 * currentFrac * currentFrac + 0.00018 * motorRpmAbs - 0.055 * Math.max(0.0, state.evMotorTempC - 45.0));
        state.evPackTempC = clamp(state.evPackTempC, 20.0, 95.0);
        state.evInverterTempC = clamp(state.evInverterTempC, 25.0, 135.0);
        state.evMotorTempC = clamp(state.evMotorTempC, 30.0, 190.0);
        return new Result(evTorqueNm, mechPowerW);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }
}
