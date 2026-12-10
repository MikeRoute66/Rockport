import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
PREFIX = "/Rockport/"


class ProjectSiteHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if not path.startswith(PREFIX):
            return str(ROOT / "target/site/missing")
        return super().translate_path(path[len(PREFIX) - 1:])

    def log_message(self, *_):
        pass


def check_site(url, channel):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel=channel)
        context = browser.new_context()
        external_requests = []
        failed_responses = []
        page_errors = []

        def local_only(route):
            if route.request.url.startswith(url):
                route.continue_()
            else:
                external_requests.append(route.request.url)
                route.abort()

        context.route("**/*", local_only)
        page = context.new_page()
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("response", lambda response: failed_responses.append(response.url) if response.status >= 400 else None)
        page.add_init_script("""window.lastRaceState = null;
          window.raceInitializations = 0;
          window.Worker = class extends Worker {
            constructor(...args) {
              super(...args);
              this.addEventListener("message", ({data}) => {
                if (data.type === "state") window.lastRaceState = JSON.parse(data.json);
              });
            }
            postMessage(message, ...options) {
              if (message.type === "input" && JSON.parse(message.json).type === "init") {
                window.raceInitializations++;
              }
              super.postMessage(message, ...options);
            }
          };""")
        page.goto(url)
        assert page.evaluate("""async base => {
          const {careerEvents, eventUnlocked, loadCareer, recordDragResult} =
            await import(new URL('game/race/career/campaign.js', base));
          const {applyRaceDamage, buildForRace, garageAction, installedPart} =
            await import(new URL('game/car_builder/career/parts.js', base));
          const {careerStage, updateCareerDrag} = await import(new URL('game/race/career/drag.js', base));
          const [first, second] = careerEvents;
          let progress = loadCareer(null);
          if (eventUnlocked(progress, second) || garageAction(progress, 'buy', 'sport-engine')) return false;
          if (recordDragResult(progress, first, first.targetMs) || eventUnlocked(progress, second)) return false;
          if (recordDragResult(progress, first, first.targetMs - 1) !== first.purse || !eventUnlocked(progress, second)) return false;
          if (recordDragResult(progress, first, first.targetMs - 2) !== first.repeatPurse) return false;
          if (recordDragResult(progress, second, second.targetMs - 1) !== second.purse) return false;
          if (recordDragResult(progress, second, second.targetMs - 2)) return false;
          if (!garageAction(progress, 'buy', 'sport-engine')) return false;
          const original = installedPart(progress, 'engine');
          const sport = progress.inventory.find(item => item.part === 'sport-engine');
          garageAction(progress, 'fit', sport.id);
          if (buildForRace(progress).setup[1] <= 1) return false;
          if (!applyRaceDamage(progress, buildForRace(progress), 2 | 1024)) return false;
          progress = loadCareer(JSON.stringify(progress));
          if (buildForRace(progress).damage !== (2 | 1024)) return false;
          garageAction(progress, 'fit', original.id);
          if (buildForRace(progress).damage !== 1024) return false;
          const balance = progress.credits;
          garageAction(progress, 'sell', sport.id);
          if (progress.credits !== balance) return false;
          if (!garageAction(progress, 'reclaim', 'road-tires')) return false;
          garageAction(progress, 'fit', progress.inventory.at(-1).id);
          if (buildForRace(progress).damage) return false;

          const run = {event: first, timing: {}};
          const sample = (t, distance, y = careerStage.y) => ({t, x: careerStage.x + distance * 9, y});
          updateCareerDrag(run, sample(.1, 0));
          updateCareerDrag(run, sample(.2, .05));
          const result = updateCareerDrag(run, sample(10.2, first.meters + .05));
          return result?.timeMs === 10000 && !updateCareerDrag(run, sample(12, 300))
            && updateCareerDrag({event: first, timing: {}}, sample(1, 3, careerStage.y + 100))?.invalid;
        }""", url)
        page.locator("#main-career").click()
        assert page.locator("#career-balance").inner_text() == "150 cr"
        assert page.locator("#career-events").get_by_role("button", name="Race", exact=True).count() == 1
        page.get_by_role("link", name="Open Car Builder").click()
        page.get_by_role("heading", name="Career Car Builder").wait_for()
        page.get_by_role("button", name="Tires", exact=True).click()
        page.get_by_role("button", name="Buy for 85 cr").click()
        page.get_by_role("button", name="Fit Road tire set").click()
        page.get_by_role("link", name="Back to Career").click()
        page.locator("#career-page").wait_for()
        assert page.locator("#career-balance").inner_text() == "65 cr"
        page.locator("#career-back").click()
        assert page.evaluate("""async base => {
          const {FixedStepClock} = await import(new URL('game/physics/fixed-step-clock.js', base));
          const clock = new FixedStepClock(60);
          clock.reset(0);
          const normal = clock.take(1000, 100);
          const limited = clock.take(1200, 6);
          const remaining = clock.take(1200, 6);
          clock.reset(3000);
          return normal === 60 && limited === 6 && remaining === 6
            && clock.take(3000, 6) === 0 && clock.take(3100, 6) === 6;
        }""", url)
        assert page.evaluate("""async base => {
          const engine = await import(new URL('game/physics/engine.js', base));
          const presets = await fetch(new URL('game/data/car_presets.json', base));
          engine.addCarData('car_presets.json', await presets.text());
          engine.startSeeded(73);
          const send = command => engine.send(JSON.stringify(command));
          function test(starter) {
            send({type: 'init', car: 'Toyota Corolla', track_id: 5, ...starter});
            let state;
            for (let tick = 0; tick < 120; tick++) {
              send({type: 'input', throttle: 1, forward_cmd: true, race_active: true, autoshift: true});
              state = JSON.parse(engine.tick());
            }
            return state;
          }
          const setup = [100,100,100,100,100,100];
          const failed = test({career_setup: setup, career_damage: 2 | 1024 | 65536});
          const replaced = test({career_setup: setup, career_damage: 0});
          const quickRace = test({});
          return failed.career_damage === (2 | 1024 | 65536) && failed.speed_mps < 1 && failed.torque_nm === 0
            && failed.dur_tire_fl_broken && failed.dur_brake_front_broken
            && replaced.career_damage === 0 && replaced.speed_mps > 1
            && !('career_damage' in quickRace) && quickRace.speed_mps > 1;
        }""", url)
        page.locator("#main-quick-race").click()
        page.locator("#resume-button").click()
        page.keyboard.down("ArrowUp")
        try:
            page.wait_for_function("lastRaceState?.speed_mps > 0.5", timeout=20000)
            page.locator(".stock-track-layer canvas").first.wait_for(state="visible")
            # Check the angle used by the driving canvas as well as the worker telemetry.
            page.evaluate("""() => {
              const ctx = document.querySelector('#ctx').getContext('2d');
              const rotate = ctx.rotate.bind(ctx);
              window.drawnSteering = new Set();
              ctx.rotate = angle => {
                const state = window.lastRaceState;
                if (state && Math.abs(state.steer_wheel_rad) > 0.02
                    && Math.abs(angle - (state.heading + state.steer_wheel_rad)) < 1e-8) {
                  window.drawnSteering.add(Math.sign(state.steer_wheel_rad));
                }
                rotate(angle);
              };
            }""")
            for key, sign in (("ArrowRight", 1), ("ArrowLeft", -1)):
                page.keyboard.down(key)
                try:
                    page.wait_for_function("sign => drawnSteering.has(sign)", arg=sign)
                finally:
                    page.keyboard.up(key)
        finally:
            page.keyboard.up("ArrowUp")
        assert page.evaluate("raceInitializations") == 1
        page.locator("#pause-button").click()
        page.locator("#resume-button").click()
        page.keyboard.down("ArrowUp")
        try:
            page.wait_for_function("lastRaceState?.init_seq === 2 && lastRaceState.throttle_in > 0")
            assert page.evaluate("raceInitializations") == 2
        finally:
            page.keyboard.up("ArrowUp")
        page.evaluate('document.fonts.load(\'16px "Press Start 2P"\')')
        assert page.evaluate('document.fonts.check(\'16px "Press Start 2P"\')')

        page.goto(url + "game/car_builder/")
        page.locator('[data-mode-choice="simple"]').click()
        page.locator("#modelName").fill("Pages Smoke Test")
        page.locator("#btnBuildModel").click()
        page.wait_for_function("document.querySelector('#status').textContent.includes('Built and saved model')")
        assert page.evaluate("""async () => {
          const source = new JSZip();
          source.file("vehicle.json", '{"model_name":"Pages Smoke Test"}');
          const copy = await JSZip.loadAsync(await source.generateAsync({type:"uint8array"}));
          return JSON.parse(await copy.file("vehicle.json").async("string")).model_name === "Pages Smoke Test";
        }""")
        page.goto(url + "game/track_editor/")
        assert page.locator("#editorCanvas").is_visible()
        page.goto(url + "game/replays/")
        assert page.locator("#saved").is_visible()
        # Model a browser that delays worker timers. Input must still drive the fixed steps.
        context.route(url + "game/physics/worker.js?slow-timer-test", lambda route: route.fulfill(
            content_type="text/javascript",
            body="""const schedule = globalThis.setTimeout.bind(globalThis);
            globalThis.setTimeout = (callback, delay) => schedule(callback, Math.max(500, delay));
            await import('./worker.js');""",
        ))
        elapsed = page.evaluate("""async base => {
          const worker = new Worker(new URL('game/physics/worker.js?slow-timer-test', base), {type: 'module'});
          const send = (command) => worker.postMessage({type: 'input', json: JSON.stringify(command)});
          let input;
          let simTime = 0;
          try {
            await new Promise((resolve, reject) => {
              worker.onerror = reject;
              worker.onmessage = ({data}) => {
                if (data.type === 'ready') resolve();
                if (data.type === 'error') reject(Error(data.message));
              };
            });
            worker.onmessage = ({data}) => {
              if (data.type === 'state') simTime = JSON.parse(data.json).t;
            };
            send({type: 'init', car: 'Bugatti Chiron'});
            input = setInterval(() => send({type: 'input', throttle: 1, race_active: true}), 16);
            await new Promise(resolve => setTimeout(resolve, 1600));
            return simTime;
          } finally {
            clearInterval(input);
            worker.terminate();
          }
        }""", url)
        assert elapsed >= 0.9, f"Physics only advanced {elapsed:.3f} s with delayed worker timers"
        assert page.evaluate("""async base => {
          const {PhysicsConnection} = await import(new URL('game/physics/connection.js', base));
          const realWorker = window.Worker;
          const sent = [];
          let worker;
          window.Worker = class {
            constructor() { worker = this; }
            postMessage(data) { sent.push(data); }
            terminate() {}
          };
          const connection = new PhysicsConnection();
          try {
            const receive = (type, extra) => worker.onmessage({data: {type, ...extra}});
            const outstanding = () => sent.filter(message => message.type === 'race-controls');
            receive('ready', {raceControls: true});
            connection.sendRaceControls({type: 'input', steer: 1});
            connection.sendRaceControls({type: 'input', steer: -1});
            connection.sendRaceControls({type: 'input', steer: 0});
            if (outstanding().length !== 1) return false;
            receive('controls-applied');
            if (outstanding().length !== 2 || JSON.parse(outstanding()[1].json).steer !== 0) return false;
            connection.sendRaceControls({type: 'input', steer: 1});
            connection.send(JSON.stringify({type: 'reset'}));
            receive('controls-applied');
            if (outstanding().length !== 2 || JSON.parse(sent.at(-1).json).type !== 'reset') return false;

            const cachedWorkerConnection = new PhysicsConnection();
            try {
              receive('ready');
              cachedWorkerConnection.sendRaceControls({type: 'input', throttle: 1});
              const last = sent.at(-1);
              return last.type === 'input' && JSON.parse(last.json).throttle === 1;
            } finally {
              cachedWorkerConnection.close();
            }
          } finally {
            connection.close();
            window.Worker = realWorker;
          }
        }""", url)
        browser.close()
    assert not external_requests, external_requests
    assert not failed_responses, failed_responses
    assert not page_errors, page_errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--channel", help="Installed Chromium channel, such as msedge")
    args = parser.parse_args()
    site = ROOT / "target/site"
    if not (site / "game/physics/engine.js").is_file():
        raise SystemExit("Build the Rockport site first.")
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(ProjectSiteHandler, directory=site)) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            check_site(f"http://127.0.0.1:{server.server_port}{PREFIX}", args.channel)
        finally:
            server.shutdown()
            thread.join()
    print("Quick Race, Car Sandbox, Track Editor and Replays load under /Rockport/ without external requests.")


if __name__ == "__main__":
    main()

