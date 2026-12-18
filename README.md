<p align="center"><img src="docs/brand/rush-v32.svg" alt="Rabat Rush" width="360"></p>

# Rabat Rush · V3.2 preview

Drive the Corniche at sunset, link slides in Drift Park and switch to a fighter above Rabat with **Tab**. Rabat Rush is a free, offline Windows game by Ayman Belhaj.

[V3.2 source](https://github.com/ayman1902/DriftGameRabat/tree/feat/rabat-handling) · [Windows releases](https://github.com/ayman1902/DriftGameRabat/releases) · [Project website](https://ayman1902.github.io/DriftGameRabat/) · [Controls](#controls) · [Build from source](#build-from-source)

![V3.2 home screen with the Veloce GT and five game modes](docs/img/v3-title.png)

## Play on Windows

Launch **Rabat Rush V3.2** from the desktop shortcut or open **Rabat-Rush-V3.2.exe** in the build folder. The game uses Windows 10 or 11 x64 and [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/). It runs without an account or an internet connection. The releases page lists published builds. To try the 3.2 preview, [build the preview branch](#build-from-source).

Press **Enter** for Free Roam, **Esc** to pause and **F11** to switch between fullscreen and windowed play. The V3 desktop profile lives under `%LOCALAPPDATA%\DriftRabatV3`. V2 preferences stay separate.

| Drift Park | Free flight |
| --- | --- |
| ![A drift leaving two black tyre tracks](docs/img/v3-drift.png) | ![Banking above the coast](docs/img/v3-acro.png) |
| **Midnight** | **Instant replay** |
| ![Night driving on the Corniche](docs/img/v3-night.png) | ![Roadside replay camera](docs/img/v3-replay.png) |

## New in 3.2

- **Street driving** has less grip assistance at speed. On Realistic, holding the handbrake or staying hard on the throttle while steering into a slide can spin the car. Countersteer or lift early. Choose Easy under Gameplay for more help.
- **Expert flight** puts pitch, roll and rudder on separate inputs. The F-22 and Su-35 have a manual high-angle override. Over-wing mist builds under load, with stronger wind and engine sound as speed and power rise.
- **Flight instruments** show speed and altitude in one corner and warn about stalls, terrain or high G. Hold **H** to see the full panel. Settings → Interface lets you keep it visible.
- **Fullscreen settings** show your current key layout, a sample flight readout and separate controls for wing mist and mouse flight.

## Start a run

- **Free Roam** lets you change district, weather and time of day. Open the map with **M** for directions and fast travel.
- **Drift Park** starts you in a prepared car. Build speed, turn and tap **Space**. Feed in throttle and countersteer to control the angle. Link the next slide within 1.7 seconds. On drift builds, try lifting and reapplying power mid-turn. Hold throttle and brake together at a stop for a burnout.
- **Midnight** gives you 60 seconds in Drift Park. Press **4** to retry against your best local ghost. Changing vehicles ends the attempt.
- **Free Flight** keeps the sky peaceful. Press **5** to start a one-on-one dogfight or leave combat. Choose Rookie, Pilot or Ace under Settings → Gameplay.
- **Manual high-angle flight** works in the F-22 and Su-35. Start with altitude to spare, gear up and moderate speed. Hold **Ctrl**, pull with **↓** on the default layout and manage throttle to control the nose. Release the override and ease forward to regain airflow. Too much angle can stall the aircraft. **X** commands level flight.
- **Quick Switch** uses the selected car and aircraft. Tap **Tab** to take off above the road or return to a nearby street. Hold **Tab**, choose with the arrows or pointer, and release.
- **Replay** keeps up to 20 seconds of player motion in memory. Press **U**, then **C** for the next camera, **Space** to pause, **← →** to seek, **S** for slow motion and **H** to hide the overlay. Press **U** to resume. The recording tracks the player vehicle. Traffic, opponents, particles and sound are outside the recording. There is no video export.

## Controls

AZERTY is the default. Under **Settings → Controls**, select QWERTY, swap letter bindings, adjust pitch direction or enable mouse flight. For mouse flight, hold the left button and move away from screen center.

| Action | AZERTY | QWERTY |
| --- | --- | --- |
| Accelerate and brake or adjust throttle | Z / S | W / S |
| Steer or roll | Q / D | A / D |
| Handbrake or cannon | Space | Space |
| Nitro or fighter afterburner | Shift | Shift |
| Rudder / pitch | ← → / ↑ ↓ | ← → / ↑ ↓ |
| Airbrake | W | Z |
| Hold limiter override / full instruments | Ctrl / H | Ctrl / H |
| Level wings / landing gear | X / V | X / V |
| Toggle target / launch missile / flares | A / E / F | Q / E / F |
| Reset or rematch | R | R |
| Switch / replay / camera | Tab / U / C | Tab / U / C |
| Garage / map / photo mode | G / M / O | G / M / O |
| Midnight / combat / music menu | 4 / 5 / 6 | 4 / 5 / 6 |
| External player on Windows — previous / play or pause / next | 7 / 8 / 9 | 7 / 8 / 9 |
| Weather / time / mute | K / Y / N | K / Y / N |

## Garage and hangar

The ten cars have original names and bodywork. The street lineup includes the Veloce GT, Kasbah M3, Agdal RS, Atlas V8, Dune 440, Sahara Hyper and Souss Baja pickup. The Azur RS, Chergui D1 and Rif 36 start with drift setups.

Choose paint, finish, rim colour, spokes, window tint, ride height and aero parts. Engine stages, steering lock, differential settings and the Grip, Balanced and Drift setups change handling. The game saves each build locally. Ride height is visual. All cars use a simplified rear-drive simulation.

The eight aircraft are the F-22 Raptor, Su-35 Flanker, F-35 Lightning, F-16 Falcon, A-10 Warthog, B-2 Spirit, B-1 Lancer and Atlas UCAV. Their shapes and flight characteristics are stylized for play.

## Music

Press **6** or select **Music** from the main or pause menu. Choose Atlas Rock, Black Medina, Redline FM, Midnight 212 or Morocco Underground for original instrumental loops synthesized offline.

To use your own music on Windows, select **Open Spotify**, sign in and start playback in Spotify, then use **Alt + Tab** to return. You can also select **External player** for another music app. Both options mute the game radio and keep the engine and city sounds on.

Previous, play/pause and next send Windows media keys to the active player. Another app can receive them if it has the active session. Playback, account details and playlists stay in the external app. Pick any built-in station to bring the radio back.

## Performance

Start with **Balanced** for adaptive resolution. Choose **Performance** to reduce draw distance, shadows and resolution, **Quality** for full render scale or **Custom** to specify a scale. The Graphics and Gameplay settings offer separate switches for shadows, live paint reflections and traffic density. Enable the FPS counter under Interface. The displayed resolution is the internal render size. Performance varies with the scene and hardware.

## Build from source

Install Node.js and npm. On Windows the desktop build also needs PowerShell and the .NET Framework compiler. The first build downloads the pinned WebView2 SDK and checks its checksum.

```powershell
git clone --branch feat/rabat-handling https://github.com/ayman1902/DriftGameRabat.git
cd DriftGameRabat
npm ci
npm run verify
npm run build:v3
.\Rabat-Rush-V3.2.exe
```

- `npm run build:v3` writes the portable desktop game to the repository root and creates a Windows desktop shortcut. Earlier versioned builds stay in place.
- `npm run build:site` bundles the 3D website from `project/site.js` into `docs/coast.js`.
- `npm run build` writes the standalone WebGL 2 version to `project/Rabat Rush.html`.
- `npm run verify` runs the simulation tests and checks the offline bundle and map. Legacy boat and carrier tests continue to cover archived source.
- `.\Rabat-Rush-V3.2.exe --smoke-test` runs the desktop checks offscreen. Inspect `output/v32-test/test.txt`, screenshots, and any `failure.txt`. The smoke test uses a separate test profile and simulates media commands so it leaves real playback alone.
- `npm run build:laptop` is the release pipeline build. It writes `Rabat Rush.exe` and can replace a V2 executable in the same directory.

## Map and credits

The game uses real road alignments and building footprints across Rabat. The street map, coastline and parks come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik’s Morocco extract](https://download.geofabrik.de/africa/morocco.html). The December 12, 2026 extract was simplified and projected into local metres. The modified map database in [src/rabat.json](project/src/rabat.json) is provided under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).

Buildings, terrain, signage and landmarks include artistic approximations. This map is for play only.

For a map rebuild only, install Python packages osmium, shapely and networkx, save a Geofabrik Morocco PBF as `output/morocco.osm.pbf`, then run `python project/tools/extract.py rabat_all` and `python project/tools/rabat.py` before rebuilding. No map download is needed for ordinary builds.

Three.js is distributed under the MIT license embedded in the HTML. The [WebView2 SDK license](project/desktop/WebView2-LICENSE.txt) and [notices](project/desktop/WebView2-NOTICE.txt) are included in the project and executable.
