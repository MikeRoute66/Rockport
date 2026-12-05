final class SuspensionModel {
    private double pitchRad;
    private double pitchRate;
    private double rollRad;
    private double rollRate;
    private double heaveM;
    private double heaveRateMps;
    private double filteredLongAccelMps2;
    private double filteredLatAccelMps2;
    private boolean enabled = true;
    private double pitchFreqHz = 1.6;
    private double pitchZeta = 0.75;
    private double rollFreqHz = 2.0;
    private double rollZeta = 0.82;
    private double heaveStiffnessNPerM = 180_000.0;
    private double heaveDampingNsPerM = 18_000.0;
    private double longitudinalAccelTauS = 0.020;
    private double lateralAccelTauS = 0.045;
    private double pitchLimitRad = 0.45;
    private double rollLimitRad = 0.36;

    double getPitchRad() {
        return pitchRad;
    }

    double getRollRad() {
        return rollRad;
    }

    double getHeaveM() {
        return heaveM;
    }

    double getFilteredLongAccelMps2() {
        return filteredLongAccelMps2;
    }

    double getFilteredLatAccelMps2() {
        return filteredLatAccelMps2;
    }

    void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    void configure(double pitchFreqHz,
                   double pitchZeta,
                   double rollFreqHz,
                   double rollZeta,
                   double heaveStiffnessNPerM,
                   double heaveDampingNsPerM,
                   double longitudinalAccelTauS,
                   double lateralAccelTauS,
                   double pitchLimitRad,
                   double rollLimitRad) {
        if (Double.isFinite(pitchFreqHz)) this.pitchFreqHz = clamp(pitchFreqHz, 0.8, 5.0);
        if (Double.isFinite(pitchZeta)) this.pitchZeta = clamp(pitchZeta, 0.35, 2.2);
        if (Double.isFinite(rollFreqHz)) this.rollFreqHz = clamp(rollFreqHz, 0.9, 6.0);
        if (Double.isFinite(rollZeta)) this.rollZeta = clamp(rollZeta, 0.35, 2.4);
        if (Double.isFinite(heaveStiffnessNPerM)) this.heaveStiffnessNPerM = clamp(heaveStiffnessNPerM, 80_000.0, 700_000.0);
        if (Double.isFinite(heaveDampingNsPerM)) this.heaveDampingNsPerM = clamp(heaveDampingNsPerM, 6_000.0, 90_000.0);
        if (Double.isFinite(longitudinalAccelTauS)) this.longitudinalAccelTauS = clamp(longitudinalAccelTauS, 0.008, 0.120);
        if (Double.isFinite(lateralAccelTauS)) this.lateralAccelTauS = clamp(lateralAccelTauS, 0.012, 0.160);
        if (Double.isFinite(pitchLimitRad)) this.pitchLimitRad = clamp(Math.abs(pitchLimitRad), 0.12, 0.75);
        if (Double.isFinite(rollLimitRad)) this.rollLimitRad = clamp(Math.abs(rollLimitRad), 0.10, 0.65);
    }

    void updateLongitudinal(double accelMps2, double dtSeconds, double wheelbaseM, double cgHeightM) {
        if (!enabled) {
            pitchRate = 0.0;
            pitchRad = 0.0;
            filteredLongAccelMps2 = 0.0;
            return;
        }
        if (!Double.isFinite(accelMps2) || !Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return;
        double wb = Math.max(1e-6, wheelbaseM);
        double h = Math.max(0.1, cgHeightM);

        double tau = longitudinalAccelTauS;
        double aAccel = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tau));
        filteredLongAccelMps2 += (accelMps2 - filteredLongAccelMps2) * aAccel;

        // Target pitch angle from longitudinal acceleration (small-angle approx).
        double targetPitch = clamp(filteredLongAccelMps2 * h / wb, -0.35, 0.35);

        // Simple second-order response (spring/damper) to target pitch.
        double freqHz = pitchFreqHz;
        double zeta = pitchZeta;
        double w = 2.0 * Math.PI * freqHz;
        double k = w * w;
        double c = 2.0 * zeta * w;

        double rateAbs = Math.abs(pitchRate);
        double dampingScale = 1.0 + 0.6 * clamp(rateAbs / 1.5, 0.0, 1.0);

        double pitchAcc = (targetPitch - pitchRad) * k - pitchRate * c * dampingScale;
        double bumpLimit = pitchLimitRad;
        double bumpStart = 0.66 * bumpLimit;
        if (Math.abs(pitchRad) > bumpStart) {
            double over = Math.abs(pitchRad) - bumpStart;
            double bumpK = k * 6.0;
            pitchAcc -= Math.signum(pitchRad) * over * bumpK;
        }
        pitchRate += pitchAcc * dtSeconds;
        pitchRad += pitchRate * dtSeconds;
        pitchRad = clamp(pitchRad, -bumpLimit, bumpLimit);
    }

    void updateLateral(double lateralAccelMps2,
                       double dtSeconds,
                       double trackWidthFrontM,
                       double trackWidthRearM,
                       double cgHeightM) {
        if (!enabled) {
            rollRate = 0.0;
            rollRad = 0.0;
            filteredLatAccelMps2 = 0.0;
            return;
        }
        if (!Double.isFinite(lateralAccelMps2) || !Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return;
        double trackAvg = 0.5 * (Math.max(0.8, trackWidthFrontM) + Math.max(0.8, trackWidthRearM));
        double h = Math.max(0.1, cgHeightM);

        double tau = lateralAccelTauS;
        double aAccel = 1.0 - Math.exp(-dtSeconds / Math.max(1e-6, tau));
        filteredLatAccelMps2 += (lateralAccelMps2 - filteredLatAccelMps2) * aAccel;

        double targetRoll = clamp(-filteredLatAccelMps2 * h / trackAvg, -0.40, 0.40);

        double freqHz = rollFreqHz;
        double zeta = rollZeta;
        double w = 2.0 * Math.PI * freqHz;
        double k = w * w;
        double c = 2.0 * zeta * w;

        double rateAbs = Math.abs(rollRate);
        double dampingScale = 1.0 + 0.5 * clamp(rateAbs / 1.8, 0.0, 1.0);

        double rollAcc = (targetRoll - rollRad) * k - rollRate * c * dampingScale;
        double bumpLimit = rollLimitRad;
        double bumpStart = 0.72 * bumpLimit;
        if (Math.abs(rollRad) > bumpStart) {
            double over = Math.abs(rollRad) - bumpStart;
            rollAcc -= Math.signum(rollRad) * over * k * 8.0;
        }
        rollRate += rollAcc * dtSeconds;
        rollRad += rollRate * dtSeconds;
        rollRad = clamp(rollRad, -bumpLimit, bumpLimit);
    }

    void updateHeave(double downforceN, double dtSeconds, double massKg) {
        if (!enabled) {
            heaveRateMps = 0.0;
            heaveM = 0.0;
            return;
        }
        if (!Double.isFinite(downforceN) || !Double.isFinite(dtSeconds) || dtSeconds <= 0.0) return;
        double sprungMass = Math.max(250.0, 0.92 * massKg);
        double kHeaveNPerM = heaveStiffnessNPerM;
        double cHeaveNsPerM = heaveDampingNsPerM;
        double targetHeave = clamp(-downforceN / Math.max(1.0, kHeaveNPerM), -0.09, 0.02);
        double heaveAcc = ((targetHeave - heaveM) * kHeaveNPerM - heaveRateMps * cHeaveNsPerM) / sprungMass;
        heaveRateMps += heaveAcc * dtSeconds;
        heaveM += heaveRateMps * dtSeconds;
        heaveM = clamp(heaveM, -0.10, 0.03);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
