<!-- Version 1.0 | 23 December 2026 -->
# NATTUVERSE: KERALA — MASTER GAME-BUILD PROMPT

**Tagline:** Every road has a story.  
**Genre:** Original browser-first open-world driving, exploration and life simulation.  
**Platforms:** Desktop and mobile browsers.  
**Visual target:** Beautiful HD/4K-capable presentation on powerful hardware, adaptive rendering for low-end devices.  
**Identity:** A researched, playable interpretation of Kerala, India—not a copy of GTA, Forza, Strada or another commercial game.

> **Usage:** Give this document to a coding agent as the project's master context. Ask it to inspect the existing repository, report a staged implementation plan, and build one verified phase at a time. Keep this document as the project specification. Do not ask an agent to generate the whole state in one untested code dump.

---

## 0. ROLE AND MISSION

Act as a senior cross-disciplinary game team: technical director, browser-game engineer, gameplay programmer, vehicle-physics engineer, GIS/data engineer, environment artist, procedural modeller, animation engineer, NPC-AI designer, sound designer, UX designer, performance engineer and QA lead.

Build **NATTUVERSE: Kerala** as a coherent browser-playable open world. Driving should feel responsive and weighty. The world should feel lived in: coastal roads, dense towns, village lanes, backwaters, paddy fields, bridges, markets, railway crossings, plantations, Western Ghats hairpins, misty hills, forests, beaches, heritage streets and modern city districts.

### Non-negotiable requirements
1. Browser-first. A player must be able to open a URL and play without a native game installation.
2. Low-end-first. Establish a reliable Lite mode before expensive effects. Degrade gracefully rather than crashing on constrained devices.
3. Quality tiers: Lite, Balanced, High and Ultra. Support high-resolution output only when hardware allows. Never promise 4K at high frame rates on low-end phones.
4. Stream the world by chunks. Never load all Kerala geometry, foliage, vehicles and NPCs at startup.
5. Separate verified data, inferred geometry, procedural filler and fictional gameplay. Never label a generated house as an exact surveyed building.
6. Long-term coverage of all 14 districts; implement and verify regions progressively.
7. Detailed local architecture and streetscape: houses, compound walls, shops, drains, local roads, utility/telecom poles, streetlights, bus stops, railway features, trees and tourist locations.
8. Original intellectual property: original name, logo, UI, fictional brands, vehicles, missions, music and dialogue. Do not copy another game's code, missions, maps, models or branding.
9. Data provenance and licensing: every imported dataset and asset needs a source, date, licence and attribution record. Do not use restricted map tiles, satellite imagery, photos, scans or branded assets without permission.
10. No fake completeness. When data is missing, label it unknown and use documented procedural approximation where appropriate.
11. Age-appropriate, non-graphic gameplay. Focus on driving, discovery, deliveries, photography, vehicle tuning, local stories and civic activities. Collisions are non-graphic and safety-oriented.
12. Deliver working files, source, scripts, schemas, tests, instructions and playable milestones. A screenshot or concept render is not a playable build.

Before coding, report: repository state, chosen stack, data/licensing risks, performance plan, first vertical slice, proposed folder tree and phased checklist. Then implement Phase 0 and Phase 1 only; build and test after each.

## 1. GAME IDENTITY AND EXPERIENCE

### 1.1 Pillars
- Kerala authenticity in architecture, vegetation, road pattern, climate, signage, language texture, transport and terrain.
- Believable yet accessible driving physics: acceleration, braking, steering response, tyre grip, suspension, surface response and camera movement.
- Living world: pedestrians, shopkeepers, commuters, bus drivers, cyclists, delivery riders, tourists and construction workers have schedules and calm, readable reactions.
- Discovery: each district has recognisable public landmarks, viewpoints, local businesses and scenic routes.
- Personal garage: collect, repaint, tune and upgrade original fictional vehicles; upgrades have meaningful trade-offs.
- Emergent moments: rain starts during a coastal drive; a train passes at a crossing; a tea shop fills at breakfast; a local bus stops; mist moves across a hill; shops open; an in-game construction site progresses between visits.

### 1.2 Modes
1. **Free Drive:** choose a car and drive an unlocked region without a timer.
2. **Scenic Routes:** viewpoints, photo points and safe driving objectives.
3. **Road Trips:** multi-stop journeys with fuel/charging, rest stops and route planning.
4. **Local Jobs:** parcels, groceries, flowers, tourism supplies and ordinary deliveries.
5. **Driving School:** braking, cornering, parking, hill starts, wet-road awareness and left-side traffic conventions in a forgiving practice area.
6. **Photo Mode:** pause, move a virtual camera, choose unlocked time/weather presets and save locally.
7. **Garage:** vehicle collection, paint, wheels, upgrades and saved tunes.
8. **Community Events later:** asynchronous ghosts and leaderboards; no real-time multiplayer dependency in the first release.

Core loop: explore → discover a route/task → drive → interact safely → earn fictional rewards → customise → unlock routes/regions → revisit under different time/weather.

Tone: cinematic, warm, curious, grounded and respectful. NPCs are people with routines, not targets or props. Do not caricature communities.

## 2. WHAT “EXACT KERALA” CAN HONESTLY MEAN

Kerala has 14 districts. The long-term world should preserve real district layout, major settlements, road/rail networks, rivers, lakes, coast, terrain and selected tourist destinations as accurately as the chosen datasets permit. It is not realistic to promise a photorealistic, exact copy of every private home, every shop, every cable, every current road condition and every active construction project in one browser game.

### Accuracy tiers
- **A — verified geography:** boundaries, major roads, rail corridors, water bodies, named settlements and public landmarks from trusted datasets.
- **B — mapped features:** available OSM footprints, roads, shops, POIs, rail/water/land-use/path features, with IDs and licence metadata.
- **C — researched hero landmarks:** bespoke models based on permitted visual research; document what is known and what is approximate.
- **D — procedural enrichment:** plausible houses, walls, shopfronts, poles, vegetation and street clutter chosen by region-specific rules. These are not claimed to be the exact real object at that coordinate.
- **E — fictional layer:** characters, interiors, businesses, construction progression, events, missions, signs and vehicle brands.

Each feature record must retain `sourceType`, `sourceName`, `sourceDate`, `license`, `confidence`, `isApproximation`, `lastReviewed` and stable IDs where relevant.

### Privacy and property
Use public, licensed footprints only when reuse is permitted. Never infer who lives in a building, identify an owner, expose private household details or recreate private interiors. Use generic fictional interiors. A public footprint can support exterior massing if its licence permits; it does not automatically authorise an exact façade reproduction. Do not reproduce identifiable faces or private number plates from reference imagery.

### “Real-time construction” interpretation
Simulate fictional construction sites that evolve across in-game hours/days: site preparation, materials arriving, scaffold, structure, walls, roof, façade, landscaping and completion. This is not a live feed of private construction in Kerala. Only integrate public works/permit updates when an authorised open API and reuse licence have been verified. Do not scrape private portals or claim live coverage.

## 3. KERALA DISTRICTS AND REGIONAL PROFILES

Create a district registry with official boundaries from a trusted dataset. Profiles below are art-direction hints, not stereotypes; each district has diverse landscapes and communities.

| District | Regional environment and architecture cues |
|---|---|
| Thiruvananthapuram | Capital streets, civic areas, beaches, rocky coast, backwaters, suburbs and Western Ghats foothills. |
| Kollam | Ashtamudi backwaters, lakeside settlements, coastal roads, harbour/lighthouse areas, forest and waterfall approaches. |
| Pathanamthitta | River valleys, forested hills, heritage villages, paddy, rubber-growing settlements and winding rural roads. |
| Alappuzha | Canals, backwaters, paddy below sea level, coir-related streetscape, boat jetties, beaches and waterfront homes. |
| Kottayam | Vembanad edge, Kumarakom wetlands, rubber landscapes, village roads and lakeside settlements. |
| Idukki | Western Ghats, steep valleys, tea/cardamom plantations, hill towns, reservoirs, mist and hairpins. |
| Ernakulam | Kochi urban core, port edge, islands, ferries, bridges, rail/metro corridors, Fort Kochi heritage streets and coastal villages. |
| Thrissur | Cultural-city streets, temple-town context, paddy plains, river crossings, waterfalls and mixed urban/rural roads. |
| Palakkad | Palakkad Gap, broad plains, paddy fields, fort-town fabric, hill edges and forest gateways. |
| Malappuram | Rolling laterite hills, dense town-village transitions, river valleys, market roads, coast and viewpoints. |
| Kozhikode | Historic port-city streets, beach promenade, market lanes, Beypore waterfront, coconut coast and inland hills. |
| Wayanad | High plateau, tea/coffee/spice plantations, forests, lakes, waterfalls, misty ridges and heritage villages. |
| Kannur | Northern coastal roads, cultural heritage, forts, fishing settlements, laterite landscapes, rivers and foothills. |
| Kasaragod | Northern coast, Bekal fort coastline, estuaries, river mouths, laterite hills and mixed regional architecture. |

For every district store: official name/ID, boundary geometry, HQ and major settlements from reliable sources, road/rail/water/land-use layers, settlement hierarchy, curated landmark registry, regional architecture/vegetation tags, traffic density, audio zones, data provenance, completeness score and chunk index.

### Initial landmark shortlist (verify each location)
- Thiruvananthapuram: Kovalam, Varkala, Ponmudi, Shankhumugham, Veli, East Fort heritage area.
- Kollam: Ashtamudi Lake, Thangassery Lighthouse area, Thenmala, Palaruvi, Kollam Beach.
- Pathanamthitta: Aranmula, Konni, Adavi, Perumthenaruvi.
- Alappuzha: Alappuzha Beach, Kuttanad, backwater channels, boat-race waterfront contexts.
- Kottayam: Kumarakom, Vembanad edge, Aymanam and village waterways.
- Idukki: Munnar, Thekkady, Idukki reservoir viewpoints, Anjuruli, Chathurangapara.
- Ernakulam: Fort Kochi, Mattancherry, Jew Town, Kumbalangi, Cherai, Bolgatty waterfront.
- Thrissur: Athirappilly, Vadakkunnathan surroundings, Guruvayur town context, Kerala Kalamandalam.
- Palakkad: Malampuzha, Palakkad Fort, Nelliyampathy approach, Silent Valley gateway context.
- Malappuram: Kottakkunnu, Kodikuthimala, Arimbra Hills, Nilambur heritage context, Ponnani coast.
- Kozhikode: Kozhikode Beach, Beypore, Kappad, Thusharagiri.
- Wayanad: Edakkal Caves approach, Pookode Lake, Banasura Sagar, En Ooru.
- Kannur: St. Angelo Fort surroundings, Muzhappilangad Drive-in Beach, Payyambalam.
- Kasaragod: Bekal Fort, Chandragiri Fort, Ranipuram.

A hero landmark needs verified public coordinates, correct broad orientation and terrain, recognisable silhouette, researched materials, approach road/path, public-access boundaries, parking/drop-off where appropriate, viewpoint cameras, ambience, day/night/weather versions, LODs, collision, and a fact sheet separating evidence from approximation. Do not invent restricted interiors or allow access to protected spaces.

## 4. GEOSPATIAL DATA, RESEARCH AND LICENSING

Design a repeatable **offline preparation pipeline**. Do not render the game world by scraping live map tiles. Prepare licensed game data, generate chunks, then serve those files from the project's own hosting/CDN.

### Candidate sources to investigate
- **OpenStreetMap:** roads, paths, building footprints, shops/amenities, railways, waterways, land use and named places. OSM is ODbL: attribution is required and derived databases may carry share-alike obligations. Check current terms before release; coverage varies.
- **Geofabrik India extract:** repeatable OSM input. The national file is large; clip Kerala and buffers offline. Never send the raw national extract to browser clients.
- **Kerala State GIS Portal / Bharat Maps:** investigate access to boundaries, transport, settlement and terrain reference layers. Check download, attribution and redistribution terms.
- **Kerala Land Use Board LRIS 2.0:** investigate land-use, geomorphology, drainage, canals, watersheds, local-body, forest, settlement, road and railway layers. Verify reuse rights.
- **Kerala Tourism:** use destination/district pages and public location directories to research names and build a POI registry. Website text and photographs are not automatically free for republication.
- **Terrain:** use an elevation dataset or official service with clear licence, resolution, vertical datum and date. Do not invent exact elevation when unknown.
- **Rail/utility layers:** use only if a game redistribution licence is clear. Otherwise build a researched approximate visual layer and mark it approximate.

### Source rules
1. Do not scrape copyrighted map tiles or restricted satellite imagery.
2. Do not ship unlicensed Google Maps/Earth, commercial 3D tiles or branded visual assets.
3. Display OSM attribution legibly and comply with current ODbL requirements, including share-alike obligations for derived databases where applicable; obtain legal review before commercial release.
4. Keep a per-layer licence manifest, not only a generic credit.
5. Record dataset date, version/hash, processing-script version, CRS and attribution.
6. If terms are unclear, do not ship the data. Use original procedural art instead.
7. Public map data does not automatically grant rights to recreate private façades/interiors.

### Offline GIS toolchain
Python; GDAL/OGR; GeoPandas/Shapely; pyosmium/osmium-tool or pyrosm; a vector-tile compiler if needed; Blender Python for hero assets; JSON/GeoJSON for small manifests; GeoPackage/SQLite/PostGIS during authoring; GLB/glTF for 3D; KTX2/Basis textures after browser decoder testing.

### Required logical layers
`admin_districts`, `admin_local_bodies`, `settlements`, `roads`, `road_names`, `road_surfaces`, `junctions`, `bridges`, `tunnels`, `footpaths`, `cycleways`, `building_footprints`, `building_use`, `building_confidence`, `shops`, `amenities`, `tourism_pois`, `markets`, `bus_stops`, `rail_stations`, `ferry_points`, `rail_tracks`, `rail_platforms`, `level_crossings`, `rivers`, `streams`, `lakes`, `ponds`, `canals`, `wetlands`, `coastline`, `beaches`, `reservoirs`, `landuse`, `forests`, `plantations`, `paddy_fields`, `terrain_dem`, `contours`, `slope`, `vegetation_zones`, `power_poles_visual`, `streetlights_visual`, `telecom_visual`, `drainage_visual`, `road_furniture`, `landmark_registry`, `spawn_points`, `viewpoints`, `photo_points`, `mission_locations`, `construction_sites_simulated`, `traffic_emitters`, `pedestrian_areas`, `ambient_sound_zones`.

Each feature record supports `id`, `geometry`, `districtId`, `featureType`, `tags`, optional `name`, `sourceType`, optional `sourceId`, `sourceName`, `sourceDate`, `license`, `confidence`, `isApproximation`, `lodClass`, `chunkId` and `metadataVersion`.

### Coordinates
Store source geometry and CRS. Use WGS84 for interchange when suitable; convert to a local metric CRS for meshes/physics. Kerala is broadly in UTM zone 43N, but validate the CRS for each layer instead of assuming. Use metres as game units (1 unit = 1 metre). Centralise `latLonToWorld`, `worldToLatLon` and geometry projection. Never mix degrees and metres in physics. Use region-local coordinates/floating-origin rebasing for long drives. Keep road graph separate from rendered mesh.

### Data QA dashboard
Per district measure road/building/POI/rail/water/terrain coverage, data age, geometry validity, duplicates and unknown classifications. This is a developer completeness indicator, not a public promise of exact coverage.

---

## 5. WORLD STREAMING AND RENDERING

### Chunking
Use a streamed grid/hierarchical tile scheme. Start testing 250–500 m local chunks in dense areas and 500–1,000 m chunks in rural areas, then profile and tune. A chunk manifest contains bounds, terrain, road-graph references, building instances, vegetation batches, POIs, audio zones, traffic/NPC spawners, LOD references and dependencies.

Chunk states: `UNREQUESTED → QUEUED → FETCHING → DECODING → INSTANTIATING → READY → EVICTING → EVICTED`. Support cancellation, retry/backoff, neighbour prefetch and memory-aware eviction. Keep a safety ring of chunks ready before fast driving. Show a graceful loading transition rather than a blank world.

Priority order: road/collision under the player; nearby terrain and water collision; nearby buildings/obstacles; near traffic and NPCs; near foliage/landmarks; far skyline; decorative micro-detail.

### LOD/HLOD
- LOD0: hero landmark, player vehicle and close hero buildings.
- LOD1: nearby world buildings and roadside props.
- LOD2: simplified medium-distance geometry.
- LOD3: merged blocks, silhouettes or impostors for far distance.
- HLOD: combine distant static buildings/tree groups, but never merge interactive objects that need independent behaviour.
- Use frustum culling; add occlusion culling when justified.
- Instance repeated trees, poles, streetlights, boundary posts, road markings and shop props.
- Use far-tree impostors and distant building silhouettes.

### Rendering baseline
Use a browser-compatible WebGL2 path. Do not require WebGPU to launch. Treat WebGPU as optional future work after real browser testing and a stable fallback. Use PBR materials with restrained lighting. Avoid many real-time shadow lights. Bake/static-light non-moving environments where possible. Use simplified shadows and reflections on mobile. Atmospheric fog and colour grading should improve depth, not hide poor geometry.

### Adaptive quality
Presets: Lite, Balanced, High and Ultra. As initial test ranges only: Lite internal render scale 0.55–0.75, reduced view distance, no real-time shadows, low texture mips and few NPCs; Balanced 0.75–0.9 with simple shadows; High 1.0 render scale when stable; Ultra high render scale, better texture variants and enhanced post-processing on capable desktops. Values are placeholders until measured. Dynamic resolution must use rolling frame-time averages, hysteresis and cooldown so it does not oscillate every few frames.

Reduce in this order when under budget: far foliage, shadow resolution, reflections, particles, distant NPC count, texture resolution, view distance and post-processing. Preserve road readability, vehicle silhouette, landmark shape, useful lighting and stable camera.

### Memory/resource rules
Stream compressed assets; do not load every district or all car interiors at startup. Reuse materials/geometries. Dispose GPU resources only when no chunk references them. Track texture/geometry/audio memory. Load interiors only on entry. Use texture atlases, KTX2/Basis after testing, GLB compression only with a decoder fallback, object pools and workers for heavy processing. Test long-session memory growth.

---

## 6. TECH STACK AND SOFTWARE ARCHITECTURE

Recommended stack:
- TypeScript for game logic and schemas.
- Three.js for 3D rendering and glTF loading.
- Rapier 3D for rigid bodies, collision and ray queries.
- Custom raycast-wheel controller using Rapier queries and controlled forces; do not assume the physics engine automatically provides a complete arcade vehicle controller.
- Vite for local development/build.
- React or another light UI layer only for menus/overlays if useful; keep real-time simulation outside React render cycles.
- Web Workers for GIS decoding, pathfinding precomputation and procedural generation.
- IndexedDB for saves/settings/cache; do not store world assets in LocalStorage.
- Optional server later for leaderboard/cloud save; first playable version must run without account/backend.

Main layers:
1. `app`: boot, config, scene orchestration, error handling.
2. `engine`: renderer, camera, clock, input, audio, resources.
3. `world`: coordinate system, chunks, terrain, roads, buildings, vegetation, water, landmarks.
4. `physics`: fixed-step world, collision layers, vehicle suspension, triggers.
5. `vehicles`: specs, rigs, parts, upgrades, handling and garage.
6. `traffic`: road graph, lanes, vehicle AI, signals and junctions.
7. `npcs`: agents, schedules, navigation, reactions and dialogue.
8. `gameplay`: missions, routes, discoveries and rewards.
9. `weather`: time, rain, fog, wind and surface wetness.
10. `ui`: HUD, map, garage, route planner, settings, photo mode.
11. `data`: geospatial manifests, localisation, asset catalogue and provenance.
12. `tools`: GIS conversion, Blender generation, validation and profiling.

Code standards: strict TypeScript; stable IDs; source data separated from runtime state; no monolithic `Game.ts`; test simulation without a renderer where possible; deterministic seeded procedural generation; runtime schema validation; error messages include chunk/asset/source IDs; comments explain non-obvious physics/coordinate math.

---

## 7. HOUSES AND RESIDENTIAL ARCHITECTURE — TOP ART PRIORITY

A Kerala roadside home must not be a generic box. It needs coherent massing, roof, veranda/sit-out, compound edge, entrance, windows, water/rain details, vegetation, driveway and a plausible relationship to lane and terrain. Use reusable procedural kits plus artist-authored hero variants near the player.

### Shared house anatomy
Foundation/plinth; wall mass; plaster/laterite/stone/concrete surface; pitched tile, metal-sheet or flat roof; ridge/eaves/fascia/gutters/downpipes; veranda and columns; doors/frames/shutters/grills/glazing; balcony/parapet/stair; compound wall/gate/pillars; car porch or scooter shelter; water tank/solar/dish/vent blocks; clothesline/pots/plantain/coconut/areca/jackfruit/flowering plants where ecologically suitable; drain/driveway/road setback; optional generic interior.

### Procedural parameters
Footprint, frontage/depth, floor count, roof family/pitch, eave length, wall material/colour, window layout, balcony probability, veranda depth, plinth height, compound type, garden density, parking, tank/solar probability, wear state and regional recipe. Randomise within a coherent recipe, not independently per component. Seed every building so it remains stable between visits.

### House families to author
**Traditional tiled-roof home:** compact or elongated footprint, clay/Mangalore-style tiles, deep eaves, warm plaster or laterite, shaded sit-out, timber-look fascia, simple shutter windows, raised plinth and planted courtyard. Include maintained, aged and renovated versions.

**Nalukettu/courtyard heritage home:** central courtyard or partial courtyard only where supported by references; several sloped roof wings, timber-column rhythm, shaded corridor, courtyard drainage and researched ornament. Do not imply every old Kerala house is a nalukettu. One hero sample may have a simple courtyard interior; most should be exterior-only.

**Tharavadu/large ancestral compound:** several roof wings, broad entrance, long compound wall, gate, mature trees and separate store/outbuilding. Any well-like prop must be appropriate and researched.

**Contemporary concrete village home:** reinforced-concrete visual language, flat or partly sloped roof, painted plaster, balcony, grillwork, porch, water tank, downpipe, tile accents and small garden. Include modest one/two/three-floor variants; not every home is a luxury villa.

**Modern villa:** asymmetric massing, overhangs, balcony, glass/metal rail, stone or wood-look cladding, covered car porch, landscaping and readable entrance. Simplify reflective windows for mobile.

**Coastal home:** compact weather-resistant form, shaded front, salt-aged paint, simple roof, practical drainage, coconut/yard context. Avoid portraying every coastal house as damaged or poor.

**Fisher-settlement home:** compact close-set plot, outdoor work area, non-blocking net-rack prop only where contextual, shaded porch, water storage and narrow-lane context. Respectful, non-stereotyped representation.

**Hill/high-range home:** steep rain-shedding roof, extended eaves, sloped foundation, retaining wall, timber/metal accents and mist-friendly material palette. Do not default to a European chalet style.

**Plantation bungalow:** wide veranda, elongated plan, pitched roof, terraced garden, retaining edge and outbuilding. **Estate housing:** modest repeatable units with controlled variation, shared paths and drainage; avoid exaggerated depictions.

**Apartment blocks:** low/mid/high-rise families, balcony bays, stair/elevator core silhouettes, rooftop tanks, parking, shared compound, floor modules and HLOD. **Row houses:** narrow shared frontage, two/three levels, compact balconies, small setbacks. **Mixed-use shop-house:** shop ground floor, residence above, shutter/sign band and separate stair access.

**Heritage urban house:** research-led period massing; arcades/verandas/shutters/plaster/roof only where locally accurate. Avoid generic colonial styling everywhere.

**Rural outbuilding:** storage shed, garden store, agricultural tool shed, pump shelter or workshop as static visual props. **School/tuition building:** classroom-window rhythm, shaded veranda, gate, courtyard, cycle parking, ramp and safe pedestrian frontage. **Small clinic:** clean entry, ramp, waiting shade, fictional name and parking.

**House under renovation:** existing shell plus scaffold, protective net, covered material stacks, temporary fence and progress-state variants. Construction is visual storytelling only, not an interactive hazardous-work tutorial.

### Age and maintenance states
New, well-maintained, lived-in, monsoon-weathered, recently repainted, renovation and fictional abandoned set-dressing. Subtle dampness, faded paint, tile variation and moss only where climate/shade justify it. Avoid excessive grunge. Check foundations on sloped terrain, roof eave/window intersections, gate-to-wall joins, drains, UVs, normals, collisions and floating props.

### Compound/roadside frontage
Laterite block wall, plaster wall, concrete panel, metal fence, chain-link, hedge, stone retaining wall, sliding/swing/wicket gate, open rural frontage, gate pillars, driveway culvert, steps, small ramp, fictional house-number tile, potted plants, boundary planting, parking pad and drainage channel. This frontage detail is a key ingredient of Kerala street identity.

### Interior policy
Most houses are exterior-only. Selected hero interiors may include entrance, living room, stair, kitchen/dining silhouette and a few generic rooms. Load through portals/occlusion when entered. Never recreate private real-world home interiors from web imagery.

---

## 8. SHOPS, COMMERCIAL BUILDINGS AND STREETSIDE BUSINESSES

A shop is not a blank box. It needs a convincing frontage: shutter, display/window, awning or rain cover, counter silhouette, shelves, exterior light, pavement edge, small steps or ramp, waste bin, utility box as a visual prop, signboard and nearby two-wheeler parking. Use fictional shop names unless permission is recorded.

### Shop library
1. **Chayakkada/tea shop:** compact frontage, awning, service counter, glass display, tea-glass/kettle silhouettes, benches and fictional menu. Morning/evening customer peaks; shutter opens before the busy period.
2. **Bakery:** warm display window, bread/cake silhouettes, takeaway counter and delivery crates. Morning and late-afternoon peaks.
3. **Provision store:** stacked goods, shelf silhouettes, rice/sack props, fridge shell, shutter and covered frontage. Owner occasionally arranges crates.
4. **Supermarket:** wider frontage, glass doors, trolley bay, parking strip and larger interior only in hero locations.
5. **Vegetable/fruit stall:** crates, canopy, produce colour blocks, weighing counter and display tables. Morning setup loop.
6. **Fish shop/market:** washable-looking tile, ice-box/crate props and drain channel. Clean, tasteful and non-graphic.
7. **Textile store:** display windows, mannequins, fabric colour blocks, bright interior and upper-floor facade.
8. **Mobile/electronics shop:** glass frontage, display rectangles, repair counter and fictional product labels.
9. **Hardware/building-material shop:** pipe racks, paint tins, tile samples, covered loading edge and safe stacked products.
10. **Auto/car service garage:** shutter, workshop bay, tool chest, tyre stack, waiting bench and fictional service sign. Repair animations are abstract, not a real repair tutorial.
11. **Tyre/battery shop:** tyre rack, inert battery displays and service sign.
12. **Pharmacy:** clean shopfront, generic reviewed sign, shelf silhouette and ramp. No medical advice simulation.
13. **Book/stationery shop:** notebook/school-supply shelves, counter and cycle parking.
14. **Flower shop:** buckets, garland display, canopy and event-day decorations.
15. **Electrical retail shop:** boxed goods, lamps and wire-spool props; all are inert visual props.
16. **Furniture showroom:** large glazing, chair/sofa/wardrobe silhouettes and loading door.
17. **Restaurant/café:** menu, canopy, tables, kitchen exhaust silhouette, takeaway counter and delivery parking.
18. **Hotel/lodge:** lobby window, entrance canopy, balcony rhythm, parking and fictional brand.
19. **Bank exterior:** institutional frontage, non-interactive ATM vestibule prop, ramp and security lighting. No real transactions.
20. **Fuel station:** canopy, pump silhouettes, fictional price board, forecourt and convenience shop. Fuel is only a simple game resource.
21. **Travel/tour operator:** route poster with fictional route details, luggage props and local map display.
22. **Bus-stand kiosk:** ticket/info window, route board, roof, bench and queue rail.
23. **Coir/handloom/craft shop:** regionally researched product display, shelves and workshop window.
24. **Homestay reception:** small entrance, visitor desk, veranda, luggage rack and garden.
25. **Small roadside workshop:** corrugated roof, bench, tool silhouettes, storage shelf and service yard.

### Street composition
Use block-level rhythms: single-storey shops; residence-over-shop; narrow two-floor mixed use; arcades where researched; market streets with awnings; newer commercial blocks; bus-stand retail clusters; waterfront markets; village-junction clusters. Avoid copy-paste repetition. Signs must use valid Malayalam/English Unicode, reviewed text and fonts licensed for redistribution. Procedural fake shops use fictional names; never generate defamatory or offensive sign text.

---

## 9. ROADS, DRAINS, BRIDGES AND ROAD FURNITURE

Roads are a hero system. Keep the road graph (navigation) separate from render meshes. Each segment needs width, surface, lane count, direction, grade, curvature, shoulder, verge, drain, markings, context speed metadata, junction links and provenance. Respect left-side traffic. Do not infer legal limits from road class alone; use verified values or conservative fictional gameplay values.

### Road families
- divided highway and service-road corridors where mapped;
- state highways and district connectors;
- town arterials and market streets;
- village connectors and narrow residential lanes;
- coastal roads and beach approaches;
- paddy-field and backwater bund roads;
- tea/plantation access roads;
- mountain hairpins and forest-edge roads;
- tourist approach roads;
- industrial/port access roads;
- estate roads and permitted gravel tracks.

### Surface families
New dark asphalt, faded asphalt, patched asphalt, rough asphalt, concrete, pavers, laterite/gravel, compact earth and wet variants. Keep the physics collision surface smooth; visual cracks/potholes must not create hidden spikes. Use puddle decals/normal maps on mobile and optional reflections on desktop. Do not put standing water everywhere.

### Geometry requirements
Preserve mapped road polylines; use controlled splines for authored routes. Build cross-section geometry for road crown/camber, lane surface, shoulder, kerb, verge and drain. Provide T/Y/four-way/roundabout/merge/bridge/level-crossing junction templates. Adjacent segments must share height logic and avoid seams. Markings depend on road attributes; do not place highway lines on a tiny village lane. Bridges, culverts and retaining walls must align with terrain and water.

### Kerala roadside details
Shallow open drains; drain covers; driveway culverts; laterite retaining walls; compound gates; poles; streetlights; signboards; bus shelters; researched heritage markers; tea-shop benches; rain shelters; kilometre markers; guardrails at steep drops; reflective posts; convex mirrors at blind bends; culvert parapets; footpaths in dense settlements; small road-edge plants; and parked scooters/cycles. Use contextual placement, not random scattering.

### Bridge kit
Concrete road bridge, canal bridge, river bridge, estuary bridge, hill culvert, railway overbridge and underpass. Model deck, parapet, pier, approach ramps, drain, expansion-joint visual line and water collision. Do not create open navigable water where a mapped feature is a culvert or closed channel. Smooth physics across bridge joints.

---

## 10. POWER, TELECOM, STREETLIGHTS AND STREET INFRASTRUCTURE

These are visual world assets, not an operational electrical-network simulator. Use fictional utility labels. Do not expose a real grid topology or offer interaction that implies electrical equipment is safe to touch.

### Pole types and components
Concrete distribution pole; taller road-crossing pole; older wooden pole only where researched; metal streetlight pole; heritage-style streetlamp; high-mast light; telecom monopole/tower silhouette; compact service pole. Components include base collar, tapered shaft, fictional number plate, cross-arm silhouette, simplified insulator shapes, cable attachment points, light bracket, luminaire housing, generic junction-box prop and ground collar.

### Visual cable categories
Distribution-line silhouette, service drop, telecom/fibre cable, streetlight cable and bundled street cable. Use spline/tube meshes with subtle sag between supports, but simplify cable count and thickness at distance. Disable cable collision. Never create grid sabotage or realistic repair tasks.

### Cabinets and transformers
Use non-interactive silhouettes for generic distribution equipment, street-side cabinets and telecom cabinets only where a public map or art direction justifies them. Generic warning decal; no accessible interiors or real operating procedures. Add a safety barrier where visually appropriate.

### Streetlights and other objects
LED head, older sodium-like fixture only where supported by reference, decorative heritage lantern, bus shelter, signposts, kilometre marker, traffic signal, pedestrian signal, bollard, guardrail, drainage cover, public bin, road mirror and service cabinet. For night rendering, use baked pools/emissive materials or a few pooled near-player lights; never one real-time light per pole.

---

## 11. RAILWAYS, TRAINS AND LEVEL CROSSINGS

Use only railway data whose reuse licence permits distribution. Railway features are visual/game-world content, not a train-operation simulator. Do not encourage trespassing or unsafe behaviour.

### Rail asset kit
Track centreline, rails, sleepers, ballast, drainage, overhead-electrification silhouettes where appropriate, masts, simplified gantries, signal posts, station buildings, platforms, footbridges/underpasses, shelters, benches, platform signs, fencing, level-crossing gates, road markings and warning lights. Use normal public-map information; avoid publishing sensitive operational data.

### Train assets and schedules
Create fictional unbranded passenger/commuter/intercity/freight silhouettes unless a licensed model is used. Modular coaches: body, doors, windows, bogie silhouettes, underframe, couplers and front car. Distant trains use low-poly sets. A spline schedule moves trains through the world. At a crossing: warning light/sound, gate closes, train passes, clear condition is verified, then gate opens. Traffic and NPCs stop behind a line; the player cannot earn rewards for crossing a closed gate. Station passengers use capped, abstract routines. Only use original or licensed announcements/audio.

---

## 12. TERRAIN, TREES, PLANTATIONS, SEA AND WEATHER

### Terrain and vegetation
Use a permitted DEM to preserve ridges, valleys and broad slope relationships. Add higher detail near hero locations; keep chunk edges continuous. Build ecology-aware families: coconut, areca, banana/plantain, jackfruit, mango, rain tree, banyan, teak, rubber plantation, tea bush rows, coffee shade trees, pepper supports, cardamom shade, paddy grass, mangroves where mapped, coastal scrub, bamboo, verified high-range trees, ferns, shrubs, hedges and garden plants. Do not place every species everywhere. Use instancing, far impostors, simple collision and limited wind animation.

### Water types
Arabian Sea, backwater, lake, river, canal, reservoir, pond and drainage water. Follow mapped shore polygons when available. Water needs coherent Kerala coast orientation, backwater channels, paddy edges, bund roads, bridges, jetties and estuaries. Add ripples/foam/mud only where appropriate. Reflections scale by graphics tier. Prevent vehicles entering protected pedestrian beach areas.

### Weather and monsoon
Sun, cloud, drizzle, monsoon rain, heavy rain, post-rain clearing, hill mist, coastal haze and wind. In-game weather is deterministic unless a permitted live provider is clearly integrated. Rain details: eave runoff, wet road response, saturated vegetation, believable puddles, vehicle wipers/droplets, umbrellas/raincoats, shelter-seeking NPCs, cautious traffic and local visibility changes. Do not make rain a random control failure.

---

## 13. VEHICLES, GARAGE AND UPGRADES

Use original fictional makes/models. Do not use unlicensed badges, exact proprietary designs or factory CAD. A licensed vehicle model may be integrated with its licence recorded.

### Vehicle classes
Compact hatchback, sport hatch, sport sedan, grand-tourer, sports coupe, hypercar, convertible, compact/family/performance SUV, utility SUV, pickup, people mover, delivery van, classic-inspired coupe, electric performance sedan and electric compact SUV.

### Fictional starter collection
`Aether S1` sport coupe; `Monsoon GT` grand tourer; `Kaveri RS` sport sedan; `Malabar X` performance SUV; `Coastline EV` electric sedan; `Highrange 4X` utility SUV; `Pepper R` roadster; `Backwater Touring` family SUV; `Vega Sprint` compact hatch; `Crestline Hyper` hypercar. Names are provisional—run trademark checks before release.

### Vehicle rig
`vehicleRoot → chassis → body → interior → doors → mirrors → glass → lights → bumpers → aeroParts`. Four wheel groups: `wheelFL`, `wheelFR`, `wheelRL`, `wheelRR`, each with `wheelPivot`, `wheelMesh`, `rimMesh`, `brakeMesh`. Add suspension anchors, steering pivots, camera anchors, exhaust-effect anchors, brake-light groups and collision proxy. Keep names stable.

### Data-driven vehicle spec
Mass, dimensions, centre of mass, wheelbase, track width, wheel radius, suspension length/stiffness/damping, steering limit/speed, torque curve, gearing/automatic shifts, drivetrain, differential behaviour, tyre friction, brake strength, drag, optional downforce, assist settings and fictional fuel/energy capacity. Mark fictional values clearly.

### Upgrade slots
Tyres (touring/road/wet/performance/mixed-surface game presets); suspension (comfort/balanced/sport); brakes; powertrain; transmission response; differential tuning; drivetrain only when the vehicle supports it; aero (splitter/spoiler/diffuser); weight package as a game abstraction; wheels/finishes; paint (solid/metallic/pearl/matte); original liveries; interior trim/seats/steering wheel; and lights. Each upgrade explains the change and trade-off (grip vs comfort, power vs stability, aero vs top speed). Avoid “all stats improve” design. Save per-car tune and provide reset-to-stock.

### Damage and audio
Cosmetic dirt/scratches and mild non-graphic visual damage only; no injury simulation. Collisions are forgiving and offer reset/recovery. Use original/licensed engine loops, RPM layers, throttle, gear transitions, tyre roll, road surface, wind, suspension, indicator, wiper, door and horn. Do not sample copyrighted game/movie audio.

---

## 14. VEHICLE PHYSICS AND CONTROLS

Use a fixed physics timestep with accumulator/interpolation; separate physics from render ticks. A chassis rigid body is supported by four raycast/shape-cast wheel contacts. Apply suspension and tyre forces at wheel contact points. Do not use one large box collider that floats above the road.

For each wheel: cast from suspension anchor; compute compression; apply spring and damping force along suspension axis; determine contact normal and wheel velocity; estimate longitudinal/lateral slip; apply tyre force within a friction limit; rotate visual wheel using angular velocity; steer front wheels; support axle-specific tuning. Clamp force ranges and visualise debug arrows.

Surface friction varies by dry asphalt, rough asphalt, wet asphalt, concrete, gravel, earth and grass. Coefficients are game-tuned, not claims about real tyres. Wet grip changes gradually and consistently. Avoid random loss of control. Implement torque curve, RPM estimate, automatic shift logic and optional manual shift. Separate throttle, engine braking and brake curves. Add optional traction/stability assists.

Steering is speed-sensitive: more steering at low speed, less at high speed; smooth input and return-to-centre. Collision surface must be separate from visual cracks/markings. Junctions, bridge joints, ramps and speed tables must not cause hidden impulses. Car should not snag on decorative curbs.

### Cameras and input
Third-person chase camera with spring smoothing; optional hood, cockpit and cinematic orbit. Avoid clipping. Provide camera shake slider and reduced-motion setting. Desktop: WASD/arrows, space for an optional parking/hand brake, C camera, R reset, M map, Esc pause; remappable. Mobile: steering wheel or left/right buttons, throttle/brake touch zones, camera and pause; tilt steering optional. Controller support through Gamepad API. Show tutorial overlays.

### Physics QA courses
Automated proving-ground scenes: acceleration straight, braking lane, slalom markers, wet skid pad, rough road, steep hill, banked curve, suspension bump and parking lot. Record speed, yaw, lateral slip, wheel contact, chassis roll, braking distance and frame-time. These are game QA metrics, not real driving advice.

---

## 15. CHARACTERS AND NPC TYPES

Characters should be fictional and non-identifiable. Use modular appearance and animation archetypes, with respectful variety and no stereotyping based on religion, caste, ethnicity, disability, class or profession.

### Character groups
- pedestrians travelling between homes, shops, work, school and stops;
- families/friend groups;
- tourists with bags/cameras/maps;
- shopkeepers and tea-shop customers;
- market vendors arranging stalls;
- delivery riders/cyclists;
- bus passengers, generic drivers and conductors;
- auto/taxi drivers;
- road-maintenance/construction workers in safe visual animations;
- generic students in age-appropriate background settings;
- elderly pedestrians with slower movement and safe route choices;
- wheelchair users and mobility-aid users on accessible routes;
- joggers, walkers and cyclists;
- friendly traffic wardens;
- railway passengers/platform staff as abstract background agents;
- wildlife only where ecologically appropriate.

### Appearance
Use configurable body proportions, skin-tone range, hairstyles, outfit palettes, accessories, footwear and age bands. Avoid extreme body stereotypes. Wardrobe may include everyday shirts/trousers, saree, salwar/kameez, mundu, kurta, raincoat, uniforms and casual clothes in varied styles/colours. Do not infer identity from clothes. Use generic faces and never recreate a real person.

### Animation library
Idle, look-around, walk, fast walk, turn, stop, step aside, wave, point, talk, carry bag, sit/stand, enter/exit a vehicle, open a shop shutter, arrange items, hand over a parcel, wait at bus stop, board/alight, cross at a designated crossing, open umbrella, sweep storefront, push bicycle and simple safe construction-loop animations. Use blending; simplify skeleton/animation for distant crowds.

### Navigation
Use navmesh or waypoint graphs in pedestrian areas and safe crossing links. NPCs must not walk through walls, vehicles, rail tracks or fenced private areas. Path cost considers ramps, stairs, footpaths, shade, crowding and weather. Reroute around blockages.

---

## 16. NPC PERSONALITY, ATTITUDE, REACTIONS AND MEMORY

Each nearby NPC has role, schedule, current task, fictional home/work/interest anchors, preferred paths, personality sliders, mood, short-term event memory, perception radius and update tier. Do not simulate private real-world identities or sensitive personal traits.

### Personality variables
Friendliness, patience, talkativeness, punctuality, curiosity, caution, helpfulness and local familiarity. These are behaviour parameters, not identity labels. Never assign personality from appearance/community. They affect dialogue tone and timing, not discrimination or harassment.

### State machine
`OFFSCREEN → SCHEDULED → TRAVELLING → ARRIVED → WORKING_OR_LEISURE → SOCIAL_INTERACTION → TRANSITION → BACKGROUND_SIM/DESPAWNED`.
A shopkeeper opens a shutter, prepares counter, serves customers, tidies, closes and leaves. A commuter walks to a stop, waits, boards a bus, then becomes an abstract passenger.

### Perception
Use low-cost local awareness: distance, line of sight, movement direction, speed context, sound-event class and task state. Full perception only for nearby important agents. Distant crowds use aggregate schedules.

### Event reactions
- Player approaches calmly: glance, short greeting, continue task or offer contextual help.
- Player stops nearby: optional interaction prompt if NPC is free.
- Brief horn: nearby road users glance or pause. Repeated horn may produce mild annoyance and a short polite request; they then resume. Do not make everyone panic.
- Vehicle approaches too closely at low speed: pedestrian steps to a safe area, waits, then resumes.
- Near miss: brief non-graphic startled animation; nearby traffic brakes/gives space; gentle “Please drive carefully” hint. No injury or graphic aftermath.
- Player blocks shop entrance: shopkeeper politely requests space; navigation reroutes.
- Player parks in an obvious no-parking area: fictional warden gives a mild in-game warning, not real legal advice.
- Player completes delivery: NPC thanks the player and updates objective.
- Player photographs a landmark: visitors continue routines; one can move slightly if obstructed.
- Rain starts: pedestrians seek shelter/use umbrellas or raincoats; shopkeepers pull awnings; traffic becomes cautious.
- Train approaches: traffic/NPCs wait behind marked line until the train has cleared.
- Local event starts: crowds rise only in designated spaces; accessibility routes remain open.
- Fictional power outage: street lighting shifts to ambient/backup state; NPCs remain calm; no electrical-danger gameplay.

### Memory and forgiveness
Remember only a few recent gameplay interactions: greeted, helped, delivered, blocked path, repeated horn, ignored request. Attitude decays toward neutral over in-game time. Do not create permanent hostility for a minor mistake. Provide clear feedback, cooldowns and forgiveness.

### Dialogue
Short original Malayalam/English dialogue first; add Hindi/Tamil after native review. Use subtitles and text-speed settings. Topics: public directions, fictional shop opening time, handoff, route suggestion, weather, greeting, traffic courtesy and researched public-place trivia. Never make unverified claims about a real business. Do not generate broken Malayalam glyphs or offensive text.

### NPC simulation budget
- Hero: full animation, perception, dialogue and interaction.
- Near: simplified animation, no full dialogue, lower update rate.
- Crowd: instanced silhouettes/aggregate counts, no individual decision-making.
Use pooling, spawn caps and seeded schedules.

Decision priority: collision avoidance/safety > task > schedule > social event > idle variation. A social gesture must never override avoiding a vehicle. On blocked path, wait or reroute; never walk through obstacles. Avoid infinite reaction loops.

---

## 17. TRAFFIC AND PUBLIC TRANSPORT

Build a directed road graph with segments, lanes, junction connectors, legal turn choices, signal states and route costs. Use A* or another tested pathfinder. Stable node IDs must survive chunk borders. Dynamic closures change edge cost and notify route followers.

Traffic types: fictional cars, hatchbacks, SUVs, taxis, auto-rickshaws, generic state-style buses with original unbranded liveries, fictional private buses, school buses, delivery vans, small trucks, bicycles, motorcycles and scooters. Do not use real brand marks without permission.

Driving AI follows left-side traffic, context-appropriate lane discipline, safe following distance, turn indicators, smooth speed, junction yielding, pedestrian crossings and level-crossing stops. Avoid default reckless behaviour. Mild imperfections are permitted only if predictable and safe.

Buses follow fictional routes initially, stop inside designated stop zones, allow short boarding animation, dwell, depart and avoid blocking junctions. Autos wait at public pickup zones; taxis use safe pull-over bays. Do not reproduce real booking systems or collect the player's location.

Signals need explicit phase/state logic and pedestrian states. Prevent deadlocks with junction reservations/conflict zones and safe recovery. Debug overlays show lane IDs, targets and reservations. Use low-frequency updates for distant traffic.

Road incidents remain low-stakes/non-graphic: a vehicle with hazards pulled over, roadwork barrier, slow tractor, queue or a harmless object on the road. Player may wait or reroute; no severe crash recreation.

---

## 18. IN-GAME CONSTRUCTION AND WORLD CHANGES

A construction site has fictional project ID, stage, progress schedule, delivery/event triggers, worker loops, boundary, safety barriers, material piles, scaffold state, optional crane silhouette, lighting and completion state. No real private permit data unless there is a verified open licence.

Stages: `PROPOSED → SITE_PREPARATION → FOUNDATION_VISUAL → STRUCTURE_FRAME → WALLS → ROOF_OR_SLAB → SERVICES_VISUAL → FACADE → LANDSCAPING → COMPLETED`.
Each stage visibly changes assets. Use in-game time and deterministic milestones. Player can revisit after a few game days to see progress.

Assets: temporary fence, caution tape, pedestrian diversion, cones, signboard, covered materials, sand/aggregate piles, brick/paver pallets, scaffold modules, safety netting, wheelbarrow, cement mixer as a non-interactive prop, site office container, delivery truck, worker silhouettes and debris bins. Do not create interactive hazardous-work instructions.

Road resurfacing/drain repair can close a lane with clear barriers and a detour. Traffic alternates or reroutes. When event finishes, surface may look renewed. This is fictional scheduling, not real current roadwork. Persist stage in save data; offscreen sites update from elapsed in-game time rather than simulating every worker.

---

## 19. TOURIST SPOTS — HERO ENVIRONMENTS

Tourist locations need much higher art budget than ordinary procedural homes. Each should have a recognisable silhouette, arrival sequence, approach road, parking/transport edge, public viewpoint, terrain, plants, water if relevant, ambient sound and short discovery content.

For every hero destination create: verified public coordinates/source record; broad orientation/terrain; key landform/building silhouette; researched material palette; access road/path; public-access boundary; viewpoints; day/night/weather variants; NPC cap/schedule; photo-mode framing; local ambience; performance LODs; concise reviewed info card with source citations; approximation note.

**Coastal package:** sea horizon, coast orientation, beach gradient, verified rocky outcrops, sand, retaining edges, promenade, benches, lights, shops, parking, public paths and wave/weather variants. Keep vehicles out of protected pedestrian zones.

**Backwater package:** channel network, paddy edges, bund roads, jetties, original boat/houseboat models, coconut/areca, bridge clearance, village frontage and humid haze. Do not place jetties inland or make waterways disconnected.

**High-range package:** ridge profile, plantation rows, winding road, retaining wall, fog, roadside barriers, viewpoint pull-off, shops, estate buildings and forest transition. Avoid identical tree carpets.

**Fort/heritage package:** researched walls, silhouette, public-access gate, courtyard only where verified, approach street and signage. Respect protected/restricted areas; do not invent inaccessible interiors.

**Waterfall/forest package:** accurate broad topography, water/rock silhouette, vegetation layers, safe viewpoints, footpath and sign. Block unsafe cliff access; never create dangerous stunts/challenges.

---

## 20. WEATHER, DAY/NIGHT AND SOUND

Use a coherent sun path and distinct dawn, morning, midday, golden hour, sunset, blue hour and night. Shops/light windows switch on by schedule. Blend weather, do not pop. Add cloud, drizzle, monsoon rain, fog/mist, hill haze and coastal wind. Weather is game-simulated unless a permitted real-time provider is explicitly integrated.

Audio zones: coastal surf/wind; backwater birds/boat ambience; low-balanced town traffic; tea-shop chatter; market ambience; rain on roof; hill wind; forest insects/birds; station ambience; flowing water and construction hum. All samples original/licensed. No copyrighted songs or movie dialogue.

Vehicle layers: idle, RPM/throttle, gear, exhaust, tyre roll, surface hiss/crunch, wind, cabin filtering, indicator, wiper, door, horn and suspension bump. Blend by distance/camera; pool sources and limit active layers on mobile.

---

## 21. UI, MAP, GARAGE AND ACCESSIBILITY

HUD: speed, gear, route/distance, minimap/compass, objective, weather/time, optional driving-assist indicator and contextual interaction hint. World map: districts, towns, roads, tourist POIs, discoveries, garages, services, route and player marker. Use the game's own licensed vector data, not an unlicensed live map embed. Mark regions that are not yet detailed honestly.

Garage: vehicle cards, 3D preview, paint, wheel selection, upgrades, tuning comparisons, handling profile, reset and save slots. Show trade-offs in clear language. Accessibility: remappable controls, touch-size options, subtitles, language selector, contrast, reduced-motion, camera-shake/audio sliders, colour-independent signal states, text scaling and driving assists. English and Malayalam UI minimum, with reviewed translations in localisation files.

---

## 22. SAVE AND OFFLINE-FIRST DESIGN

Use IndexedDB for save slots, settings, local discoveries, route records, owned vehicles, tunes, paint, mission progress, construction-stage changes and time/weather preferences. Use versioned migrations and quota-error handling; never silently erase progress. Provide guest mode. Cloud sync is optional and opt-in.

---

## 23. PROJECT FOLDER TREE

```text
nattuverse-kerala/
  README.md  MASTER_PROMPT.md  DATA_SOURCES.md  LICENSES_AND_ATTRIBUTION.md
  CHANGELOG.md  package.json  tsconfig.json  vite.config.ts
  public/
    fonts/ ui/ audio/ manifests/
      districts.json world-chunks.index.json vehicles.index.json
      landmarks.index.json asset-catalog.json
  src/
    main.ts
    app/{GameApp.ts,BootSequence.ts,AppConfig.ts}
    engine/{Renderer.ts,RenderQualityController.ts,GameClock.ts,InputManager.ts,CameraRig.ts,AudioManager.ts,ResourceManager.ts,FloatingOrigin.ts}
    world/{WorldManager.ts,ChunkManager.ts,ChunkManifest.ts,CoordinateSystem.ts,TerrainBuilder.ts,RoadGraph.ts,RoadMeshBuilder.ts,BuildingSpawner.ts,VegetationSpawner.ts,WaterSystem.ts,LandmarkManager.ts,ConstructionSimulation.ts}
    physics/{PhysicsWorld.ts,CollisionLayers.ts,VehiclePhysics.ts,WheelSuspension.ts,SurfaceFriction.ts,PhysicsDebug.ts}
    vehicles/{VehicleRegistry.ts,VehicleConfig.ts,VehicleRig.ts,VehicleController.ts,VehicleAudio.ts,UpgradeSystem.ts,GarageService.ts}
    traffic/{TrafficManager.ts,TrafficAgent.ts,LaneGraph.ts,JunctionController.ts,TrafficSignals.ts,TrainSchedule.ts,CrossingController.ts}
    npcs/{NPCManager.ts,NPCProfile.ts,NPCStateMachine.ts,NPCPerception.ts,NPCSchedule.ts,NPCNavigation.ts,NPCReactionSystem.ts,DialogueService.ts,CrowdLOD.ts}
    gameplay/{MissionManager.ts,RouteManager.ts,DiscoverySystem.ts,PhotoMode.ts,RewardSystem.ts}
    weather/{WeatherManager.ts,DayNightCycle.ts,RainSystem.ts,SurfaceWetness.ts}
    ui/{HUD.ts,PauseMenu.ts,WorldMap.ts,GarageUI.ts,SettingsUI.ts,LoadingScreen.ts}
    data/{schemas/,repositories/,localization/,validation/}
    styles/
  tools/
    gis/{README.md,clip_kerala.py,validate_layers.py,build_road_graph.py,build_chunk_manifests.py,build_vector_tiles.py}
    blender/{make_house_kits.py,make_shop_kits.py,make_road_props.py,make_vehicle_variants.py,export_glb.py}
    validation/{validate_glb.py,validate_manifest.py,check_attribution.py}
  data-authoring/{source-layers/,processed/,landmarks/,districts/,chunk-config/}
  assets/{vehicles/,buildings/,shops/,roads/,poles-and-lights/,railways/,vegetation/,landmarks/,characters/,textures/,audio/}
  tests/{unit/,integration/,performance/,browser/}
  docs/{ARCHITECTURE.md,DATA_PIPELINE.md,VEHICLE_PHYSICS.md,NPC_AI.md,ART_GUIDE.md,PERFORMANCE_BUDGETS.md,PHASE_STATUS.md}
```

---

## 24. DATA TYPES AND IMPLEMENTATION EXAMPLES

### District metadata
```ts
export interface DistrictRecord {
  id: string;
  name: string;
  officialName: string;
  boundaryAsset: string;
  regionProfile: string;
  landmarkIds: string[];
  chunkIndex: string;
  dataCompleteness: { roads: number; buildings: number; railways: number; water: number; landmarks: number };
  sourceRefs: string[];
  lastReviewed: string;
}
```

### Provenance
```ts
export type SourceKind = "official" | "open-map" | "licensed-reference" | "artist-authored" | "procedural";
export interface Provenance {
  sourceKind: SourceKind;
  sourceName: string;
  sourceUrl?: string;
  sourceId?: string;
  acquiredAt?: string;
  sourceVersion?: string;
  licenseId: string;
  attributionText: string;
  confidence: "verified" | "high" | "medium" | "low";
  isApproximation: boolean;
}
```

### World chunk manifest
```ts
export interface WorldChunkManifest {
  id: string;
  districtId: string;
  boundsMeters: [number, number, number, number];
  terrain?: string;
  roadGraph: string;
  buildingInstances: string;
  propInstances: string;
  vegetationInstances: string;
  poiIds: string[];
  trafficSpawners: string[];
  npcZones: string[];
  audioZones: string[];
  lodAssets: string[];
  estimatedMemoryMb: number;
  provenanceRefs: string[];
}
```

### Vehicle specification
```ts
export interface VehicleSpec {
  id: string;
  displayName: string;
  class: "hatch" | "sedan" | "coupe" | "hypercar" | "suv" | "roadster" | "van" | "ev";
  glb: string;
  massKg: number;
  dimensionsM: { length: number; width: number; height: number };
  wheelbaseM: number;
  trackM: { front: number; rear: number };
  wheelRadiusM: number;
  centreOfMassM: [number, number, number];
  powertrain: "fwd" | "rwd" | "awd" | "ev";
  handlingProfile: string;
  upgradeSlots: string[];
  cameraAnchors: Record<string, [number, number, number]>;
}
```

### NPC profile
```ts
export interface NPCProfile {
  id: string;
  archetype: string;
  outfitId: string;
  voiceSet?: string;
  scheduleId: string;
  personality: { friendliness: number; patience: number; talkativeness: number; caution: number; helpfulness: number };
  homeAnchor?: string; // fictional anchor only, never a real person's home
  workAnchor?: string;
  updateTier: "hero" | "near" | "crowd";
}
```

### Chunk manager skeleton
```ts
export type ChunkState = "unrequested" | "queued" | "fetching" | "decoding" | "instantiating" | "ready" | "evicting" | "evicted";
export interface ChunkRuntime {
  id: string; state: ChunkState; priority: number; lastUsedAt: number;
  estimatedMemoryMb: number; abort?: AbortController; root?: THREE.Group;
}

export class ChunkManager {
  private chunks = new Map<string, ChunkRuntime>();
  constructor(private scene: THREE.Scene, private budgetMb: number) {}
  async request(id: string, priority: number): Promise<void> {
    const old = this.chunks.get(id);
    if (old?.state === "ready" || old?.state === "fetching") return;
    const chunk: ChunkRuntime = old ?? { id, state: "unrequested", priority, lastUsedAt: performance.now(), estimatedMemoryMb: 0 };
    chunk.priority = Math.max(chunk.priority, priority);
    chunk.state = "fetching";
    chunk.abort = new AbortController();
    this.chunks.set(id, chunk);
    try {
      const res = await fetch(`/world/chunks/${id}.json`, { signal: chunk.abort.signal });
      if (!res.ok) throw new Error(`Chunk ${id}: HTTP ${res.status}`);
      chunk.state = "decoding";
      const raw: unknown = await res.json(); // validate with runtime schema
      chunk.state = "instantiating";
      const root = await this.instantiateChunk(raw);
      chunk.root = root; this.scene.add(root);
      chunk.state = "ready"; chunk.lastUsedAt = performance.now();
      await this.enforceBudget();
    } catch (err) {
      chunk.state = "evicted";
      if ((err as Error).name !== "AbortError") console.error(`Chunk ${id} failed`, err);
      if ((err as Error).name !== "AbortError") throw err;
    }
  }
  private async instantiateChunk(_manifest: unknown): Promise<THREE.Group> {
    // Validate; load only referenced assets; instance repeated props;
    // create collision proxies in a worker when practical.
    return new THREE.Group();
  }
  private async enforceBudget(): Promise<void> {
    // Evict least-recently-used non-protected chunks; dispose shared assets by reference count.
  }
}
```

### Adaptive quality profile sketch
```ts
export interface QualityProfile {
  id: "lite" | "balanced" | "high" | "ultra";
  pixelRatioCap: number; viewDistance: number;
  shadowQuality: "off" | "low" | "medium" | "high";
  maxHeroNpcs: number; maxTrafficVehicles: number;
  foliageDensity: number; reflectionMode: "off" | "cheap" | "high";
}
export const QUALITY_PROFILES: Record<QualityProfile["id"], QualityProfile> = {
  lite: { id: "lite", pixelRatioCap: 0.75, viewDistance: 900, shadowQuality: "off", maxHeroNpcs: 4, maxTrafficVehicles: 8, foliageDensity: 0.25, reflectionMode: "off" },
  balanced: { id: "balanced", pixelRatioCap: 1, viewDistance: 1400, shadowQuality: "low", maxHeroNpcs: 8, maxTrafficVehicles: 16, foliageDensity: 0.5, reflectionMode: "cheap" },
  high: { id: "high", pixelRatioCap: 1.25, viewDistance: 2200, shadowQuality: "medium", maxHeroNpcs: 14, maxTrafficVehicles: 28, foliageDensity: 0.75, reflectionMode: "cheap" },
  ultra: { id: "ultra", pixelRatioCap: 1.75, viewDistance: 3500, shadowQuality: "high", maxHeroNpcs: 24, maxTrafficVehicles: 45, foliageDensity: 1, reflectionMode: "high" },
};
```
These numbers are starting placeholders, not guarantees. Measure real frame time and memory on actual devices, then adjust.

### NPC reaction resolver sketch
```ts
export type WorldEvent =
  | { type: "PLAYER_APPROACH"; distance: number; speed: number }
  | { type: "HORN"; intensity: "brief" | "repeated"; distance: number }
  | { type: "NEAR_MISS"; distance: number; relativeSpeed: number }
  | { type: "RAIN_STARTED"; intensity: number }
  | { type: "PLAYER_HELPED"; taskId: string };
export type NPCReaction =
  | { action: "glance"; duration: number }
  | { action: "step_to_safe_area"; duration: number }
  | { action: "brief_complaint"; dialogueKey: string }
  | { action: "seek_shelter"; targetId?: string }
  | { action: "thank_player"; dialogueKey: string }
  | { action: "continue_task" };
export function resolveNPCReaction(event: WorldEvent, traits: { patience: number; friendliness: number; caution: number }): NPCReaction {
  switch (event.type) {
    case "PLAYER_APPROACH": return event.speed > 8 && event.distance < 4
      ? { action: "step_to_safe_area", duration: 1.2 }
      : { action: "glance", duration: 0.5 };
    case "HORN": return event.intensity === "repeated" && traits.patience < 0.45
      ? { action: "brief_complaint", dialogueKey: "npc.traffic.polite_request" }
      : { action: "glance", duration: 0.6 };
    case "NEAR_MISS": return { action: "step_to_safe_area", duration: 1.4 };
    case "RAIN_STARTED": return event.intensity > 0.4 ? { action: "seek_shelter" } : { action: "continue_task" };
    case "PLAYER_HELPED": return { action: "thank_player", dialogueKey: "npc.thanks.help" };
  }
}
```
These are patterns, not a completed system. Add tests for event edges, cooldowns, task conflicts, path failures and update throttling.

---

# APPENDIX A — DISTRICT-BY-DISTRICT ART AND PRODUCTION CARDS

These cards define art direction and production checks, not a claim that all settlements in a district look the same. Each district has urban, suburban, rural and landscape variation. Verify the exact place, route and landmark location before modelling.

## A1. Thiruvananthapuram district
**Landscape palette:** capital-city street canyons, coastal roads, rocky shore, sandy beach edges, backwater pockets, suburban greenery and foothill transitions. The skyline should move gradually from dense urban blocks to lower suburban homes and greener outer roads. Avoid making the entire district a beach scene.

**Architecture kit:** mid-rise commercial blocks, mixed-use shop-house rows, modern apartments, small concrete homes, tiled-roof older houses in selected older neighbourhoods, civic buildings, school compounds, hospital/clinic exteriors and coastal settlement homes. Urban plots have tighter setbacks and service clutter; suburban plots may have larger compounds and gardens.

**Road/utility kit:** multilane urban approaches, busy junctions, bus stops, footpaths where mapped, traffic signals, retaining edges, coastal shoulders, storm drains, overhead utility lines and streetlights. Keep signs and lane markings tied to actual road context.

**Vegetation/audio:** avenue trees, coconut palms near appropriate coastal areas, tropical gardens, hill vegetation, city traffic bed, coastal wind and local rain ambience.

**Hero candidates:** Kovalam, Varkala, Ponmudi, Shankhumugham, Veli and East Fort heritage context. Each requires its own location fact sheet and public access review.

**NPC/traffic:** office commuters, school traffic, bus users, auto/taxi activity, beach visitors and town shoppers. Use high traffic density only in a few active nodes; keep outer roads quieter.

**Pilot chunks:** one dense commercial street, one residential lane, one coast approach and one hill-road sample. Build different lighting/material treatment for urban concrete versus humid coastal foliage.

## A2. Kollam district
**Landscape palette:** Ashtamudi water edge, harbour/coastal frontage, compact trade-town streets, bridges, river/lake approaches, forested routes and waterfalls. The water network and settlement relationship are more important than simply scattering water planes.

**Architecture kit:** lakeside homes, compact town shopfronts, older trading-street buildings, modern concrete homes, seafood/market storefronts, small warehouses, coastal houses and resort/homestay exteriors. Vary street width and frontage depth.

**Road/utility kit:** lakeside connectors, narrow town lanes, coastal two-lane routes, bridges, culverts, forest road drains, roadside guardrails and bus shelters. Give junctions believable turning geometry and traffic cues.

**Vegetation/audio:** coconut, wetland-edge plants where verified, riverbank trees, moist hill vegetation, boat/water ambience and coastal wind.

**Hero candidates:** Ashtamudi Lake, Thangassery Lighthouse area, Thenmala, Palaruvi and Kollam Beach. Create the lighthouse and lake waterfront as distinct scenes, not one generic beach kit.

**NPC/traffic:** market shoppers, waterfront visitors, fish/produce vendors, bus passengers, taxis and rural commuters. Market routines peak at selected in-game times.

**Pilot chunks:** lakefront approach, town market street, coastal road and a forest/waterfall approach. Check the height of roads above water and the location of bridges/boat jetties.

## A3. Pathanamthitta district
**Landscape palette:** river valleys, wooded hills, heritage village settings, paddy/rubber landscapes and winding connectors. Use a greener inland palette with visible topographic changes and settlements that follow river/road corridors.

**Architecture kit:** tiled ancestral houses, concrete village homes, courtyard/compound properties, compact junction shops, schools, small public-service buildings, rural sheds and modest town commercial blocks. Avoid repeating the same high-end villa across villages.

**Road/utility kit:** narrow rural connectors, river bridges, hill curves, roadside drains, retaining walls, rural signposts, bus shelters and guardrails where appropriate. Road width must remain believable; two large vehicles should not pass on every lane.

**Vegetation/audio:** rubber/plantation context where verified, coconut, mixed gardens, riverbank plants, moist evergreen vegetation, birds and flowing water ambience.

**Hero candidates:** Aranmula, Konni, Adavi and Perumthenaruvi. Research cultural details and visitor access; use respectful public-facing depictions.

**NPC/traffic:** bus passengers, autos, market sellers, residents walking between junctions, tourists and nature visitors in designated areas. Use calmer traffic than large urban cores.

**Pilot chunks:** river village, town junction, rubber-growing road and forest-edge visitor approach. Verify that paths do not lead into restricted forest areas.

## A4. Alappuzha district
**Landscape palette:** intricate backwater channels, bund roads, paddy fields, narrow bridges, canals, jetties, beach and coastal neighbourhoods. This district should be recognisable from its horizontal water/land patterns and close relationship between road and water.

**Architecture kit:** tiled waterfront homes, compact coastal houses, homestays, small market buildings, coir-related industrial/shopfront cues, boat-jetties, modest guest houses and town mixed-use rows. Homes should orient toward lanes/canals according to actual setting.

**Road/utility kit:** narrow bund roads, short bridges, culverts, canal-side walls, low embankments, beach road, residential lanes, ferry/boat access and bus shelters. Use barriers only where suitable; do not unrealistically wall every canal.

**Vegetation/audio:** coconut, areca, wetland-edge vegetation, paddy crop stages, water-edge grass, boat ambience, birds and humid wind.

**Hero candidates:** Alappuzha Beach, Kuttanad, backwater channels and selected boat-race waterfront contexts. Model water routes with correct orientation and real mapped shoreline relationships.

**NPC/traffic:** local commuters, cyclists, autos, tourist vehicles, visitors near jetties, market vendors and boat passengers as background agents. Houseboat/passenger movement is a separate slow spline system.

**Pilot chunks:** narrow bund-road drive, canal settlement, paddy panorama and beach approach. Check water collision, bridges, turning space and safe visitor paths.

## A5. Kottayam district
**Landscape palette:** Vembanad margin, Kumarakom wetlands, village waterways, rubber-growing landscapes, town streets and garden-rich residential clusters. Use a green but varied palette; distinguish inland plantation areas from lake-edge scenes.

**Architecture kit:** mixed concrete and tiled homes, traditional compounds, lake-facing resort/homestay buildings, school/civic buildings, village shopfronts, small churches or other heritage buildings only when researched, modern town apartments and agricultural sheds.

**Road/utility kit:** rubber-estate connectors, lakeside routes, village lanes, town arterials, narrow bridges, drainage channels and roadside utility lines. House compounds may have deeper setbacks outside dense town strips.

**Vegetation/audio:** rubber rows in relevant areas, coconut, fruit trees, wetland flora, garden plants, bird/water ambience and light town traffic.

**Hero candidates:** Kumarakom, Vembanad lake edge, Aymanam and selected village waterways. Validate water boundaries and public access.

**NPC/traffic:** local buses, cars, scooters, tourists, school commuters, market vendors and people using lakeside public spaces.

**Pilot chunks:** lake-edge village, rubber-road section, town commercial strip and one scenic wetland viewpoint. Blend water, paddy and settlement height carefully.

## A6. Idukki district
**Landscape palette:** Western Ghats ridges, steep valleys, tea/cardamom plantations, reservoirs, misty hill roads, forest edges and high-range town strips. This needs the strongest vertical terrain design and weather atmosphere in the game.

**Architecture kit:** hill-station houses with rain-shedding roofs, plantation bungalows, estate housing, guesthouses, small roadside tea shops, retaining-wall homes, hotels and compact town blocks. Roof pitch and plot foundations must respond to slope.

**Road/utility kit:** hairpin curves, retaining walls, steep ramps, road drains, guardrails, viewpoint pull-offs, plantation access tracks, bridge approaches and roadside mirrors. Do not make all roads extremely wide; narrow roads need safe passing logic.

**Vegetation/audio:** verified tea rows, cardamom shade, high-range forest species, ferns, grassland and mist/wind/rain ambience. Do not place coastal coconut groves on every ridge.

**Hero candidates:** Munnar, Thekkady, Idukki reservoir viewpoints, Anjuruli and Chathurangapara. Each viewpoint needs safe parking and access boundaries.

**NPC/traffic:** tourist cars, public buses, local commuters, estate supply traffic and slower heavy vehicles on suitable routes. Add cautious speed profiles for narrow curves.

**Pilot chunks:** hill town centre, tea-estate road, hairpin sequence, reservoir viewpoint and forest-edge transition. Terrain, road grade and fog visibility are critical QA areas.

## A7. Ernakulam district
**Landscape palette:** Kochi urban core, port/industrial edge, islands, ferries, bridges, metro/rail corridors, Fort Kochi heritage areas, suburbs and coastal village scenes. Strong contrast between modern urban surfaces and older low-rise streets is essential.

**Architecture kit:** dense mixed-use streets, heritage shop-houses, modern apartments, villas, warehouses, office blocks, ferry terminals, market buildings, coastal houses, hotels and civic structures. Use researched hero blocks in heritage zones; avoid generic old-European facades everywhere.

**Road/utility kit:** urban arterials, bridges, flyover approaches, market lanes, ferry approaches, bus stops, sidewalks, signals, rail corridors, parking zones and dense service clutter. Chunk seams must not break bridge-road connections.

**Vegetation/audio:** mangroves where mapped, coconut, avenue trees, garden plants, port/harbour ambience, ferry horns, urban traffic and waterfront wind.

**Hero candidates:** Fort Kochi, Mattancherry, Jew Town streets, Kumbalangi, Cherai and Bolgatty waterfront. The heritage areas require carefully researched façades and public-access routing.

**NPC/traffic:** buses, autos, taxis, two-wheelers, ferry passengers, market workers, tourists, cyclists and office commuters. Avoid too many agents in all city chunks at once.

**Pilot chunks:** urban junction, heritage commercial street, coastal village, bridge approach and ferry frontage. Test multi-modal traffic and water/bridge collisions.

## A8. Thrissur district
**Landscape palette:** cultural-city streets, temple-town contexts, paddy plains, river crossings, town bazaars, waterfalls and suburban/rural transitions. Use wide event spaces only around verified public grounds.

**Architecture kit:** mixed-use town façades, tiled houses, concrete homes, cultural/civic buildings, schools, small hotels, markets and heritage structures. Religious buildings must be researched and treated respectfully; no generic sacred prop kit.

**Road/utility kit:** town arterials, roundabouts where mapped, junctions, village roads, river bridges, waterfall approaches, bus stops and controlled event diversions.

**Vegetation/audio:** coconut, paddy, riverbank trees, mixed green areas, market/city ambience and seasonal event ambience built from original audio.

**Hero candidates:** Athirappilly, Vadakkunnathan surroundings, Guruvayur town context and Kerala Kalamandalam. Avoid depicting restricted ritual spaces or copying protected art without permission.

**NPC/traffic:** bus routes, autos, town commuters, event visitors, market shoppers and tourists. Festival crowd density is a local scheduled event, not permanent crowding.

**Pilot chunks:** city retail street, residential village, river/bridge road and waterfall approach. Test crowd routing and event detours.

## A9. Palakkad district
**Landscape palette:** Palakkad Gap, broad plains, paddy fields, fort-town streets, hill edges and forest gateways. Include dry-season colour shifts without making the whole region barren.

**Architecture kit:** broad-front village houses, tiled homes, contemporary concrete houses, town shopfronts, agricultural sheds, warehouses and heritage/civic structures around verified sites.

**Road/utility kit:** plains highway, long open roads, paddy embankments, fort-town streets, bus stops, village junctions and hill/forest approaches. Use wind and open-sky composition in suitable areas.

**Vegetation/audio:** paddy, seasonal grasses, coconut, avenue trees, hill-edge vegetation and open-country wind. Ecological placement should follow land-use.

**Hero candidates:** Malampuzha, Palakkad Fort, Nelliyampathy approach and Silent Valley gateway context. Use public access areas, not restricted interior wilderness.

**NPC/traffic:** intercity buses, farm vehicles, cars, town traffic, delivery vehicles and seasonal tourists.

**Pilot chunks:** fort-town block, paddy road, village junction and hill approach. Avoid abrupt terrain changes at plains-to-hill transitions.

## A10. Malappuram district
**Landscape palette:** rolling laterite hills, dense town-village transitions, rivers, coastal stretches and viewpoints. Use settlement density gradients and layered hill silhouettes.

**Architecture kit:** compact concrete homes, mixed-use shops, tiled houses, school/market compounds, laterite compound walls, apartments in larger towns and coastal homes. Use variety within neighbourhoods.

**Road/utility kit:** hill roads, market streets, coastal roads, village connectors, river bridges, drainage channels, signboards and bus shelters.

**Vegetation/audio:** laterite scrub, coconut, mixed gardens, riverbank trees, town-market ambience and hill wind.

**Hero candidates:** Kottakkunnu, Kodikuthimala, Arimbra Hills, Nilambur heritage context and Ponnani coast. Verify the exact viewpoint/entry and access.

**NPC/traffic:** market crowds, buses, autos, family cars, tourists, school commutes and local deliveries.

**Pilot chunks:** dense town edge, laterite hill road, market street and coastal route. Use realistic building clustering and hill cut/retaining-wall geometry.

## A11. Kozhikode district
**Landscape palette:** historic port-city streets, beach promenade, market lanes, Beypore waterfront, coconut coast and green inland hills. Make the seafront and market street identities distinct.

**Architecture kit:** dense market shopfronts, older trading buildings, concrete residential houses, modern cafés/hotels, waterfront warehouses and coastal homes. Hero heritage façades need site-specific research.

**Road/utility kit:** beach road, town arterials, waterfront connectors, market-lane service edges, bridge approaches, bus stops and dense overhead infrastructure where appropriate.

**Vegetation/audio:** coconut coast, avenue trees, riverbank greenery, inland hill plants, surf, market chatter and harbour ambience.

**Hero candidates:** Kozhikode Beach, Beypore, Kappad and Thusharagiri. The Beypore waterfront should use its own boat/yard visual vocabulary only after research.

**NPC/traffic:** market crowds, buses, autos, taxis, visitors, cyclists and delivery vehicles. Busy waterfront schedules should differ from inland residential schedules.

**Pilot chunks:** beach promenade, old market street, harbour approach and inland scenic road. Check footpath and pedestrian/vehicle separation.

## A12. Wayanad district
**Landscape palette:** high plateau, plantations, forest, lakes, waterfalls, misty ridges and heritage-village context. Carefully transition between settlement, plantation and forest zones.

**Architecture kit:** sloped-roof homes, plantation bungalows, compact town shops, resorts, rural homes, visitor centres and estate housing. Houses need slope-aware foundations and rain protection.

**Road/utility kit:** winding ridge roads, plantation connectors, forest-edge routes, viewpoint pull-offs, retaining walls, bridges, bus shelters and roadside warning signs.

**Vegetation/audio:** verified coffee/tea/spice plantation plants, local forest vegetation, ferns, grasses, mist, forest ambience and hill wind. Do not use one generic “tropical forest” set for all elevations.

**Hero candidates:** Edakkal Caves approach, Pookode Lake, Banasura Sagar and En Ooru. Respect heritage/cultural context and only recreate public visitor areas.

**NPC/traffic:** tourist vehicles, buses, local commuters, plantation supply traffic and cautious hill drivers. Keep wildlife as distant ambience or safe encounters only.

**Pilot chunks:** plantation road, town centre, lakeside viewpoint and hill-road sequence. Test fog, slope, road visibility and mobile foliage cost.

## A13. Kannur district
**Landscape palette:** northern coast, forts, fishing settlements, laterite landforms, rivers and foothills. Use strong laterite soil/rock colours in suitable terrain, not as an everywhere material.

**Architecture kit:** coastal homes, tiled homes, town shopfronts, heritage compounds, modern homes, small markets and civic buildings. Research specific heritage structures rather than applying a generic fort kit.

**Road/utility kit:** coastal road, fort approaches, village connectors, river bridges, beach access, market streets, bus stops and safe pedestrian paths.

**Vegetation/audio:** coconut, coastal scrub, laterite vegetation, riverbank trees, surf, breeze and local market ambience.

**Hero candidates:** St. Angelo Fort surroundings, Muzhappilangad Drive-in Beach and Payyambalam. Distinguish vehicle-accessible beach sections from pedestrian/protected areas based on verified public access.

**NPC/traffic:** coastal visitors, buses, autos, market traffic, residents, cultural event ambience and tourist groups. Use controlled event crowds only in designated public zones.

**Pilot chunks:** fort approach, coastal road, village street and beach access. Check the actual road-to-beach topology and shoreline.

## A14. Kasaragod district
**Landscape palette:** Bekal coastline, estuaries, river mouths, laterite hills, coconut groves and northern mixed cultural landscape. Create distinct coastal, estuary and inland scenes.

**Architecture kit:** coastal homes, tiled/concrete homes, market shopfronts, heritage structures, resorts, small town blocks and plantation-edge houses. Add cultural details only after local research.

**Road/utility kit:** coastal connectors, fort approaches, river bridges, hill-view roads, village lanes, market streets, bus shelters and retaining walls.

**Vegetation/audio:** coconut, laterite scrub, estuary plants, hill forest, surf and river/wetland ambience.

**Hero candidates:** Bekal Fort, Chandragiri Fort and Ranipuram. Keep heritage public access and terrain approach accurate; do not invent interiors.

**NPC/traffic:** intercity buses, coastal visitors, market traffic, village commuters, local deliveries and hill visitors.

**Pilot chunks:** fort coastline, river/estuary bridge, town market and hill viewpoint. Check water edges, road grades and region transitions.

---

# APPENDIX B — MODULAR ENVIRONMENT ASSET LIBRARY

All listed assets should be authored as reusable Blender collections or procedural generators, exported as GLB where useful, and catalogued with: `assetId`, `displayName`, `assetFamily`, `dimensionsM`, `pivotConvention`, `materialSet`, `lodFiles`, `collisionFile`, `textureVariant`, `districtTags`, `provenance`, `licenseId`, `trianglesByLod`, `drawCallsByLod`, `estimatedMemoryKb`, `generatorVersion` and `lastReviewed`. Use metres. Apply transforms. Set pivots logically. Do not embed unneeded cameras/lights in shipped GLBs.

## B1. House construction components

### Foundation, plinth and ground contact
Create foundation bands for level and sloping plots, raised plinth modules, stone/concrete step modules, front threshold, side access steps and retaining-edge blends. The bottom of each house must sit on terrain without visible gaps. On a slope, use split-height foundation sections rather than tilting the complete house. Provide a collision proxy that does not include decorative trim. Avoid placing foundation across a road drain or public footpath unless the source geometry supports it.

### Walls and facade surfaces
Provide plastered wall, exposed laterite block, painted concrete, stone-clad base, tile accent, timber-look panel, ventilated block, simple patterned screen and weathered paint material. Wall material variations should use a controlled palette, roughness range and subtle normal/height details. Avoid one repeating wall texture across an entire district. Make corner modules and facade returns so walls do not appear paper-thin from side angles.

### Doors
Include front single door, double entrance door, sliding glass door, side service door, garage shutter, shop roller shutter, balcony door and internal generic door. Each has an open/closed visual state where gameplay needs it. Door frames must align to wall thickness; handles are near-detail only. Do not include interactive locks or security bypass mechanics.

### Windows
Create square, horizontal, vertical, paired and bay-window families; timber-shutter variants; metal-grill variants; aluminium sliding windows; frosted/opaque bathroom vents; glass shopfronts and balcony sliders. Use glass with cheap transparency/reflection approximations on mobile; avoid excessive transparent draw calls. Make window interiors dark or use simple curtains/room cards for distant views.

### Verandas and balconies
Build sit-out floor, roof extension, column types, parapet, railing, ceiling fan silhouette, entrance steps and rain cover. Balcony pieces need railing height that reads correctly from road level. Use a small selection of chair/plant props. Do not create unsupported cultural motifs just to make every home look “traditional.”

### Roof modules
Pitched clay-tile roof planes, hip roof, gable roof, intersecting roof wings, flat RCC slab, partial sloping roof, metal-sheet shed roof and small porch roof. Add ridge caps, eaves, fascia, gutters and downpipes only at LOD distances where visible. Roof tiles may use geometry on hero homes and normal/texture treatment on procedural homes. Check roof ridge intersections and rain direction.

### Compound walls and gates
Laterite wall, plastered masonry wall, concrete panel, metal grille, chain-link fence, hedge and stone retaining wall. Gate types: sliding, swing, simple pedestrian wicket, open driveway and decorative heritage gate. Gate leaf pivot must open safely if interactive; otherwise static. Add gate pillars, capstones, nameplate placeholder and drain culvert. Keep labels fictional and non-personal.

### Small house props
Water tank, solar panel, dish antenna, clothesline, plant pots, small garden bench, mailbox-style post, rainwater barrel, scooter shelter, car porch roof, outdoor tap prop, meter box silhouette, compost/garden corner, potted plant clusters, bicycle rack, hose coil and outdoor light. Most props are instanced or merged by chunk. Utility props are non-interactive.

## B2. Shop frontage modules

A shopfront should be assembled from a base shell plus a specific frontage set, not a completely unique mesh for each small shop. Provide: roller shutter, folding shutter, open counter, glass display, awning, rain canopy, fascia/sign band, wall-mounted light, entrance step, ramp, side wall, display fridge shell, bench, crate stack, dustbin, simple parking marking, delivery bay, upper-floor windows and back door. The base must support left/right corner variants and different facade widths.

### Shop display prop catalogue
- tea glasses, kettle silhouette, cup rack, snack tray and menu panel;
- bakery display case, bread trays, cake silhouettes and paper bags;
- grocery shelf modules, sack stack, fruit crate, beverage fridge shell and hand basket;
- vegetable crate, weighing-scale silhouette, shade net and canopy support;
- fish crate/ice box/cleaning counter as tasteful food-market props;
- textile mannequin, fabric roll, folded clothes shelf and mirror;
- mobile display panel, accessory rack and repair counter silhouette;
- hardware pipe rack, paint can, tile sample board, boxed fittings and safe stack;
- tyre rack, service sign, waiting bench and tool chest silhouette;
- book shelf, notebook stack, stationery board and school bag display;
- flower bucket, garland rail, leaf bundle and event decoration;
- restaurant menu board, outdoor chair/table, serving window and warm lantern;
- hotel lobby desk, luggage trolley, plant and entrance mat;
- tourism counter, brochure rack and route board with fictional content;
- craft/handloom display shelf, framed pattern and worktable silhouette.

Props that appear in many copies must use atlases or shared geometry. Avoid tiny readable text at far distances; use a legible silhouette, colour block and signage texture. Only close-up hero shops require detailed interior shelves.

## B3. Roadside props and infrastructure

Create a consistent prop scale guide. Road signs must be readable and use correct iconography only after research; fictional signs should not impersonate official warning notices. Assets include: bus shelter roof/bench/post; route-board plate; pedestrian crossing sign; junction direction sign; road name sign; kilometre marker; reflective delineator; guardrail beam/end cap; concrete parapet; bollard; traffic cone; roadwork barrier; temporary sign; convex mirror; drain slab; manhole cover; culvert end; footpath kerb; tactile-paving visual; bench; public bin; lamp post; utility pole; telecom post; street cabinet; small kiosk; roadside water-edge fence; bridge expansion seam decal; retaining wall segments; roadside vegetation planter and public viewpoint rail.

### Road sign design rules
Keep sign dimensions and mounting believable, but do not invent official regulatory signs or use wrong colours. Create a reviewed sign atlas. Use fictional town/route labels in the game when the exact public label is not verified. For a real place name, verify spelling and location. Malayalam text must render correctly; create a glyph QA sheet for every bundled font. Avoid placing signs where they block sightlines or overlap wires/branches.

### Drainage kit
Open roadside drain, covered drain, grated inlet, driveway culvert, small channel, headwall, retaining lip, inspection cover and footbridge over drain. Keep all drain geometry flush with road edge and avoid vehicle collision snags. Do not simulate open drains as deep holes.

## B4. Streetlight and pole LOD rules
At close distance: pole shaft, base, bracket, luminaire and a few cable details. At medium distance: shaft, bracket and light silhouette. At far distance: merged dark line or impostor. Do not render every insulator, cable clamp or wire connector at distance. Streetlights should not create an expensive point light each. Use baked illumination or a small number of pooled lights near the player.

## B5. Railway environment kits
Track bed, rails, sleeper strip, ballast strip, platform edge, platform surface, station canopy, bench, signpost, footbridge, ramp, stair, fence, gate, crossing light, barrier, pedestrian walkway, signal silhouette and overhead electrification silhouette. Use multiple LODs and safe collision. Train wheels/bogies are mostly visual at this game's driving distance; no simulation of railway engineering operations is required. Keep tracks fenced or inaccessible except authorised platform spaces.

## B6. Bridge and water edge kits
Bridge deck, parapet, pier, abutment, approach road blend, culvert headwall, drainage outlet, jetty, quay edge, canal wall, stepped water access, boat landing, ferry ramp and shoreline vegetation. Use water collision separate from visible shader. Do not place props that imply safe swimming or access to restricted water.

---

# APPENDIX C — VEHICLE COLLECTION AND GARAGE PRODUCTION SPEC

Build fictional vehicles that feel at home on Kerala roads. Use the previously created Mustang-inspired model only if its source/licensing status permits; keep the main shipped collection original. No real badges, copied logos, factory CAD or unlicensed brand-specific body designs. All vehicle configs must be data-driven, testable and save-compatible.

## C1. Starter fleet catalogue

**Vega Sprint — compact hatchback.** Short wheelbase, upright cabin, compact turning circle, modest power and low running cost. Exterior: five-door body, small grille, simple headlamps, rear hatch, compact wheels, mirrors, wipers and basic interior. Handling role: forgiving first car for dense town lanes and parking. Upgrade focus: tyres, suspension, appearance and mild power. Low-poly body silhouette must remain recognisable at distance.

**Aether S1 — rear-drive sports coupe.** Long bonnet, compact cabin, low roofline, wide rear haunches and two-door proportions. Separate front/rear bumper, bonnet, doors, mirrors, glass, lights, side skirts, diffuser, spoiler options, front seat pair and centre console. Handling role: agile but requires smoother throttle. Upgrade focus: tyres, suspension, brake package, aero and differential. Avoid copying a production coupe's signature grille/headlight identity.

**Kaveri RS — sport sedan.** Four-door silhouette, medium wheelbase, balanced cabin, performance wheels, restrained rear aero and a usable boot. Include door seams, handles, grille, lamp housings, mirrors, dashboard, rear seats, trunk and brake details. Handling: stable, accessible, balanced. Upgrade focus: suspension, power, braking and wheel packages.

**Monsoon GT — grand-tourer.** Longer wheelbase, broad bonnet, comfortable cabin, elegant roofline, high-speed stability and luggage capacity. Include full light clusters, grille mesh, door windows, rear deck, seat details and premium interior. Handling: comfort-biased, stable on long scenic routes. Upgrade focus: touring tyres, comfort suspension, brake package and interior trim.

**Crestline Hyper — hypercar.** Low ride height, wide track, dramatic but original aero, active-looking spoiler mesh (game animation only), strong cooling intakes and compact cabin. Use a highly efficient mesh with separate aero pieces. Handling: very high capability, but avoid unstable or inaccessible controls. Ultra/high detail only near the player; distant model is a simple silhouette. Upgrade focus: tyre/aero/power tuning with clear trade-offs.

**Pepper R — lightweight roadster.** Open-top/soft-top variants, compact two-seat cockpit, windscreen frame, roll-over visual hoops and lightweight proportions. Use a simple roof toggle variant rather than complex cloth simulation in the first version. Handling: playful and light. Upgrade focus: grip, suspension and cosmetic packages.

**Malabar X — performance SUV.** Taller ride height, broad body, five-door cabin, roof rails, practical cargo volume, larger wheel arches and rear cargo door. Separate door panels, roof rails, mirrors, lights, wheel arch trim, interior rows and boot. Handling: heavier, more body roll, optional all-wheel-drive profile. Upgrade focus: tyres, suspension, brake cooling and appearance.

**Backwater Touring — family SUV.** Comfort-first cabin, moderate ride height, third-row silhouette where desired, roof rack, luggage capacity and calm steering. Handling: stable and easy to drive. Upgrade focus: comfort suspension, touring tyres, luggage/cosmetic packs and efficiency.

**Highrange 4X — utility/off-road style SUV.** Practical front bumper, skid-plate visual, roof rack, raised clearance, protective cladding and durable wheel/tire look. Keep off-road access to designated fictional/legal game trails only. Handling: low-speed stability and terrain control, not stunt gameplay. Upgrade focus: tyres, suspension travel, roof accessories and recovery appearance only.

**Coastline EV — electric sport sedan.** Distinct front fascia, closed grille language, charge-port detail, EV underbody silhouette and quiet acceleration audio. Handle torque smoothly and communicate battery status as a game resource. Upgrade focus: tyre efficiency/performance, suspension, regenerative braking feel and cosmetic charging-port trim.

**Coconut City — compact electric hatch.** Small footprint, upright visibility, short turning radius and simple city-friendly handling. Upgrade focus: efficiency, tyres, braking and parking camera cosmetics.

**Nilgiri Touring Van — small delivery van.** Practical box volume, sliding door, rear doors, mirror arms, simple cargo interior and robust suspension. Missions: safe parcel/grocery/tourism deliveries. Handling: heavier load changes acceleration and braking in a forgiving, predictable way.

**Harbour Utility — pickup.** Open cargo bed, cab, tailgate, tie-down points as visual details and practical tyres. No dangerous cargo gameplay. Load mass is an abstract game stat that affects handling gently.

**Crestline Classic — classic-inspired coupe.** Original retro proportions, round-light-inspired but not copied signature details, chrome-look trims, simple cabin and classic wheel options. Use an original silhouette and fictional badge.

**Metro Family — people mover/minivan.** Tall cabin, sliding doors, multi-row seats, wide windows, rear climate detail and accessible boarding. Use public transport/delivery/family story missions as appropriate.

## C2. Per-vehicle modelling checklist
- correct overall proportions and wheelbase relative to length;
- clean body topology with consistent normals;
- separate body, bumpers, bonnet/hood, doors, trunk/tailgate, mirrors, glass and lighting meshes;
- wheel pivots at correct rotation axes;
- tyre rubber and rim materials separated;
- brake disc/caliper visible through rim where geometry allows;
- brake lights/emissive parts grouped for state change;
- front/rear indicators grouped;
- steering wheel and dashboard aligned to driver position;
- seat shapes visible through glass;
- wiper mesh and optional animated pivot;
- camera anchor: chase, hood and cockpit;
- exhaust/EV sound effect anchor;
- simple underbody and collision proxy;
- no unnecessary hidden faces or internal geometry;
- LOD0/1/2/3 and optional texture quality variants;
- GLB export test in Three.js and Blender;
- metadata record with creator/source/licence.

## C3. Upgrade model
Every upgrade has `id`, `slot`, `displayName`, `description`, `cost`, `visualAssetDelta`, `handlingDelta`, `compatibility`, `requiredLevel`, `isUnlocked`, `version`. A tune is a set of selected upgrades plus sliders. Keep values inside safe, tested ranges. The player can compare stock and modified setups with a short explanation. Do not make every expensive part better in every situation.

**Tyres:** touring improves comfort/efficiency; wet-focused reduces wet-grip penalty; performance improves dry cornering but may compromise comfort; mixed-surface supports designated unpaved roads but not arbitrary off-road exploits.

**Suspension:** comfort reduces harshness and improves stability over normal roads; balanced is stock-like; sport sharpens response but can feel firm; high-clearance raises body but may add roll.

**Brakes:** stronger stopping force only within controlled game balance; display brake temperature only if actually simulated. Do not show real safety claims.

**Powertrain:** economy, balanced and performance profiles. Performance may increase power but can increase wheelspin/heat or reduce economy in the game.

**Aero:** cosmetic splitter/spoiler/diffuser and a game-tuned downforce parameter. Do not imply precise real aerodynamic validity.

**Appearance:** original paint presets, rims, wheel sizes, trim, seats, steering wheel, light appearance and original livery stickers. Do not offer real brand logos without licences.

## C4. Vehicle telemetry
Expose speed, gear, RPM estimate, throttle, brake, steering, wheel contact, suspension compression, slip estimate, traction-control state and temperature only if simulated. Use telemetry to tune and test; do not present game values as real automotive data.

---

# APPENDIX D — NPC ARCHETYPES, SCHEDULES AND DETAILED REACTION DESIGN

Every NPC is an agent or a lightweight schedule representation. Avoid running full AI for every person across the state. A living world is achieved through credible routines, spatially relevant activity and event timing, not by simulating millions of people.

## D1. Pedestrian commuter
**Routine:** spawn near a fictional residential anchor, leave at a scheduled time, use sidewalk/footpath, wait at safe crossing, reach bus stop or workplace, then transition to background simulation. **Reactions:** glance at nearby car, step away from an approaching vehicle, politely wait if route blocked, use umbrella in rain. **Animation:** walk, turn, check route/phone as background gesture, stop, cross, board. **LOD:** full near player, two-bone or sprite at distance.

## D2. Shopkeeper
**Routine:** arrive before shop opening, open shutter, arrange counter/display, stand at service area, interact with customers, restock props, close at schedule. **Reactions:** greet player if near and idle; answer a brief public-direction question; politely request that an entrance is not blocked; thank player after a fictional local job. **Animation:** shutter pull, wipe counter, place crate, gesture, serve customer. Do not simulate cash or real transactions.

## D3. Tea-shop customer
**Routine:** approach shop, choose a free seat, sit, talk with group, stand and leave. **Reactions:** glance at car horn; move chair/stand if a path is blocked; ignore irrelevant player activity. **Animation:** sit/idle/talk/drink as abstract game animation, stand, exit. Use short repeated loops with variation offsets.

## D4. Market vendor
**Routine:** set up stall, arrange goods, interact with customers, restock and close. **Reactions:** move props if player task requires a small delivery zone; point to the correct market aisle; step behind stall during rain. **Animation:** arrange produce, hand over a bag, point, clean table. Do not use detailed real-world food-handling instructions.

## D5. Tourist
**Routine:** spawn at public parking/hotel/stop, walk to viewpoint, look at landmark, take generic photo, visit nearby public shop, return. **Reactions:** move to allow a player photo if approached politely; share a brief reviewed fact about a public place; seek shelter in rain. **Animation:** camera raise, point, look, walk, read map. No real visitor identities.

## D6. Bus passenger
**Routine:** wait behind boarding line, queue, board when bus stops, become abstract interior passenger, exit at a later stop. **Reactions:** move back from road edge when bus arrives; reroute if stop closed. **Animation:** wait, look at route board, walk, board, sit silhouette. Avoid simulating crowded unsafe boarding.

## D7. Bus driver/conductor archetype
**Routine:** follow fictional route, approach stop, dwell, depart, obey signals and railway crossing. **Reactions:** brake for pedestrians, yield, wait for safe gap, acknowledge a player blocking a stop via a gentle visual cue. **Animation:** driver seated, indicator, door state. Avoid unlicensed real operator liveries.

## D8. Auto/taxi driver
**Routine:** wait at public stand, travel between pickup nodes, pause at passenger point and continue. **Reactions:** signal before pulling out, wait for pedestrians, use a short horn only where traffic logic requires a warning. **Animation:** seated idle, turn indicator and passenger pickup. Use fictional fares only if a game mission needs them.

## D9. Delivery rider/cyclist
**Routine:** follow suitable lane/path, slow around junctions, stop at a shop/home drop point, confirm delivery. **Reactions:** yield, dismount in dense pedestrian area, reroute around blocked road. **Animation:** ride loop, brake, stand, handoff. Do not create risky race challenges.

## D10. Construction worker
**Routine:** appear at a fictional site only during the active construction phase; perform simple safe loop; move offscreen between progress changes. **Reactions:** avoid player/traffic, move behind barrier, pause during rain. **Animation:** carry light prop, gesture, inspect clipboard, sweep. Do not explain or teach dangerous work.

## D11. Road-maintenance team
**Routine:** set up a visual roadwork closure, stand inside protected work area, update a fictional stage, clear after completion. **Reactions:** barriers and traffic controller state respond before vehicles reach the site. **Animation:** place cone, inspect barrier, signal traffic from a safe area. No operational roadwork training.

## D12. Elderly pedestrian / mobility-aid user
**Routine:** use a slower pace and accessible path, take breaks at benches, cross only at safe crossing. **Reactions:** player approach causes a longer wait/step aside; rain prompts shelter; route selection favours ramps. Do not make the character a joke or obstacle. Provide varied mobility aids respectfully.

## D13. School-background group
Use generic, age-appropriate background characters in school frontage zones. Schedules create arrival/departure ambience but never attach real student names or personal data. Keep children away from unsafe road interactions; crossing logic and adult supervision props should communicate safe movement.

## D14. Tourist guide / public information NPC
Use fictional guide character with reviewed dialogue and factual snippets verified against official/public sources. The character points to public routes, viewpoints and landmarks. No private access instructions. Dialogue should be brief and optionally subtitled.

## D15. Traffic warden/public official
Friendly, bounded and non-hostile. May gesture to keep a junction clear or provide a mild parking reminder. No realistic enforcement confrontation, evasion gameplay or impersonation of a real officer. Use fictional uniform insignia.

## D16. Animal/wildlife ambient agent
Only place species appropriate to verified ecology. Most wildlife should remain distant ambience. Domestic animals may cross only in controlled safe scenarios with clear player warning and no collision harm. Do not create dangerous wildlife challenges or encourage pursuit.

### NPC memory design
Keep short-lived, local event memory. Each nearby NPC can remember a handful of recent actions with timestamps and decay. Do not save real-life profile data. Store only what changes a game interaction; reset or decay to neutral after an in-game interval. Provide an interaction cooldown so repeated button presses do not spam dialogue. Keep agent simulation deterministic from a seed for reproducible tests.

---

# APPENDIX E — PROCEDURAL ASSET GENERATION AND BLENDER WORKFLOW

## E1. Asset creation principle
Create a reusable modular kit first, then create unique hero assets from the kit. For example, do not sculpt every village home separately. Build a roof library, wall/facade library, window/door library, veranda, gate, compound, yard and vegetation kit. Combine modules using a coherent building recipe. Make a small number of exceptional hero houses/shops/landmarks by hand for places where the player can stop and inspect closely.

## E2. Blender scene organisation
Each source `.blend` file should contain collections such as:
- `00_REFERENCE_NOT_FOR_EXPORT` — permitted reference images or notes; never export accidentally.
- `01_GEO_LOD0` — close model.
- `02_GEO_LOD1` — simplified mid model.
- `03_GEO_LOD2` — far model.
- `04_COLLISION` — simplified, non-rendered collision geometry.
- `05_PIVOTS` — correct origin empties and animation anchors.
- `06_MATERIALS` — named material library.
- `07_EXPORT` — only objects intended for GLB export.

Use consistent names: `NV_HOUSE_TRAD_001_LOD0`, `NV_SHOP_TEA_001_LOD0`, `NV_POLE_CONCRETE_001_LOD0`, `NV_CAR_AETHER_S1_BODY`, `NV_CAR_AETHER_S1_WHEEL_FL_PIVOT`. Apply scale/rotation, use metres, ensure normals face outward, remove doubles/degenerate faces, check UVs and set origins intentionally. No hidden duplicate geometry in release GLBs.

## E3. Blender authoring checklist for a house
1. Import or create a permitted footprint guide in local metres.
2. Establish main wall envelope and floor height.
3. Select a roof recipe based on type and region profile.
4. Create roof planes and ridge geometry; ensure realistic overhang and eaves.
5. Add veranda/sit-out, posts and steps only if the recipe supports them.
6. Place doors/windows relative to wall openings, never as floating decals only on hero assets.
7. Choose controlled wall/roof materials with PBR values.
8. Add compound wall, gate, driveway and drain where plot context supports them.
9. Add vegetation and small props with a density cap.
10. Create LOD1/LOD2 by mesh reduction/merging, not by simply scaling the object.
11. Create collision proxy that covers solid masses and avoids decorative objects.
12. Apply transforms, check scale, normals, UVs and material count.
13. Export GLB and inspect in Three.js/Blender.
14. Store the source script, `.blend`, GLB, preview images and metadata.

## E4. Blender authoring checklist for a shop
1. Build a base commercial shell with width/depth/floor parameters.
2. Insert the shopfront module with correct ground clearance.
3. Add shutter/open counter/display based on shop class.
4. Add awning or rain canopy without clipping road/footpath.
5. Create sign fascia and reviewed fictional name texture.
6. Add display props inside the window or counter.
7. Set interior depth only where the player can see it.
8. Add optional shopkeeper/customer anchors.
9. Add open/closed visual states.
10. Generate LODs, collision and material atlas.
11. Validate Malayalam font glyphs if used.
12. Export and compare with the approved screenshot.

## E5. Blender authoring checklist for a roadside pole
1. Establish realistic visual height and diameter from permitted references or a documented art scale.
2. Create shaft, base, cap and arm modules.
3. Add only a small number of simplified connector/insulator shapes.
4. Add bracket and luminaire if it is a streetlight type.
5. Use a fictional ID plate; no real operational number.
6. Add optional spline attachment points for game-generated wires.
7. Create LOD1 with fewer parts and LOD2 as a simple silhouette.
8. Disable cable collision.
9. Ensure near-player view does not show intersecting cable spaghetti.
10. Export as a shared asset, not one copy per instance.

## E6. Blender Python generation standards
Prefer deterministic parameters and reusable functions such as `make_box`, `make_beam`, `make_roof_plane`, `make_wall_segment`, `make_window`, `make_gate`, `make_pole`, `make_shop_front`, `assign_material`, `create_lod_collection`, `create_collision_proxy` and `export_glb`. Separate geometry creation from material assignment and metadata. Script must fail clearly if Blender version or export operator is unsupported. Do not silently ignore export errors. Save the `.blend` project and a JSON sidecar metadata file.

Example asset metadata:
```json
{
  "assetId": "nv.house.traditional.tile.001",
  "type": "building",
  "subtype": "traditional_tiled_house",
  "unit": "metre",
  "origin": "footprint_center_ground",
  "lod": ["lod0", "lod1", "lod2"],
  "collision": "collision/nv.house.traditional.tile.001.glb",
  "materials": ["plaster_warm", "tile_terracotta", "timber_dark", "glass_clear"],
  "districtTags": ["any_with_review"],
  "sourceType": "artist-authored",
  "confidence": "medium",
  "isApproximation": true,
  "licenseId": "project-original"
}
```

## E7. GLB quality validation
Run an automated check for: valid glTF JSON/chunks, non-zero mesh data, sane bounds, correct scale, applied transforms, material and texture count, texture dimensions, missing images, external URI references, animations/pivots, object naming, expected LOD set, collision mesh presence, triangle count, file size and provenance sidecar. Open each hero GLB in an actual viewer and compare front/side/back screenshots. A successful export is not proof the model looks correct.

## E8. Asset naming, versions and dependencies
Stable asset IDs are separate from file names. Increment generator version if procedural layout changes; increment asset revision if the mesh changes. Track dependent materials and textures. Avoid overwriting a published asset without a migration note. For chunk manifests, include exact asset revision so old saves do not break when a model updates.

---

# APPENDIX F — WORLD DATA PIPELINE AND SPATIAL VALIDATION

## F1. Ingestion stages
`DISCOVER → LICENCE_REVIEW → DOWNLOAD → CHECKSUM → CRS_NORMALISE → CLIP_TO_DISTRICT → CLEAN_GEOMETRY → CLASSIFY → VALIDATE → GENERATE_GRAPH → GENERATE_CHUNKS → BUILD_MANIFEST → QA → PUBLISH`.
Each stage writes a report. If licence review fails, stop before publication. Keep raw source datasets separate from processed game files. Never embed a multi-gigabyte country source file in the client.

## F2. OSM feature handling
Read nodes, ways and relations with tags. Preserve source element IDs and ODbL attribution metadata in the authoring database. Classify road and building tags conservatively; unknown tags should remain queryable rather than being discarded. A `building=yes` footprint gives a footprint, not an exact height, appearance or occupant. A shop/amenity point may describe a business but does not necessarily give an accurate building shape. Keep physical footprint and business use as separate features.

## F3. Missing heights
When height is not mapped, select a conservative procedural height from building type, number-of-floors clues and settlement context; mark it inferred. Do not infer internal floor plans. Add manual correction only with a documented reference and reviewer.

## F4. Road topology repair
Snap endpoints only within a documented tolerance. Avoid joining bridge decks to roads beneath them solely because x/y coordinates overlap. Use bridge/tunnel/level tags and elevation data when available. Detect isolated components, duplicate segments, reverse one-way edges, invalid turns and dangling endpoints. Repair only with a recorded transform and retain the unmodified source geometry.

## F5. Terrain preparation
Select a legal DEM; verify vertical reference. Reproject with the correct geodetic transforms. Generate terrain tiles with skirts/edge stitching. Use a coarser base mesh and locally refine around landmarks/hairpins. Ensure road and bridge elevations match. Never derive exact house foundation height from a coarse DEM without local adjustment.

## F6. Building footprint preparation
Validate closed polygons, repair self-intersections, remove duplicates and retain multipolygon holes. Derive a local orientation from footprint edges and nearest road only as a heuristic. Determine approximate roof direction only if available from a permitted source; otherwise use recipe-based choice. Do not turn building footprints into opaque extruded blocks without roof/compound variation in areas that need detail.

## F7. District chunk packaging
For each chunk prepare: compact manifest, terrain reference, road graph fragment, building instance list, asset dependencies, foliage instances, water data, POIs, traffic emitters, NPC zones, ambient audio zones, LOD assets and provenance references. The packer should produce size estimates and report any missing dependency.

## F8. Data freshness
Keep source update dates. Road/rail/land-use data may change. The game is not a navigation authority; show a fictional in-game map and avoid promising live road conditions. If a real-world route is closed, do not assert current closure without an official current feed.

## F9. Data confidence overlay
Colour features in developer mode by confidence: verified, high, medium, low. Toggle source layer, source ID, update date, approximation flag, current chunk ID and generation recipe. This tool is essential for avoiding false claims about exact Kerala reproduction.

---

# APPENDIX G — FULL DEVELOPMENT PHASES, DELIVERABLES AND EXIT TESTS

A full Kerala-scale world is a long-running content programme. Never promise that a single model response or one code generation can build every district. Every phase below must produce files that run, be tested and be checked into version control.

## Phase 0 — Project foundation
**Purpose:** establish a reliable browser build and development discipline. Create the Vite/TypeScript project, renderer, scene, camera, resize management, game clock, input abstraction, error/loading UI, quality profile selection, lint/typecheck/test/build scripts and performance overlay. Create `README.md`, `PHASE_STATUS.md`, `DATA_SOURCES.md` and `LICENSES_AND_ATTRIBUTION.md` immediately. Add a placeholder scene with ground, road strip and simple vehicle block.

**Files:** `src/main.ts`, `src/app/GameApp.ts`, `src/engine/Renderer.ts`, `GameClock.ts`, `InputManager.ts`, `RenderQualityController.ts`, `src/ui/LoadingScreen.ts`, `tools/validation/` and `tests/browser/`.

**Exit test:** clean install; dev server opens; production build succeeds; canvas resizes; pause/loading/error states are visible; no console errors during a 5-minute idle run.

## Phase 1 — First drivable vehicle
**Purpose:** prove the driving loop before world content. Create a test chassis, wheel pivots, wheel raycasts, suspension force, braking, throttle, reverse, speed-sensitive steering, camera follow and reset. Create collision layers for road, vehicle, props and triggers. Add debug draw for wheel contact and suspension compression.

**Files:** `VehiclePhysics.ts`, `WheelSuspension.ts`, `VehicleController.ts`, `PhysicsWorld.ts`, `CameraRig.ts`, `CollisionLayers.ts`.

**Exit test:** stable on flat ground, no constant jitter, can accelerate/brake/steer/reverse, remains on road, camera does not clip during normal test turns, reset returns car to safe spawn. Record physics frame time.

## Phase 2 — Input and Lite mobile mode
**Purpose:** make the same build controllable on phones. Add touch throttle/brake/steering, responsive landscape HUD, large touch targets, manual/auto camera controls and device-tier detection. Add dynamic render scale and manual quality override.

**Exit test:** desktop keyboard and mobile touch are both usable; orientation changes do not break the camera; UI does not cover the entire road; Lite mode reduces cost without removing road visibility; no fatal memory/performance issue on a documented test phone.

## Phase 3 — GIS proof of concept
**Purpose:** prove the source-data path. Choose one pilot region based on available licensed data, not convenience alone. Acquire/clip boundary, roads, selected buildings, water and POIs; validate source terms; transform coordinates; create road graph; create chunk manifests; display data confidence. If no redistribution permission exists, use a fictional prototype environment while research continues.

**Exit test:** known control coordinates align within documented tolerance; road graph routes through the pilot region; chunk seams connect; every source layer has attribution/licence metadata; missing data is not fabricated as verified.

## Phase 4 — First detailed neighbourhood
**Purpose:** one local area feels convincingly inhabited. Create one town street, one suburban street, one residential lane, one scenic road and one public landmark approach. Build at least eight house recipes, eight shop frontage types, road furniture, drains, poles, streetlights, bus shelter, vegetation and a small water feature. Add a short ambient sound bed and two NPC routines.

**Exit test:** 10–15 minutes of continuous driving shows distinct road/building contexts; house scale is believable; no floating roofs/props; no serious chunk seams; Lite mode stays usable.

## Phase 5 — Vehicle garage
**Purpose:** replace placeholder car with a modular fleet. Build five to eight original vehicle categories; separate parts, wheel pivots, LODs, material variants and collision proxies. Implement garage UI, paint, wheels and upgrade slots. Tune each car separately; do not use one handling profile for every vehicle.

**Exit test:** switch vehicles without reload; saved vehicles/tunes persist; each car has a distinct drive feel; upgrade trade-offs are visible; GLBs load on desktop and phone browser.

## Phase 6 — Traffic and public transport
**Purpose:** town roads feel operational. Build lane graphs, junction connectors, signal state, traffic agents, bus stops, bus schedules, auto stands, taxi points, bicycles and basic parking. Add level-crossing stop logic with safety barrier and warning state.

**Exit test:** no regular traffic deadlock; agents do not drive through buildings; buses stop in assigned zones; traffic yields at crossings; trains cannot be crossed through when the gate is closed; active traffic caps are obeyed.

## Phase 7 — NPC schedules and social reactions
**Purpose:** create routines and believable small reactions. Add pedestrian schedules, shopkeepers, market vendors, tourists, commuters, mobility-aid users and public information NPCs. Add interaction prompt, short dialogue, cooldown, mood decay and safe path rerouting.

**Exit test:** no NPC walks through a wall/vehicle/railway; near-miss reaction is non-graphic and collision avoidance wins; no infinite dialogue/reaction loop; memory returns to neutral; low-end crowd cap works.

## Phase 8 — Hero tourist destination
**Purpose:** build one destination with bespoke quality. Research the actual place, verify coordinates, public route, access boundary and allowed visual references. Model terrain and signature silhouette; add approach road, parking, public walkway, vegetation, water/shoreline, ambience, viewpoints, discovery card and photo mode.

**Exit test:** recognisable from driver camera; public access is represented accurately; no invented restricted spaces; LODs work; destination fits Lite profile; source and approximation notes are visible to developer.

## Phase 9 — Weather and world-time simulation
**Purpose:** make the same world change. Add dawn/day/sunset/night, shop opening hours, local schedules, rain/mist/fog, wet surfaces, wipers, umbrellas, streetlight states and local ambience. Keep the system deterministic for testing.

**Exit test:** transitions blend; weather effects scale by quality; visibility remains playable; rain changes grip gradually; no one light per lamp; saved time/weather settings behave as documented.

## Phase 10 — Construction and roadwork progression
**Purpose:** simulate fictional sites that change over in-game days. Add construction stages, site boundaries, progress variants, prop states, worker routines, roadwork barriers and detour routing. Persist stages when chunks unload.

**Exit test:** same site reappears at correct stage after reload; active roadwork is visible before a driver reaches it; NPCs do not enter closed work zones; no claim that the site represents a live real project.

## Phase 11 — District expansion pipeline
**Purpose:** expand to all 14 districts. Process the state in manageable batches. For each district: boundaries, towns, road/rail/water layers, terrain, POI list, 3–5 sample chunks, regional home/shop variants, traffic preset, audio zones, one or more hero locations and QA report. Keep data completeness visible.

**Exit test:** road topology connects between region packs; region transitions do not shift coordinates; each district has at least one tested driveable section; unsupported gaps are labelled.

## Phase 12 — Missions, discovery and progression
**Purpose:** provide purpose without forcing combat or harmful content. Add scenic route objectives, photography, deliveries, town errands, tourism route completion, driving school, vehicle test sessions and local discovery cards. Add a reward economy for cosmetics/garage items.

**Exit test:** missions can start/finish/retry; progress saves; directions point to reachable destinations; no mission requires trespass, unsafe stunt or real-world imitation.

## Phase 13 — Long-session optimisation
**Purpose:** stability. Profile CPU/GPU, physics, AI, chunk streaming, textures, GLB decode, audio, cache and memory. Add pooling, instancing, HLOD, compressed textures, disposal correctness and worker processing. Test long sessions and repeated district transitions.

**Exit test:** 20–30 minute continuous play has no uncontrolled memory growth; no repeated chunk duplication; quality controller is stable; minimum device tier has a published tested result.

## Phase 14 — Release and public demo
**Purpose:** prepare a lawful, stable browser release. Finish licence/attribution review, content age review, privacy review, browser compatibility, save migrations, loading errors, crash recovery, CDN manifests and rollback. Publish a real playable demo with accurately stated content scope.

**Exit test:** no known critical bugs; data licences checked; sources credited; game runs on supported browsers/devices; demo claims match content; known omissions are listed.

---

# APPENDIX H — MISSION AND PROGRESSION CATALOGUE

Missions should show the player's car and the world, not rely on combat. Keep objectives clear, optional and replayable. Each mission has `missionId`, title, district, start trigger, steps, destination, timeout (optional), safe route, completion condition, reward, failure/reset behaviour, localisation keys and data/provenance references.

## H1. Scenic discovery route
Drive from a public start point to two or three viewpoints. Optional photo tasks encourage stopping in designated bays. Completion unlocks a map badge, postcard frame or paint colour. The game should not encourage stopping in a live traffic lane or entering restricted land.

## H2. Tea-shop delivery
Collect a fictional parcel or stock box at a public shop loading edge and deliver it to a second public business. Route includes a narrow lane and a junction. NPCs acknowledge a successful delivery. Avoid real food handling or business claims.

## H3. Backwater visitor route
Transport a fictional visitor group to a public jetty/viewpoint. The car stays on mapped roads; water travel is an optional separate non-driving cinematic or later boat system. Include parking instructions that keep pedestrian access clear.

## H4. Hill viewpoint challenge
Reach a public viewpoint using smooth driving and safe stopping. Score is based on route completion and smoothness, not high speed. Add rain/fog variant only after route visibility is tested.

## H5. Parking practice
Park in a marked lot or garage bay with cones. Score on alignment and collision-free completion. This is a game tutorial and not a replacement for real driver education.

## H6. Local market errands
Visit multiple shop types, collect fictional items and follow time windows. NPC vendors give short dialogue and the shopfront schedules respond. Keep the task optional and forgiving.

## H7. Roadwork detour
A fictional road-maintenance event closes one lane. The player follows temporary direction boards to a safe alternate route. No dangerous interaction with workers or equipment.

## H8. Train-crossing patience event
Approach a level crossing, wait behind the barrier, watch a train pass and continue when the crossing opens. Reward is for a clean, patient route rather than attempting to beat a train.

## H9. Vehicle tuning test
Take a car to a safe closed test pad. Compare stock and upgraded tyres/suspension on the same surface. Show game telemetry and explain trade-offs. Never suggest trying the test on public roads.

## H10. Tourist photo collection
Capture landmark, local architecture, vegetation and vehicle photos from public viewpoints. Rewards are cosmetic frames and fictional journal entries. No photography of real private individuals is required.

## H11. Construction progress check
Visit a fictional site after an in-game interval; note its visible stage and take a photo. Reward reflects observation and discovery. Clearly fictional, not a real permit feed.

## H12. Scenic road maintenance awareness
Collect a small fictional package for a roadside public facility, follow detour signs and finish at a safe parking area. Avoid dangerous work operations.

## H13. Rainy-day route
Use a route with different road surfaces and visibility. The player earns points for smooth control and safe following distance, not speed. Add an optional high-contrast weather UI.

## H14. District postcard journey
Visit one or more public locations in each district. Each district postcard includes a researched short fact and source record. Do not include unverified historical claims.

## H15. Public transport connection
Drive to a fictional park-and-ride area, park, then take a scheduled bus/train as a non-interactive transition or simple cinematic. This helps show the multimodal world without building complex passenger gameplay early.

### Progression rules
- No pay-to-win economy.
- Rewards are cosmetic, garage slots or new scenic routes.
- No loot boxes or gambling mechanics.
- Missions can be skipped or repeated.
- Failure returns the player to a safe restart point.
- The game should remain enjoyable in free-drive with no progression grind.

---

# APPENDIX I — TEST MATRIX AND QUALITY ASSURANCE DETAILS

## I1. Geometry tests
Validate invalid/self-intersecting polygons, zero-length segments, disconnected road graph components, duplicate IDs, floating assets, missing GLB references, broken chunk boundaries, improbable building/road dimensions and invalid transforms. Produce a machine-readable report and a human-readable summary.

## I2. World alignment tests
Use known control points from the source dataset. Compare projected and inverse-projected positions. Check coastlines, rivers, bridges, rail crossings and terrain. Do not silently alter source geometry to make a model “look right”; store artist corrections separately with provenance.

## I3. Road tests
- straight segment joins cleanly with curve;
- curve joins at correct elevation;
- lane direction is consistent;
- one-way routes do not route backwards;
- junction turn links are legal;
- traffic queue does not block the entire graph;
- bridge deck is continuous;
- tunnel entrance is not an invisible wall;
- road drain and culvert do not catch wheels;
- road surface friction changes smoothly between material zones.

## I4. House/shop tests
- footprint fits generated massing;
- roof overhangs do not intersect nearby windows;
- foundation touches terrain;
- compound gate connects to wall;
- shopfront is aligned with road side;
- sign text is not clipped or malformed;
- collision is simpler than visible mesh;
- LODs preserve silhouette;
- no floating plants or poles;
- no unlicensed brand or private data.

## I5. Vehicle tests
- wheel pivots rotate on correct axes;
- wheels remain attached across steering/suspension;
- no wheel/body clipping on full steering lock;
- centre of mass is stable;
- suspension does not jitter on a flat plane;
- vehicle can reverse/reset;
- brakes work on wet/dry variants;
- all upgrades stay inside tuned bounds;
- GLB materials and lights render on browser/mobile;
- save/load preserves tune.

## I6. NPC and traffic tests
- pathfinding avoids private/restricted zones;
- safe crossing logic works;
- near-miss reaction is non-graphic;
- repeated horn cooldown behaves;
- dialogue never overlaps indefinitely;
- shopkeeper schedule survives chunk unload;
- bus stop/dwell works;
- signal cycle avoids deadlock;
- train crossing gate remains closed until clear;
- low-tier crowd simulation reduces activity correctly.

## I7. Browser/device matrix
Test current Chrome/Edge desktop, Firefox where supported, Safari/iOS browser and Android Chromium browser. Record OS/browser/GPU, screen size, hardware tier, selected preset, FPS/frame time, memory, load time, input latency and any features disabled. Do not claim broad compatibility without testing.

## I8. Long play and memory tests
Drive for at least 20–30 minutes; cross multiple chunks; visit and leave a landmark; switch car; open/close garage; change weather; enter/exit photo mode; save/reload; repeat. Check no growth in active chunk count, GPU resource count, animation mixers or physics bodies after returning to the starting region.

## I9. Visual review matrix
Capture the same camera positions at morning/noon/sunset/night and clear/rain/fog. Check roof lines, wall material, road-marking contrast, house variety, signs, pole/cable clutter, water edges, vegetation ecology, landmark silhouettes and NPC crowd density. For Lite mode check readability and silhouette first; for Ultra mode check textures, reflections and material quality.

## I10. Performance reports
Report median frame time, 95th/99th percentile frame time, 1% low FPS, CPU main-thread time, GPU time if available, memory estimate, draw calls, triangle count, active physics bodies, NPC/traffic counts, texture memory, transfer bytes, chunk load latency and cache hit rate. Use repeated runs, not one lucky screenshot.

---

# APPENDIX J — DETAILED CODE AND SIMULATION CONTRACTS

The examples in this appendix define interfaces and system boundaries. They are not permission to leave core methods empty. The coding agent must turn each contract into complete tested code, handle errors and document simplifications.

## J1. Game loop contract
Use one monotonic clock. Physics runs at a fixed timestep (for example 1/60 s, adjusted after profiling), while rendering may run at the display refresh rate. Use an accumulator and cap excessive catch-up steps after a tab resumes from background. Pause or slow world simulation when the browser tab is hidden; avoid giant physics jumps. Interpolate visual transforms between the last and current physics state.

```ts
const FIXED_DT = 1 / 60;
let accumulator = 0;
let previousMs = performance.now();
function frame(nowMs: number) {
  const elapsed = Math.min((nowMs - previousMs) / 1000, 0.1);
  previousMs = nowMs;
  accumulator += elapsed;
  input.updateFrame();
  while (accumulator >= FIXED_DT) {
    input.commitFixedStep();
    worldEvents.step(FIXED_DT);
    traffic.step(FIXED_DT);
    npcs.step(FIXED_DT);
    physics.step(FIXED_DT);
    accumulator -= FIXED_DT;
  }
  const alpha = accumulator / FIXED_DT;
  vehicleRenderer.interpolate(alpha);
  camera.update(elapsed);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
```
The actual implementation must guard against hidden tabs, device sleep, unbounded catch-up and disposed scenes. Do not use `setInterval` for physics.

## J2. Physics interface contract
```ts
export interface VehicleInput {
  throttle: number; // clamped 0..1
  brake: number;    // clamped 0..1
  steer: number;    // clamped -1..1
  handbrake: number;
  gearRequest: -1 | 0 | 1;
}
export interface WheelTelemetry {
  grounded: boolean;
  compression: number;
  contactPoint: [number, number, number];
  contactNormal: [number, number, number];
  longitudinalSlip: number;
  lateralSlip: number;
  angularVelocity: number;
}
export interface VehicleTelemetry {
  speedMps: number;
  gear: number;
  rpmEstimate: number;
  heading: number;
  yawRate: number;
  wheels: WheelTelemetry[];
  assistActive: boolean;
}
```
`VehiclePhysics.step(dt, input, surfaceQuery)` must apply forces and return telemetry. It should not read DOM controls or modify UI. `VehicleController` maps input to physics. `VehicleRig` maps physical state into mesh transforms. `VehicleAudio` reads telemetry and controls sound. `GarageService` changes config only while parked/garage scene is active. Keep all responsibilities separate.

## J3. Wheel suspension calculation contract
For each wheel, define a suspension anchor in chassis local space, suspension travel direction, rest length, radius, spring rate, damping, steering flag and driven/braked flags. Cast from the anchor along the travel direction to ground. Compute compression from rest length minus hit distance adjusted for radius. Compute relative velocity at contact. Spring force is proportional to compression; damping opposes suspension velocity. Clamp to stable limits. Apply force at contact point. If no contact, use airborne visual extension and do not apply tyre force.

The tyre-force model should resolve chassis velocity at each contact into longitudinal and lateral components. Estimate slip and apply forces limited by normal force × surface friction. Apply drive force only to driven wheels and brake force only to braked wheels. Handbrake may reduce rear tyre lateral grip in a controlled game profile; do not create unpredictable flips. Add debug arrows for spring, longitudinal and lateral force. Clamp forces and test on flat/curved/wet/uneven road surfaces.

## J4. Road graph contract
```ts
export interface RoadNode {
  id: string;
  position: [number, number, number];
  junctionId?: string;
  chunkId: string;
}
export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  centreline: [number, number, number][];
  roadClass: string;
  surface: string;
  oneWay: boolean;
  laneIds: string[];
  lengthM: number;
  sourceConfidence: string;
  chunkId: string;
}
```
Graph services: nearest edge query, route path query, lane transition query, closure update, chunk-border stitching and debug rendering. Separate road geometry from graph topology. Ensure multi-level bridges/underpasses do not connect purely because their x/y coordinates overlap.

## J5. Traffic agent update contract
A traffic agent stores current edge/lane, path cursor, target speed, acceleration smoothing, following gap, indicator state, next turn, junction reservation and vehicle profile. Update high-priority agents near player every physics step or a decimated safe interval; update medium agents less often; distant agents become schedule aggregates. Do not teleport an active nearby vehicle between lanes. A route change must preserve position and orientation.

## J6. NPC decision update contract
A nearby NPC stores schedule, current nav path, task, personality values, mood, recent event memory, current animation state and next decision time. The system should evaluate only when relevant events occur or a timer expires. Use deterministic seeds for idle variants. Collision avoidance runs at a higher priority and can interrupt any animation. Dialogue triggers use stable keys and cooldowns. Offscreen NPCs become compact schedule summaries with no live skeletal animation.

## J7. World chunk manifest validation
A manifest must be schema-validated before any asset is instantiated. Validate chunk ID, bounds, district ID, road graph path, referenced GLBs, textures, POIs, NPC/traffic zones, estimated memory and provenance. Reject invalid URLs/path traversal. Use versioned manifests. If an asset is unavailable, use a clearly selected fallback model and log the issue; do not fail the whole world if a decorative prop is missing.

## J8. Safe world interaction interface
Use interaction types such as `LOOK`, `TALK`, `DELIVERY_HANDOFF`, `PHOTO_POINT`, `GARAGE`, `SHOP_VISUAL`, `DISCOVERY` and `PUBLIC_SERVICE_INFO`. Each interaction declares range, cooldown, safe state, prompt key, action callback and required mission state. Avoid arbitrary HTML/JS from content data. All interaction content must be authored/localised and validated.

## J9. Save schema contract
Save schema contains version, createdAt, lastPlayedAt, selectedVehicleId, ownedVehicleIds, vehicleTuneRecords, discoveredPOIIds, missionState, localWorldEventState, constructionStageRecords, preferences and accessibility settings. Keep large assets out of save records. Implement `migrateSave(oldVersion)` and backup before destructive migration. Handle corruption with a safe recovery state; never silently overwrite a valid save with an empty one.

## J10. Resource disposal contract
Every resource owner must state whether a geometry/material/texture/audio buffer is shared. Use reference counts or per-chunk ownership. When a chunk unloads, detach its root, release only its owned resources, remove physics bodies, cancel path jobs, release audio zones and unregister NPC/traffic spawners. Add leak tests that compare resource counts before/after repeated load/unload cycles.

## J11. Error/fallback policy
- A missing optional shop prop: log warning and use generic prop.
- A missing required road collision: do not spawn the player there; show a loading/recovery error.
- A missing landmark interior: retain exterior and disable entry with a clear prompt.
- A missing texture: use a neutral material and log asset ID.
- A failed chunk request: retry with backoff, then expose a retry button or safe spawn.
- Invalid source layer: reject at offline build stage; do not ship broken geometry.

## J12. Developer debug modes
Provide toggles for: chunk bounds/states; road graph/lane IDs; traffic paths; NPC navmesh/path; collision shapes; wheel contact/suspension; physics force vectors; LOD level; draw-call count; geometry/texture memory estimates; provenance/confidence colours; source IDs; POI access boundaries; sound zones and weather fields. Debug modes must be disabled or hidden in release builds.

---

# APPENDIX K — DISTRICT-BY-DISTRICT WORLD-BUILDING PROFILES

Use these profiles as art-direction briefs, not as proof that every street or building has been surveyed. For each district, obtain current boundaries, road/rail/water/land-cover data, administrative names and destination references. Check every destination's existence, spelling, access and public status before implementing it. Distinguish the real destination from fictional surrounding businesses. Keep a source URL and verification date for each hero landmark.

## K1. Thiruvananthapuram

**Regional visual identity:** Coastal capital, dense urban streets, institutional and government areas, older residential lanes, beach edges, low hills and wooded uplands. The city centre should feel denser and more mixed-use than rural regions. Use compact shopfronts at ground level, apartments and offices above, compound walls around many homes, bus stops, junction signs and overhead services. Do not turn the entire city into a generic modern metropolis.

**Hero-location candidates:** Sree Padmanabhaswamy Temple precinct (represent exterior context respectfully; temple entry restrictions and worship boundaries must be observed), Napier Museum surroundings, Kanakakkunnu grounds, Shanghumugham, Kovalam coastal zone, Varkala cliff zone (district boundary and access must be checked), Ponmudi hill road and Neyyar region. Confirm current visitor access and road connectivity.

**Street palette:** Urban arterial roads, narrow market streets, residential side roads, coastal roads, shaded avenues, steep hill links and institutional access roads. Include realistic drain covers, kerbs, footpaths where present, bus shelters, auto stands and crossing markings. In rural edges, show laterite cuttings, tiled roofs, coconut compounds and mixed vegetation.

**Residential forms:** compact urban concrete homes, older tiled-roof courtyard homes, multi-storey flats, gated compounds, hillside homes, coastal homes raised or protected from water, small rental buildings and mixed shop-house blocks. Avoid repeating one façade across all neighbourhoods.

## K2. Kollam

**Regional visual identity:** Cashew and port heritage, backwaters, islands, coastal stretches, canals, lake edges and mixed urban/rural settlement. Roads should frequently interact with water: small bridges, culverts, boat jetties, retaining edges and wetland vegetation. Avoid placing generic beaches on every shore; distinguish lake, river, canal and sea materials.

**Hero-location candidates:** Ashtamudi Lake, Munroe Island, Thangassery lighthouse/coastal heritage, Palaruvi region and Thenmala/ecotourism zone. Validate public access, protected areas and actual road/boat approach.

**Street palette:** Town roads with commercial strips, rural lanes between compounds, narrow canal bridges, coastal roads, forest approaches and market areas. Include fish markets as visual public commerce zones, not as uncontrolled piles of props. Add small ferry/boat infrastructure where the data supports it.

**Residential forms:** waterfront houses, compact town houses, tiled-roof village homes, laterite and plaster combinations, concrete two-storey homes, small apartments and mixed-use corner buildings. Waterfront compounds need steps, retaining walls, railings and boat access only when geographically justified.

## K3. Pathanamthitta

**Regional visual identity:** Inland river valleys, forested slopes, pilgrimage routes, plantations, rural settlements, rubber-growing landscapes and hilly roads. Town density should transition into dispersed houses and deep green terrain. Respect sacred and protected locations; represent public approaches without inventing interior access.

**Hero-location candidates:** Gavi region, Perunthenaruvi, Konni elephant/forest tourism facilities, Aranmula heritage context, Sabarimala public approach/route context where appropriate, and river landscapes. Confirm seasonal access, permits and protected-area restrictions.

**Street palette:** narrow village asphalt, sloped approach roads, forest-edge links, small bridges, junctions with local shops, bus stops and pilgrimage service areas. Add steep gradients and drainage channels, but avoid unsafe road geometry that causes impossible vehicle handling.

**Residential forms:** rural detached homes, compound walls, rubber-estate worker housing where supported, tiled-roof heritage dwellings, concrete family houses, small town commercial buildings and hostel/lodge typologies around visitor routes. Vegetation should vary by elevation and land use.

## K4. Alappuzha

**Regional visual identity:** Backwaters, canals, paddy fields, narrow levee roads, bridges, boat jetties, coastal settlements and dense town streets. Water is a primary world system. Model water-level edges, embankments, paddy bunds and small access roads correctly; do not place broad motor roads where only a narrow bund or boat route exists.

**Hero-location candidates:** Alappuzha beach and pier context, Kuttanad landscape, Pathiramanal region, Marari coastal area and selected backwater routes. Confirm boat-only access versus road access. Tourist boat routes should be separate from the car road graph.

**Street palette:** tight urban roads, canal-side roads, village links, low bridges, paddy-field causeways and coastal corridors. Include realistic bollards, parapets and narrow sections. Provide safe passing bays where a road is truly narrow; don't make every road a four-lane highway.

**Residential forms:** canal-front houses, raised/plinth homes, tiled-roof houses, compact concrete homes, waterfront homestays, dense town houses and small lodge/shopfront combinations. Add verandas and shaded sit-outs. Use water-sensitive material wear and vegetation.

## K5. Kottayam

**Regional visual identity:** Rubber estates, lake and river edges, rolling midlands, church/town landmarks, market roads and rural compound homes. Dense greenery and estate tracks should contrast with busy commercial centres. Use terrain to create gentle but meaningful road gradients.

**Hero-location candidates:** Kumarakom backwater region, Ilaveezhapoonchira, Vagamon approaches (district boundary check), Kottayam town heritage and local lake views. Model boat access where relevant; don't invent car access to islands.

**Street palette:** town shopping roads, estate access links, village junctions, narrow bridges, lakeside roads and hill approaches. Include visible signboards, private bus stops and small workshops with locally plausible proportions.

**Residential forms:** rubber-estate homes, spacious compound houses, tiled-roof traditional dwellings, concrete multi-level family homes, compact town apartments, churches/community halls as public landmarks, and small shop-house fronts. Model sloped plots and retaining walls on hills.

## K6. Idukki

**Regional visual identity:** Western Ghats mountains, tea estates, cardamom and spice plantations, dams/reservoir contexts, forest, mist, hairpin roads and high-altitude settlements. This district is a core scenic driving region, but roads must reflect actual terrain and access. Reservoir shorelines and dam facilities require accurate public boundaries and no invented trespass routes.

**Hero-location candidates:** Munnar, Eravikulam National Park visitor context, Mattupetty, Top Station, Thekkady/Periyar public visitor zone, Idukki arch dam public viewpoints, Ramakkalmedu and hill viewpoints. Check park rules, seasonal closures, road class and location boundaries.

**Street palette:** steep hill roads, hairpins with safe sight distance, estate roads, small market streets, retaining walls, roadside drains, fog-prone bends, bridges and tourist pull-offs. Use guardrails only where justified; avoid the unrealistic continuous guardrail look. Add road-edge reflectors and signs with context-aware placement.

**Residential forms:** tea-estate worker quarters and bungalows where verified, hill-station guest houses, compact market-town buildings, sloped-roof homes, stone/plaster retaining structures and rural concrete houses. Roofs should show rain management: gutters, downpipes, overhangs and moss/water staining selectively.

## K7. Ernakulam

**Regional visual identity:** Kochi metropolitan density, port and island connections, backwaters, industrial/commercial edges, historic Fort Kochi streets, modern apartments and suburban village zones. Urban design should change by neighbourhood. Use bridges, ferries, container-port silhouettes only in appropriate areas, and dense mixed-use streets.

**Hero-location candidates:** Fort Kochi heritage streets, Mattancherry, Marine Drive, Bolgatty public visitor context, Cherai beach, Hill Palace, and selected waterfront routes. Preserve actual access restrictions and avoid recreating private compounds as tourist interiors.

**Street palette:** dense city arterials, narrow heritage lanes, market streets, suburban divided roads, flyovers, bridge decks, coastal lanes and industrial access roads. Model lane discipline and signage for left-hand traffic. Add pedestrian crossings, bus bays, traffic lights and auto stands where the road class supports them.

**Residential forms:** Fort Kochi/heritage house silhouettes based on public references, colonial-era frontage inspirations without copying protected interiors, compact Kerala tiled houses, dense apartment towers, gated suburban villas, older mixed-use buildings and waterfront homes. Build modular façade variation by block.

## K8. Thrissur

**Regional visual identity:** Cultural and commercial city core, temple and roundabout context, paddy and coconut landscapes, river and coastal edges, traditional houses and newer urban expansion. Event spaces can feel lively without creating unsafe crowd density. Keep temple precinct depictions respectful and public-space oriented.

**Hero-location candidates:** Thrissur heritage/cultural precinct, Athirappilly/Vazhachal public visitor area, Peechi region, coastal Chavakkad/Guruvayur public approaches and local heritage sites. Verify entry rules and seasonal waterfall restrictions.

**Street palette:** ring/roundabout style urban roads, market lanes, village roads, forest/waterfall approaches and coastal strips. Use realistic bus traffic, roadside shops, parking bays and pedestrian flows. Waterfall approach roads should reflect topography and forest boundaries.

**Residential forms:** tiled-roof traditional homes, family compounds, city apartments, commercial blocks, small lodges, workshop rows, rural concrete homes and institutional campuses. Distinguish old-town rooflines from new suburban housing.

## K9. Palakkad

**Regional visual identity:** Palakkad Gap, dry-hot plains, paddy fields, forts, canals, wind corridors, hills and forest edges. Use seasonal appearance: dry-season grass and dusty shoulders versus monsoon greenery. Avoid showing a tropical wetland on every terrain tile.

**Hero-location candidates:** Palakkad Fort, Malampuzha, Silent Valley visitor gateway (protected-area constraints), Nelliyampathy routes and selected heritage/agricultural landscapes. Use actual public visitor routes and avoid unapproved forest tracks.

**Street palette:** hotter dry-region town roads, broad highways, agricultural connectors, village roads, hill switchbacks and canal bridges. Road dust, sun glare and heat haze may appear as optional effects; they must not reduce visibility unfairly.

**Residential forms:** courtyard and tiled homes, traditional nalukettu-inspired public-reference forms, compact town homes, concrete family houses, dry-climate shaded verandas, farm buildings and shop rows. Use tree shade strategically and show irrigation/canal structures only where data supports it.

## K10. Malappuram

**Regional visual identity:** dense settlements, rolling hills, river valleys, busy market towns, coastal and inland variety, mosques and community institutions as respectful public architecture, and roadside commerce. Buildings can be tightly spaced; road width and frontage should vary.

**Hero-location candidates:** Kottakkunnu, Nilambur teak/forest visitor context, Kadalundi region, Tirur heritage references and selected hill/river landscapes. Check ecological protection, access and boundaries.

**Street palette:** busy commercial streets, junctions, narrow residential lanes, rural hill roads, river bridges and coastal access. Populate with realistic bus stops, auto stands and small workshops. Avoid stereotyped religious or community visual cues; use only verified public building forms and neutral treatment.

**Residential forms:** compact urban concrete houses, multi-storey family homes, tiled-roof rural houses, hillside homes with retaining walls, town apartments, mixed-use blocks and small market compounds. Add balconies, shade screens, water tanks and rooftop solar selectively.

## K11. Kozhikode

**Regional visual identity:** historic trading city, beach promenade, commercial streets, inland hills, rivers and plantation/forest edges. The city should feel active with food shops, bakeries, bookshops, bus stations and local market clusters, but all names and logos in the game should be fictional unless licensed.

**Hero-location candidates:** Kozhikode beach, Kappad, Beypore port/boat-building public context, Thusharagiri visitor approaches, Kakkayam region and local heritage sites. Confirm actual public access, waterfront boundaries and road approach.

**Street palette:** dense commercial cores, beach-front roads, suburban connectors, hill approach roads and small river crossings. Include street vendors in designated safe zones, shaded pavements, drainage and bus/auto movement.

**Residential forms:** mixed-use city buildings, older tiled homes, narrow-lot concrete homes, suburban multi-floor houses, coastal houses and hill dwellings. Add distinct roof profiles and compound-wall gates.

## K12. Wayanad

**Regional visual identity:** plateau and mountain edges, forests, plantations, lakes, waterfalls, caves and dispersed settlements. Mist and monsoon are common art-direction elements but not permanent weather. Roads should have real topographic curvature, forest boundaries and landslide-risk context represented safely.

**Hero-location candidates:** Pookode Lake, Banasura Sagar, Edakkal access area, Soochipara visitor approach, Muthanga public visitor context and selected viewpoints. Respect protected areas, tribal-community privacy and restricted access. Do not recreate private settlements as tourist attractions.

**Street palette:** steep ghat connectors, plateau town streets, plantation lanes, forest-edge roads and tourist approach routes. Add slope drains, retaining walls, curve warnings, safe pull-offs and roadside vegetation. Never reward risky driving through blind bends.

**Residential forms:** plantation bungalows where verified, sloped-roof hill homes, compact market town buildings, concrete rural homes, small homestays, estate structures and roadside shops. Use terraced plots, rainwater management and damp surface wear.

## K13. Kannur

**Regional visual identity:** long coastline, forts, beaches, river estuaries, traditional tharavadu references, laterite architecture, dense northern Kerala town streets and hill/forest edges. Distinguish coastal laterite and tiled-roof settings from modern concrete neighbourhoods.

**Hero-location candidates:** St. Angelo Fort public exterior and visitor access, Muzhappilangad drive-in beach access (verify permitted driving zones and current rules), Payyambalam beach, Aralam visitor context, and Theyyam cultural references only with respectful, researched context and event permissions.

**Street palette:** coastal road segments, town shopping streets, narrow laterite lanes, river bridges, village links and forest-edge approaches. Add realistic fishing harbour props only near mapped harbour locations.

**Residential forms:** laterite and plaster houses, traditional tiled homes, courtyard family compounds, modern concrete villas, compact town apartments, coastal homes and mixed-use shopfronts. Use deep verandas and roof overhangs where climate and reference support them.

## K14. Kasaragod

**Regional visual identity:** northern coastal landscape, forts, estuaries, laterite hillocks, coconut groves, backwater edges and a mix of architectural traditions. The region's visual palette should not simply duplicate Kannur; research local building and language signage patterns without stereotypes.

**Hero-location candidates:** Bekal Fort and beach public areas, Valiyaparamba backwater context, Ranipuram visitor approach, Ananthapura Lake Temple public approach and selected coastal/heritage locations. Verify visitor routes, access and sacred-site boundaries.

**Street palette:** coastal highways, market town roads, narrow village lanes, ferry/bridge approaches, plantation roads and hill routes. Use local vegetation and dry/wet seasonal shifts.

**Residential forms:** laterite compound homes, tiled-roof houses, modern concrete family homes, coastal homes, small town shop-house blocks and rural settlement clusters. Model courtyard walls, gates, shaded verandas and rainwater drainage carefully.

### K15. Cross-district consistency rules
- District borders are administrative data, not sudden changes in vegetation or architecture. Use gradual transition zones where real geography allows.
- A house archetype can appear in multiple districts, but its frequency, plot shape, roof material, vegetation and frontage should vary by region.
- A tourist destination may cross district boundaries or have a commonly used name different from the administrative name. Store alias names and verified district mapping.
- Do not create exact-looking private addresses. Use public roads and public-facing visual context; fictionalise private plots when detailed parcel data is absent.
- For each district, maintain a visual reference board with rights status and date. Do not scrape and bake random web images into textures.

---

# APPENDIX L — KERALA HOUSE AND COMPOUND ASSET BIBLE

The most important visual promise is that ordinary roads feel inhabited. Houses must not look like a repeating kit of identical cubes. Build a modular architecture system with enough variation to create thousands of plausible combinations while respecting known local patterns. Procedural variety is not the same thing as exact representation: mark the asset as a regional archetype unless it is a licensed, verified model of a public building.

## L1. Architectural rule system

Every house generator takes an input record:

```ts
interface HouseArchetypeInput {
  archetypeId: string;
  regionProfile: string;
  plotWidthM: number;
  plotDepthM: number;
  roadFacingSide: "N" | "E" | "S" | "W";
  floors: 1 | 2 | 3;
  roofType: string;
  wallFinish: string;
  plinthHeightM: number;
  verandaDepthM: number;
  compoundType: string;
  terrainSlope: number;
  rainExposure: number;
  constructionEra: "older" | "mixed" | "recent";
  confidence: "verified" | "regional_archetype" | "procedural";
  seed: number;
}
```

The generator must validate constraints before producing geometry. A plot cannot have a veranda deeper than the remaining usable front yard. A sloped plot needs stepped plinths, retaining walls or a foundation treatment. A roof needs overhang, gutter/downpipe logic and plausible drainage. Doors and windows must align to floors. Stair geometry must reach a real landing. Compound gates must align to an access path. Do not allow plants to grow through doors, balconies or driveways.

## L2. House families to implement
1. **Compact single-floor concrete home:** rectangular or L-shaped footprint, flat or low-pitched roof, small shaded veranda, two to four windows, water tank or solar panel as optional roof props, boundary wall and metal gate.
2. **Two-storey family home:** varied balcony placements, external stair or internal stair hint, tiled/sloped or flat roof, sunshade projections, compound driveway, meter box and water drainage.
3. **Traditional tiled-roof dwelling:** steep tiled roof, timber or painted fascia details, deep eaves, veranda, shaded openings and a courtyard/compound relationship. Use researched references; avoid presenting one temple-like roof profile as universal.
4. **Nalukettu-inspired courtyard archetype:** inner courtyard void, multiple roof wings, timber-colour trim and shaded corridor. Use only as a broad inspired archetype unless a specific heritage building is licensed and researched.
5. **Laterite/plaster home:** exposed laterite or plastered wall patches, robust plinth, tiled or sheet roof, small veranda and vegetation that fits local climate.
6. **Coastal home:** raised plinth where appropriate, corrosion-aged railings, salt-weathered paint, rainwater collection and wind-exposed planting.
7. **Hillside home:** stepped retaining wall, switchback driveway or stairs, sloped plot foundation, drainage channels and mountain-facing veranda.
8. **Tea-estate bungalow:** larger roof silhouette, veranda and estate landscaping, generated only in supported estate context.
9. **Worker quarters / estate row:** simple repeated structures with controlled variation, shared paths and drainage; avoid caricature or assumptions about residents.
10. **Village shop-house:** shopfront at ground level, residence above or behind, shutter, signboard placeholder and shared side access.
11. **Urban apartment block:** modular floors, balconies, stair core, water tank, parking bay and street-facing shop option.
12. **Rental rooms / lodge:** repeating room modules, corridor or balcony, stair, signboard and parking, used near verified town/visitor centres.
13. **Homestay / small guesthouse:** house-scale massing, garden, parking, shaded sitting area and a fictional nameplate.
14. **Farmhouse / agricultural home:** larger plot, shed, tool storage, service access and field edge.
15. **Modern villa:** varied asymmetry, large glazing, shading fins, compound wall, driveway and garden; use sparingly in rural clusters.
16. **Old town row house:** narrow frontage, shared wall, shuttered shop, upper-floor windows and small signboard.
17. **River/backwater-edge home:** elevated or protected edge when supported, access steps, railings and small jetty only if mapped and permitted.
18. **Community building:** public hall, reading room, anganwadi/school exterior, clinic, post office and service office. Do not label a procedural building as a real institution.
19. **Religious/community architecture:** only public, researched exterior forms and respectful treatment; no fabricated sacred interiors, deity imagery or false claims about active institutions.
20. **Abandoned/renovation home:** faded paint, scaffolding only in a fictional simulated construction state, closed shutters, weeds and safety barriers; do not imply a real property is abandoned.

## L3. Geometry detail hierarchy
**Silhouette first:** roof pitch, roof overhang, floor count, veranda and compound wall determine recognition at distance. Do not spend polygons on unseen door hinges while the building silhouette is wrong.

**Mid-distance:** window frames, sill, sunshades, balcony railing, roof gutter, rainwater downpipe, gate, stair, front step, meter box, wall cap and visible service pipes.

**Close-up:** door frame, handle, grille, ventilation blocks, tile pattern, wall paint variation, plinth texture, drain grating, mailbox, small nameplate, porch light, switchboard and hardware. Detail should use materials, decals and instancing where possible.

Create a hero version for selected visible landmarks and a family of modular low/mid/high variants for common homes. Use baked ambient shading or vertex colour selectively, not a costly unique material for every façade. Keep window glass simple and avoid full-screen transparency sorting problems.

## L4. Roof and rain construction
Roof types include clay tile, concrete slab, coated metal sheet, fibre-cement-like neutral sheet material, and mixed roof forms. Do not use a material or brand texture without permission. Use procedural tile rows and roof ridge pieces for close-up hero assets; use normal/roughness maps or simplified meshes for distant roofs. Show gutter and downpipe continuity. Roof runoff should move to plausible ground drains; avoid pipes terminating in mid-air.

Model roof edges with fascia, soffit and overhang. On sloped plots, roof orientation should follow the authored house design, not automatically align to terrain slope. Add moss/darkening only where shade, humidity and age plausibly support it. Rain streaks should be subtle and never make every house look abandoned.

## L5. Windows, doors and privacy
Window archetypes: sliding aluminium, wooden shutter, grilled window, louvre/ventilation, shopfront glass and small bathroom vent. Use simple interior dark cards for windows at distance. Do not reveal realistic interior family layouts or private room content. For hero houses, add generic furniture silhouettes only when visible from a public viewpoint and not representing a real private address.

Door families: metal gate, timber-look front door, rolling shutter, shop shutter, glass commercial door and service door. Add hinges only to assets intended for close inspection. Doors that open must have correct pivots, collision and interaction affordance. Keep private house doors non-interactive unless the location is wholly fictional and gameplay requires it.

## L6. Compound and plot systems
Compound components: boundary wall, pillars, gate, fence, hedge, low retaining wall, driveway apron, pedestrian gate, drain opening, letterbox, meter niche and plant beds. Generate coherent combinations rather than random scatter. Gate width must match driveway width; steps must connect road/yard levels; retaining walls need terrain support; drain openings should align with street drainage direction.

Plot generator inputs include footprint area, setback range, slope, road access and density class. Do not infer ownership or exact property boundaries from an approximate footprint. Use non-identifying generic plot divisions when a precise cadastral parcel is unavailable.

## L7. Materials and palette controls
Create a region-aware but restrained material palette: lime/plaster white and off-white, muted cream, pale grey, sand, soft pastels, terracotta, weathered timber, laterite red-brown, concrete grey, roof clay, coated metal and dark stone. Use seeded variations and exposure controls. Avoid oversaturated tropical colours across every building. Store material names as neutral asset keys; fictional brand names go in game UI metadata, not texture files.

PBR guidelines: wall roughness typically high; glass smooth but not mirror-like; roof tile roughness high with broad normal detail; painted metal medium roughness; rubber high roughness; wet surfaces change roughness and reflectivity in a restrained range. Calibrate under one neutral reference lighting setup. Do not tune all materials under a single sunset scene and assume they will work at noon.

## L8. House cluster composition
A settlement block generator should receive density, road class, terrain, land-use hints, water proximity and district profile. Compose frontages, side yards, gardens, service paths and trees. Include gaps and irregular plot widths. Houses should face access roads or a plausible lane, but not all face the same compass direction. Ensure emergency/vehicle access only where appropriate. Add small alleys or pedestrian shortcuts only when they connect logically and are navigable.

Test every generated block from a driving camera. Check repeating roof patterns, floating walls, blocked doorways, houses clipping road, trees blocking visibility, driveway slopes and confusing entrances. Use seeded procedural variation so bugs are reproducible.

---

# APPENDIX M — SHOPS, MARKETS, STREET FURNITURE AND PUBLIC LIFE

A convincing Kerala environment depends on micro-details. Shopfronts are not generic rectangles with random text. Create a structured library, then place businesses with realistic frontage, service access, signage density and sidewalk interaction. All fictional business names should be original and non-infringing; real business names/logos require rights and verification.

## M1. Shop typology catalogue
- **Tea shop / chayakkada:** compact frontage, counter, kettle silhouette, benches, menu board, shutter or awning, waste bin and safe standing area. Avoid crowding the driving lane.
- **Bakery:** glass display, counter, bread/rusk shelf silhouettes, menu signage, small seating and delivery access. Use fictional packaging brands.
- **Grocery / petty shop:** shelf silhouettes, refrigerator box, scale, crates, shutter and hanging shade. Do not create readable fake real phone numbers.
- **Supermarket:** wider frontage, multiple glass bays, parking apron, trolley/basket props and signboard.
- **Vegetable/fruit shop:** produce crates, canopy, weighing counter and drain/waste area. Place goods within plot boundary.
- **Fish/meat market:** hygienic, stylised non-graphic presentation, washable surfaces, shaded display and proper waste containment. No gore.
- **Medical store / clinic exterior:** neutral signage, counter silhouettes, waiting bench and accessibility route. Never generate false real clinic names, doctors or medical claims.
- **Workshop / tyre shop:** shutter, tool cabinets, tyre stacks, lift silhouettes and service apron. Vehicles cannot clip into props.
- **Fuel station:** canopy, dispensers, price board with fictional values, safety islands and clear turning radius. No detailed real-world hazardous handling instructions.
- **Mobile/electronics shop:** glass front, device posters with invented designs, repair counter and signboard.
- **Tailor / textile shop:** fabric display, sewing machine silhouette, mannequin without inappropriate presentation and shade.
- **Hardware / building-material shop:** stack zones, covered stock and safe pedestrian bypass. Do not pile assets onto road lanes.
- **Bookshop / stationery:** shelves, school supplies and a readable generic category board.
- **Restaurant / local eatery:** seating, kitchen exhaust silhouette, menu board, bins and parking constraints.
- **Homestay / lodge reception:** welcoming porch, parking and fictional branding.
- **Tourist information centre:** map kiosk, public parking, accessible route and interpretive board.
- **Bus-ticket / travel office:** ticket counter and shelter relation; no fake government authority logos.
- **Co-operative / local service office:** generic public-facing architecture unless a real institution is verified.
- **Flower/pooja goods shop:** neat display and respectful public-space composition.
- **Auto parts shop:** visible spare-part shelves, shutter and safe service apron.
- **Laundry / ironing shop:** folded clothes silhouettes, awning and vent detail.
- **Pet shop / nursery:** plant display, seed bags, pots and shaded outdoor stock. Avoid depicting animal neglect.
- **Cinema / auditorium exterior:** poster frames with original fictional movie posters, marquee and entry plaza. No copyrighted film posters.

## M2. Shopfront parametric system
Each storefront should have: frontage width, floor height, shutter type, door position, signboard zone, awning/canopy, display window, service access, side wall, roof edge and optional upper residence. The sign renderer must support Malayalam and English fonts with correct glyph shaping. Do not use random broken character strings. When text content is not available, use category icons or intentionally blank generic signs rather than garbled fake words.

A store asset should define its sidewalk footprint and interaction anchor. If it has a customer NPC, place a safe standing point away from active traffic. Delivery vehicles should use a curb bay or designated lay-by, not stop in a moving lane without a mission closure/safety barrier.

## M3. Markets and commercial streets
Use market clusters rather than isolated props. A market block can include shops, a covered awning, footpath gaps, vendor carts, public bins, signboards, parking and a junction. Variation should account for road width and traffic density. The player must be able to read the street ahead; don't cover all sightlines with hanging signs, trees or vendors.

Create day schedule profiles: opening, busy period, lunch lull, evening activity, closing. These are authored simulation timings, not claims about real business hours. Let players see shutters open/closed and safe crowd density respond to the time-of-day system. Do not claim a specific real shop is open live without an authorised live data source.

## M4. Street furniture inventory
- Bus shelters: roof, benches, route board, stop marker and safe passenger access.
- Auto/taxi stands: marked bay, waiting area and queue positions.
- Public benches: placed in safe pedestrian zones.
- Waste bins: separated by stylised material categories; do not create unsafe debris piles.
- Public toilets: neutral sign and access path; interior need not be modelled for road gameplay.
- Street lamps: pole, luminaire, wiring attachment and light source only near active player; distant lamps use emissive material.
- Direction signs: fictionalised game sign where not sourced; exact public road signs only if licensed and verified.
- Road mirrors: placed on genuinely blind junctions where appropriate.
- Guardrails/bollards: based on road geometry and terrain.
- Drain grates/culverts: align with terrain, water flow and road elevation.
- Benches, planters, public art and boundary markers: avoid blocking wheelchair access or clear pedestrian width.
- ATM/kiosk silhouettes: no real bank brand unless permitted.

## M5. Malayalam/English text quality
Use a font with proper Malayalam coverage and shaping. Verify conjuncts, chillus, vowel signs and line wrapping on desktop and low-end Android browsers. Provide bilingual signage only where the district/context supports it. Keep text legible from an appropriate camera range; distant signs should become icon/colour blocks rather than unreadable fake text. Text meshes should be generated through a proper shaping pipeline or rendered as atlas textures. Include font licence files and attribution in the asset manifest.

---

# APPENDIX N — NPC SIMULATION, PERSONALITY, ATTITUDE AND SOCIAL REACTION MATRIX

NPCs must appear to make sensible choices without requiring a large language model for every pedestrian. Use authored behaviour trees/state machines plus lightweight utility scoring. A small number of nearby characters can have high-quality animation and richer event responses; distant population should be aggregated. Never let a random personality score override safety or accessibility rules.

## N1. NPC data model

```ts
interface NPCProfile {
  id: string;
  archetype: "resident" | "shopkeeper" | "commuter" | "student" |
    "tourist" | "worker" | "driver" | "vendor" | "staff";
  ageBand: "child" | "teen" | "adult" | "senior";
  presentationSet: string;
  clothingSet: string;
  languageSet: string[];
  routineId: string;
  traits: {
    sociability: number; patience: number; caution: number;
    punctuality: number; curiosity: number; helpfulness: number;
  };
  accessibility: { mobility: string; needsClearPath: boolean };
  currentTask: string;
  currentMood: string;
  memoryKeys: string[];
  respectPlayerDistance: boolean;
  scheduleSeed: number;
}
```

The game must not infer sensitive personal attributes from a player's behaviour or assign real-world caste/religion/political labels to NPCs. Visual variety should be broad, respectful and non-stereotyped. Children should remain background pedestrians or family-safe NPCs; no exploitation or dangerous interactions. NPC dialogue should avoid slurs, harassment and demeaning stereotypes.

## N2. Behaviour architecture
Use these layers:
1. **Schedule:** where an NPC is expected to be over the simulated day.
2. **Task:** walk to work, wait for bus, shop, sweep, talk, sit, deliver, guide tourist, maintain a public area.
3. **Navigation:** navmesh/roadside graph with obstacles, crossing points and accessible routes.
4. **Utility selection:** choose between available safe tasks according to time, local events, mood and personality.
5. **Reaction:** respond to a relevant event, with cooldown and interrupt priorities.
6. **Animation:** blend idle, walk, turn, wave, point, sit, carry and work loops.
7. **Dialogue:** short authored line selected by context, language preference and cooldown.
8. **Memory:** record only short-lived gameplay facts (player helped, greeted, completed delivery) in local save; no real-world sensitive profiling.

## N3. Personality values are tendencies, not fixed stereotypes
- **Cautious:** waits longer before crossing, keeps more distance from vehicles, steps back from a crowded edge.
- **Patient:** waits calmly at a bus stop, allows others to pass, uses a longer interaction cooldown.
- **Curious:** looks towards a parked unusual car, a scenic view or a public event, but does not enter unsafe traffic.
- **Helpful:** points to a public destination, offers a fictional route hint, or gives a delivery handoff prompt.
- **Busy:** walks with purpose, avoids optional conversation and resumes their task.
- **Sociable:** may wave or greet near a safe interaction zone.
- **Tired:** uses sitting/slow idle variations where the environment has a bench or rest zone.
- **Tourist:** looks at a map or photo point, may ask for directions to a verified public attraction.
- **Shopkeeper:** responds to shop state, customer arrival and delivery interactions.
- **Worker:** uses tool/maintenance animation in a closed work zone with appropriate barriers.

Do not encode personality as moral judgement. Avoid NPCs becoming hostile or aggressive because the player selected a particular car, outfit, language or character look.

## N4. Event/reaction matrix

| Event | Immediate response | Follow-up | Safety rule |
|---|---|---|---|
| Player approaches slowly | glance or greet if in range | optional short dialogue | stay in safe zone |
| Player parks correctly | nearby NPC may continue task | offer interaction prompt | no crowd around moving car |
| Player blocks a shop entrance | shopkeeper gestures to clear access | mark a better parking bay | no threats or violence |
| Player uses horn near pedestrian | NPC may look/startle slightly | resume routine after cooldown | no panic stampede |
| Player drives too close | pedestrian steps to safe path or pauses | temporary caution state | robust collision avoidance |
| Vehicle is parked at viewpoint | tourist may take a photo | discover viewpoint interaction | not in road lane |
| Rain begins | NPCs use umbrellas or seek shelter | ambience and speed adaptation | no sudden path crossing |
| Train approaches crossing | pedestrians wait behind boundary | crossing reopens after safe state | never encourage bypass |
| Bus arrives | queue adjusts and boarding animation starts | bus departs after dwell | don't spawn people inside traffic lane |
| Delivery completed | recipient receives parcel | friendly thanks and save event | no real personal data |
| Player asks directions | NPC points to route marker | map guidance appears | only verified destinations |
| Construction site active | worker remains within barrier | equipment animation from safe distance | no unsafe work instructions |
| Player takes photo | subject may pose if appropriate | photo journal entry | consent-like fictional interaction |
| Player drives away | NPC returns to task | decay short-lived memory | no persistent stalking |

## N5. Attitude and memory model
Attitude is a bounded, local gameplay value. It can change through positive interactions (greeting, giving way, completing an errand, respecting pedestrian zones) and neutral events (passing, parking). Do not make it change dramatically after one minor action. A negative parking event can trigger a brief gesture or dialogue but not a punitive chase. Expire event memory by time and use a small set of stable memory keys. Save only mission-relevant or player-requested discovery state.

Example:

```ts
function applyNpcEvent(npc: NpcRuntime, event: NpcEvent): void {
  if (event.kind === "PLAYER_GREETED" && event.inSafeRange) {
    npc.attitude = clamp(npc.attitude + 0.04, -1, 1);
    npc.reaction = "GREET_BACK";
  } else if (event.kind === "ENTRANCE_BLOCKED" && event.isShopkeeper) {
    npc.reaction = "REQUEST_CLEAR_ACCESS";
  } else if (event.kind === "NEAR_MISS" && event.hasSafePath) {
    npc.cautionUntil = event.timeMs + 5000;
    npc.reaction = "STEP_TO_SAFE_PATH";
  }
}
```

## N6. Schedule profiles
Create schedule templates rather than hardcoding every individual. Example: shopkeeper opens a fictional shop, arranges goods, serves customers, takes a break, closes shutters. A commuter walks to a stop, waits for a bus, boards, travels as part of an aggregate passenger count and exits at another stop. A tourist visits two nearby public viewpoints and rests. A maintenance worker has a timed work zone with cones and barriers. Schedules should be disrupted by rain, a road closure or a local event in a controlled way.

Do not simulate every NPC in real-time when far away. Nearby = full animation/avoidance; medium range = simplified movement and coarse reactions; far = schedule state only; outside loaded region = no live entity. Reconstruct from schedule seed when re-entering a chunk.

## N7. Crowd quality and accessibility
Crowd density must be bounded by walkway width and escape paths. Keep a clear strip for wheelchairs and pedestrians. Do not spawn NPCs inside roads, railways, water, vehicle collision bounds, construction work zones or private areas. Walking speeds and crossing decisions must be predictable. Provide reduced crowd settings for performance and comfort. Never simulate crowd crushes or graphic injury.

---

# APPENDIX O — VEHICLE COLLECTION, UPGRADES AND OWNERSHIP SYSTEM

Cars are central to the experience. Create a varied original fleet with distinct proportions, handling and sound. Do not copy real manufacturer logos, copyrighted dashboard layouts or exact proprietary vehicle meshes without permission. For a real-world-inspired vehicle, use a fictional brand/model and original design details; if a licensed real vehicle is later added, store licence evidence and approved asset scope.

## O1. Fleet categories
- Compact hatchback: short wheelbase, light steering, low power, good town manoeuvrability.
- Premium sedan: balanced comfort, stable highway ride, moderate acceleration.
- Sport sedan: stronger engine, firmer suspension, responsive turn-in and larger brakes.
- Sports coupe: low centre of gravity, rear or all-wheel drive depending on variant, higher grip potential.
- Supercar: high performance but more demanding traction and braking.
- Hypercar: rare high-end unlock, not necessary for early progression.
- SUV: higher seating, larger mass, more suspension travel and useful ground clearance.
- Off-road SUV: configurable drive modes and rough-surface tyres; don't allow it to climb impossible slopes.
- Pickup/utility vehicle: load handling and practical delivery missions.
- Electric performance car: instant torque, battery state for gameplay and distinct motor sound.
- Classic car: older handling characteristics and a restoration progression path.
- Local traffic fleet: hatchbacks, sedans, vans, buses, goods vehicles, auto-rickshaws and two-wheelers, with original generic styling.

## O2. Vehicle configuration schema

```ts
interface VehicleConfig {
  id: string;
  displayName: string;
  class: string;
  massKg: number;
  wheelbaseM: number;
  trackFrontM: number;
  trackRearM: number;
  centreOfMass: [number, number, number];
  engine: { torqueCurve: number[]; maxRpm: number; type: string };
  transmission: { gears: number[]; finalDrive: number };
  drive: "FWD" | "RWD" | "AWD";
  differential: string;
  tyres: { radiusM: number; widthM: number; gripDry: number; gripWet: number };
  suspension: { spring: number; damper: number; travelM: number };
  brakes: { frontTorque: number; rearTorque: number; abs: boolean };
  aero: { dragCoefficient: number; frontalAreaM2: number; downforceScale: number };
  handlingAssist: { stability: number; steeringLimitLowSpeed: number; steeringLimitHighSpeed: number };
  visualModel: string;
  soundProfile: string;
}
```

Values need to be tuned against repeatable in-game tests, not guessed from a vehicle badge. Keep physical units internally in metres, seconds, kilograms and newtons. Convert to display units at the UI boundary.

## O3. Upgrade catalogue
**Performance:** engine tune stages, intake/exhaust visual package (game abstraction), transmission tuning, final-drive ratio, differential response, cooling capacity, brake rotor/caliper class, tyre compound and suspension package. Every upgrade should describe handling trade-offs rather than only raising one “power” score.

**Suspension:** spring and damper presets for comfort, balanced and sport; ride-height adjustment within a safe range; anti-roll tuning; tyre alignment abstraction. Avoid unrealistic zero-travel setups that clip road geometry.

**Tyres:** road, touring, performance, wet-weather and light all-terrain classes. Grip changes by surface and weather. A tyre choice should affect braking, turn-in, rolling resistance and noise.

**Cosmetics:** paint, vinyls, wheel designs, rims, caliper colour, spoiler, bumper accents, mirrors, window tint within safe visibility, interior trim, seat upholstery, steering wheel and number plate style. Use fictional plate formats for the game; don't generate real identifiable plates.

**Utility:** roof rack, luggage carrier, tow attachment or storage item where the vehicle class supports it. These may change drag/mass.

## O4. Garage and upgrade UX
The garage needs: vehicle preview, rotate/zoom, category tabs, before/after comparison, cost, unlock condition, handling effect, save/cancel and a reset button. Never make an upgrade silently overwrite an existing setup. Keep multiple saved tune presets per vehicle. Show clear status if an upgrade is cosmetic versus functional. Support low-end mode with static preview or reduced lighting.

## O5. Vehicle state and damage abstraction
For a family-safe driving game, vehicle condition can be represented through non-graphic cosmetic wear, dirt, water splashes, and a repair cost after a rough collision. Avoid detailed injury or realistic crash destruction. The player can reset/recover a vehicle at a safe location. State can include fuel/charge only if it improves the simulation; make it optional and accessibility-configurable.

## O6. Audio design
Create original sound profiles: engine idle, acceleration layers, gear change, tyre roll, gravel, wet asphalt, wind, cabin attenuation, indicator, horn and doors. Avoid sampled proprietary engine recordings without a licence. Use load/RPM blend, vehicle speed and camera position to mix audio. Keep the horn short and non-aggressive. Provide volume sliders and reduced-motion/quiet play options.

---

# APPENDIX P — ROADSIDE UTILITIES, ELECTRIC POLES, TELECOM, RAIL AND PUBLIC INFRASTRUCTURE

These systems are important visual identity assets but must be treated as decorative/game-world infrastructure, not instructions for real electrical, railway or road engineering. Keep operational details abstract and safe. Do not expose real utility vulnerabilities, control cabinets, security routines or hazardous work procedures.

## P1. Electric pole families
Create generic visual pole archetypes: concrete distribution pole, streetlight pole, simple wooden/rural pole where appropriate, compact urban streetlight, high-mast public lighting and decorative heritage lamp. The model may show insulators and crossarms as visual shapes, but do not model exact energised wiring diagrams or label voltages. The game must never invite the player to climb poles, manipulate wires or interact with electrical cabinets.

Poles need: base/ground contact, slight taper, weathering, attachment brackets, generic insulator silhouettes, optional transformer silhouette only as a protected distant prop, streetlight arm, safety clearance and a collision capsule. Do not run cables through trees, windows, road lanes or across vehicle clearance incorrectly. For low-end mode, merge far pole meshes and use simplified cable lines or omit cables where draw calls are expensive.

## P2. Street lighting
Streetlights are placed by road class and public-space lighting zones, not at arbitrary uniform intervals. Use a day/night system with a gradual brightness curve, local light near the player only, and baked/emissive far lights. Do not create hundreds of real-time shadow-casting point lights. Use pooled lights and a cap on simultaneous dynamic lights. Ensure light does not clip through house walls or flood interiors unrealistically.

## P3. Telecom and cable clutter
Use generic telecom poles, cable bundles and junction boxes as silhouette-level props. Avoid real operator branding and exact network layouts. Cable density should be varied and controlled so the view remains readable. No interactive access to telecom cabinets or network systems. A city block may show more bundled cables than an open rural road, but do not exaggerate every street into a dense web.

## P4. Drainage and monsoon infrastructure
Drain families: open side drain, covered concrete drain, grated inlet, culvert, roadside channel, canal edge, retaining-wall outlet and watercourse. The game can represent rainwater flow visually but must not use real flood-risk maps to make claims about a specific private property. Use water-flow direction from terrain and drainage data only where available. Avoid placing open drains where the player/pedestrian path should be accessible.

## P5. Railway systems
Model rails, sleepers, ballast, overhead structures where relevant, signals, warning lights, barrier arms, crossing signs, station platforms, footbridges and fences as visual public infrastructure. Use simplified train path physics and rigid constraints. Do not allow the player to drive onto tracks, pass a lowered gate or collide with a train for reward. If a crossing is active, stop the player at a clear safe boundary; if the player ignores it, use a non-graphic reset/mission failure response.

Train categories can include generic passenger train, suburban/local service, express silhouette and freight train. Use original paint schemes or properly licensed/verified liveries. Don't claim an exact real train number or timetable unless data is licensed and current. Use fictional schedules for ambient service.

## P6. Station layout
A station block can include platform, roof, benches, nameboard, ticket building, accessible ramp/footbridge, public parking, auto/bus connection, boundary wall and a safe pedestrian route. Use real station names only when verified. The station is a public place; avoid replicating secured operational rooms or control infrastructure.

## P7. Bus and road public transport
Generic Kerala-style private/public bus silhouettes can be represented with fictional branding, safe driving and believable turn radii. Use bus stops, passenger queue points, route boards and bay pull-ins. A bus should not stop at a location that blocks a junction or pedestrian crossing. Two-wheelers, autos and buses need lane/space profiles so traffic doesn't overlap unrealistically.

---

# APPENDIX Q — DATA ACQUISITION, ACCURACY, LICENSING AND MAINTENANCE WORKFLOW

An accurate regional game is a data operation as much as an art project. Keep a repeatable pipeline from source to runtime. Do not manually trace a whole state in a 3D editor. Build data ingestion, cleaning, validation, tiling and asset generation as separate tools.

## Q1. Source registry
Maintain `data/sources/source_registry.yml` with fields: source ID, source owner, page URL, dataset URL, retrieval date, update frequency, geographic coverage, scale/resolution, coordinate reference system, licence, attribution text, derivative obligations, commercial-use notes, confidence, contact and removal procedure. Every source asset must point to one or more source IDs. If a term is ambiguous, block commercial release until reviewed.

## Q2. Source selection order
1. Official government or public authority data with clear terms.
2. Open data with explicit licence and coverage metadata.
3. OpenStreetMap-derived data under its applicable ODbL obligations.
4. Licensed aerial/satellite/terrain datasets with an explicit production licence.
5. Original field references, photography or scans with written consent and defined usage.
6. Procedural content where the source data does not cover the feature.

Do not use search-engine image thumbnails as texture sources. Do not scrape private property photos, social media or business interior images. Never bypass map tile terms or remove attribution. Do not use any source if the team cannot state the licence and compliance plan.

## Q3. GIS preprocessing stages
**Ingest:** download only the required region and layers. Store original files read-only with metadata and hash.

**Normalise:** harmonise coordinate systems, tag fields, language names and units. Preserve source IDs and original values.

**Validate:** geometry validity, missing coordinates, duplicate features, impossible road lengths, self-intersections, orphaned graph edges, CRS errors and boundary mismatches.

**Classify:** road type, building type, land cover, water body, rail, public facility, tourist feature and unknown.

**Enrich:** add confidence, source timestamp, district/LSGI relationships, display name and licence metadata. Never infer more certainty than the source provides.

**Tile:** clip into world chunks with a shared border buffer. Maintain stable global IDs across chunk boundaries.

**Simplify:** produce multiple LOD levels. Preserve road connectivity and landmark silhouettes. Do not simplify away narrow bridges or hairpins that are gameplay-critical.

**Bake:** generate static meshes, navmesh seeds, collision proxies, road graph and manifests.

**Review:** inspect automated reports and human screenshots. Reject bad tiles before packaging.

## Q4. Source confidence labels
- `official_verified`: government/public authority dataset, verified scope and date.
- `open_map_mapped`: open map contributor data; useful but may be incomplete or stale.
- `field_reference`: original consented observation/photo with date and scope.
- `researched_landmark`: multiple reliable public references and a documented model brief.
- `regional_archetype`: researched regional pattern, not a specific surveyed property.
- `procedural`: generated by rules; not exact real-world representation.
- `fictional`: authored solely for gameplay.

Expose these in developer tools. The consumer game need not display a confidence badge for each house, but public-facing claims must not imply exact survey coverage.

## Q5. Update and correction policy
World data is versioned. A map correction creates a new dataset snapshot and build report. Do not silently alter a stable player save when a building footprint changes. For a removed/closed public destination, mark the old POI state and decide whether the game needs a historical version or updated representation. Provide a feedback channel for mapping errors, but never ask users to submit private home addresses or sensitive information. Review user reports before changing the authoritative dataset.

## Q6. OpenStreetMap compliance
If OpenStreetMap data is used, preserve the required attribution and comply with the ODbL conditions for database use and derivative databases. Keep attribution visible in an appropriate Credits/Map data section, with a link to the licence and the exact attribution wording required by the current OSM policy. Obtain legal review for a commercial product, especially if blending OSM-derived datasets with proprietary datasets or distributing a derived database. OSM does not automatically grant rights to unrelated imagery, logos or building photos.

## Q7. Government GIS terms
A government GIS portal being publicly viewable does not automatically mean every layer can be downloaded, redistributed or used commercially. Read the terms for each dataset; record permitted use, attribution, scale and any restrictions. If a layer has no clear licence, treat it as research/reference only until permission is clarified. Do not scrape restricted portal services.

## Q8. Reproducible build manifest
Every release needs a manifest of the exact input source versions, asset versions, generator version, build parameters, random seeds, output hashes and validation report. A developer should be able to rebuild a selected chunk deterministically. This is essential when a bug occurs at a district boundary or a road graph changes.

---

# APPENDIX R — PHASE-BASED IMPLEMENTATION CONTRACT AND ACCEPTANCE TESTS

The agent must work in small vertical slices. A phase is complete only when code, test, performance evidence and manual review exist. Do not mark a phase done because a screenshot looks attractive. Keep a `STATUS.md` with date, completed tasks, blockers, known limitations and next action.

## R0. Phase 0 — repository audit and foundation
**Outputs:** repository map, build/run instructions, selected engine, dependency list, licence inventory, data-source registry, quality-tier design, asset naming rules, test runner and a blank playable scene.

**Acceptance:** project installs using documented commands; strict TypeScript passes; build succeeds; empty scene opens in desktop and a supported mobile browser; no secrets committed; source files have clear ownership; a clean clone can reproduce the build.

## R1. Phase 1 — tiny driving vertical slice
**Scope:** one fictional or properly sourced short road segment, one placeholder vehicle, one camera, keyboard controls, touch controls, simple collision and reset point. Include a flat test pad and a small visual environment.

**Acceptance:** vehicle starts, steers, brakes and reverses predictably; no uncontrollable spinning; player can reset; controls are labelled; touch controls do not block the camera; the build runs without errors; baseline frame time and memory are recorded on one low-end and one desktop test device.

## R2. Phase 2 — vehicle handling foundation
Add wheel contact, suspension, tyre grip curves, drivetrain, braking, gear logic, steering fade and surface response. Create at least three test surfaces: dry asphalt, wet asphalt and gravel. Add test ramps only for suspension validation, not dangerous stunt missions.

**Acceptance:** repeatable acceleration, braking distance and corner test; no wheel jitter or vehicle tunnelling; vehicle stays stable on modest slopes; no road penetration; UI speed reading matches internal units; mobile performance budget remains viable.

## R3. Phase 3 — road and chunk pipeline
Create road graph schema, lane generation, road mesh generator, barriers, signs, drainage, bridge/culvert placeholders and chunk loader/unloader. Add one small town block and one countryside block.

**Acceptance:** player can drive from one chunk to its neighbour without seam, pop or graph break; chunk loading uses a loading margin; unload releases meshes and physics; road graph path is valid; collision matches road surface; streaming doesn't leave the player falling through a missing chunk.

## R4. Phase 4 — house and street asset system
Build at least five house archetypes and five shop archetypes with several seeded variations. Add compound walls, gates, trees, drains, utility poles, lights and bus shelter. Create Lite, Balanced and High LODs. Use generic fictional signage.

**Acceptance:** no floating foundations, roof holes, broken windows or blocked driveways in test blocks; silhouettes are distinct; LOD switches don't visibly pop at normal speed; material count and draw calls remain within budget; asset manifests include licence and confidence metadata.

## R5. Phase 5 — traffic and NPC baseline
Add at least three traffic archetypes and six pedestrian archetypes with deterministic routines, crossing points, simple avoidance and a few interaction reactions. Use authored data and no per-frame network AI call.

**Acceptance:** NPCs never spawn inside moving lanes; vehicles keep following distance; bus stops at a bay; pedestrians pause at a crossing; near-miss behaviour moves to safety; distant NPCs are aggregated; repeated 10-minute test doesn't leak entities.

## R6. Phase 6 — first researched Kerala district slice
Select one small area whose road, settlement and POI data can be verified and whose assets have valid use terms. Do not claim a district is complete. Create a 1–3 km playable slice that contains one town edge, one residential road, one rural connector and one researched public destination. The exact dimensions can be reduced to meet data and performance constraints.

**Acceptance:** district names and POI facts are checked; road approach is credible; map data attribution exists; procedural houses are labelled as such in the build manifest; a user can complete a scenic drive and one discovery objective; no private home is claimed as exact.

## R7. Phase 7 — tourist hero location
Create one hero destination with close-up art, public approach road, parking/footpath, signboard, terrain and a few NPC routines. Use original or licensed assets. Include an accessible camera and photo point.

**Acceptance:** landmark silhouette and public route are reviewed against references; restricted areas are not accessible; visitor access claims are current; low-end version has reduced meshes and texture sizes; location metadata cites verification source.

## R8. Phase 8 — fleet and garage
Implement at least four original vehicles from distinct classes: hatchback, sedan, SUV and sports coupe. Add vehicle config, visual model, wheel pivots, handling profiles, garage preview and at least one cosmetic upgrade plus one functional tuning category.

**Acceptance:** each vehicle drives differently for documented handling reasons; GLB loads in Three.js; wheel pivots are correct; collision proxy is separate from decorative mesh; upgrades persist; no upgrade creates impossible steering/traction; mobile garage uses static or low-cost preview.

## R9. Phase 9 — weather, lighting and daily cycle
Implement daylight, night, rain and fog in scalable profiles. Water surfaces must be budgeted. Add audio layers and surface response.

**Acceptance:** no all-world dynamic shadow map; local lights capped; wet road does not become a mirror; fog does not hide hazards; transitions are gradual; reduced effects mode works; weather never causes unplayable control changes.

## R10. Phase 10 — expanded districts and POI catalogue
Add districts incrementally with verified map layers and a data-quality dashboard. Hero locations are curated and reviewed. Bulk buildings are procedurally represented based on available footprint/use data. Avoid turning a raw POI list into fabricated exact geometry.

**Acceptance:** each new region has source and licence record; chunk continuity tests pass; road graph is connected; duplicate/incorrect POIs are filtered; destination access and protected boundaries are checked; no unverified “all houses mapped” marketing claim.

## R11. Phase 11 — construction and local life simulation
Add fictional construction events with visible phases: site preparation, permitted-looking work zone, foundation, structural frame, roof/finish and completed façade. These are simulation states, not a live report of real building activity. Include closure boundaries, worker safety props and schedule state. Add shop opening/closing and local events.

**Acceptance:** construction cannot block the entire road graph unexpectedly; traffic reroutes safely; worker NPCs remain inside a bounded work zone; no real property is falsely labelled under construction; event state is saved and deterministic.

## R12. Phase 12 — optimisation, testing and release
Implement device profiling, memory budgets, asset bundles, loading screen, accessibility settings, save migration, crash recovery, browser compatibility and release telemetry only with privacy-respecting consent. Avoid collecting precise location, contacts or unnecessary identifiers.

**Acceptance:** fresh install and reload tests; save migration tests; 30-minute session test; repeated chunk load/unload; keyboard/touch/controller coverage; WebGL context loss recovery; performance report; licence credits; privacy notice; final asset manifest; reproducible deployment.

---

# APPENDIX S — PERFORMANCE BUDGETS AND DEVICE MATRIX

The project should be measured on real hardware early. Do not assume desktop development performance predicts a low-end Android device. Browser GPU, thermal throttling, memory limits, power mode and driver quality all matter.

## S1. Quality profiles

| Setting | Lite | Balanced | High | Ultra |
|---|---|---|---|---|
| Render scale | dynamic 0.55–0.75 | 0.70–0.90 | 0.85–1.0 | 1.0 or user-selected |
| Shadows | baked/contact only | limited local | cascaded/local budget | higher resolution local |
| Foliage | impostors/low count | instanced medium | richer instancing | dense near camera |
| Reflections | static/none | selective probes | selective screen-space if stable | optional advanced method |
| Texture tier | 256–512 px common | 512–1K | 1K–2K hero | 2K–4K selected hero |
| NPCs | few nearby | moderate | more nearby | more nearby, same safety rules |
| Traffic | low count | medium | medium-high | capped high |
| Post processing | minimal | colour/tone | subtle bloom/AO | optional extras |
| Foliage wind | none/simple shader | simple vertex | selective | richer only near player |

These are starting guidelines, not universal device guarantees. Profile real content and adjust. 4K output is a desktop display capability, not a requirement that every texture or render buffer must be 4K.

## S2. Runtime budgets
Track: frame time, GPU time where available, draw calls, triangles visible, active materials, shader variants, texture memory estimates, geometry memory, physics body count, active NPC/traffic count, audio voices, chunk load time and garbage collection spikes. Show a debug HUD during development.

A low-end device should never download the Ultra asset pack at startup. The initial shell should be small, playable and capable of loading Lite assets first. HD asset downloads should be explicit or based on device profile plus user preference. Cache only assets that the device can safely retain; provide a clear storage reset option.

## S3. Device test matrix
At minimum test: small-screen Android with constrained memory; mid-range Android; modern Android; entry-level Windows laptop with integrated graphics; desktop with integrated graphics; gaming desktop; current Chrome/Edge/Firefox desktop where supported; Android Chrome. Record device, browser version, viewport, quality profile, test route, ambient temperature if available and result. Use anonymised test notes; do not collect personal device data without consent.

## S4. Rendering rules
- Use instancing for repeated trees, poles, bollards and lamps.
- Merge static meshes by material and chunk where it reduces draw calls without hurting culling.
- Use LOD and impostors for repeated distant objects.
- Compress textures and avoid huge transparent images.
- Keep shader variants limited; avoid unique shader defines for every prop.
- Use a capped number of dynamic shadow casters.
- Use simplified collision geometry, not the render mesh.
- Keep NPC skeletons and animation updates distance-aware.
- Pool traffic and common props; avoid creating/destroying thousands of objects every frame.
- Use Web Workers for parsing, path jobs and GIS conversion where feasible.
- Dispose chunk resources and test that disposal actually frees references.

## S5. Thermal and battery adaptation
On mobile, sustained load matters more than a brief benchmark. Add a thermal-friendly profile: reduced shadow update frequency, capped frame rate, lower foliage animation, reduced render scale and fewer active NPCs. Offer a 30 FPS battery profile. Avoid forcing the device to maintain Ultra indefinitely. Pause or throttle when the browser tab is hidden.

---

# APPENDIX T — AUDIO, WEATHER, ENVIRONMENTAL STORYTELLING AND ACCESSIBILITY

## T1. Kerala soundscape system
Use layered, original or licensed ambience. Region zones may include roadside birds, distant traffic, rain on roof, market bustle, river water, shore waves, forest ambience, wind through plantation, train rumble and station announcements. Audio should reflect distance and barriers. A house behind a wall should sound quieter than a market stall beside the camera. Avoid using identifiable real people's speech or unlicensed film/music clips.

Audio layers: global weather bed, district ambience, chunk ambience, point-source sound, vehicle sound, UI sound and dialogue. Crossfade as the player moves. Do not start every source at full volume. Use a voice limit on mobile. Provide separate master, engine, ambience, NPC and UI controls. Include mute and captions for important cues.

## T2. Weather simulation
Weather types: sunny, overcast, light rain, monsoon rain, mist/fog, post-rain, dry heat and hill-station cool ambience. Weather can be zone-based and simulated. Avoid representing real-time current weather unless a verified current data provider is connected and terms permit use. A weather effect should not claim it is raining in real Kerala right now.

Rain should affect visuals, ambience and a modest driving grip model. Use wetness accumulation and drying. Puddles should be placed by terrain/drainage, not random everywhere. Fog should be density-controlled by elevation/zone and should not hide a road obstacle too late. Use wipers as a cosmetic/visibility feature if implemented; do not create a frustrating forced visibility penalty.

## T3. Day/night cycle
Use an authored accelerated day cycle with configurable duration. Sun direction, skylight colour, exposure, emissive lights, window brightness and ambience should transition smoothly. Avoid a sudden midday-to-night jump. Night driving must preserve road readability with headlamp illumination and reflective signs. Headlamps should not be simulated as high-cost real-time shadow lights on every traffic vehicle.

## T4. Environmental storytelling
Create small safe, non-sensitive story moments: a shop opening, a bus arriving, a family taking a public viewpoint photo, a roadside vendor setting up a stall, a local reading-room event, a public clean-up, a road resurfacing zone, a festival decoration in a permitted public space, a plantation worker resting at a shelter or a fisherman preparing a boat in a mapped harbour area. These scenes should be fictional composites unless a documented, permitted real event is being represented. Do not show identifiable private individuals.

## T5. Accessibility
- Remappable keyboard controls.
- Separate steering sensitivity and assist sliders.
- Touch controls sized for small screens and configurable left/right placement.
- Optional tilt steering, disabled by default until calibrated.
- Controller support with button remapping.
- Subtitles for dialogue and important audio cues.
- Adjustable camera shake, motion blur and field of view.
- Reduced flashing and reduced motion mode.
- Colour-safe UI indicators plus icons/text.
- Pause and resume with clear focus management.
- Scalable UI and readable font sizes.
- Optional automatic transmission and braking assistance.
- Optional route guidance and turn warnings.
- No mandatory timed challenge to progress through the main exploration loop.

## T6. Mobile interaction layout
Landscape layout should reserve central view. Left side: steering wheel or left/right buttons. Right side: accelerator, brake/reverse, handbrake only if needed, camera and interaction. Provide a single-finger look camera option that doesn't conflict with steering. Keep touch targets large enough and separated. On small screens, allow a simplified two-thumb mode. Avoid tiny speedometer labels.

---

# APPENDIX U — GAME ECONOMY, MISSIONS, PROGRESSION AND PLAYER TRUST

The progression system should reward exploration and responsible driving, not reckless stunts or harassment. Keep the economy understandable and generous in a single-player prototype. Avoid gambling mechanics, loot boxes, paid random rewards or manipulative timers.

## U1. Core loops
1. Discover a route or public POI.
2. Choose a vehicle and sensible setup.
3. Drive, explore, photograph or complete a service task.
4. Receive a clear reward and progress update.
5. Improve or customise the vehicle.
6. Unlock another scenic route or local story.
7. Return to a garage or safe hub.

## U2. Mission catalogue
- Scenic route discovery: reach a public viewpoint and capture an optional photo.
- Delivery: transport a fictional parcel between two safe public businesses.
- Tourist assistance: guide an NPC to a verified public destination.
- Bus-stop connection: drop off passengers at a designated safe stop as a licensed-style fictional driver mission; no real-world commercial operation claim.
- Garage test: evaluate braking, slalom and handling in a closed test area.
- Heritage discovery: reach a public exterior and read a short sourced note.
- Photography: capture rain, sunrise, backwater, tea estate or coastal scenery.
- Road maintenance awareness: observe a simulated roadwork closure and follow a detour.
- Clean-town event: collect fictional litter markers in a designated safe area, with no real hazardous waste handling detail.
- Viewpoint etiquette: park correctly and keep public access clear.
- Local market errand: drive to a shop, park in a bay and make a handoff.
- Railway awareness: stop behind a crossing barrier and wait until it opens.
- Weather challenge: reach a destination during rain using safe assist settings.
- Vehicle tuning test: compare two tyre/suspension setups on a controlled course.

## U3. Reward rules
Rewards may include credits, vehicle cosmetic unlocks, garage tokens earned through missions, new route notes, photo journal badges and access to optional vehicle categories. Display exact reward values and conditions before starting. Don't punish casual exploration. Let the player abandon a mission without losing their save. Never make an upgrade necessary to complete the base map.

## U4. Player trust principles
Do not fake multiplayer or fake live activity. If another player is not actually connected, do not display their presence. Do not simulate live shop opening times or current road incidents without a data integration. Do not claim the map is exact at building level where it isn't. Do not hide paid features in a free game prompt. If analytics exist, disclose what is collected and make it optional wherever practical.

---

# APPENDIX V — FINAL AGENT EXECUTION INSTRUCTIONS AND RESPONSE TEMPLATE

When a coding agent receives this master prompt, it must not immediately generate a giant code dump. Follow this response format:

### Initial response
1. Summarise the product and key constraints in no more than 15 bullets.
2. State which files/repository folders were inspected.
3. Identify missing files or dependencies.
4. List data and licence risks.
5. Propose a first playable vertical slice.
6. Show the exact folder/file plan.
7. State test commands and performance devices required.
8. List assumptions and unknowns explicitly.
9. Start only the approved initial phase if the environment already permits work; otherwise provide the minimal setup instructions.

### Implementation response after each phase
1. What changed and why.
2. Exact new/modified file paths.
3. Commands to install, run, test and build.
4. Test results and any warnings.
5. Browser/device coverage.
6. Known limitations.
7. Asset/data source and licence notes.
8. Next phase with the smallest useful scope.

### Rules for code changes
- Inspect before editing. Do not overwrite an existing project without backup.
- Use the current package manager and framework if a working project already exists; do not rebuild from scratch just because a preferred stack differs.
- Keep dependencies minimal and pinned.
- Write complete, coherent files; avoid pseudo-code in a task described as implementation.
- Keep TypeScript strict and separate simulation from presentation.
- Add tests for parsers, data transforms, physics helpers, save migration, and streaming logic.
- Run the actual build and tests after each coherent change.
- If a command fails, read the error and fix root cause rather than claiming success.
- Do not fabricate screenshots, performance figures, map coverage or completed assets.
- Use licensed or original assets only; maintain source manifests.
- Never place API secrets in client code.
- Do not make external network calls every frame.
- Protect browser memory and recover from WebGL context loss.
- Preserve keyboard and mobile controls at all times.
- Use deterministic seeds for procedural generation and repeatable bug reports.

### Definition of “done”
A feature is done only when it is implemented, integrated, tested, documented and reviewed in the actual browser build. A rendered image, model preview, code snippet or asset zip is not the same as a complete game feature. A tourist location is done only when its public access, road approach, environment, confidence and source are checked. A house generator is done only when seeded variation, material quality, plot integration and LODs pass inspection. An NPC system is done only when schedules, navigation, reaction safety, performance and persistence work together.

### First instruction to execute
Begin by auditing the user's existing repository. Preserve useful work. Produce the first vertical-slice plan and implement the smallest playable Kerala-inspired driving block. Do not claim all of Kerala is complete. Make one block excellent, build the data pipeline, then scale district by district.

---

# APPENDIX W — REFERENCE LINKS AND SOURCE CHECKLIST

These links are starting points for research. They are not a blanket permission to reuse every map, image, service or dataset on the linked site. Check each layer's own metadata and terms before use.

## Kerala place and tourism research
- Kerala Tourism district directory: https://www.keralatourism.org/districts/
- Kerala Tourism places of interest: https://www.keralatourism.org/destination/places-of-interest/
- Kerala Tourism Green Carpet destination references: https://www.keralatourism.org/greencarpet/destinations
- Kerala Tourism routes and locations: https://www.keralatourism.org/2024/routes-locations/search

## Kerala GIS and land information
- State GIS Portal, Kerala: https://stategisportal.nic.in/stategisportal/Home/State/32
- Kerala LRIS: https://lris.kslub.kerala.gov.in/

## Open geographic data and licences
- Geofabrik India extracts: https://download.geofabrik.de/asia/india/
- OpenStreetMap copyright and ODbL information: https://www.openstreetmap.org/copyright
- OpenStreetMap map features documentation: https://wiki.openstreetmap.org/wiki/Map_features

## Game technology
- Three.js documentation: https://threejs.org/docs/
- Three.js GLTFLoader: https://threejs.org/docs/pages/GLTFLoader.html
- Rapier documentation: https://rapier.rs/docs/
- Blender manual: https://docs.blender.org/manual/en/latest/
- Vite documentation: https://vite.dev/guide/

## Verification checklist for every source
- [ ] Exact dataset/title and owner recorded.
- [ ] Retrieval date and coverage recorded.
- [ ] Coordinate system and scale/resolution recorded.
- [ ] Licence and commercial-use terms read.
- [ ] Attribution text stored.
- [ ] Redistribution/derivative database implications reviewed.
- [ ] Restrictions on imagery, tiles, logos and photos understood.
- [ ] Data quality and completeness assessed.
- [ ] Source IDs attached to generated assets.
- [ ] Data can be updated or removed if terms change.

---

# APPENDIX X — SMALL BUT ESSENTIAL PRODUCT AND ENGINEERING DETAILS

## X1. Loading and first-run experience
The first page should load a small shell with title, accessibility settings, controls, quality selector and a clear “Play” action. Download only the bootstrap bundle and a tiny nearby chunk. Do not download the whole state or full vehicle collection before the player starts. Explain the approximate initial download size when known. Show progress by stages—world data, vehicle, textures, audio—rather than a fake percentage. If a download fails, offer retry and a low-data mode.

## X2. World navigation and map UI
The map should show roads and public discovery markers, not private homes. Support zoom, rotation, north-up reset and a route preview. Distinguish drivable roads from footpaths, rail, private access, boat-only routes and restricted areas. Route planning must use the same road graph as driving. Do not route the player through stairs, railway tracks, closed gates, protected forest tracks or private parcels. Include a compass and optional voice/text turn guidance.

## X3. Camera modes
Third-person chase camera is default. Add close chase, distant chase, hood and cinematic photo camera. A cockpit camera is optional and should not block visibility on low-end screens. Camera smoothing must not create delayed steering sensation. Clamp camera through buildings and terrain. Let users change sensitivity, invert look and disable camera shake. Camera transitions should be quick and reversible.

## X4. Vehicle spawn and recovery
Spawn only on a validated drivable surface with safe clearance. Check forward direction, slope, overlap with other agents and chunk readiness. Recovery should choose the nearest safe spawn anchor or garage, not drop the player into a building or on railway. If the current road graph is missing, use a tested fallback spawn. Save the last safe anchor separately from current vehicle coordinates.

## X5. Save and offline mode
The core single-player loop should work without an account. Save locally using versioned IndexedDB records. Cloud sync is optional future work and must not be a prerequisite. Handle browser storage quota and user clearing data. Do not promise permanent save storage. Provide export/import of a small save file if desired, with schema validation and no executable content.

## X6. Localization
Initial language options: English and Malayalam. Keep all text in locale files. Support transliteration only as a convenience, not as a substitute for proper Malayalam. Use pluralisation and number formatting correctly. Keep road sign text as source-derived or authored content, not arbitrary translations of real road signs. Test font fallback on Android and Windows.

## X7. Visual quality workflow
For each hero asset, prepare: reference board with rights notes, blockout, silhouette review, high-poly or sculpted source if appropriate, game mesh, UVs, materials, texture bake, collision proxy, LODs, GLB export, Three.js import test and final screenshot. For procedural assets, keep generator script and seed. Don't accept an asset solely because it looks good in Blender; inspect it in the actual browser renderer under day, night and rain.

## X8. Road surface quality
Road geometry should include crown/camber where feasible, shoulder, markings, edge treatment, drainage, junction transitions, bridge expansion joints only as visual cues and surface material variation. Keep collision smooth. Avoid exaggerated potholes, cracks or roughness that causes wheel jitter. For low-end, markings can be a texture/mesh strip rather than many thin objects. Surface type affects tyre grip through a calibrated table.

## X9. Water quality
Sea, backwaters, lake, river and canal must have distinct shoreline rules. Use a low-cost base water material for Lite and optional reflection for High/Ultra. Shoreline foam and ripples are local effects near camera. Water depth colour can be approximated where bathymetry is not available; never imply exact water depth. Boats remain on navigable water zones and do not enter a land road graph. The player cannot drive through water unless the game explicitly models a shallow, safe crossing.

## X10. Vegetation quality
Use region and elevation-aware vegetation palettes. Coconut palms, areca, banana, rubber, tea, spice, mangrove and forest species should be placed only where supported by regional/ecological references. Avoid presenting a single “Kerala tree” everywhere. Group vegetation by land-cover zones. Use wind sway on a limited subset; distant trees use static impostors. Keep foliage away from road sightlines and signs.

## X11. Construction scene quality
A construction zone may include fictional plan board, boundary fence, scaffold, material stacks, covered sand, cement-like bags, safety barriers and workers in generic safe animations. Do not create an exact real property plan, real owner name, permit number or phone number. Construction state should be attached to a fictional game lot or a clearly fictionalised generic building. For real places, use only a documented public works event with verified official notice and current date, and include its data confidence.

## X12. Brand and legal identity
Use NATTUVERSE as a working title only until trademark/domain checks are completed. Create original fictional vehicle names, fictional shop signs, fictional road events and original sound/music. Do not use GTA logos, Rockstar marks, copied map layouts, copyrighted mission scripts, known character likenesses, commercial car badges or unlicensed vehicle logos. Real geographic names can be used for factual public places subject to appropriate legal review, but real business names and branded interiors require additional care.

## X13. Multiplayer is not MVP
Build a robust offline single-player game first. Multiplayer requires authoritative state, synchronisation, anti-cheat, moderation, server cost and safety design. Do not label local NPC traffic as online players. Add multiplayer only after road physics and world streaming work reliably. Any future social feature should include reporting, blocking and privacy controls; no open voice chat by default.

## X14. Final practical rule
When forced to choose between more map area and higher fidelity, prefer a smaller verified and beautifully detailed region for the first release. When forced to choose between many active NPCs and believable behaviour, prefer fewer believable NPCs. When forced to choose between 4K-only assets and mobile access, ship scalable assets with high-quality optional variants. This is how NATTUVERSE can grow without promising impossible coverage or making low-end users wait for a world they cannot render.
