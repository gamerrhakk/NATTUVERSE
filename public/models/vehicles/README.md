# NATTUVERSE — 3D Vehicle Models (`.glb`)

Drop all open-source `.glb` vehicle models into this exact folder when pushing via GitHub:

```
public/models/vehicles/
```

This folder is for **all vehicle types** — cars, buses, trucks/lorries, autorickshaws, motorcycles, scooters, vans, ambulances, police vehicles, fire engines, tractors, and any other vehicles.

## Recommended Tips
- Use lowercase filenames with hyphens (for example: `city-bus.glb`, `tourist-bus.glb`, `hatchback.glb`, `autorickshaw.glb`, `lorry-cargo.glb`, `ambulance.glb`).
- Prefer **standard uncompressed `.glb`** files with embedded textures so Vite/browsers load them cleanly with zero external texture paths.
- Keep each model from free/open-source licenses (CC0 / CC-BY) and include attribution if required.
- Files dropped in `public/models/vehicles/<name>.glb` are served directly at `/models/vehicles/<name>.glb`.
