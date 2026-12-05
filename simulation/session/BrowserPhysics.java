import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import org.teavm.jso.JSExport;

public final class BrowserPhysics {
    private static final Map<String, String> carData = new HashMap<>();
    private static SimulationSession session;
    private static FixedStepInputs fixedInputs;
    private static long liveTicks;
    private static final int TICKS_PER_SECOND = 60;

    public static void main(String[] args) {
    }

    @JSExport
    public static void addCarData(String path, String json) {
        carData.put(path, json);
    }

    @JSExport
    public static void start() {
        fixedInputs = null;
        liveTicks = 0;
        session = new SimulationSession(carData, BrowserPhysics::liveTimeNanos,
                () -> ThreadLocalRandom.current().nextDouble());
    }

    @JSExport
    public static void startSeeded(int seed) {
        fixedInputs = new FixedStepInputs(seed);
        session = new SimulationSession(carData, fixedInputs::nanoTime, fixedInputs::random);
    }

    @JSExport
    public static void send(String json) {
        session.handleMessage(json);
    }

    @JSExport
    public static int seededRandomDraws() {
        return fixedInputs == null ? -1 : fixedInputs.randomDraws();
    }

    @JSExport
    public static String seededEngineTrace() {
        return fixedInputs == null ? "{}" : session.engineTraceJson();
    }

    private static long liveTimeNanos() {
        return 1_000_000_000L + Math.round(liveTicks * (1_000_000_000.0 / TICKS_PER_SECOND));
    }

    @JSExport
    public static String tick() {
        if (fixedInputs != null) fixedInputs.advance();
        else liveTicks++;
        return session.stepAndGetStateJson(1.0 / TICKS_PER_SECOND);
    }
}
