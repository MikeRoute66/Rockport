import java.util.ArrayList;

final class TransmissionRatios {
    private TransmissionRatios() {}

    static double[] sanitizeGearRatios(double[] in) {
        if (in == null || in.length == 0) return new double[]{1.0};
        ArrayList<Double> g = new ArrayList<>();
        for (double v : in) {
            double a = Math.abs(finiteOr(v, Double.NaN));
            if (!Double.isFinite(a) || a < 1e-6) continue;
            g.add(clamp(a, 0.05, 40.0));
        }
        if (g.isEmpty()) return new double[]{1.0};
        double[] out = new double[g.size()];
        for (int i = 0; i < g.size(); i++) out[i] = g.get(i);
        return out;
    }

    static double[] drivetrainRatiosWithNeutral(double[] in) {
        double[] clean = sanitizeGearRatios(in);
        if (clean.length <= 0) clean = new double[] { 1.0 };
        double[] out = new double[clean.length + 1];
        out[0] = 0.0;
        System.arraycopy(clean, 0, out, 1, clean.length);
        return out;
    }

    static double[] cvtRatioArrayFrom(double[] sourceRatios) {
        double min = Double.POSITIVE_INFINITY;
        double max = 0.0;
        if (sourceRatios != null) {
            for (double r : sourceRatios) {
                if (!Double.isFinite(r) || r <= 0.0) continue;
                min = Math.min(min, r);
                max = Math.max(max, r);
            }
        }
        if (!Double.isFinite(min) || !Double.isFinite(max) || max <= 0.0) {
            min = 0.45;
            max = 3.60;
        } else if (min == max) {
            min = Math.max(0.35, max * 0.35);
        }
        double[] out = new double[9];
        out[0] = 0.0; // neutral slot
        for (int i = 1; i < out.length; i++) {
            double a = (i - 1) / 7.0;
            out[i] = max + (min - max) * a;
        }
        return out;
    }

    static double[] cvtUnitRatioRangeFrom(double[] sourceRatios) {
        double min = Double.POSITIVE_INFINITY;
        double max = 0.0;
        if (sourceRatios != null) {
            for (double r : sourceRatios) {
                double a = Math.abs(finiteOr(r, Double.NaN));
                if (!Double.isFinite(a) || a <= 0.0) continue;
                min = Math.min(min, a);
                max = Math.max(max, a);
            }
        }
        if (!Double.isFinite(min) || !Double.isFinite(max) || max <= 0.0) {
            min = 0.45;
            max = 3.60;
        } else if (Math.abs(max - min) <= 1e-9) {
            min = Math.max(0.35, max * 0.35);
        }
        return new double[]{max, min};
    }

    private static double clamp(double value, double min, double max) {
        return Math.max(min, Math.min(max, value));
    }

    private static double finiteOr(double value, double fallback) {
        return Double.isFinite(value) ? value : fallback;
    }
}
