# Graphics asset credits (v0.2)

All geometry and texture assets below are CC0 1.0 Universal as identified on their source pages. They are bundled locally so the deployed game does not need third-party asset servers or keys.

- Player and traffic saloon: **Realistic Modern Car**, Mint — [source, CC0 license and drivable GLB](https://mint.gg/free-3d-models/realistic-modern-car). The drivable model is optimized with glTF Transform, Meshopt compression, resized WebP textures, and separate levels of mesh detail. The wheel/steer node hierarchy is retained. No branding or commercial game model is imported.
- Asphalt diffuse and normal: [Asphalt 02, Poly Haven](https://polyhaven.com/a/asphalt_02).
- Concrete diffuse and normal: [Concrete Wall 004, Poly Haven](https://polyhaven.com/a/concrete_wall_004).
- Paving: [Concrete Tile Facade, Poly Haven](https://polyhaven.com/a/concrete_tile_facade).
- Reflection lighting: [Urban Street 04, Poly Haven](https://polyhaven.com/a/urban_street_04). The HDRI is used for material lighting/reflections only, not as the game map or scenery.

[Poly Haven asset licensing](https://polyhaven.com/license) • [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

Textures are resized/compressed for browser delivery. Building placements outside mapped footprints and architectural details are original procedural approximations, not photographic reconstructions of specific Sulaymaniyah buildings. No GTA models, art, characters, music, maps or proprietary assets are used.

OpenStreetMap attribution and ODbL details are in README.md.

## Shari Jwan landmark update (v0.3)

- Hotel exterior: original procedural 3D geometry in `src/landmark.js`, modeled from the user's image and public exterior reference photos. Tower footprint and position from OpenStreetMap way [1560144729](https://www.openstreetmap.org/way/1560144729). Reference height 150 m from the [Skyscraper Center](https://www.skyscrapercenter.com/building/grand-millennium-hotel/22764). Architectural context: [Odah Architects](https://odaharchitects.com/projects/grand-millennium-shari-jwan). No photograph, commercial model, or CAD design is distributed.
- Real world terrain: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) accessed on 2026-12-27, managed by Mapzen, hosted by AWS. [Source data attribution and licensing](https://github.com/tilezen/joerd/blob/master/docs/attribution.md); [SRTM](https://www2.jpl.nasa.gov/srtm/) NASA/NGA. Terrarium tiles were resampled to a local elevation grid and the surface is rendered with original ground color/texture.
- Original Shari Jwan hotel landscaping, fountain, glass, spire and facade modeling are visual approximations; interiors are intentionally not modeled.
