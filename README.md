# Kurdistan Life — ژیانی کوردستان

Named destinations and graphics update **v0.6** browser driving game, set around Shari Jwan / Grand Millennium Hotel in Sulaymaniyah, Iraqi Kurdistan. Built as an independent Three.js + Vite static website.

## Run locally

Node.js 20+ recommended.

```sh
npm ci
npm run dev
```

Open the local address shown by Vite. Production build: `npm run build`. Preview: `npm run preview`.

## Deploy on Render (static site)

1. Connect your GitHub account to Render.
2. Choose **New → Static Site** and choose this repository.
3. Branch: `main`. Root directory: leave blank.
4. Build command: `npm ci && npm run build`
5. Publish directory: `dist`
6. Create Static Site. No API keys, database, paid game server, or environment variables required.

The app includes a Render Blueprint (`render.yaml`) if you prefer that workflow.

## Controls

- Desktop: WASD / arrow keys, Space to brake, C to switch camera, R to reset, M for weather, Escape to pause.
- Mobile: press and hold steering and accelerator/brake buttons; drag the 3D scene to look around. Landscape recommended.
- Camera button: chase, hood, aerial. Weather icon: clear, rain, night. Sound button enables synthesized engine audio.
- Places: open **Places** on the minimap, choose from the 243 named OSM locations, search in Sorani or English, filter by category, and choose Navigate. The navigation target is the nearest reachable road, not a building interior. Selecting a GPS destination replaces any active delivery.
- Delivery missions: start a job, follow the lime route on the minimap, slow to a stop inside the destination marker.
- Fuel: use the fuel button to refill for 10,000 IQD. Credits and fuel are saved locally, not online.
- English / Kurdish Sorani toggle. The translation is a first pass.
- Pause menu includes graphics quality, reset and main menu.

## Geography and attribution

The primary playable district is approximately 1.13 × 1.10 km around Shari Jwan, with 241 recorded road pieces, 135 recorded surrounding building footprints and the separately modeled Grand Millennium Hotel footprint. Data source: [OSM map API extract](https://api.openstreetmap.org/api/0.6/map?bbox=45.3995,35.5663,45.413,35.5773). Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The processing script is `scripts/convert_shari_jwan.py`. The old central map remains as a non-playable distant skyline placement guide, with the original `scripts/convert_osm.py` and `public/data/sulaymaniyah.json` retained. Only geographic data carries the ODbL license; original game visuals/code are separate.

**Landmark prototype, not an exact survey.** The hotel uses its mapped position/footprint and approximately 150 m height. Blue glass walls, cream structural ribs, rooftop restaurant, spire, low-rise wings and entrance landscaping are hand-built approximations from photos. Real terrain data is sampled into a finer local driving surface and a coarser 16 km regional heightfield, including hills; road elevations are derived from the DEM, not measured road survey elevations. GPS/map accuracy, road access rules, exact curb placement, uncatalogued buildings, architectural details, landscaping, traffic and interiors are not guaranteed. The road network is local; the city beyond the district is scenic only. No API key or external data request is needed at runtime.

Terrain Tiles accessed 2026-12-27, [Mapzen / AWS](https://registry.opendata.aws/terrain-tiles/), source [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [SRTM](https://www2.jpl.nasa.gov/srtm/). See [ASSET_CREDITS.md](ASSET_CREDITS.md) for graphics assets and architectural reference details.

## v0.4 street realism

- OpenStreetMap road profiles for 240 ways (lane count, width, one-way and marking tags when recorded). The delivery and traffic routing graph observes mapped one-way directions. Lane widths and markings are inferred where tags are missing.
- New draped asphalt, raised concrete curbs, brick and concrete sidewalks, faded lane paint and road repairs. Unmarked residential roads no longer receive generic main-road lane markings. Sidewalk layout is an approximation except where OSM tags guide it.
- Local Mapillary object detections accessed 2026-12-28: 2,156 unique detections, 621 selected and deduplicated street features. The renderer places usable points near mapped roads, rejecting off-road, overlapping or obstructed objects. Poles, streetlights, bins, cabinets, signs, signals, crosswalks and markings are original 3D models at estimated positions. Overhead cable connections, furniture details, compound walls, gates, landscaping and inferred buildings are illustrative, not survey-accurate. Signals are visual only; vehicle AI does not implement signal rules.
- The combined street metadata, `public/data/street-details.json`, is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) with attribution to [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Mapillary](https://www.mapillary.com/). See [Mapillary data licensing](https://help.mapillary.com/hc/en-us/articles/115001770409-Licenses) and `scripts/convert_street_details.py`. Original street-view images are not bundled; see the reference credits.
- The API was used only as a development data source. No access token or third-party API request is present in the deployed app. It works from local bundled data.
- Geometry and route regression check: `node scripts/test_streets.mjs` (CPU-only; does not test the WebGL renderer).

## v0.5 graphics realism

The Shari Jwan hotel district remains the playable focus. The geography and existing missions are unchanged. This update adds:

- Three new CC0 vehicle meshes (SUV, pickup and executive saloon), used as traffic and parked vehicles. A vehicle selector allows the player to switch between the original rigged saloon and the SUV, pickup or executive saloon. The SUV defaults to a more detailed version of the source model. The original saloon retains animated wheels and steering; the new static vehicle meshes can be driven by the simulator but their wheels are not independently rigged.
- Alpha-tested foliage using the Poly Haven leaf/branch atlas on original 3D branching models, smaller shrubs, an imported cypress model, and a distant-tree impostor rendered from Poly Haven's full-resolution tree model. The large original asset is not included in the game.
- Photographic gravel and brick-paver surfaces, and ambientCG road material with normal and roughness maps. The asphalt is unmarked, with lane markings added separately from road profiles. The existing OSM geometry and Mapillary feature locations remain unchanged.
- Physical glazing, sills, balcony rails, air-conditioning units and trim on selected mapped building footprints near the hotel. Architectural styling and parking/landscaping placement remain illustrative; this is not an exact photographic or surveyed reconstruction.
- Local real-time sunlight and shadows in Balanced and High graphics; Low uses the simpler baked/contact shadows. The shadow map follows the player, updates intermittently, and turns off in rain/night. Balanced mode can also fall back to simpler shadows if frame rate stays low after reducing resolution. Tree tiles, model simplification, texture compression and adaptive pixel ratio limit the mobile rendering cost.
- CPU model + scene regression: `node scripts/test_graphics.mjs`. Decodes seven actual bundled GLBs using the same Three.js Meshopt loader, checks geometry/placement, starts deliveries and simulates driving. This is a CPU check, not an iPhone frame-rate or WebGL test.

See [ASSET_CREDITS.md](ASSET_CREDITS.md) for exact sources and license details. All new assets are local; no additional API token is needed.

## Performance

The static game loads its bundled map data once and uses instanced architectural scenery, compressed GLB vehicles, and lightweight photographic textures. A WebGL-capable browser is required. For slow devices, choose Low graphics quality in the pause menu. No multiplayer or backend in this first version.

## Named locations (v0.6)

The bundled `public/data/places.json` is an ODbL OpenStreetMap derivative, extracted from the same Shari Jwan OSM snapshot as the driving map, with 243 records inside the playable bounds (71 explicit `name:ckb` values). Reproduce using `python scripts/convert_places.py hotel.osm`. Exact stored map coordinates are retained; names and category tags may be incomplete or outdated. The 3D signs are original approximations of storefront signage, not verified business photographs. Signs on neighbouring inferred buildings and freestanding references are not assertions of actual storefront positions. Every record is accessible in the map and searchable list.

Test with `node scripts/test_places.mjs`.
