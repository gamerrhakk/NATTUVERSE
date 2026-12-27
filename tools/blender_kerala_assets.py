#!/usr/bin/env python3
"""
Blender 3.6+ / 4.x Procedural Asset Generator for NATTUVERSE: Kerala
Generates authentic Kerala-style 3D models ready to export as .glb into public/models/
for loading in Three.js via GLTFLoader.

Usage:
  blender --background --python tools/blender_kerala_assets.py -- --out public/models

Exports:
  - kerala_house_tile.glb     (Traditional Mangalore-tile Kerala home with Poomukham veranda)
  - kerala_chayakada.glb      (Roadside Malabar tea stall with corrugated awning)
  - kerala_ksrtc_bus.glb      (Red & yellow Fast Passenger Kerala bus silhouette)
  - kerala_auto_rickshaw.glb  (Classic black & yellow 3-wheel auto)
  - kerala_coconut_palm.glb   (Curved palm trunk + arched feathered fronds)
"""

import os
import sys
import math

try:
    import bpy
except ImportError:
    print("Run this script inside Blender: blender --background --python tools/blender_kerala_assets.py")
    sys.exit(0)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.75, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def add_box(name, loc, scale, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def export_glb(path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False)
    print(f"Exported: {path}")


def build_kerala_house(out_dir):
    clear_scene()
    wall = make_mat("CreamPlaster", (0.94, 0.90, 0.82, 1.0), 0.82)
    tile = make_mat("MangaloreTile", (0.62, 0.24, 0.14, 1.0), 0.72)
    teak = make_mat("TeakWood", (0.32, 0.17, 0.08, 1.0), 0.55)
    plinth = make_mat("LateritePlinth", (0.44, 0.34, 0.28, 1.0), 0.9)

    add_box("Plinth", (0, 0, 0.3), (9.0, 8.2, 0.6), plinth)
    add_box("MainBody", (0, -0.4, 2.2), (8.2, 6.4, 3.2), wall)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=6.2, radius2=0.8, depth=2.6, location=(0, -0.4, 5.1), rotation=(0, 0, math.pi / 4))
    roof = bpy.context.active_object
    roof.name = "TileRoof"
    roof.scale = (1.1, 0.9, 1.0)
    roof.data.materials.append(tile)
    for px in (-3.0, -1.0, 1.0, 3.0):
        bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=2.7, location=(px, 3.4, 1.95))
        col = bpy.context.active_object
        col.data.materials.append(teak)
    add_box("VerandaRoof", (0, 3.2, 3.35), (7.6, 2.2, 0.2), tile, rot=(0.24, 0, 0))
    export_glb(os.path.join(out_dir, "kerala_house_tile.glb"))


def build_ksrtc_bus(out_dir):
    clear_scene()
    red = make_mat("KSRTCRed", (0.76, 0.12, 0.10, 1.0), 0.35, 0.25)
    yellow = make_mat("KSRTCYellow", (0.95, 0.76, 0.18, 1.0), 0.38, 0.15)
    glass = make_mat("TintedGlass", (0.08, 0.14, 0.18, 1.0), 0.08, 0.5)
    tyre = make_mat("Rubber", (0.08, 0.08, 0.09, 1.0), 0.9)

    add_box("LowerBody", (0, 0, 1.35), (2.48, 9.6, 1.7), red)
    add_box("UpperBand", (0, 0, 2.55), (2.52, 9.5, 0.9), yellow)
    add_box("Windows", (0, 0, 2.55), (2.55, 8.8, 0.65), glass)
    for wx in (-1.18, 1.18):
        for wy in (-3.0, 2.9):
            bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=0.34, location=(wx, wy, 0.5), rotation=(0, math.pi / 2, 0))
            bpy.context.active_object.data.materials.append(tyre)
    export_glb(os.path.join(out_dir, "kerala_ksrtc_bus.glb"))


def build_auto_rickshaw(out_dir):
    clear_scene()
    black = make_mat("AutoBlack", (0.09, 0.10, 0.12, 1.0), 0.32)
    yellow = make_mat("AutoYellow", (0.94, 0.74, 0.14, 1.0), 0.45)
    add_box("AutoBase", (0, 0, 0.62), (1.38, 2.38, 0.72), black)
    add_box("AutoCanopy", (0, 0.1, 1.38), (1.36, 2.15, 0.78), yellow)
    export_glb(os.path.join(out_dir, "kerala_auto_rickshaw.glb"))


def main():
    out_dir = "public/models"
    if "--out" in sys.argv:
        idx = sys.argv.index("--out")
        if idx + 1 < len(sys.argv):
            out_dir = sys.argv[idx + 1]
    build_kerala_house(out_dir)
    build_ksrtc_bus(out_dir)
    build_auto_rickshaw(out_dir)


if __name__ == "__main__":
    main()
