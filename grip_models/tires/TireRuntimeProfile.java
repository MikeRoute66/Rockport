import java.util.Locale;

final class TireRuntimeProfile {
    final String type;
    final double muDry;
    final double rollingCrr;
    final double longStiffNPerSlip;
    final double latStiffNPerRad;

    TireRuntimeProfile(String type,
                       double muDry,
                       double rollingCrr,
                       double longStiffNPerSlip,
                       double latStiffNPerRad) {
        this.type = type;
        this.muDry = muDry;
        this.rollingCrr = rollingCrr;
        this.longStiffNPerSlip = longStiffNPerSlip;
        this.latStiffNPerRad = latStiffNPerRad;
    }

    static TireRuntimeProfile resolveTireRuntimeProfile(String tireTypeRaw, String tireModelRaw, String tireSpecRaw) {
        String model = normalizeTireModelToken(tireModelRaw);
        String type = normalizeTireTypeToken(tireTypeRaw);
        String spec = String.valueOf(tireSpecRaw == null ? "" : tireSpecRaw).toLowerCase(Locale.ROOT).trim();
        if (spec.startsWith("model:")) {
            model = normalizeTireModelToken(spec.substring(6).trim());
        } else if (spec.startsWith("type:")) {
            type = normalizeTireTypeToken(spec.substring(5).trim());
            model = "generic street tire";
        } else if (!spec.isBlank()) {
            String specModel = normalizeTireModelToken(spec);
            if (!"generic street tire".equals(specModel)) {
                model = specModel;
            } else {
                type = normalizeTireTypeToken(spec);
            }
        }
        if (!"generic street tire".equals(model)) return tireModelProfile(model);
        return tireTypeProfile(type);
    }

    static String normalizeTireTypeToken(String raw) {
        String t = String.valueOf(raw == null ? "" : raw).toLowerCase(Locale.ROOT).trim();
        if (t.isBlank()) return "street";
        if (t.contains("bias-ply") || t.contains("bias ply")) return "vintage bias-ply street";
        if (t.contains("crossply") || t.contains("cross-ply")) return "vintage racing crossply";
        if (t.contains("vintage radial") || t.contains("touring radial")) return "vintage touring radial";
        if (t.contains("all-season")) return "all-season street";
        if (t.contains("ultra") || t.contains("max performance")) return "ultra-high-performance street";
        if (t.contains("summer") || t.contains("performance")) return "summer performance";
        if (t.contains("track")) return "track-day";
        if (t.contains("semi")) return "semi-slick";
        if (t.contains("slick")) return "slick";
        if (t.contains("wet")) return "wet";
        return "street";
    }

    static String normalizeTireModelToken(String raw) {
        String m = String.valueOf(raw == null ? "" : raw).toLowerCase(Locale.ROOT).trim();
        if (m.isBlank()) return "generic street tire";
        if (m.contains("vintage bias-ply utility")) return "vintage bias-ply utility";
        if (m.contains("vintage bias-ply touring")) return "vintage bias-ply touring";
        if (m.contains("vintage racing crossply") || m.contains("vintage crossply")) return "vintage racing crossply";
        if (m.contains("michelin x")) return "michelin x (vintage radial)";
        if (m.contains("firestone deluxe champion")) return "firestone deluxe champion (bias-ply)";
        if (m.contains("goodyear super cushion")) return "goodyear super cushion (bias-ply)";
        if (m.contains("cup")) return "michelin pilot sport cup 2";
        if (m.contains("pilot super sport")) return "michelin pilot sport 4s";
        if (m.contains("pilot sport 4s")) return "michelin pilot sport 4s";
        if (m.contains("pilot sport")) return "michelin pilot sport 4s";
        if (m.contains("p zero")) return "pirelli p zero";
        if (m.contains("potenza") || m.contains("bridgestone re")) return "bridgestone potenza";
        if (m.contains("eagle f1")) return "goodyear eagle f1";
        if (m.contains("sportcontact")) return "continental sportcontact";
        if (m.contains("advan")) return "bridgestone potenza";
        if (m.contains("generic")) return "generic street tire";
        return "generic street tire";
    }

    private static TireRuntimeProfile tireTypeProfile(String type) {
        String t = TireRuntimeProfile.normalizeTireTypeToken(type);
        return switch (t) {
            case "vintage bias-ply street" -> new TireRuntimeProfile(t, 0.82, 0.0172, 82_000.0, 56_000.0);
            case "vintage touring radial" -> new TireRuntimeProfile(t, 0.92, 0.0146, 93_000.0, 67_000.0);
            case "vintage racing crossply" -> new TireRuntimeProfile(t, 1.06, 0.0138, 103_000.0, 71_000.0);
            case "ultra-high-performance street" -> new TireRuntimeProfile(t, 1.14, 0.0112, 118_000.0, 90_000.0);
            case "all-season street" -> new TireRuntimeProfile(t, 0.93, 0.0122, 98_000.0, 76_000.0);
            case "summer performance" -> new TireRuntimeProfile(t, 1.20, 0.0109, 124_000.0, 96_000.0);
            case "track-day" -> new TireRuntimeProfile(t, 1.34, 0.0104, 134_000.0, 104_000.0);
            case "semi-slick" -> new TireRuntimeProfile(t, 1.47, 0.0099, 142_000.0, 111_000.0);
            case "slick" -> new TireRuntimeProfile(t, 1.78, 0.0095, 156_000.0, 122_000.0);
            case "wet" -> new TireRuntimeProfile(t, 1.16, 0.0114, 120_000.0, 93_000.0);
            default -> new TireRuntimeProfile("street", 1.00, 0.0116, 110_000.0, 84_000.0);
        };
    }

    private static TireRuntimeProfile tireModelProfile(String model) {
        String m = TireRuntimeProfile.normalizeTireModelToken(model);
        return switch (m) {
            case "vintage bias-ply utility" -> new TireRuntimeProfile("vintage bias-ply street", 0.80, 0.0182, 75_440.0, 49_280.0);
            case "vintage bias-ply touring" -> new TireRuntimeProfile("vintage bias-ply street", 0.86, 0.0168, 78_720.0, 52_080.0);
            case "vintage racing crossply" -> new TireRuntimeProfile("vintage racing crossply", 1.10, 0.0135, 105_060.0, 68_160.0);
            case "michelin x (vintage radial)" -> new TireRuntimeProfile("vintage touring radial", 0.95, 0.0142, 93_000.0, 65_660.0);
            case "firestone deluxe champion (bias-ply)" -> new TireRuntimeProfile("vintage bias-ply street", 0.84, 0.0170, 77_900.0, 50_960.0);
            case "goodyear super cushion (bias-ply)" -> new TireRuntimeProfile("vintage bias-ply street", 0.83, 0.0174, 77_080.0, 50_400.0);
            case "michelin pilot sport cup 2" -> new TireRuntimeProfile("semi-slick", 1.58, 0.0098, 151_940.0, 119_880.0);
            case "michelin pilot sport 4s" -> new TireRuntimeProfile("ultra-high-performance street", 1.28, 0.0109, 121_540.0, 93_600.0);
            case "pirelli p zero" -> new TireRuntimeProfile("summer performance", 1.24, 0.0110, 125_240.0, 97_920.0);
            case "bridgestone potenza" -> new TireRuntimeProfile("summer performance", 1.22, 0.0111, 124_000.0, 96_960.0);
            case "goodyear eagle f1" -> new TireRuntimeProfile("summer performance", 1.20, 0.0111, 122_760.0, 96_000.0);
            case "continental sportcontact" -> new TireRuntimeProfile("summer performance", 1.18, 0.0112, 121_520.0, 95_040.0);
            default -> new TireRuntimeProfile("street", 1.00, 0.0116, 110_000.0, 84_000.0);
        };
    }
}
