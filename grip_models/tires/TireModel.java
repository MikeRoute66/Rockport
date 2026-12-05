final class TireModel {
    private TireModel() {}

    /**
     * Simple longitudinal tire force model.
     * Returns force (N) for a given slip ratio, normal load (N), and peak mu.
     * Uses a smooth saturation curve to avoid instability.
     */
    static double longitudinalForce(double slipRatio, double normalLoadN, double muPeak, double stiffness) {
        if (!Double.isFinite(slipRatio)) slipRatio = 0.0;
        if (!Double.isFinite(normalLoadN) || normalLoadN <= 0.0) return 0.0;
        if (!Double.isFinite(muPeak) || muPeak <= 0.0) muPeak = 1.0;
        if (!Double.isFinite(stiffness) || stiffness <= 0.0) stiffness = 12.0;

        double s = clamp(slipRatio, -2.0, 2.0);
        double mu = clamp(muPeak, 0.2, 2.5);
        double maxForce = mu * normalLoadN;

        // Pacejka-lite curve: F = mu*Fz * (2/pi) * atan(C*s)
        double C = clamp(stiffness, 6.0, 120.0);
        double force = maxForce * (2.0 / Math.PI) * Math.atan(C * s);

        // Safety clamp
        return clamp(force, -maxForce, maxForce);
    }

    static double lateralForce(double slipAngleRad, double normalLoadN, double muPeak, double stiffness) {
        if (!Double.isFinite(slipAngleRad)) slipAngleRad = 0.0;
        if (!Double.isFinite(normalLoadN) || normalLoadN <= 0.0) return 0.0;
        if (!Double.isFinite(muPeak) || muPeak <= 0.0) muPeak = 1.0;
        if (!Double.isFinite(stiffness) || stiffness <= 0.0) stiffness = 12.0;

        double a = clamp(slipAngleRad, -0.7, 0.7);
        double mu = clamp(muPeak, 0.2, 2.5);
        double maxForce = mu * normalLoadN;
        double C = clamp(stiffness, 6.0, 25.0);
        double force = maxForce * (2.0 / Math.PI) * Math.atan(C * a);
        double absA = Math.abs(a);
        double slide01 = clamp((absA - 0.13) / 0.42, 0.0, 1.0);
        slide01 = slide01 * slide01 * (3.0 - 2.0 * slide01);
        double postPeakScale = 1.0 - 0.42 * slide01;
        force *= postPeakScale;
        return clamp(force, -maxForce, maxForce);
    }

    /**
     * Additional lateral scrub force from tire carcass/tread shear after the contact patch
     * is already sliding. Ordinary rolling slip angle is handled by lateralForce(); adding
     * full scrub at small slip angles double-counts grip and over-stabilizes the rear axle.
     */
    static double lateralScrubForce(double lateralSlipSpeedMps,
                                    double longitudinalSpeedMps,
                                    double normalLoadN,
                                    double muPeak) {
        if (!Double.isFinite(lateralSlipSpeedMps)) lateralSlipSpeedMps = 0.0;
        if (!Double.isFinite(longitudinalSpeedMps)) longitudinalSpeedMps = 0.0;
        if (!Double.isFinite(normalLoadN) || normalLoadN <= 0.0) return 0.0;
        if (!Double.isFinite(muPeak) || muPeak <= 0.0) muPeak = 1.0;
        if (Math.abs(lateralSlipSpeedMps) < 1e-5) return 0.0;

        double vLat = Math.abs(lateralSlipSpeedMps);
        double vLong = Math.abs(longitudinalSpeedMps);
        double effectiveSlipAngle = Math.atan2(vLat, Math.max(0.5, vLong));
        double slide01 = clamp((effectiveSlipAngle - 0.18) / 0.34, 0.0, 1.0);
        slide01 = slide01 * slide01 * (3.0 - 2.0 * slide01);
        if (slide01 <= 1e-6) return 0.0;

        double mu = clamp(muPeak, 0.2, 2.5);
        // Sliding friction is below peak and only supplements the post-peak region.
        double muSlide = 0.24 * mu;
        double dir = -Math.signum(lateralSlipSpeedMps);
        double speedBlend = 1.0 - Math.exp(-vLat / 2.2);
        double coulomb = dir * (muSlide * normalLoadN * speedBlend);
        // Viscous component fades with high longitudinal speed to avoid over-damping at very high speed.
        double cVisc = (0.045 * normalLoadN) / Math.max(2.5, 1.0 + vLong);
        double visc = -cVisc * lateralSlipSpeedMps;
        double viscCap = 0.08 * mu * normalLoadN;
        visc = clamp(visc, -viscCap, viscCap);

        double out = (coulomb + visc) * slide01;
        double cap = 0.18 * mu * normalLoadN * slide01;
        return clamp(out, -cap, cap);
    }

    static double aligningTorque(double slipAngleRad,
                                 double normalLoadN,
                                 double muPeak,
                                 double stiffness,
                                 double wheelRadiusM) {
        if (!Double.isFinite(slipAngleRad)) slipAngleRad = 0.0;
        if (!Double.isFinite(normalLoadN) || normalLoadN <= 0.0) return 0.0;
        double fy = lateralForce(slipAngleRad, normalLoadN, muPeak, stiffness);
        double absAlpha = Math.abs(clamp(slipAngleRad, -1.0, 1.0));
        double trailBaseM = clamp(0.18 * Math.max(0.20, wheelRadiusM), 0.03, 0.08);
        // Pneumatic trail collapses as slip grows toward saturation.
        double trail = trailBaseM * Math.exp(-2.0 * absAlpha * absAlpha / 0.09);
        return clamp(-fy * trail, -4_000.0, 4_000.0);
    }

    private static double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }
}
