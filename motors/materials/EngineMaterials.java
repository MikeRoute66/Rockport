import java.util.ArrayList;
import java.util.Locale;

final class EngineMaterials {
    private EngineMaterials() {}

    static double engineMaterialStrengthFactor(Material m) {
        if (m == null) return 1.0;
        double safeTempK = finiteOr(m.maxSafeTempK(), 590.0);
        double density = finiteOr(m.densityKgPerM3(), 2700.0);
        double friction = finiteOr(m.frictionFactor(), 0.16);
        double conductivity = finiteOr(m.thermalConductivity(), 160.0);
        // Use physical properties first, then apply a light name bias for known alloys.
        double tempScore = clamp((safeTempK - 590.0) / 260.0, -0.22, 0.35);
        double densityScore = clamp((density - 2700.0) / 5200.0, -0.18, 0.22);
        double frictionScore = clamp((0.16 - friction) / 0.08, -0.20, 0.20);
        double coolingScore = clamp((conductivity - 160.0) / 260.0, -0.10, 0.12);
        double nameBias = 0.0;
        String n = m.name() == null ? "" : m.name().toLowerCase(Locale.ROOT);
        if (n.contains("titanium")) nameBias += 0.08;
        if (n.contains("forged")) nameBias += 0.05;
        if (n.contains("steel") || n.contains("iron")) nameBias += 0.03;
        if (n.contains("magnesium")) nameBias -= 0.06;
        double factor = 1.0
                + tempScore
                + 0.55 * densityScore
                + 0.45 * frictionScore
                + 0.35 * coolingScore
                + nameBias;
        return clamp(factor, 0.72, 1.38);
    }

    static double forcedInductionMaterialStrengthFactor(String descriptor) {
        String raw = String.valueOf(descriptor == null ? "" : descriptor).trim();
        if (raw.isBlank()) return 1.0;
        ArrayList<String> terms = splitMaterialBlendTerms(raw);
        if (terms.isEmpty()) return clamp(forcedInductionMaterialStrengthFactorSingle(raw), 0.60, 1.60);
        double wSum = 0.0;
        double vSum = 0.0;
        for (String termRaw : terms) {
            MaterialBlendTerm term = parseMaterialBlendTerm(termRaw);
            if (term == null || term.material == null || term.material.isBlank()) continue;
            if (!Double.isFinite(term.weight) || term.weight <= 0.0) continue;
            vSum += forcedInductionMaterialStrengthFactorSingle(term.material) * term.weight;
            wSum += term.weight;
        }
        if (wSum <= 1e-9) return clamp(forcedInductionMaterialStrengthFactorSingle(raw), 0.60, 1.60);
        return clamp(vSum / wSum, 0.60, 1.60);
    }

    static Material deriveBuilderEngineMaterial(String primary,
                                                        String block,
                                                        String head,
                                                        String pistons,
                                                        String connectingRods,
                                                        String crankshaft,
                                                        String exhaustMaterial,
                                                        Material fallback) {
        MaterialProfile fb = fallbackMaterialProfile(fallback);
        String[] tokens = new String[]{primary, block, head, pistons, connectingRods, crankshaft, exhaustMaterial};
        double[] weights = new double[]{0.26, 0.22, 0.15, 0.10, 0.09, 0.12, 0.06};
        double sumW = 0.0;
        double density = 0.0;
        double k = 0.0;
        double maxTemp = 0.0;
        double friction = 0.0;
        String dominantName = fb.name;
        double dominantW = -1.0;
        for (int i = 0; i < tokens.length; i++) {
            String tok = tokens[i];
            boolean explicit = tok != null && !tok.isBlank();
            MaterialProfile p = materialProfileForBuilderToken(tok, fallback);
            double w = weights[i] * (explicit ? 1.0 : 0.45);
            if (w <= 0.0) continue;
            sumW += w;
            density += w * p.densityKgPerM3;
            k += w * p.thermalConductivity;
            maxTemp += w * p.maxSafeTempK;
            friction += w * p.frictionFactor;
            if (explicit && w > dominantW) {
                dominantW = w;
                dominantName = p.name;
            }
        }
        if (sumW <= 1e-9) {
            return new Material(fb.name, fb.densityKgPerM3, fb.thermalConductivity, fb.maxSafeTempK, fb.frictionFactor);
        }
        return new Material(
                "Builder Blend: " + dominantName,
                clamp(density / sumW, 1600.0, 8200.0),
                clamp(k / sumW, 18.0, 220.0),
                clamp(maxTemp / sumW, 480.0, 980.0),
                clamp(friction / sumW, 0.08, 0.24)
        );
    }

    private static double forcedInductionMaterialStrengthFactorSingle(String material) {
        String m = String.valueOf(material == null ? "" : material).toLowerCase(Locale.ROOT);
        if (m.contains("inconel")) return 1.30;
        if (m.contains("ceramic")) return 1.24;
        if (m.contains("titanium")) return 1.16;
        if (m.contains("high-nickel")) return 1.12;
        if (m.contains("stainless")) return 1.08;
        if (m.contains("forged aluminum")) return 0.95;
        if (m.contains("cast aluminum") || m.contains("aluminum")) return 0.86;
        if (m.contains("cast iron") || m.contains("iron")) return 1.0;
        if (m.contains("steel")) return 1.03;
        if (m.contains("carbon")) return 1.02;
        return 1.0;
    }

    private static final class MaterialBlendTerm {
        final String material;
        final double weight;

        MaterialBlendTerm(String material, double weight) {
            this.material = material;
            this.weight = weight;
        }
    }

    private static ArrayList<String> splitMaterialBlendTerms(String descriptor) {
        ArrayList<String> out = new ArrayList<>();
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
            double w = parseBlendWeight(term.substring(sep + 1));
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
        String w = rawWeight.trim().toLowerCase(Locale.ROOT);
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
        if (w.endsWith("x") || w.endsWith("*")) w = w.substring(0, w.length() - 1).trim();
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

    private static final class MaterialProfile {
        final String name;
        final double densityKgPerM3;
        final double thermalConductivity;
        final double maxSafeTempK;
        final double frictionFactor;

        MaterialProfile(String name,
                        double densityKgPerM3,
                        double thermalConductivity,
                        double maxSafeTempK,
                        double frictionFactor) {
            this.name = name;
            this.densityKgPerM3 = densityKgPerM3;
            this.thermalConductivity = thermalConductivity;
            this.maxSafeTempK = maxSafeTempK;
            this.frictionFactor = frictionFactor;
        }
    }

    private static MaterialProfile fallbackMaterialProfile(Material fallback) {
        if (fallback != null) {
            return new MaterialProfile(
                    (fallback.name() == null || fallback.name().isBlank() ? "Aluminum Alloy" : fallback.name()),
                    finiteOr(fallback.densityKgPerM3(), 2700.0),
                    finiteOr(fallback.thermalConductivity(), 170.0),
                    finiteOr(fallback.maxSafeTempK(), 590.0),
                    finiteOr(fallback.frictionFactor(), 0.15)
            );
        }
        return new MaterialProfile("Aluminum Alloy", 2700.0, 170.0, 590.0, 0.15);
    }

    private static MaterialProfile materialProfileForBuilderToken(String raw, Material fallback) {
        MaterialProfile fb = fallbackMaterialProfile(fallback);
        String s = String.valueOf(raw == null ? "" : raw).toLowerCase(Locale.ROOT).trim();
        if (s.isBlank() || s.contains("other/custom") || s.contains("other")) return fb;
        if (s.contains("compacted graphite")) return new MaterialProfile("Compacted Graphite Iron", 7100.0, 65.0, 760.0, 0.19);
        if (s.contains("cast iron") || s.contains("iron block")) return new MaterialProfile("Cast Iron", 7200.0, 55.0, 800.0, 0.20);
        if (s.contains("forged steel")) return new MaterialProfile("Forged Steel", 7850.0, 45.0, 900.0, 0.17);
        if (s.contains("billet steel")) return new MaterialProfile("Billet Steel", 7850.0, 44.0, 930.0, 0.16);
        if (s.contains("powdered metal steel")) return new MaterialProfile("Powdered Metal Steel", 7600.0, 43.0, 850.0, 0.19);
        if (s.contains("cast steel")) return new MaterialProfile("Cast Steel", 7800.0, 42.0, 860.0, 0.19);
        if (s.contains("steel")) return new MaterialProfile("Steel", 7800.0, 45.0, 860.0, 0.18);
        if (s.contains("titanium")) return new MaterialProfile("Titanium Alloy", 4500.0, 22.0, 960.0, 0.13);
        if (s.contains("magnesium")) return new MaterialProfile("Magnesium Alloy", 1800.0, 140.0, 520.0, 0.17);
        if (s.contains("hypereutectic")) return new MaterialProfile("Hypereutectic Aluminum", 2720.0, 165.0, 585.0, 0.155);
        if (s.contains("forged aluminum")) return new MaterialProfile("Forged Aluminum", 2750.0, 175.0, 600.0, 0.145);
        if (s.contains("cast aluminum")) return new MaterialProfile("Cast Aluminum", 2700.0, 160.0, 570.0, 0.16);
        if (s.contains("aluminum")) return new MaterialProfile("Aluminum Alloy", 2700.0, 170.0, 590.0, 0.15);
        if (s.contains("mixed") || s.contains("composite")) return new MaterialProfile("Mixed-Material", 4200.0, 120.0, 720.0, 0.15);
        return fb;
    }

    private static double finiteOr(double value, double fallback) {
        return Double.isFinite(value) ? value : fallback;
    }

    private static double clamp(double value, double min, double max) {
        return Math.max(min, Math.min(max, value));
    }
}
