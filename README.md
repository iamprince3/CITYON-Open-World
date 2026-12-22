# CITYON | Open World Nashik

**Drive, race and explore a conceptual 3D Nashik on a mapped road network.**

<p align="center"><img src="media/standalone-driving.jpg" alt="Actual CITYON standalone gameplay: third-person car driving on a Nashik street" width="900"></p>
<p align="center">Actual standalone gameplay capture · © OpenStreetMap contributors · Terrain: Mapzen and upstream sources</p>

A browser-based open-world driving prototype by Prince Kumar. This separate release launches directly into Game Mode. It includes the locally rendered city environment and required shared 3D systems; the cinematic City Mode experience is not accessible from the game UI. No connection to the separate city repository is needed.

## What you can try

- Walk or sprint as a controllable character; enter and exit a vehicle and drive in the mapped environment.
- Choose from the original vehicle family in the garage, including performance cars, motorcycles and a pedal bicycle.
- Accelerate, brake, steer, switch camera views, park and route to destinations using a minimap and full map.
- Run a timed race, circuit, point-to-point route or ghost duel; the duel is a non-contact pace-car model, not intelligent traffic competition.
- Adjust lighting/weather, rendering quality and synthesized sound; save locally in the same browser profile.

### Actual gameplay

![Animated racing preview from recorded original gameplay](media/gameplay-preview.gif)

[Watch the 35-second gameplay montage](media/gameplay-walkthrough.mp4) · [Static preview](media/standalone-driving.jpg). It includes actual standalone QA footage and selected historical game-only driving/race footage, with those sources labeled and geographic attribution in-frame. The montage is intentionally silent.

| Driving | Race |
| :---: | :---: |
| ![Driving capture](media/standalone-driving.jpg) | ![Race result](media/standalone-race-result.jpg) |
| ![Driver camera](media/standalone-camera.jpg) | ![Garage selection](media/standalone-garage.jpg) |
| ![Full map](media/standalone-map.jpg) | ![Welcome screen](media/standalone-welcome.jpg) |

All captures above came from the independently built game staging release. Original integrated-development evidence is separately labeled in [media evidence](docs/MEDIA.md).

## Architecture

```mermaid
flowchart LR
    D[OSM-derived roads + buildings] --> R[Three.js scene and terrain]
    T[Mapzen elevation] --> R
    A[Original meshes and CC0 textures] --> R
    I[Keyboard / touch input] --> G[Game world]
    G --> V[Vehicle dynamics and collision approximation]
    G --> N[Map / route navigator]
    G --> C[Race state and checkpoints]
    G --> S[Local save and sound]
    V --> R
    C --> R
```

TypeScript, Three.js / WebGL, browser Web Audio, localStorage and Vite. No React, GSAP, external game/physics engine, real-world traffic feed or online game server is claimed. The roadway and terrain are based on OSM and elevation datasets; proposed structures, vehicle assets and surrounding details are illustrative.

## Run locally on Windows

Install Node.js 24 (with npm) and use a WebGL2-capable browser such as Chrome or Edge.

```powershell
git clone https://github.com/iamprince3/CITYON-Open-World.git
cd CITYON-Open-World
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run dev -- --host 127.0.0.1
```

Open the localhost URL shown in the terminal. The alternative launcher is `Launch-CITYON.cmd` (double-click or run in PowerShell). Download ZIP from GitHub's Code menu if you do not use Git. The game works locally with the included processed geography; raw GIS archives are not needed. Sound requires a user gesture. If WebGL2 is unavailable or performance is poor, use an updated graphics driver/browser and the game's lower quality setting. The application must be served over HTTP, not opened as a file.

| Key | Action |
|---|---|
| W / Up, S / Down, A / D or arrows | Walk; drive, brake, reverse from rest and steer |
| Shift / Ctrl | Sprint / jog on foot |
| E / F | Ignition/interact and enter/exit |
| Space | Parking brake |
| V / M | Camera / map |
| K / B | Optional lane assistance / handling |
| H / L | Horn / lights |
| Esc | Pause: races, garage, settings, save or exit to game welcome |

## Testing and engineering evidence

Independent staging build: `npm ci --offline` and strict TypeScript + Vite production build passed; Vite reported a nonfatal >500 kB chunk size advisory. The initial browser test passed 10 checks: direct game entry, map attribution, inaccessible City Mode controls, acceleration with displacement, camera change, full map, pause, garage, race menu and completed timed race. The race completed all nine gates in 20.03 **simulated seconds**. A second, extended test passed eight additional checks: walking/sprinting, vehicle selection, entry, parking, exit, weather, Web Audio activation, and saved vehicle-position restoration. Its first attempt timed out while waiting for ignition; a corrected test waits for the vehicle-entry animation to finish. See [extended results](evidence/standalone-extended.json) and [initial test attempt](evidence/standalone-extended-first-attempt.json). See [actual smoke report](evidence/standalone-smoke.json) and [reproducible test script](tests/smoke.py).

Historical integrated development logs show a 5+ km assisted route, a saved-position reload, original fleet and race tests. These are documented prior-model observations, not a guarantee that every mapped road is navigable or that every scenario has been re-run in this release. [Evidence and limitations](docs/VALIDATION.md).

## Geography and asset rights

The provisional study area is 159.78 km², with 38,581 mapped footprints and 12,658 road records totaling about 2,256 km. Connected and width-screened lengths are geometric estimates, not surveyed or road-certified. © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), OSM-derived database provided under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Elevation: [Mapzen Terrain Tiles and its upstream sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Original project geometry and code is distinct from these data licenses. See [NOTICES](NOTICES.md).

## Known limits

- Stylized geometry, repeated façades, approximate traffic and procedural people; many districts are sparse.
- Route connectivity and width derived from map geometry do not certify grade separation, traffic rules, clearance or municipal boundaries.
- Vehicle dynamics approximate tire behavior, suspension and collision; no hardware physics calibration.
- Web Audio is synthesized; historical audio-bus checks cannot isolate individual engine sound.
- Browser save is tied to origin/profile. No multiplayer, cloud save, commercial simulation fidelity or real-world deployment. A fresh standalone run verified one time trial and sample driving; other race modes, traffic density, all nine vehicle variants, long-distance routing, braking curves and mobile behavior were not all independently re-run.

## Developer

Prince Kumar · B.Tech Electrical Engineering · Sandip University, Nashik, Maharashtra, India  
[GitHub portfolio](https://github.com/iamprince3)