package rockport.simulation.json;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Field readers for the existing race protocol and vehicle spec JSON. */
public final class JsonFields {
    private static final Pattern STRING_FIELD = Pattern.compile("\"([^\"]+)\"\\s*:\\s*\"([^\"]*)\"");
    private static final Pattern TYPE_PATTERN = Pattern.compile("\"type\"\\s*:\\s*\"([^\"]+)\"");
    // Keys come from the protocol readers. Share patterns, but give each packet its own matcher.
    private static final Map<String, Pattern> NUMERIC_FIELDS = new ConcurrentHashMap<>();
    private static final Map<String, Pattern> BOOLEAN_FIELDS = new ConcurrentHashMap<>();
    private static final Map<String, Pattern> ARRAY_FIELDS = new ConcurrentHashMap<>();

    private JsonFields() {}

    public static String extractJsonString(String obj, String key) {
        if (obj == null || key == null) return null;
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]*)\"");
        Matcher m = p.matcher(obj);
        return m.find() ? m.group(1) : null;
    }

    public static double extractJsonDouble(String obj, String key, double fallback) {
        if (obj == null || key == null) return fallback;
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(-?[0-9]+(?:\\.[0-9]+)?)");
        Matcher m = p.matcher(obj);
        if (m.find()) {
            try {
                return Double.parseDouble(m.group(1));
            } catch (Exception ignored) {}
        }
        Pattern ps = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"\\s*(-?[0-9]+(?:\\.[0-9]+)?)\\s*\"");
        Matcher ms = ps.matcher(obj);
        if (ms.find()) {
            try {
                return Double.parseDouble(ms.group(1));
            } catch (Exception ignored) {}
        }
        return fallback;
    }

    public static int extractJsonIntOrStringNumber(String obj, String key, int fallback) {
        if (obj == null || key == null) return fallback;
        Pattern pNum = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*(-?[0-9]+)");
        Matcher mNum = pNum.matcher(obj);
        if (mNum.find()) {
            try {
                return Integer.parseInt(mNum.group(1));
            } catch (Exception ignored) {}
        }
        Pattern pStr = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]*)\"");
        Matcher mStr = pStr.matcher(obj);
        if (mStr.find()) {
            try {
                return Integer.parseInt(mStr.group(1).trim());
            } catch (Exception ignored) {}
        }
        return fallback;
    }

    public static String extractNamedArrayBody(String json, String key) {
        if (json == null || key == null || key.isBlank()) return null;
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\\[");
        Matcher match = pattern.matcher(json);
        if (!match.find()) return null;
        int start = match.end() - 1;
        int end = findClosingDelimiter(json, start, '[', ']');
        return end >= 0 ? json.substring(start + 1, end) : null;
    }

    public static List<String> splitTopLevelObjects(String body) {
        List<String> objects = new ArrayList<>();
        if (body == null || body.isBlank()) return objects;
        for (int i = 0; i < body.length(); i++) {
            char value = body.charAt(i);
            if (value == '"') {
                i = skipString(body, i);
            } else if (value == '{') {
                int end = findClosingDelimiter(body, i, '{', '}');
                if (end < 0) break;
                objects.add(body.substring(i, end + 1));
                i = end;
            }
        }
        return objects;
    }

    private static int findClosingDelimiter(String json, int start, char open, char close) {
        int depth = 0;
        for (int i = start; i < json.length(); i++) {
            char value = json.charAt(i);
            if (value == '"') {
                i = skipString(json, i);
            } else if (value == open) {
                depth++;
            } else if (value == close && --depth == 0) {
                return i;
            }
        }
        return -1;
    }

    private static int skipString(String json, int start) {
        for (int i = start + 1; i < json.length(); i++) {
            char value = json.charAt(i);
            if (value == '\\') i++;
            else if (value == '"') return i;
        }
        return json.length();
    }

    public static String extractNamedObject(String json, String key) {
        if (json == null || key == null || key.isBlank()) return null;
        Pattern pattern = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\\{");
        Matcher match = pattern.matcher(json);
        if (!match.find()) return null;
        int start = match.end() - 1;
        int end = findClosingDelimiter(json, start, '{', '}');
        return end >= 0 ? json.substring(start, end + 1) : null;
    }

    public static double[] parseJsonNumberArray(String json, String key) {
        if (json == null || key == null) return null;
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\\[(.*?)\\]", Pattern.DOTALL);
        Matcher m = p.matcher(json);
        if (!m.find()) return null;
        String body = m.group(1);
        if (body == null || body.isBlank()) return null;
        String[] parts = body.split(",");
        double[] out = new double[parts.length];
        int n = 0;
        for (String part : parts) {
            try {
                double v = Double.parseDouble(part.trim());
                if (Double.isFinite(v) && Math.abs(v) > 1e-9) out[n++] = v;
            } catch (Exception ignored) {}
        }
        if (n <= 0) return null;
        if (n == out.length) return out;
        double[] trimmed = new double[n];
        System.arraycopy(out, 0, trimmed, 0, n);
        return trimmed;
    }

    public static double extractJsonDoubleInNamedObject(String json, String objectKey, String key, double fallback) {
        if (json == null || objectKey == null || key == null) return fallback;
        Pattern p = Pattern.compile("\"" + Pattern.quote(objectKey) + "\"\\s*:\\s*\\{[^\\}]*\""
                + Pattern.quote(key) + "\"\\s*:\\s*(-?[0-9]+(?:\\.[0-9]+)?)", Pattern.DOTALL);
        Matcher m = p.matcher(json);
        if (m.find()) {
            try {
                return Double.parseDouble(m.group(1));
            } catch (Exception ignored) {
            }
        }
        return fallback;
    }

    public static String extractJsonStringInNamedObject(String json, String objectKey, String key, String fallback) {
        if (json == null || objectKey == null || key == null) return fallback;
        Pattern p = Pattern.compile("\"" + Pattern.quote(objectKey) + "\"\\s*:\\s*\\{[^\\}]*\""
                + Pattern.quote(key) + "\"\\s*:\\s*\"([^\"]*)\"", Pattern.DOTALL);
        Matcher m = p.matcher(json);
        if (m.find()) {
            String out = m.group(1);
            return out == null || out.isBlank() ? fallback : out;
        }
        return fallback;
    }

    public static String extractType(String json) {
        Matcher m = TYPE_PATTERN.matcher(json);
        return m.find() ? m.group(1) : null;
    }

    public static String extractStringField(String json, String key) {
        Matcher m = STRING_FIELD.matcher(json);
        while (m.find()) {
            if (key.equals(m.group(1))) return m.group(2);
        }
        return null;
    }

    private static Pattern numericField(String key) {
        return NUMERIC_FIELDS.computeIfAbsent(key, k ->
                Pattern.compile("\"" + Pattern.quote(k) + "\"\\s*:\\s*(-?[0-9]+(?:\\.[0-9]+)?)"));
    }

    private static Pattern booleanField(String key) {
        return BOOLEAN_FIELDS.computeIfAbsent(key, k ->
                Pattern.compile("\"" + Pattern.quote(k) + "\"\\s*:\\s*(true|false)", Pattern.CASE_INSENSITIVE));
    }

    public static double extractDoubleField(String json, String key, double fallback) {
        Matcher m = numericField(key).matcher(json);
        if (m.find()) {
            try {
                return Double.parseDouble(m.group(1));
            } catch (Exception ignored) {}
        }
        return fallback;
    }

    public static boolean extractBooleanField(String json, String key, boolean fallback) {
        Matcher m = booleanField(key).matcher(json);
        if (m.find()) {
            return "true".equalsIgnoreCase(m.group(1));
        }
        return fallback;
    }

    public static boolean hasBooleanField(String json, String key) {
        return booleanField(key).matcher(json).find();
    }

    public static boolean hasNumericField(String json, String key) {
        return numericField(key).matcher(json).find();
    }

    public static int[] extractIntArrayField(String json, String key, int maxItems) {
        if (json == null || key == null || key.isBlank() || maxItems <= 0) return null;
        Pattern p = ARRAY_FIELDS.computeIfAbsent(key, k ->
                Pattern.compile("\"" + Pattern.quote(k) + "\"\\s*:\\s*\\[(.*?)\\]", Pattern.DOTALL));
        Matcher m = p.matcher(json);
        if (!m.find()) return null;
        String body = m.group(1);
        if (body == null || body.isBlank()) return new int[0];
        String[] toks = body.split(",");
        int n = Math.min(maxItems, toks.length);
        int[] out = new int[n];
        int w = 0;
        for (int i = 0; i < toks.length && w < maxItems; i++) {
            String tok = toks[i] == null ? "" : toks[i].trim();
            if (tok.isEmpty()) continue;
            try {
                out[w++] = (int) Math.round(Double.parseDouble(tok));
            } catch (Exception ignored) {}
        }
        if (w <= 0) return new int[0];
        return Arrays.copyOf(out, w);
    }

    public static String escapeJson(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
