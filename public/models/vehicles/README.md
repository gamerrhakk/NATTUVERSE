# NATTUVERSE — 3D Vehicle Models (`.glb`)

Drop all open-source `.glb` vehicle models into this exact folder when pushing via GitHub:

```
public/models/vehicles/
```

This folder is for **all vehicle types** — cars, buses, trucks/lorries, autorickshaws, motorcycles, scooters, vans, ambulances, police vehicles, fire engines, tractors, and any other vehicles.

## How Auto-Rigging & Illumination Works
Once `.glb` files are present in this folder, the game automatically discovers them via `/api/vehicles/models` and lists them in the **Tuning Garage** (`G`) — no manual code changes needed:
- **Orientation**: Auto-rotates sideways (`±X`) models forward (`-Z`), scales uniformly to real-world vehicle length, and grounds wheels flush at `y = 0`.
- **Rolling & Steering Wheels**: Auto-detects wheel/tyre/rim nodes (skipping spare/steering wheels), pivots each around its true axle center, steers front wheels, and rolls all wheels matched to ground speed.
- **Lights & Signals**: Powers matching GLB lens materials (`headlight`, `brake`, `tail`, `reverse`, `indicator_left`, `indicator_right`, `lightbar`, `siren`) **and** mounts fitted bumper LEDs for headlights (`L`), brake lights (`S`/`Space`), reverse lights (automatic in `R`), left/right/hazard indicators (`Q`/`E`/`Z`), and emergency roof strobes.

## Optional Orientation Overrides (`manifest.json`)
If a vehicle faces backwards (`+Z`) or needs a custom length/label, add an entry under `"overrides"` in `public/models/vehicles/manifest.json`:

```json
{
  "overrides": {
    "tourist-bus.glb": {
      "displayName": "Malabar Tourist Bus",
      "category": "bus",
      "yawOffsetDeg": 180,
      "lengthM": 11.0
    }
  }
}
```
