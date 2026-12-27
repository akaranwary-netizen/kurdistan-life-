# Kurdistan Life — ژیانی کوردستان

Graphics update **v0.2** browser driving game, set in central Sulaymaniyah, Iraqi Kurdistan. Built as an independent Three.js + Vite static website.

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

Road layout is extracted from the OpenStreetMap API for bbox 45.421,35.553,45.44,35.567, then projected into game metres using a local approximation. Bundled `public/data/sulaymaniyah.json` contains derived OpenStreetMap geometry with 581 road pieces and 121 recorded building footprints. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Data processing source: `scripts/convert_osm.py`. Source extract: [OSM map API](https://api.openstreetmap.org/api/0.6/map?bbox=45.421,35.553,45.44,35.567). Only the geographic data carries the ODbL license; original game code/visuals are separate.

The city is **a limited central-area driving prototype**, not a 1:1 reconstruction. Buildings lacking map coverage, facades, heights, street furniture, mountains, traffic, weather and missions are simulated. One-way/access rules, traffic signals, road elevations and real-time conditions are not modeled. Terrain is flat within the playable district. No GTA or other commercial game assets. The unbranded saloon is a CC0 model sourced from Mint, with a separate optimized traffic variant; a procedural vehicle is retained as a fallback. Facade layouts are original and use CC0 photo textures. See [ASSET_CREDITS.md](ASSET_CREDITS.md).

## Performance

The static game loads its bundled map data once and uses instanced architectural scenery, compressed GLB vehicles, and lightweight photographic textures. A WebGL-capable browser is required. For slow devices, choose Low graphics quality in the pause menu. No multiplayer or backend in this first version.
