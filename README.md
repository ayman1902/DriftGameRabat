[![Rabat Rush — a sunset drive along the coast with an F-22 overhead](docs/img/rabat-rush.png)](https://ayman1902.github.io/DriftGameRabat/)

# Rabat Rush

**A free driving and flight game set in Rabat, Morocco.** Take the Corniche at sunset, leave a pair of tyre marks in Drift Park, then tap **Tab** to see the same streets from an F-22. Built by Ayman Belhaj for Windows.

[![Windows build](https://github.com/ayman1902/DriftGameRabat/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/ayman1902/DriftGameRabat/actions/workflows/verify.yml)
[![GitHub release](https://img.shields.io/github/v/release/ayman1902/DriftGameRabat?label=Windows&color=dd4935)](https://github.com/ayman1902/DriftGameRabat/releases/latest)

[**Watch gameplay**](https://ayman1902.github.io/DriftGameRabat/#gameplay)　·　[**Explore the 3D garage**](https://ayman1902.github.io/DriftGameRabat/#garage)　·　[Player guide](PLAYER_GUIDE.md)　·　[Report a bug](https://github.com/ayman1902/DriftGameRabat/issues/new?template=bug.yml)

## iPhone preview

The [native iOS project](ios/README.md) uses Swift, UIKit and SceneKit. Explore Rabat in landscape with touch steering, drift scoring and free flight. It shares Windows models and map data, with a separate physics engine for touch. The iPhone preview requires Xcode and signing for a physical device.

## Play on Windows

| Edition | Get the game | What you need |
| --- | --- | --- |
| **V2.0** · Public release | [Windows installer](https://github.com/ayman1902/DriftGameRabat/releases/download/v2.0.0/Rabat-Rush-v2.0.0-Setup.exe) or [portable ZIP](https://github.com/ayman1902/DriftGameRabat/releases/download/v2.0.0/Rabat-Rush-v2.0.0-Windows-x64.zip) | Windows 10 or 11 x64 and [WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) |
| **V3.3** · Development preview | [Build from source](#build-from-source) · [See the changes](https://github.com/ayman1902/DriftGameRabat/pull/1) | The same Windows setup, Node.js and the build tools below |

For the portable release, extract the ZIP and open **Rabat Rush.exe**. The game runs offline. The gameplay reel and website Garage show V3.2. The source preview includes the V3.3 changes below.

### V3.3 · Air Superiority

Press **2** to fly a ten-gate training course, race the Atlantic Sprint or land at Rabat–Salé with reduced thrust. The F-22 and Su-35 have moving control surfaces and a cockpit display. Earn wingtip colours with each completed mission. On the road, press **0** to try manual shifting. [Read the pilot guide](PLAYER_GUIDE.md#pilot-career).

## From street to sky

| Drift Park | Free flight |
| --- | --- |
| ![Tyre marks at Drift Park](docs/img/v3-drift.png) | ![Fighter banking above the Atlantic](docs/img/v3-acro.png) |
| Tap **Space** to initiate a slide. Ease off or countersteer to catch it. Staying on full power can spin the car. | Roll above the coast, hold **H** for instruments, or press **5** to challenge an AI pilot. |
| **Midnight** | **Instant replay** |
| ![Rabat at night](docs/img/v3-night.png) | ![Roadside replay camera](docs/img/v3-replay.png) |
| Press **4** for a one-minute drift run. Your best local run returns as a ghost. | Press **U** to revisit the last 20 seconds. Change cameras with **C** and slow the action with **S**. |

### Your first run

1. Press **Enter** for Free Roam. Drive with **ZQSD** on AZERTY, or select QWERTY under **Settings → Controls**.
2. Open **G** to choose from ten cars and eight aircraft. Tap **Tab** to switch, or hold it for the vehicle wheel.
3. Fly with **Z/S** for throttle, **Q/D** for roll and the arrows for pitch and rudder. In the F-22 or Su-35, hold **Ctrl** with gear up for manual high-angle control.
4. Press **6** for five original stations or an external player. Spotify opens separately and handles sign-in and playback.

[Full controls and setup](PLAYER_GUIDE.md#controls) · [Driving and flight tips](PLAYER_GUIDE.md#start-a-run) · [Audio](PLAYER_GUIDE.md#music) · [Performance](PLAYER_GUIDE.md#performance)

## Build from source

The preview lives on [`feat/rabat-handling`](https://github.com/ayman1902/DriftGameRabat/tree/feat/rabat-handling). Use Node.js 24 and npm, matching the Windows CI setup. The desktop build uses Windows PowerShell and the .NET Framework compiler. The first build downloads and verifies the pinned WebView2 SDK.

```powershell
git clone --branch feat/rabat-handling https://github.com/ayman1902/DriftGameRabat.git
cd DriftGameRabat
npm ci
npm run verify
npm run build:v3
.\Rabat-Rush-V3.3.exe
```

The build creates **Rabat-Rush-V3.3.exe** and a desktop shortcut. Local preferences stay in `%LOCALAPPDATA%\DriftRabatV3`.

| Command | Purpose |
| --- | --- |
| `npm run build` | Bundle the offline WebGL game as `project/Rabat Rush.html`. |
| `npm run verify` | Run the simulation tests, compile the bundle and verify the embedded map. |
| `.\Rabat-Rush-V3.3.exe --smoke-test` | Exercise the Windows build in a separate profile. Inspect `output/v33-test/` for screenshots and results. |
| `npm run build:site` | Rebuild the 3D website bundle from `project/site.js`. |

## Inside the game

The simulation runs at **120 Hz**. Three.js renders interpolated frames, and the Windows launcher embeds the game in WebView2. The 3D website uses the same vehicle models as the garage.

- [Game loop](https://github.com/ayman1902/DriftGameRabat/blob/feat/rabat-handling/project/game.js) · [Road physics](https://github.com/ayman1902/DriftGameRabat/blob/feat/rabat-handling/project/src/roadPhysics.js) · [Flight dynamics](https://github.com/ayman1902/DriftGameRabat/blob/feat/rabat-handling/project/src/aerobatics.js)
- [Windows launcher](https://github.com/ayman1902/DriftGameRabat/tree/feat/rabat-handling/project/desktop) · [Simulation tests](https://github.com/ayman1902/DriftGameRabat/tree/feat/rabat-handling/project/tests) · [Website source](https://github.com/ayman1902/DriftGameRabat/blob/feat/rabat-handling/project/site.js)

See [Contributing](CONTRIBUTING.md) for the development workflow, test cases and map rebuild instructions.

## Credits

Rabat Rush was created by **Ayman Belhaj**. The map uses roads, building footprints, parks and coastline from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik](https://download.geofabrik.de/africa/morocco.html). The [modified map database](project/src/rabat.json) is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Landmarks, vehicles and handling are artistic approximations for play.

[Three.js license](docs/three-LICENSE.txt) · [WebView2 license](project/desktop/WebView2-LICENSE.txt) · [WebView2 notices](project/desktop/WebView2-NOTICE.txt) · [Barlow font license](docs/fonts/OFL.txt)
