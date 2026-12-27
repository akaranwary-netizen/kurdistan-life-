# Kurdistan Life — ژیانی کوردستان

Landmark update **v0.3** browser driving game, set around Shari Jwan / Grand Millennium Hotel in Sulaymaniyah, Iraqi Kurdistan. Built as an independent Three.js + Vite static website.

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
- Delivery missions: start a job, follow the lime route on the minimap, slow to a stop inside the destination marker.
- Fuel: use the fuel button to refill for 10,000 IQD. Credits and fuel are saved locally, not online.
- English / Kurdish Sorani toggle. The translation is a first pass.
- Pause menu includes graphics quality, reset and main menu.

## Geography and attribution

The primary playable district is approximately 1.13 × 1.10 km around Shari Jwan, with 241 recorded road pieces, 135 recorded surrounding building footprints and the separately modeled Grand Millennium Hotel footprint. Data source: [OSM map API extract](https://api.openstreetmap.org/api/0.6/map?bbox=45.3995,35.5663,45.413,35.5773). Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The processing script is `scripts/convert_shari_jwan.py`. The old central map remains as a non-playable distant skyline placement guide, with the original `scripts/convert_osm.py` and `public/data/sulaymaniyah.json` retained. Only geographic data carries the ODbL license; original game visuals/code are separate.

**Landmark prototype, not an exact survey.** The hotel uses its mapped position/footprint and approximately 150 m height. Blue glass walls, cream structural ribs, rooftop restaurant, spire, low-rise wings and entrance landscaping are hand-built approximations from photos. Real terrain data is sampled into a finer local driving surface and a coarser 16 km regional heightfield, including hills; road elevations are derived from the DEM, not measured road survey elevations. GPS/map accuracy, road access rules, exact curb placement, uncatalogued buildings, architectural details, landscaping, traffic and interiors are not guaranteed. The road network is local; the city beyond the district is scenic only. No API key or external data request is needed at runtime.

Terrain Tiles accessed 2026-12-27, [Mapzen / AWS](https://registry.opendata.aws/terrain-tiles/), source [attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) and [SRTM](https://www2.jpl.nasa.gov/srtm/). See [ASSET_CREDITS.md](ASSET_CREDITS.md) for graphics assets and architectural reference details.

## Performance

The static game loads its bundled map data once and uses instanced architectural scenery, compressed GLB vehicles, and lightweight photographic textures. A WebGL-capable browser is required. For slow devices, choose Low graphics quality in the pause menu. No multiplayer or backend in this first version.
