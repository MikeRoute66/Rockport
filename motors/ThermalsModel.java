final class ThermalsModel {
    private double intercoolerSinkTempK;
    private double coolantTempK;
    private double oilTempK;
    private double manifoldAirTempK;
    private double intercoolerHeatFlowW;
    private double pistonCrownTempK;
    private boolean coolantThermostatOpen;
    private boolean oilThermostatOpen;

    ThermalsModel(double ambientTempK) {
        this.intercoolerSinkTempK = ambientTempK;
        this.coolantTempK = ambientTempK;
        this.oilTempK = ambientTempK;
        this.manifoldAirTempK = ambientTempK;
        this.pistonCrownTempK = ambientTempK;
    }

    double coolantTempK() {
        return coolantTempK;
    }

    double oilTempK() {
        return oilTempK;
    }

    double manifoldAirTempK() {
        return manifoldAirTempK;
    }

    double intercoolerSinkTempK() {
        return intercoolerSinkTempK;
    }

    double intercoolerHeatFlowW() {
        return intercoolerHeatFlowW;
    }

    double pistonCrownTempK() {
        return pistonCrownTempK;
    }

    void stepCoolantOil(double heatInJ,
                        double ambientTempK,
                        double dtSeconds,
                        double displacementLiters,
                        double coolantCeilingK) {
        stepCoolantOil(heatInJ, ambientTempK, dtSeconds, displacementLiters, coolantCeilingK, null, 1.0, 0.0, 6000.0);
    }

    void stepCoolantOil(double heatInJ,
                        double ambientTempK,
                        double dtSeconds,
                        double displacementLiters,
                        double coolantCeilingK,
                        CoolingConfig cooling,
                        double airflowScale,
                        double rpm,
                        double redlineRpm) {
        double dispL = Math.max(0.2, displacementLiters);
        double coolantMassKg = cooling != null ? cooling.coolantCapacityKg() : clamp(4.0 + 1.4 * dispL, 6.0, 26.0);
        double oilMassKg = cooling != null ? cooling.oilCapacityKg() : clamp(3.5 + 0.8 * dispL, 4.0, 22.0);
        double radUa = cooling != null ? cooling.radiatorUaWPerK() : (700.0 + 250.0 * dispL);
        double fanScale = cooling != null ? cooling.fanAirflowScale() : 1.0;
        double tSet = cooling != null ? cooling.thermostatSetpointK() : (ambientTempK + 66.0);
        double tHyst = cooling != null ? Math.max(1.0, cooling.thermostatHysteresisK()) : 6.0;
        double oilSet = cooling != null ? cooling.oilThermostatSetpointK() : (ambientTempK + 86.0);
        double oilHyst = cooling != null ? Math.max(1.0, cooling.oilThermostatHysteresisK()) : 8.0;
        double oilCoolerUa = cooling != null ? cooling.oilCoolerUaWPerK() : (260.0 + 130.0 * dispL);

        double airflow = clamp(airflowScale, 0.0, 2.5) * clamp(fanScale, 0.1, 2.0);

        // Pump flow vs RPM (engine-only surrogate): higher RPM increases coolant/oil circulation and effective heat transfer.
        double red = Math.max(1000.0, redlineRpm);
        double rpm01 = clamp(rpm / red, 0.0, 1.25);
        double waterPumpFactor = 0.35 + 0.65 * clamp(rpm01, 0.0, 1.0);
        double oilPumpFactor = 0.30 + 0.70 * clamp(rpm01, 0.0, 1.0);

        // Thermostat hysteresis (binary) for now; later can be a proportional valve.
        double tOpen = tSet + 0.5 * tHyst;
        double tClose = tSet - 0.5 * tHyst;
        if (!coolantThermostatOpen && coolantTempK >= tOpen) coolantThermostatOpen = true;
        if (coolantThermostatOpen && coolantTempK <= tClose) coolantThermostatOpen = false;

        double oilOpen = oilSet + 0.5 * oilHyst;
        double oilClose = oilSet - 0.5 * oilHyst;
        if (!oilThermostatOpen && oilTempK >= oilOpen) oilThermostatOpen = true;
        if (oilThermostatOpen && oilTempK <= oilClose) oilThermostatOpen = false;

        double cpCoolant = 3800.0;
        double cpOil = 2000.0;
        double cCoolant = coolantMassKg * cpCoolant;
        double cOil = oilMassKg * cpOil;

        // Split incoming heat into coolant vs oil (crude).
        double heatInW = heatInJ / Math.max(1e-9, dtSeconds);
        double oilFrac = clamp(0.22 + 0.03 * clamp((oilTempK - ambientTempK) / 80.0, 0.0, 1.0), 0.18, 0.30);
        double qOilInW = heatInW * oilFrac;
        double qCoolantInW = Math.max(0.0, heatInW - qOilInW);

        // Oil-to-coolant heat exchange (always some).
        double oilToCoolantUa = (70.0 + 30.0 * dispL) * (0.6 + 0.4 * airflow) * (0.55 * waterPumpFactor + 0.45 * oilPumpFactor);
        double qOilToCoolantW = oilToCoolantUa * (oilTempK - coolantTempK);

        // Radiator effectiveness vs airflow (engine-only surrogate).
        double radValve = coolantThermostatOpen ? 1.0 : 0.12;
        double qRadW = (radUa * waterPumpFactor) * airflow * radValve * Math.max(0.0, coolantTempK - ambientTempK);

        // Oil cooler effectiveness vs airflow (gated by oil thermostat).
        double oilValve = oilThermostatOpen ? 1.0 : 0.0;
        double qOilCoolW = (oilCoolerUa * oilPumpFactor) * airflow * oilValve * Math.max(0.0, oilTempK - ambientTempK);

        coolantTempK += (qCoolantInW + qOilToCoolantW - qRadW) * dtSeconds / Math.max(1e-9, cCoolant);
        oilTempK += (qOilInW - qOilToCoolantW - qOilCoolW) * dtSeconds / Math.max(1e-9, cOil);

        coolantTempK = clamp(coolantTempK, ambientTempK, coolantCeilingK);
        oilTempK = clamp(oilTempK, ambientTempK, ambientTempK + 360.0);
    }

    void stepManifoldTemp(double intercoolerOutTempK,
                          double ambientTempK,
                          double rpm,
                          double trappedAirMassPerCylKg,
                          int cylinderCount,
                          double dtSeconds) {
        // Moves toward intercooler outlet temperature at high airflow; heat soaks toward coolant temp at low airflow.
        double mDotKgPerSec = trappedAirMassPerCylKg * cylinderCount * rpm / 120.0; // kg/s (4-stroke)
        double flowAlpha = clamp(mDotKgPerSec / 2.0, 0.0, 1.0);
        double manifoldTargetK = flowAlpha * intercoolerOutTempK + (1.0 - flowAlpha) * coolantTempK;
        double manifoldTau = 0.25 + 1.25 * (1.0 - flowAlpha);
        manifoldAirTempK += (manifoldTargetK - manifoldAirTempK) * (dtSeconds / manifoldTau);
        manifoldAirTempK += (ambientTempK - manifoldAirTempK) * (dtSeconds / 18.0);
        manifoldAirTempK = clamp(manifoldAirTempK, ambientTempK, ambientTempK + 180.0);
    }

    void stepPistonCrownTemp(double heatToMetalJ,
                             double ambientTempK,
                             double rpm,
                             double boostBarGauge,
                             double egtK,
                             double displacementLiters,
                             double dtSeconds) {
        double dispL = Math.max(0.2, displacementLiters);
        double heatW = heatToMetalJ / Math.max(1e-9, dtSeconds);
        double load01 = clamp(heatW / (160_000.0 * dispL), 0.0, 1.5);
        double rpm01 = clamp(rpm / 6500.0, 0.0, 1.6);
        double boost01 = clamp(boostBarGauge / 2.2, 0.0, 1.8);

        double sink = 0.55 * oilTempK + 0.45 * coolantTempK;
        double egtTerm = clamp(egtK, ambientTempK + 200.0, ambientTempK + 1300.0);

        double target = sink;
        target += (egtTerm - sink) * (0.18 + 0.10 * boost01);
        target += 260.0 * load01;
        target += 55.0 * boost01;
        target += 25.0 * rpm01;

        target = clamp(target, ambientTempK + 120.0, ambientTempK + 1050.0);
        double tau = 2.5 - 1.8 * clamp(load01, 0.0, 1.0);
        tau = clamp(tau, 0.35, 3.0);
        pistonCrownTempK += (target - pistonCrownTempK) * (dtSeconds / tau);
        pistonCrownTempK += (sink - pistonCrownTempK) * (dtSeconds / 14.0);
        pistonCrownTempK = clamp(pistonCrownTempK, ambientTempK, ambientTempK + 1200.0);
    }

    double intercoolerOutletTempK(double compressorOutTempK,
                                 double ambientTempK,
                                 double rpm,
                                 double trappedAirMassPerCylKg,
                                 int cylinderCount,
                                 IntercoolerConfig intercooler,
                                 double fallbackEffectiveness,
                                 double dtSeconds) {
        boolean enabled = intercooler != null && intercooler.enabled();
        double effBase = enabled ? intercooler.effectiveness() : fallbackEffectiveness;
        if (effBase <= 1e-9) {
            intercoolerHeatFlowW += (0.0 - intercoolerHeatFlowW) * (dtSeconds / 0.10);
            return compressorOutTempK;
        }

        double mDot = trappedAirMassPerCylKg * cylinderCount * rpm / 120.0; // kg/s (4-stroke)
        mDot = Math.max(0.0, mDot);

        // Split model knobs explicitly:
        // - thermal mass (J/K) controls heat soak rate
        // - UA (W/K) controls heat rejection capacity
        // - effectiveness acts as a multiplier on the UA-based effectiveness (coolant-side / core quality proxy)
        double thermalMassJPerK = enabled ? Math.max(1.0, intercooler.thermalMassJPerK()) : 18_000.0;
        double uaWPerK = enabled ? Math.max(1.0, intercooler.uaWPerK()) : 1_200.0;
        double coolTau = enabled ? Math.max(0.5, intercooler.coolTauSeconds()) : 10.0;

        final double cpAir = 1005.0;
        double flowEff = 1.0 - Math.exp(-uaWPerK / Math.max(1e-9, mDot * cpAir));
        flowEff = clamp(flowEff, 0.0, 0.98);
        double eff = clamp(effBase, 0.0, 0.98);
        double effActual = clamp(flowEff * eff, 0.0, 0.98);

        // Outlet temp based on NTU effectiveness (referenced to sink/core temp).
        double outletTempK = intercoolerSinkTempK + (compressorOutTempK - intercoolerSinkTempK) * (1.0 - effActual);
        outletTempK = clamp(outletTempK, ambientTempK, compressorOutTempK);

        // Energy consistency: heat removed from charge goes into the sink, which then cools toward ambient.
        double qToSinkW = mDot * cpAir * Math.max(0.0, compressorOutTempK - outletTempK);
        double sinkDeltaK = (qToSinkW / thermalMassJPerK) * dtSeconds;
        intercoolerSinkTempK += sinkDeltaK;
        intercoolerSinkTempK += (ambientTempK - intercoolerSinkTempK) * (dtSeconds / coolTau);
        intercoolerSinkTempK = clamp(intercoolerSinkTempK, ambientTempK, ambientTempK + 160.0);

        double icTau = 0.08;
        intercoolerHeatFlowW += (qToSinkW - intercoolerHeatFlowW) * (dtSeconds / icTau);
        return outletTempK;
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
