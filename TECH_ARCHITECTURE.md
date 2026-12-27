# NATTUVERSE — Technical Architecture

## Single Source of Truth Pipeline
1. `src/world/fictionalWorld.ts` — Elongated fictional border polygon, 14 districts, terrain heightfield, road graph nodes & edges, BFS connectivity helper, landmarks (Luxury Villa, Festival Arcade, Hospital, School, Offices, Garages, Fuel, Markets), and deterministic zoned plot generator.
2. `src/world/fictionalTextures.ts` — Procedural PBR `CanvasTexture` library (`SRGBColorSpace` albedo + bump/roughness maps + max anisotropy) for asphalt, grass, sand, laterite, roof tiles, plaster, office glass, teak wood, marble/limestone, water shimmer, and crisp ASCII signboards.
3. `src/world/fictionalBuildings.ts` — Composite multi-part `THREE.Group` builders for **Hillcrest Luxury Villa**, **Grand Festival Arcade & Entertainment Hall**, **Regional Hospital**, **Public School Campus**, **Office Towers**, **Residential Houses** (coastal, tiled heritage, modern concrete, luxury hill), **Shops/Tea Stalls/Workshops**, **Border Gates**, and **Instanced Lush Tropical Foliage**.
4. `src/world/fictionalWorldBuilder.ts` — Assembles the sweeping continuous terrain mesh, animated ocean/backwater surface, road ribbons with raised shoulders & lane markings, bridges, street lamps, traffic signals, landmarks, zoned buildings, collision AABBs/circles, and chunk-distance LOD visibility culling.
5. `src/physics/vehiclePhysics.ts` — Fixed-timestep (`1/60s`) drivetrain, torque curve, 5-speed gearing, grip by surface & weather, suspension pitch/roll, recovery, and sweeping fictional border containment (no tiny hidden box traps).
6. `src/systems/missionEngine.ts` — Reusable data-driven Mission Engine (`LOCKED → AVAILABLE → OFFERED → ACCEPTED → ACTIVE → COMPLETED`), idempotent fixed reward transactions, checkpoints, and 4 authored missions.
7. `src/systems/raceEngine.ts` — Checkpoint/lap validator preventing skips, difficulty profiles, fixed rewards.
8. `src/systems/characterSystem.ts` — Original cast (`Ilan Dev`, `Maya Nairan`, `Rayan Kade`), safe character switching rules, spawn preservation.
9. `src/game/NattuverseEngine.ts` — Isolated Three.js WebGL engine (`RoomEnvironment`, `PMREMGenerator`, `ACESFilmicToneMapping`, software-WebGL `afterDraw()` pacing, traffic AI, camera spring chase/far/hood/orbit, walking mode, live mini-map projection, throttled HUD snapshot).
10. `src/components/FictionalWorldMapModal.tsx` — Pure SVG interactive map rendering only NATTUVERSE's fictional 14-district border, connected road graph, filterable landmarks, route distance preview, and fast-travel.
