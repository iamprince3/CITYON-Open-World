# Source and asset notices

Original CITYON code, original models and authored assets: Prince Kumar. Public showcase publication does not assign an additional software or original-art license. No new source-code license is represented.

## Processed open geographic data

The included OSM-derived portions of `frontend/public/geography/`, derived alignment and routing records in `frontend/public/proposals.json`, `frontend/public/events.json` and derived route/landscape records in `frontend/public/art/land.json` are distributed under the Open Data Commons Open Database License (ODbL) v1.0 as applicable. © OpenStreetMap contributors. See <https://www.openstreetmap.org/copyright> and <https://opendatacommons.org/licenses/odbl/1-0/>. The adapted, machine-readable database is included in this repository. Attribution remains visible in the game and beside README media. Source: Geofabrik Western Zone OSM snapshot dated 14 Dec 2026, <https://download.geofabrik.de/asia/india/western-zone.html>. The study polygon is conceptual, not an official municipal boundary.

Elevation: Mapzen Terrain Tiles, Skadi N19E073 and N20E073, processed terrain grid. <https://registry.opendata.aws/terrain-tiles/> and <https://github.com/tilezen/joerd/blob/master/docs/attribution.md>. Upstream SRTM/GMTED2010: U.S. Geological Survey and partner sources; per-pixel mosaic provenance varies. Retain source attribution.

## Third-party texture and light files

These assets were identified in the original project manifest and published by Poly Haven under CC0: <https://polyhaven.com/license>.

| Local file/stem | Asset | Author(s) |
|---|---|---|
| sky.hdr | [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) | Greg Zaal |
| asphalt_02 | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel |
| pavement_02 | [Pavement 02](https://polyhaven.com/a/pavement_02) | Charlotte Baglioni, Dario Barresi |
| concrete_wall_004 | [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) | Charlotte Baglioni, Dario Barresi |
| brown_mud_leaves_01 | [Brown Mud Leaves 01](https://polyhaven.com/a/brown_mud_leaves_01) | Rob Tuytel |

Diffuse and normal JPEGs are supplied at 1024x1024. The HDRI is 1024x512. Original mesh compiler `frontend/art.mjs` creates `frontend/public/art/city.glb`. The open-world vehicle meshes in `frontend/src/v10.ts` and associated modules are generated procedurally in the original project. Original material and surface code are included, no third-party vehicle mesh or imported music was identified in the local asset manifest. Audio uses browser oscillators/noise.

## Runtime

Three.js and its type declarations, TypeScript and Vite versions are pinned in package-lock.json. Three.js is MIT-licensed; its copyright and permission notice are retained in `docs/THREE-MIT-LICENSE.txt`. Other dependencies retain upstream license notices via npm's packages. No node_modules, credentials, raw inputs or private prompts are included.

## Evidence

Recorded visual evidence is from CITYON; the underlying mapped data remains attributed to OpenStreetMap and terrain sources. Historic development captures are not current release test results.