import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

public final class SessionTrace {
    public static void main(String[] args) throws Exception {
        var inputs = new FixedStepInputs(73);
        var data = Map.of("car_presets.json", Files.readString(Path.of(args[0])));
        var session = new SimulationSession(data, inputs::nanoTime, inputs::random);
        for (String command : Files.readAllLines(Path.of(args[1]))) {
            session.handleMessage(command);
            inputs.advance();
            String state = session.stepAndGetStateJson(1.0 / 60.0);
            System.out.println(state.substring(0, state.length() - 1)
                    + ",\"random_draws\":" + inputs.randomDraws()
                    + ",\"engine_trace\":" + session.engineTraceJson() + "}");
        }
    }
}
