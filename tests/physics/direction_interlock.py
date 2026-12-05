from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class SiteHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


site = Path(__file__).resolve().parents[2] / "target/site"
with ThreadingHTTPServer(("127.0.0.1", 0), partial(SiteHandler, directory=site)) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge")
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        result = page.evaluate("""async () => {
          const root = location.origin;
          const engine = await import(root + '/game/physics/engine.js');
          const {KeyboardControls} = await import(root + '/game/race/controls/keyboard.js');
          engine.addCarData('car_presets.json', await (await fetch(root + '/game/data/car_presets.json')).text());
          engine.startSeeded(73);
          const send = input => engine.send(JSON.stringify(input));
          send({type: 'init', car: 'Bugatti Chiron'});
          let frame;
          const tick = input => {
            send({type: 'input', race_active: true, throttle: 0, brake: 0, clutch: 1,
                  forward_cmd: false, reverse_cmd: false, autoshift: false, ...input});
            frame = JSON.parse(engine.tick());
            if (frame.fallback_active) throw Error(frame.fallback_reason);
            return frame;
          };
          const require = (condition, message) => {
            if (!condition) throw Error(message + ': ' + JSON.stringify({
              gear: frame.gear, speed: frame.longitudinal_speed_mps,
              throttle: frame.throttle_in, brake: frame.brake
            }));
          };
          for (let i = 0; i < 600 && (frame?.longitudinal_speed_mps ?? 0) < 17.8816; i++) {
            tick({throttle: 1, forward_cmd: true, gear: 1});
          }
          require(frame.longitudinal_speed_mps >= 17.8816, 'Reach 40 mph');
          tick({gear: -1, throttle: 0.28, brake: 0.3, reverse_cmd: true});
          require(frame.gear === 1 && frame.brake > 0.25, 'Reject explicit reverse and retain brake');
          send({type: 'shift', dir: -1});
          for (let i = 0; i < 60; i++) tick({});
          require(frame.gear === 0, 'Shift from first to neutral');
          send({type: 'shift', dir: -1});
          for (let i = 0; i < 60; i++) tick({});
          require(frame.gear === 0 && frame.longitudinal_speed_mps > 0.35,
                  'Reject queued reverse at speed');
          tick({gear: 1, throttle: 1, forward_cmd: true});
          for (let i = 0; i < 600 && frame.longitudinal_speed_mps < 17.8816; i++) {
            tick({throttle: 1, forward_cmd: true});
          }
          require(frame.longitudinal_speed_mps >= 17.8816, 'Return to 40 mph');

          const keyboard = new KeyboardControls();
          const state = {autoshift: true};
          let timeMs = 0;
          const keyTick = () => tick(keyboard.inputPayload(state, frame, null, timeMs += 1000 / 60));
          const transition = (key, target, source) => {
            keyboard.setKey(key, true);
            for (let i = 0; i < 600; i++) {
              const priorSpeed = frame.longitudinal_speed_mps;
              keyTick();
              if (frame.gear === target) {
                require(Math.abs(priorSpeed) <= 0.35, 'Engage only near the stop');
                return priorSpeed;
              }
              require(frame.gear === source && frame.brake > 0.95 && frame.throttle_in < 0.01,
                      'Brake in current gear');
            }
            throw Error('Direction change timed out');
          };
          const forwardToReverse = transition('ArrowDown', -1, 1);
          for (let i = 0; i < 180 && frame.longitudinal_speed_mps > -3; i++) keyTick();
          require(frame.longitudinal_speed_mps <= -3, 'Accelerate in reverse');
          keyboard.setKey('ArrowDown', false);
          tick({gear: 1, throttle: 0.25, brake: 0.4, forward_cmd: true});
          require(frame.gear === -1 && frame.brake > 0.35, 'Reject explicit forward while reversing');
          const reverseToForward = transition('ArrowUp', 1, -1);
          keyboard.setKey('ArrowUp', false);
          for (let i = 0; i < 180 && Math.abs(frame.longitudinal_speed_mps) > 0.35; i++) tick({brake: 1});
          tick({gear: 0, brake: 1});
          send({type: 'shift', dir: -1});
          for (let i = 0; i < 60; i++) tick({brake: 1});
          require(frame.gear === -1, 'Queued reverse engages at a stop');
          for (let i = 0; i < 30; i++) tick({throttle: 0.28, reverse_cmd: true});
          require(frame.throttle_in > 0.27 && frame.throttle_in < 0.29, 'Preserve partial reverse throttle');
          engine.startSeeded(73);
          send({type: 'init', car: 'Bugatti Chiron'});
          for (let i = 0; i < 60; i++) tick({});
          for (let i = 0; i < 60; i++) {
            tick({...(i === 0 ? {gear: -1} : {}), throttle: 1, steer: i === 55 ? 0.01 : 0});
          }
          for (let i = 0; i < 120; i++) {
            const previous = frame;
            tick({throttle: 1, steer: 0});
            if (i >= 30) {
              const midHeading = previous.heading + frame.yaw_rate / 120;
              const lateralSpeed = ((frame.y - previous.y) * Math.cos(midHeading)
                - (frame.x - previous.x) * Math.sin(midHeading)) * 60 / 9;
              require(Math.abs(lateralSpeed) < 0.1 && Math.abs(frame.yaw_rate) < 0.02,
                      'Reverse must damp a steering disturbance');
            }
          }

          engine.startSeeded(73);
          send({type: 'init', car: 'Bugatti Chiron'});
          for (let i = 0; i < 60; i++) tick({});
          const launchStart = frame.t;
          for (let i = 0; i < 240 && frame.longitudinal_speed_mps < 26.8224; i++) {
            tick({autoshift: true, throttle: 1, forward_cmd: true});
          }
          require(frame.longitudinal_speed_mps >= 26.8224, 'Reach 60 mph within 4 seconds');
          const brakeStart = frame;
          let absActive = false;
          for (let i = 0; i < 240 && frame.longitudinal_speed_mps > 0.05; i++) {
            tick({autoshift: true, brake: 1});
            absActive ||= frame.abs_active;
            require(frame.abs_reduction < 0.7, 'ABS must recover from wheel slip');
          }
          require(absActive && frame.longitudinal_speed_mps <= 0.05, 'Stop within 4 seconds with ABS');
          const stopDistance = Math.hypot(frame.x - brakeStart.x, frame.y - brakeStart.y) / 9;
          require(stopDistance < 55, 'Stop within 55 meters with ABS');
          return {forwardToReverse, reverseToForward, stopDistance, stopTime: frame.t - brakeStart.t,
                  launchTime: brakeStart.t - launchStart};
        }""")
    server.shutdown()

print(f"Chiron direction changes passed at {result['forwardToReverse']:.3f} m/s forward "
      f"and {abs(result['reverseToForward']):.3f} m/s backward.")

print(f"Chiron 60-0 mph with ABS: {result['stopTime']:.2f} s, {result['stopDistance']:.1f} m.")
print(f"Chiron 0-60 mph: {result['launchTime']:.2f} s.")
