# Contributing to Rabat Rush

## Report a gameplay issue

Use the [bug report form](https://github.com/ayman1902/DriftGameRabat/issues/new?template=bug.yml). Include the exact build, vehicle, starting location, control layout and the shortest input sequence that reproduces the issue. For a handling issue, a useful example is “Veloce GT, Drift Park, Realistic, 70 km/h, tap Space while turning left, then release the throttle.”

For performance problems, include the displayed render resolution, graphics preset, weather, traffic level and FPS. A short recording helps if the issue is intermittent. Remove personal information from screenshots and logs.

## Work on the preview

Follow the [build instructions](README.md#build-from-source) and branch from `feat/rabat-handling` for V3.2 work. The public Windows release is V2.0. The default branch also hosts the website under `docs/`.

| Area | Where to start in the preview |
| --- | --- |
| Simulation and inputs | `project/src/sim.js`, `input.js`, `roadPhysics.js`, `aerobatics.js` |
| Vehicles and artwork | `project/src/vehicles.js`, `rides.js`, `coachwork.js`, `fleet.js` |
| Menus and accessibility | `project/shell.html`, `project/src/menus.js`, `settings.js`, `hud.js` |
| Windows build | `project/desktop/Drift.cs`, `build.ps1`, `package.ps1` |
| Website | `docs/index.html`, `docs/rush.css`, `docs/ui.js`, `project/site.js` |

## Test a change

- **Simulation** — Run `npm run verify`. For a physics change, add a repeatable test in `project/tests/` covering a normal case and a boundary case. Legacy vehicle tests still run against archived simulation code.
- **Windows** — Run `npm run build:v3` and `.\Rabat-Rush-V3.2.exe --smoke-test`. Review the timestamp on `output/v32-test/test.txt`, any `failure.txt` and the affected screenshots. The test uses a separate browser profile and simulates external playback commands.
- **Website** — Run `npm run build:site` after changing the Three.js scene or its dependencies. Commit the generated `docs/coast.js` with its source. Serve the site locally with `python -m http.server 8842 --bind 127.0.0.1 --directory docs`. Check both viewport sizes, the vehicle selector, video playback and reduced-motion fallback.

Keep a pull request focused on one player-visible change. Include a clip or screenshot for visual changes and describe the inputs used to test it. The main branch runs Windows packaging and automated release checks. `npm run build:laptop` can replace a local `Rabat Rush.exe`.

## Map and credits

The game uses real road alignments and building footprints across Rabat. The street map, coastline and parks come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik’s Morocco extract](https://download.geofabrik.de/africa/morocco.html). The December 12, 2026 extract was simplified and projected into local metres. The modified map database in [src/rabat.json](project/src/rabat.json) is provided under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Buildings, terrain, signage and landmarks include artistic approximations. This map is for play only.

For a map rebuild only, install Python packages osmium, shapely and networkx, save a Geofabrik Morocco PBF as `output/morocco.osm.pbf`, then run `python project/tools/extract.py rabat_all` and `python project/tools/rabat.py` before rebuilding. No map download is needed for ordinary builds.
