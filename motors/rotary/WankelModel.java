final class WankelModel {
    private WankelModel() {}

    record Inputs(double idleRpm, double redlineRpm, double limiterRpm, double inertiaKgM2,
                  int rotorCount, double peakTorqueNm) {}

    static final class State {
        double rotaryCoreTempC = 95.0;
        double unitIdleRpm = 800.0;
        double unitLimiterRpm = 7200.0;
        double unitPeakTorqueNm = Double.NaN;
        double unitRedlineRpm = 7000.0;
        int unitRotorCount = 0;
        double wankelCoreThetaRad;
        boolean wankelFuelCut;
        double wankelLastNetTorqueNm;
        double wankelLastShaftTorqueNm;
        double wankelLimiterHoldS;
        double wankelRpm;
    }

    record Result(double rpm, double shaftTorqueNm, double netTorqueNm, boolean fuelCut) {}

    static Result step(State unit, Inputs inputs, double dt, double throttle01,
                       double brake01, double clutch01, double loadTorqueNm,
                       double wheelCoupledRpm, boolean shifting) {
        double idle = Math.max(550.0, finiteOr(unit != null ? unit.unitIdleRpm : Double.NaN, inputs.idleRpm()));
        double redline = Math.max(idle + 1200.0, finiteOr(unit != null ? unit.unitRedlineRpm : Double.NaN, inputs.redlineRpm()));
        double limiter = Math.max(redline, finiteOr(unit != null ? unit.unitLimiterRpm : Double.NaN, finiteOr(inputs.limiterRpm(), redline + 250.0)));
        int rotors = Math.max(1, (unit != null && unit.unitRotorCount > 0) ? unit.unitRotorCount : inputs.rotorCount());
        double peakTorqueNm = Math.max(80.0, finiteOr(unit != null ? unit.unitPeakTorqueNm : Double.NaN, inputs.peakTorqueNm()));
        double inertia = Math.max(0.03, inputs.inertiaKgM2()) * (0.90 + 0.22 * rotors);

        if (!Double.isFinite(unit.wankelRpm) || unit.wankelRpm < 1.0) unit.wankelRpm = idle;
        double rpm = clamp(unit.wankelRpm, idle * 0.45, limiter * 1.20);
        double coupledRpm = Math.max(0.0, finiteOr(wheelCoupledRpm, 0.0));

        if (rpm >= limiter * 0.995 && throttle01 > 0.70) unit.wankelLimiterHoldS = Math.max(unit.wankelLimiterHoldS, 0.085);
        unit.wankelLimiterHoldS = Math.max(0.0, unit.wankelLimiterHoldS - dt);
        boolean fuelCut = unit.wankelLimiterHoldS > 1e-6;
        double throttleGate = fuelCut ? 0.0 : clamp(throttle01, 0.0, 1.0);

        double rpm01 = clamp((rpm - idle) / Math.max(200.0, redline - idle), 0.0, 1.8);
        double rise = smoothstep01(clamp(rpm01 / 0.62, 0.0, 1.0));
        double fall = 1.0 - 0.16 * clamp((rpm01 - 0.95) / 0.32, 0.0, 1.0);
        double combustionTorqueNm = peakTorqueNm * (0.50 + 0.50 * rise) * fall * throttleGate;
        double engineBrakingNm = -peakTorqueNm * (0.055 + 0.055 * clamp(rpm / redline, 0.0, 1.2)) * (1.0 - throttle01);
        if (clutch01 < 0.10 && brake01 > 0.15) {
            engineBrakingNm *= 0.55;
        }
        double frictionNm = (14.0 + 5.5 * rotors) + 0.0018 * rpm + 0.0000022 * rpm * rpm;

        unit.rotaryCoreTempC += dt * (3.0 + 8.0 * throttle01 + 0.00018 * rpm - 0.050 * Math.max(0.0, unit.rotaryCoreTempC - 95.0));
        unit.rotaryCoreTempC = clamp(unit.rotaryCoreTempC, 70.0, 230.0);
        double heatDerate = 1.0 - 0.30 * clamp((unit.rotaryCoreTempC - 160.0) / 45.0, 0.0, 1.0);
        heatDerate = clamp(heatDerate, 0.62, 1.0);

        double shaftTorqueNm = (combustionTorqueNm + engineBrakingNm - frictionNm) * heatDerate;
        shaftTorqueNm = clamp(shaftTorqueNm, -0.35 * peakTorqueNm, 1.45 * peakTorqueNm);

        double coupling = 0.24 + 0.76 * clamp(clutch01, 0.0, 1.0);
        if (shifting) coupling *= 0.35;
        double netTorqueNm = shaftTorqueNm - loadTorqueNm * coupling;

        double omega = rpm * (2.0 * Math.PI) / 60.0;
        omega += (netTorqueNm / inertia) * dt;
        double minOmega = (idle * 0.55) * (2.0 * Math.PI) / 60.0;
        omega = Math.max(minOmega, omega);
        double rpmNext = clamp(omega * 60.0 / (2.0 * Math.PI), idle * 0.55, limiter * 1.20);
        // When clutch is highly engaged, rotary speed must track wheel-coupled driveline speed.
        // This prevents unphysical free-rev at low vehicle speed in high gears.
        double clutchCoupling01 = clamp((clutch01 - 0.70) / 0.30, 0.0, 1.0);
        if (clutchCoupling01 > 1e-6) {
            double trackGain = 1.0 - Math.exp(-dt * (8.0 + 12.0 * clutchCoupling01));
            rpmNext += (coupledRpm - rpmNext) * trackGain;
        }
        unit.wankelRpm = clamp(rpmNext, idle * 0.55, limiter * 1.20);
        unit.wankelCoreThetaRad = wrapAngle(unit.wankelCoreThetaRad + omega * dt / 3.0);
        unit.wankelFuelCut = fuelCut;
        unit.wankelLastShaftTorqueNm = shaftTorqueNm;
        unit.wankelLastNetTorqueNm = netTorqueNm;
        return new Result(unit.wankelRpm, shaftTorqueNm, netTorqueNm, fuelCut);
    }

    private static double clamp(double v, double lo, double hi) {
        return Math.max(lo, Math.min(hi, v));
    }

    private static double finiteOr(double v, double fallback) {
        return Double.isFinite(v) ? v : fallback;
    }

    private static double smoothstep01(double x) {
        double u = clamp(x, 0.0, 1.0);
        return u * u * (3.0 - 2.0 * u);
    }

    private static double wrapAngle(double rad) {
        while (rad > Math.PI) rad -= 2.0 * Math.PI;
        while (rad < -Math.PI) rad += 2.0 * Math.PI;
        return rad;
    }
}
