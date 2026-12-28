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

## Street realism update (v0.4)

- Street metadata: [Mapillary](https://www.mapillary.com/) map feature API and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), collected 2026-12-28. The derived, bundled street metadata is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Mapillary data licensing](https://help.mapillary.com/hc/en-us/articles/115001770409-Licenses). Mapillary's feature positions are estimates.
- Street-view visual references from local Mapillary contributor **rawaz85**: [roadside bollards and asphalt](https://www.mapillary.com/app/?pKey=1033935616284538), [residential street](https://www.mapillary.com/app/?pKey=1061280549765132), [paving and gate](https://www.mapillary.com/app/?pKey=2280371596129826), [storefronts](https://www.mapillary.com/app/?pKey=1010661631814218), [trees and utility cables](https://www.mapillary.com/app/?pKey=988324137312577), [commercial street](https://www.mapillary.com/app/?pKey=2596356874100667). Imagery is subject to its source license ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)); images are references only and not shipped as game textures.
- Newly generated brick paving, road markings, utility poles, lights, bins, gates, walls, signs and wire geometry are original game assets. Exact wiring, facade design, signal control, road surfaces and roadside landscaping are illustrative.

## Graphics realism update (v0.5)

The following asset sources are CC0 1.0; original source pages identify the licenses. Local copies are reduced for mobile delivery.

- **[White SUV](https://mint.gg/free-3d-models/white-suv), [Pickup Truck](https://mint.gg/free-3d-models/pickup-truck), [Black Sedan Car](https://mint.gg/free-3d-models/black-sedan-car), [Italian Cypress Tree](https://mint.gg/free-3d-models/italian-cypress-tree)** — Mint. Meshopt/quantized GLB, compressed embedded WebP textures, simplified geometry. The vehicle models are generic unbranded static models; the original player saloon remains the rigged model from v0.2. The selectable SUV is separately optimized at a higher texture resolution.
- **[Tree Small 02](https://polyhaven.com/a/tree_small_02)** — Rico Cilliers, Poly Haven. Cropped source foliage alpha/diffuse maps and branch diffuse used for original low-cost 3D branching models; a transparent tree image was rendered from the original full-resolution GLTF in Blender for distant vegetation. The full 95 MB geometry is not distributed. [Poly Haven CC0 license](https://polyhaven.com/license).
- **[Brick Pavement](https://polyhaven.com/a/brick_pavement)** and **[Gravel Ground 01](https://polyhaven.com/a/gravel_ground_01)** and **[Grass Ground](https://polyhaven.com/a/grass_ground)** — Poly Haven. Diffuse and (pavement) normal maps.
- **[Asphalt 033](https://ambientcg.com/view?id=Asphalt033)** — ambientCG. CC0 color, normal GL and roughness maps. [ambientCG license](https://docs.ambientcg.com/license/).

All asset sources are local bundled copies accessed on 2026-12-28. No street-view photograph or API credential is included. New near-tree geometry, physical building details, parking and vehicle placement are illustrative original game content; buildings and traffic are not exact replicas of real structures/vehicles.

## Real architecture update (v0.7)

- **Overture Maps Foundation Buildings**, release 2026-12-16.0 — [source / license](https://docs.overturemaps.org/attribution/), ODbL 1.0, including Global ML Building Footprints licensed by Microsoft and © OpenStreetMap contributors. The ODbL local derivative is `public/data/overture-buildings.json`.
- [Brick Wall 13](https://polyhaven.com/a/brick_wall_13) and [Plaster Brick 01](https://polyhaven.com/a/plaster_brick_01) — Poly Haven, CC0 1.0. Diffuse maps resized to 512 pixels, used in original façade textures.
- Bakhtiari / Shari Jwan vernacular: original façade designs informed by the Mapillary references listed above and public images of local two-story residential and commercial buildings (e.g. [Bakhtiari residential architecture](https://paya-realestate.com/en/search/properties/for-sale-rent-dailyrent/Sulaymaniyah/Bakhtiari/House)). No street-view photographs are embedded or directly reproduced. Exact façade appearances and all added building heights are estimated, not measured.

## v0.9 — Salim Street

- OSM data: [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database Licence 1.0. [Central extract](https://api.openstreetmap.org/api/0.6/map?bbox=45.418,35.551,45.442,35.568), accessed 2026-12-28. Overture Maps Foundation Buildings, release 2026-12-16.0, ODbL 1.0. Salim geographic files are derived from these sources.
- User reference screenshots of Salim Street, Slemani Municipality (May 2023) and Hawber Ata (August 2020), through Google Maps, used for visual reference only. No imagery, screenshots, logos or textures copied from Street View. Original procedural 3D designs, approximate building appearances and heights.
- Landmark identity references: [Slemani Rotana](https://www.rotana.com/rotanahotelandresorts/iraq/sulaymaniyah/slemanirotana), [Qaiwan Group](https://mail.qaiwangroup.com/construction-and-real-estate), [City Star Mall](https://penjwengroup.com/city-star-mall/).
