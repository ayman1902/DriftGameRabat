# Rabat Rush | V3.3 player guide

[Back to the README](README.md) · [Explore the 3D garage](https://ayman1902.github.io/DriftGameRabat/#garage) · [Report a problem](https://github.com/ayman1902/DriftGameRabat/issues/new?template=bug.yml)

This guide covers the source preview. The [V2.0 release](https://github.com/ayman1902/DriftGameRabat/releases/tag/v2.0.0) has a different garage and control layout.

Press **Enter** for Free Roam, **Esc** to pause and **F11** to switch between fullscreen and windowed play. The V3 desktop profile lives under `%LOCALAPPDATA%\DriftRabatV3`. V2 preferences stay separate.

## Start a run

- **Free Roam** lets you change district, weather and time of day. Open the map with **M** for directions and fast travel.
- **Drift Park** starts you in a prepared car. Build speed, turn and tap **Space**. Feed in throttle and countersteer to control the angle. Link the next slide within 1.7 seconds. On drift builds, try lifting and reapplying power mid-turn. Hold throttle and brake together at a stop for a burnout.
- **Midnight** gives you 60 seconds in Drift Park. Press **4** to retry against your best local ghost. Changing vehicles ends the attempt.
- **Free Flight** keeps the sky peaceful. Press **5** to start a one-on-one dogfight or leave combat. Choose Rookie, Pilot or Ace under Settings → Gameplay.
- **Manual high-angle flight** works in the F-22 and Su-35. Start with altitude to spare, gear up and moderate speed. Hold **Ctrl**, pull with **↓** on the default layout and manage throttle to control the nose. Release the override and ease forward to regain airflow. Too much angle can stall the aircraft. **X** commands level flight.
- **Quick Switch** uses the selected car and aircraft. Tap **Tab** to take off above the road or return to a nearby street. Hold **Tab**, choose with the arrows or pointer, and release.
- **Replay** keeps up to 20 seconds of player motion in memory. Press **U**, then **C** for the next camera, **Space** to pause, **← →** to seek, **S** for slow motion and **H** to hide the overlay. Press **U** to resume. The recording tracks the player vehicle. Traffic, opponents, particles and sound are outside the recording. There is no video export.

## Pilot career

Select **Pilot career** on the title screen or press the **2** key on the number row. Pick the F-22 or Su-35 in the Garage first to choose your fighter. Other selections default to a fighter. You can always return to free flight.

| Mission | How to fly it |
| --- | --- |
| Flight school | Hold the initial heading and practise small corrections through the ten green rings. |
| Atlantic sprint | Look ahead to the white rings. The gates are smaller and change height. Use short rudder inputs to make fine corrections. A missed gate ends the run. |
| Engine failure | You start on final approach with the gear down and 30% of normal thrust available. Keep the runway centred and hold **S** after touchdown until you stop. |

**R** restarts your mission. **2** advances to the next one and returns to free flight after the landing. Your best times, rank and selected paint stay on this computer. Completing each different mission earns a new wingtip colour and advances your rank from Cadet to Pilot, Flight lead and Ace.

Press **C** twice from the chase view to see your cockpit. The centre display shows angle of attack, G load, climb rate and bank. The green circle marks your direction of travel. Press **C** again for a flyby. Press **0** in flight to toggle a formation partner and **T** to cycle unlocked colours on the F-22 and Su-35.

## Manual gearbox

Press **0** while driving to switch between automatic and manual. Use **Page Up** to shift up and **Page Down** to shift down. The gearbox rejects a shift during a gear change or when a lower gear would exceed redline. Resetting the car or starting cruise returns to automatic.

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

![Vehicle selection and game modes](docs/img/v3-title.png)

The ten cars have original names and bodywork. The street lineup includes the Veloce GT, Kasbah M3, Agdal RS, Atlas V8, Dune 440, Sahara Hyper and Souss Baja pickup. The Azur RS, Chergui D1 and Rif 36 start with drift setups.

Choose paint, finish, rim colour, spokes, window tint, ride height and aero parts. Engine stages, steering lock, differential settings and the Grip, Balanced and Drift setups change handling. The game saves each build locally. Ride height is visual. All cars use a simplified rear-drive simulation.

The eight aircraft are the F-22 Raptor, Su-35 Flanker, F-35 Lightning, F-16 Falcon, A-10 Warthog, B-2 Spirit, B-1 Lancer and Atlas UCAV. Their shapes and flight characteristics are stylized for play.

## Music

![Offline stations and Windows playback controls](docs/img/v3-music.png)

Press **6** or select **Music** from the main or pause menu. Choose Atlas Rock, Black Medina, Redline FM, Midnight 212 or Morocco Underground for original instrumental loops synthesized offline.

To use your own music on Windows, select **Open Spotify**, sign in and start playback in Spotify, then use **Alt + Tab** to return. You can also select **External player** for another music app. Both options mute the game radio and keep the engine and city sounds on.

Previous, play/pause and next send Windows media keys to the active player. Another app can receive them if it has the active session. Playback, account details and playlists stay in the external app. Pick any built-in station to bring the radio back.

## Performance

Start with **Balanced** for adaptive resolution. Choose **Performance** to reduce draw distance, shadows and resolution, **Quality** for full render scale or **Custom** to specify a scale. The Graphics and Gameplay settings offer separate switches for shadows, live paint reflections and traffic density. Enable the FPS counter under Interface. The displayed resolution is the internal render size. Performance varies with the scene and hardware.
