import java.util.Locale;

final class SteamMotorModel {
    private SteamMotorModel() {}

    static final class State {
        double steamBoilerPressureBar = 16.0;
        double steamBoilerVolumeL = 40.0;
        double steamBurnRate01 = 1.0;
        double steamCondenserEfficiency01 = 0.55;
        double steamCutoff01 = 0.45;
        double steamExpanderEfficiency01 = 0.62;
        String steamFuelType = "coal";
        double steamMaxSteamTempC = 320.0;
        double steamMechanicalEfficiency01 = 0.86;
        double steamPressureStateBar = Double.NaN;
        double steamSuperheatC = 180.0;
        double steamTempStateC = Double.NaN;
        double steamWaterMassKg = 60.0;
        double steamWaterStateKg = Double.NaN;
        double unitIdleRpm = 800.0;
        double unitInertiaKgM2 = 0.14;
        double unitLimiterRpm = 7200.0;
        double unitPeakPowerKw = Double.NaN;
        double unitPeakTorqueNm = Double.NaN;
        double unitRedlineRpm = 7000.0;
    }

    record Result(double rpm, double shaftTorqueNm, double netTorqueNm, boolean fuelCut) {}

    static Result step(State unit,
                                           double dt,
                                           double throttle01,
                                           double brake01,
                                           double clutch01,
                                           double loadTorqueNm,
                                           double wheelCoupledRpm, boolean shifting) {
        if (unit == null) {
            return new Result(0.0, 0.0, 0.0, true);
        }
        double idle = Math.max(250.0, finiteOr(unit.unitIdleRpm, 650.0));
        double redline = Math.max(idle + 500.0, finiteOr(unit.unitRedlineRpm, 2800.0));
        double limiter = Math.max(redline, finiteOr(unit.unitLimiterRpm, redline + 250.0));
        double rpm = clamp(finiteOr(wheelCoupledRpm, idle), idle * 0.45, limiter * 1.20);
        if (!Double.isFinite(unit.steamPressureStateBar) || unit.steamPressureStateBar <= 0.0) {
            unit.steamPressureStateBar = 0.78 * Math.max(0.5, unit.steamBoilerPressureBar);
        }
        if (!Double.isFinite(unit.steamTempStateC) || unit.steamTempStateC <= 0.0) {
            unit.steamTempStateC = clamp(100.0 + 7.0 * unit.steamPressureStateBar + 0.3 * unit.steamSuperheatC, 100.0, unit.steamMaxSteamTempC);
        }
        if (!Double.isFinite(unit.steamWaterStateKg) || unit.steamWaterStateKg <= 0.0) {
            unit.steamWaterStateKg = Math.max(5.0, unit.steamWaterMassKg);
        }

        double pressureNominal = Math.max(0.5, unit.steamBoilerPressureBar);
        double waterNominal = Math.max(5.0, unit.steamWaterMassKg);
        double volume = Math.max(1.0, unit.steamBoilerVolumeL);
        double cutoff = clamp(unit.steamCutoff01, 0.05, 0.95);
        double expEff = clamp(unit.steamExpanderEfficiency01, 0.10, 0.95);
        double mechEff = clamp(unit.steamMechanicalEfficiency01, 0.10, 0.98);
        double condEff = clamp(unit.steamCondenserEfficiency01, 0.0, 0.98);
        double burnRate = clamp(unit.steamBurnRate01, 0.10, 2.5);
        double fuelEnergyFactor = steamFuelEnergyFactor(unit.steamFuelType);
        double fuelResponseFactor = steamFuelResponseFactor(unit.steamFuelType);

        // Maintain a small pilot flame at closed throttle so pressure decays realistically instead of collapsing instantly.
        double burnerCmd = clamp((0.12 + 0.88 * clamp(throttle01, 0.0, 1.0)) * burnRate * fuelEnergyFactor, 0.05, 2.9);
        double pressureTarget = pressureNominal * clamp(0.40 + 0.60 * (burnerCmd / 1.2), 0.10, 1.45);
        double pressureTau = clamp((2.2 + 0.08 * volume) * fuelResponseFactor, 0.8, 12.0);
        unit.steamPressureStateBar += (pressureTarget - unit.steamPressureStateBar) * (1.0 - Math.exp(-dt / Math.max(1e-3, pressureTau)));

        double rpm01 = clamp((rpm - idle) / Math.max(300.0, redline - idle), 0.0, 1.5);
        double demandDraw = clamp(throttle01, 0.0, 1.0) * (0.12 + 0.55 * rpm01) * (0.55 + 0.45 * cutoff) * dt;
        unit.steamPressureStateBar -= demandDraw * pressureNominal * 0.55;
        unit.steamPressureStateBar = clamp(unit.steamPressureStateBar, 0.08 * pressureNominal, 1.50 * pressureNominal);

        double boilUseKg = demandDraw * (0.09 + 0.035 * pressureNominal);
        double condRecoverKg = (0.040 + 0.060 * condEff) * dt * (1.0 - clamp(throttle01, 0.0, 1.0));
        unit.steamWaterStateKg = clamp(unit.steamWaterStateKg - boilUseKg + condRecoverKg, 0.15 * waterNominal, 1.20 * waterNominal);

        double tempTarget = 100.0 + 7.8 * unit.steamPressureStateBar + 0.33 * unit.steamSuperheatC + 18.0 * (fuelEnergyFactor - 1.0);
        double tempTau = clamp((1.2 + 0.03 * volume) * fuelResponseFactor, 0.7, 7.5);
        unit.steamTempStateC += (tempTarget - unit.steamTempStateC) * (1.0 - Math.exp(-dt / Math.max(1e-3, tempTau)));
        unit.steamTempStateC = clamp(unit.steamTempStateC, 95.0, unit.steamMaxSteamTempC);

        double pressureAvail = clamp(unit.steamPressureStateBar / pressureNominal, 0.05, 1.35);
        double waterAvail = clamp(unit.steamWaterStateKg / waterNominal, 0.15, 1.15);
        double lowEndBoost = 1.08 + 0.50 * cutoff;
        double shape;
        if (rpm01 <= 0.45) {
            double x = clamp(rpm01 / 0.45, 0.0, 1.0);
            shape = lowEndBoost + (1.0 - lowEndBoost) * Math.pow(x, 1.12);
        } else {
            double x = clamp((rpm01 - 0.45) / 0.55, 0.0, 1.0);
            shape = 1.0 - 0.78 * Math.pow(x, 1.16);
        }
        shape = clamp(shape, 0.20, 1.55);
        double thermalFactor = clamp(1.0 - 0.40 * clamp((unit.steamTempStateC - 0.92 * unit.steamMaxSteamTempC) / Math.max(1.0, 0.22 * unit.steamMaxSteamTempC), 0.0, 1.0), 0.55, 1.05);
        double throttleGate = clamp(throttle01, 0.0, 1.0);
        if (brake01 > 0.05) throttleGate *= clamp(1.0 - 0.70 * brake01, 0.15, 1.0);

        double torquePotentialNm = Math.max(20.0, unit.unitPeakTorqueNm)
                * shape
                * pressureAvail
                * waterAvail
                * (0.72 + 0.28 * expEff)
                * (0.70 + 0.30 * mechEff)
                * (0.88 + 0.12 * fuelEnergyFactor)
                * thermalFactor;
        double steamDriveNm = torquePotentialNm * Math.pow(throttleGate, 0.78);
        if (throttleGate <= 0.01) {
            steamDriveNm = -Math.max(15.0, unit.unitPeakTorqueNm) * (0.04 + 0.08 * clamp(rpm / Math.max(1.0, redline), 0.0, 1.4)) * (0.35 + 0.65 * condEff);
        }
        double omega = Math.max(8.0, rpm * 2.0 * Math.PI / 60.0);
        double powerLimitedNm = Math.max(15.0, (Math.max(5.0, unit.unitPeakPowerKw) * 1000.0 * (0.38 + 0.62 * pressureAvail)) / omega);
        steamDriveNm = clamp(steamDriveNm, -0.45 * Math.max(40.0, unit.unitPeakTorqueNm), Math.min(2.0 * Math.max(40.0, unit.unitPeakTorqueNm), powerLimitedNm));
        double frictionNm = (10.0 + 0.0018 * rpm + 0.0000015 * rpm * rpm) * (1.0 + 0.25 * (1.0 - mechEff));
        double shaftTorqueNm = steamDriveNm - frictionNm;

        double coupling = 0.18 + 0.82 * clamp(clutch01, 0.0, 1.0);
        if (shifting) coupling *= 0.35;
        double netTorqueNm = shaftTorqueNm - loadTorqueNm * coupling;
        boolean fuelCut = throttleGate <= 0.01;

        double inertia = Math.max(0.10, finiteOr(unit.unitInertiaKgM2, 0.22));
        double omegaNext = omega + (netTorqueNm / inertia) * dt;
        double minOmega = (idle * 0.45) * (2.0 * Math.PI) / 60.0;
        omegaNext = Math.max(minOmega, omegaNext);
        double rpmNext = clamp(omegaNext * 60.0 / (2.0 * Math.PI), idle * 0.45, limiter * 1.20);
        if (rpmNext >= limiter * 0.995 && throttleGate > 0.55) {
            fuelCut = true;
            shaftTorqueNm = Math.min(shaftTorqueNm, 0.0);
            netTorqueNm = shaftTorqueNm - loadTorqueNm * coupling;
        }
        return new Result(rpmNext, shaftTorqueNm, netTorqueNm, fuelCut);
    }

    private static double steamFuelEnergyFactor(String fuelType) {
        String f = String.valueOf(fuelType == null ? "" : fuelType).toLowerCase(Locale.ROOT);
        if (f.contains("hydrogen")) return 1.14;
        if (f.contains("diesel")) return 1.09;
        if (f.contains("kerosene") || f.contains("jet")) return 1.07;
        if (f.contains("fuel oil") || f.contains("heavy")) return 1.04;
        if (f.contains("natural gas") || f.contains("methane")) return 1.02;
        if (f.contains("ethanol")) return 0.94;
        if (f.contains("biomass") || f.contains("wood")) return 0.88;
        if (f.contains("coal")) return 0.90;
        return 1.0;
    }

    private static double steamFuelResponseFactor(String fuelType) {
        String f = String.valueOf(fuelType == null ? "" : fuelType).toLowerCase(Locale.ROOT);
        if (f.contains("hydrogen") || f.contains("natural gas") || f.contains("methane")) return 0.82;
        if (f.contains("ethanol")) return 0.90;
        if (f.contains("diesel") || f.contains("kerosene") || f.contains("jet")) return 0.95;
        if (f.contains("fuel oil") || f.contains("heavy")) return 1.15;
        if (f.contains("biomass") || f.contains("wood") || f.contains("coal")) return 1.25;
        return 1.0;
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static double finiteOr(double v, double fallback) {
        return Double.isFinite(v) ? v : fallback;
    }
}
