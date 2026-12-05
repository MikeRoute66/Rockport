# Rockport alpha

Rockport runs as a static site. The race UI uses a Web Worker that runs the migrated Java physics compiled to JavaScript.

## Try the alpha

On Windows, double-click `Launch Rockport.cmd` to open the built game. Keep its window open while playing.

From Rockport, run:

```sh
mvn clean package
python tools/build_site.py
python -m http.server 8000 --bind 127.0.0.1 --directory target/site
```

Open http://127.0.0.1:8000/ and select **Quick Race**, a car and track, then **Resume**. Use the Controls menu for driving inputs. Java 25, Maven, and Python are build tools. The built site only needs a static web host.

The alpha covers stock time trials, browser-local personal bests, and the track editor. Open **Replays** to inspect recorded personal-best telemetry, import Piston Trial JSONL files, or download a replay. Use **Car Sandbox** to build and save a car locally, preview its physics, race it, or download its model JSON. The builder runs the spec validation and derived vehicle calculations in the browser. New saves use a SHA-256 ID over Rockport?s normalized JSON. Existing local saves retain their IDs.

Quick Race uses lightweight graphics by default. Open `game/race/?lite=0` for the full telemetry HUD, minimap, and tire effects.

## Source layout

- `game/race/` contains the race UI, renderer, and browser-local API adapter. Lap clocks, finish results, and drag splits live in `timing/`. Stock and custom track catalogs and stock course markers live in `tracks/`. Custom checkpoints, boundaries, and masks live in `track_geometry/`. Stock car and component presets live in `cars/`.
- `game/car_builder/` contains the builder UI, styling, import guide, validation rules, and local API adapter. Saved-spec calculations are grouped by vehicle system in `model_spec/`.
- `game/storage/` contains the vehicle database shared by the builder, race, and worker, plus the track store shared by Quick Race and the track editor.
- `game/track_editor/` contains the standalone track editor.
- `game/replays/` contains replay recording, IndexedDB storage, JSONL, and the viewer.
- `game/assets/` contains images, local font subsets, and vendored browser assets. JSZip and font licenses sit beside their files.
- `game/physics/` contains the browser worker and the race client transport.
- `simulation/session/` contains the race session and Java-to-browser bridge, with input and power-unit state in their own subdirectories. JSON field readers live in `simulation/json/`.
- `simulation/vehicle_specs/` contains the Java preset mapping.
- `motors/`, `transmissions/`, `grip_models/`, and `vehicle_dynamics/` contain the physics models. Imported gearbox ratio normalization lives in `transmissions/ratios/`. Material blends live in `motors/materials/`, and tire presets live in `grip_models/tires/`.

## Physics comparison

With the alpha served locally and Playwright installed, run
`python tests/physics/compare_browser.py --base-url http://127.0.0.1:8000/`.
It feeds the same seeded inputs and fixed clock to the JVM and the compiled browser engine
and reports telemetry differences, random draw counts, and the first unrounded engine differences for both stock cars.

Run `python tests/physics/electric_telemetry.py --base-url http://127.0.0.1:8000/` for the single- and multi-motor EV acceleration and regenerative braking regression check.

## GitHub Pages

Use this directory as the root of the Rockport repository. With GitHub Actions selected as the Pages source, the included workflow builds and publishes only `target/site`. The site uses relative paths and works under a repository subpath. Fonts and ZIP support are included in the build.

After building, run `python tests/site/pages_smoke.py` with Playwright and Chromium installed. On Windows you can use `--channel msedge` for installed Edge. It serves the build under `/Rockport/` and blocks external requests while exercising the main entry points.
