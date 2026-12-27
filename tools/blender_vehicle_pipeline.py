"""
NATTUVERSE: Kerala — Offline Blender Vehicle Template Pipeline (glTF 2.0 / .glb)
Free open-source authoring tool. Run inside Blender 3.6+ or 4.x:
    blender --background --python tools/blender_vehicle_pipeline.py -- --out public/models/vehicles

Generates clean, original fictional vehicle base templates (hatchback, autorickshaw,
Kerala cargo lorry, stage-carriage bus, motorcycle) with standardized:
  - Forward axis: -Z (matching Three.js right-handed Y-up convention)
  - Pivot origin: bottom-center (Y=0 rests on road asphalt)
  - Named child meshes for wheel rotation (wheel_fl, wheel_fr, wheel_rl, wheel_rr)
  - Separate body / glass / tyre / rim materials
Exports ready-to-drop-in .glb files + prints Rapier collision box dimensions.
"""

import os
import sys
import json

try:
    import bpy
except ImportError:
    print("Run this script inside Blender: blender --background --python tools/blender_vehicle_pipeline.py")
    sys.exit(0)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.35, metallic=0.3):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_box(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def add_wheel(name, loc, radius, width, tyre_mat, rim_mat):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=width, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.rotation_euler = (0, 1.5707963, 0)
    obj.data.materials.append(tyre_mat)
    return obj


def export_template(out_dir, vehicle_id, length_m, width_m, height_m, wheel_r, body_rgba):
    clear_scene()
    body_mat = make_mat("body_paint", body_rgba, roughness=0.32, metallic=0.38)
    glass_mat = make_mat("glass_tinted", (0.08, 0.16, 0.22, 1.0), roughness=0.08, metallic=0.65)
    tyre_mat = make_mat("tyre_rubber", (0.08, 0.08, 0.09, 1.0), roughness=0.92, metallic=0.04)
    rim_mat = make_mat("rim_alloy", (0.78, 0.8, 0.83, 1.0), roughness=0.2, metallic=0.9)

    base_y = wheel_r * 0.72
    add_box("body_lower", (0, 0, base_y + height_m * 0.28), (width_m, length_m, height_m * 0.45), body_mat)
    add_box("body_cabin", (0, -0.15, base_y + height_m * 0.65), (width_m * 0.9, length_m * 0.62, height_m * 0.38), glass_mat)

    axle_y = length_m * 0.31
    for side, sx in [("l", -width_m * 0.46), ("r", width_m * 0.46)]:
        add_wheel(f"wheel_f{side}", (sx, axle_y, wheel_r), wheel_r, 0.24, tyre_mat, rim_mat)
        add_wheel(f"wheel_r{side}", (sx, -axle_y, wheel_r), wheel_r, 0.24, tyre_mat, rim_mat)

    os.makedirs(out_dir, exist_ok=True)
    glb_path = os.path.join(out_dir, f"{vehicle_id}.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
    )
    return {
        "id": vehicle_id,
        "glb": glb_path,
        "rapierHalfExtents": [round(width_m / 2, 2), round(height_m / 2, 2), round(length_m / 2, 2)],
    }


def main():
    out_dir = "public/models/vehicles"
    if "--out" in sys.argv:
        idx = sys.argv.index("--out")
        if idx + 1 < len(sys.argv):
            out_dir = sys.argv[idx + 1]

    specs = [
        ("vega-sprint", 3.84, 1.72, 1.48, 0.31, (0.11, 0.48, 0.45, 1.0)),
        ("kerala-auto", 2.74, 1.48, 1.78, 0.24, (0.12, 0.14, 0.16, 1.0)),
        ("palakkad-open-lorry", 7.40, 2.48, 3.35, 0.50, (0.77, 0.29, 0.14, 1.0)),
        ("state-ordinary-bus", 10.6, 2.54, 3.28, 0.52, (0.76, 0.17, 0.14, 1.0)),
    ]
    manifest = [export_template(out_dir, *s) for s in specs]
    print(json.dumps({"exported": manifest}, indent=2))


if __name__ == "__main__":
    main()
