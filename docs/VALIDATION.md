# Engineering validation

- Release source is staged from local original working tree on 22 December 2026; original checkout has uncommitted project work and was not altered. A game-only entry is selected after shared renderer initialization; City Mode return in the game menu is hidden and game attribution is visible.
- Shared city terrain, renderer, architecture, weather and input helpers remain because the game depends on them. The separate repository is independently installable, not a dependency of an external city app.
- Fresh offline locked dependency install and production TypeScript + Vite build passed. Bundle warning: main JS ~822 kB uncompressed; ~237 kB gzip. No performance extrapolation across devices is claimed.
- Standalone Chrome smoke results: see `../evidence/standalone-smoke.json`. The test drives the real UI and reads runtime state only to establish outcomes. Browser profile was fresh. Timings reflect modeled simulation, not road tests.
- Original integrated-development evidence (preserved, not rerun by this standalone test): `../evidence/checks.json` includes observed race completion, single-session route samples, camera, save and reload, and reported errors. Fleet and individual historical race JSONs retain their historic meaning.

## Run verification

From repository root, install frontend dependencies as described in README. With Python 3 and Playwright installed plus local Chrome:
```powershell
python tests/smoke.py
```
Test outputs overwrite the named generated screenshot and JSON evidence in a working copy only. Run in a disposable clone if preserving existing captures. Ensure ports 5278 and 5279 are free. Extended evidence capture additionally needs the Playwright ffmpeg runtime.

## Limitations

This is a stylized research/portfolio game, not a commercial game engine or certified traffic simulator. Roads, building footprints and route connectivity are mapped and approximate; proposed buildings and roadside life are design concepts. No full-road coverage field survey, wheelchair/accessibility certification, device-wide benchmark, legal road-routing guarantee, collision certification or mobile acceptance test is claimed. Historical results are not all repeated in each separated release.
Extended test: 8/8 checks passed after correcting the wait for the entry animation; first attempt passed three checks and timed out at ignition. No application source changes were required for this retry. Both final test logs report zero errors. Run python tests/extended.py if Playwright recording support is present. The raw capture directory and local recording-path file are excluded from Git.

Historical raw log exports contained 27 bare Infinity numeric tokens in two JSON files. These were normalized to JSON null with original SHA-256 values and counts in [normalization notes](../evidence/historic-json-normalization.json). Unavailable/unset values remain unavailable; no numerical measurements were invented.
