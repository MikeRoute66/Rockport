import static rockport.simulation.json.JsonFields.escapeJson;

/** Writes the race telemetry packet without a per-tick Formatter or boxed arguments. */
final class RaceStateJson {
    private final StringBuilder output = new StringBuilder("{");

    void text(String field, String value) {
        key(field).append('"').append(escapeJson(value)).append('"');
    }

    void decimal(String field, double value, int scale) {
        appendDecimal(key(field), value, scale);
    }

    void integer(String field, int value) {
        key(field).append(value);
    }

    void flag(String field, boolean value) {
        key(field).append(value);
    }

    void array(String field, String elements) {
        key(field).append('[').append(elements).append(']');
    }

    String finish() {
        return output.append('}').toString();
    }

    private StringBuilder key(String field) {
        if (output.length() > 1) output.append(',');
        return output.append('"').append(field).append("\":");
    }

    static void appendDecimal(StringBuilder output, double value, int scale) {
        if (!Double.isFinite(value)) {
            output.append('0');
            return;
        }
        double rounded = Math.floor(Math.abs(value) * scale + 0.5);
        if (rounded / scale >= Integer.MAX_VALUE) {
            output.append(value);
            return;
        }
        if (value < 0.0) output.append('-');
        int whole = (int) (rounded / scale);
        int fraction = (int) (rounded - (double) whole * scale);
        output.append(whole).append('.');
        for (int place = scale / 10; place > 1 && fraction < place; place /= 10) {
            output.append('0');
        }
        output.append(fraction);
    }
}
