import argparse
import json
import os
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
TOLERANCES = {"x": 0.001, "y": 0.001, "heading": 0.0001, "speed_mps": 0.0001, "rpm": 0.01}
BROWSER_TRACE = """async commands => {
    const engine = await import("../physics/engine.js");
    const response = await fetch("../data/car_presets.json");
    if (!response.ok) throw Error("Car presets did not load");
    engine.addCarData("car_presets.json", await response.text());
    engine.startSeeded(73);
    return commands.map(command => {
        engine.send(JSON.stringify(command));
        const telemetry = JSON.parse(engine.tick());
        telemetry.random_draws = engine.seededRandomDraws();
        telemetry.engine_trace = JSON.parse(engine.seededEngineTrace());
        return telemetry;
    });
}"""


def commands_for(car):
    yield {"type": "init", "car": car, "init_seq": 9}
    for tick in range(150):
        yield {"type": "input", "throttle": 0.65 if tick < 100 else 0,
               "brake": 0 if tick < 100 else 0.5, "forward_cmd": tick < 100,
               "steer": 0.12 if 35 <= tick < 100 else 0}


def jvm_trace(build, commands):
    inputs = Path(build) / "commands.jsonl"
    inputs.write_text("".join(json.dumps(command) + "\n" for command in commands), encoding="utf-8")
    classpath = os.pathsep.join((str(ROOT / "target/classes"), build))
    result = subprocess.check_output(
        ["java", "-cp", classpath, "SessionTrace", str(ROOT / "game/data/car_presets.json"), str(inputs)],
        encoding="utf-8",
    )
    return [json.loads(line) for line in result.splitlines()]


def compare(car, reference, actual):
    largest = dict.fromkeys(TOLERANCES, 0)
    first_failure = None
    first_random_mismatch = None
    first_engine_differences = {}
    for tick, (jvm, browser) in enumerate(zip(reference, actual, strict=True)):
        if jvm["random_draws"] != browser["random_draws"] and first_random_mismatch is None:
            first_random_mismatch = (tick, jvm["random_draws"], browser["random_draws"])
        for field, reference_value in jvm["engine_trace"].items():
            browser_value = browser["engine_trace"][field]
            if abs(reference_value - browser_value) > 1e-8:
                first_engine_differences.setdefault(field, (tick, browser_value - reference_value))
        for field in ("car", "gear", "init_seq", "shift_active", "fuel_cut"):
            if jvm[field] != browser[field] and first_failure is None:
                first_failure = (tick, field, jvm[field], browser[field])
        for field, tolerance in TOLERANCES.items():
            difference = abs(jvm[field] - browser[field])
            if difference > tolerance and first_failure is None:
                first_failure = (tick, field, jvm[field], browser[field])
            largest[field] = max(largest[field], difference)
    assert max(frame["speed_mps"] for frame in actual) > 1, car
    print(f"{car}: {len(actual)} ticks, max differences {largest}")
    if first_failure is not None:
        tick, field, jvm, browser = first_failure
        print(f"  First mismatch at tick {tick}: {field}, JVM {jvm}, browser {browser}")
    if first_random_mismatch is not None:
        tick, jvm, browser = first_random_mismatch
        print(f"  Random draw counts first differed at tick {tick}: JVM {jvm}, browser {browser}")
    if first_engine_differences:
        print(f"  First raw engine differences (tick, browser minus JVM): {first_engine_differences}")
    return first_failure is None and first_random_mismatch is None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-url", default="http://127.0.0.1:8177/")
    parser.add_argument("--channel", default="msedge")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="rockport-parity-") as build:
        subprocess.run(["javac", "-cp", str(ROOT / "target/classes"), "-d", build,
                        str(Path(__file__).with_name("SessionTrace.java"))], check=True)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(channel=args.channel)
            page = browser.new_page()
            page.goto(args.base_url.rstrip("/") + "/game/replays/")
            passed = []
            for car in ("Bugatti Chiron", "Toyota Corolla"):
                commands = list(commands_for(car))
                passed.append(compare(car, jvm_trace(build, commands), page.evaluate(BROWSER_TRACE, commands)))
            browser.close()
    return 0 if all(passed) else 1


if __name__ == "__main__":
    raise SystemExit(main())
