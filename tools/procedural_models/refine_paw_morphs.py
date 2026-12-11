"""Refine paw length and toe-spread shape keys on the open cat model.

Run from Blender's Python Console with gray_tabby_cat_practice.blend open:
    exec(compile(open('/path/to/refine_paw_morphs.py').read(), 'refine_paw_morphs.py', 'exec'))

The script keeps the existing shape-key names and values, saves a safety copy
under /private/tmp, saves the open .blend, and refreshes the planner GLB.
"""

import bpy
import os
import time


OBJECT_NAME = "Gray Tabby Cat"
SOURCE_FILENAME = "gray_tabby_cat_practice.blend"
PLANNER_FILENAME = "gray_tabby_cat_planner.glb"

FORWARD_Y = -1.0
LENGTH_FRACTION = 0.22
LENGTH_FADE_START = 0.20
LENGTH_HEIGHT_FULL = 0.18
LENGTH_HEIGHT_ZERO = 0.48
SPREAD_FRACTION = 0.30
SPREAD_FADE_START = 0.22
SOFTEN_RINGS = 3
SOFTEN_BLEND = 0.42


obj = bpy.data.objects.get(OBJECT_NAME)
if obj is None or obj.type != "MESH":
    raise RuntimeError(f"Expected mesh object {OBJECT_NAME!r}")

source_path = bpy.data.filepath
if os.path.basename(source_path) != SOURCE_FILENAME:
    raise RuntimeError(f"Unexpected Blender source file: {source_path!r}")

if bpy.context.mode != "OBJECT":
    result = bpy.ops.object.mode_set(mode="OBJECT")
    if "FINISHED" not in result:
        raise RuntimeError(f"Could not switch to Object Mode: {result}")

mesh = obj.data
if mesh.shape_keys is None or mesh.shape_keys.key_blocks.get("Basis") is None:
    raise RuntimeError("The cat mesh needs a Basis shape key")

source_dir = os.path.dirname(source_path)
backup_path = os.path.join(
    "/private/tmp",
    "gray_tabby_cat_practice.before_paw_refinement."
    + time.strftime("%Y%m%d-%H%M%S")
    + ".blend",
)
bpy.ops.wm.save_as_mainfile(filepath=backup_path, copy=True)

vertices = list(mesh.vertices)
basis = mesh.shape_keys.key_blocks["Basis"]
coords = [basis.data[i].co.copy() for i in range(len(vertices))]
adjacency = [set() for _ in vertices]
for edge in mesh.edges:
    a, b = edge.vertices
    adjacency[a].add(b)
    adjacency[b].add(a)


def smoothstep(edge0, edge1, value):
    if edge1 <= edge0:
        return 1.0 if value >= edge1 else 0.0
    t = max(0.0, min(1.0, (value - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def group_members(group_name):
    group = obj.vertex_groups.get(group_name)
    if group is None:
        raise RuntimeError(f"Missing artist-authored vertex group {group_name!r}")
    members = {}
    for vertex in vertices:
        for assignment in vertex.groups:
            if assignment.group == group.index and assignment.weight > 0.0:
                members[vertex.index] = assignment.weight
                break
    if not members:
        raise RuntimeError(f"Vertex group {group_name!r} is empty")
    return members


def softened_side_weights(raw, side):
    """Feather a hard vertex-group border over a few adjacent mesh rings."""
    values = {i: float(weight) for i, weight in raw.items()}
    active = set(values)
    for _ in range(SOFTEN_RINGS):
        updated = dict(values)
        frontier = set()
        for index in active:
            neighbors = [
                j for j in adjacency[index]
                if (1 if coords[j].x >= 0.0 else -1) == side
            ]
            if not neighbors:
                continue
            mean = sum(values.get(j, 0.0) for j in neighbors) / len(neighbors)
            updated[index] = (1.0 - SOFTEN_BLEND) * values.get(index, 0.0) + SOFTEN_BLEND * mean
            frontier.update(j for j in neighbors if j not in active)
        values = updated
        active.update(frontier)
    return {i: weight for i, weight in values.items() if weight > 0.001}


def per_side(group_name):
    members = group_members(group_name)
    sides = {-1: {}, 1: {}}
    for index, weight in members.items():
        side = 1 if coords[index].x >= 0.0 else -1
        sides[side][index] = weight
    return sides


def make_toe_spread(group_name, direction):
    offsets = {}
    source = per_side(group_name)
    for side, raw in source.items():
        if not raw:
            continue
        smooth = softened_side_weights(raw, side)
        total = sum(raw.values())
        center_x = sum(coords[i].x * w for i, w in raw.items()) / total
        front_y = min(coords[i].y for i in raw)
        rear_y = max(coords[i].y for i in raw)
        depth = max(1e-8, rear_y - front_y)
        for index, weight in smooth.items():
            co = coords[index]
            frontness = max(0.0, min(1.0, (rear_y - co.y) / depth))
            toe_fade = smoothstep(SPREAD_FADE_START, 1.0, frontness)
            dx = (co.x - center_x) * SPREAD_FRACTION * toe_fade * weight * direction
            if abs(dx) > 1e-9:
                offsets[index] = (dx, 0.0, 0.0)
    return offsets


def make_paw_length(group_name, direction):
    offsets = {}
    source = per_side(group_name)
    for side, raw in source.items():
        if not raw:
            continue
        smooth = softened_side_weights(raw, side)
        front_y = min(coords[i].y for i in raw)
        rear_y = max(coords[i].y for i in raw)
        depth = max(1e-8, rear_y - front_y)
        low_z = min(coords[i].z for i in raw)
        high_z = max(coords[i].z for i in raw)
        height = max(1e-8, high_z - low_z)
        for index, weight in smooth.items():
            co = coords[index]
            frontness = max(0.0, min(1.0, (rear_y - co.y) / depth))
            toe_fade = smoothstep(LENGTH_FADE_START, 1.0, frontness)
            height_fraction = max(0.0, min(1.0, (co.z - low_z) / height))
            foot_fade = 1.0 - smoothstep(LENGTH_HEIGHT_FULL, LENGTH_HEIGHT_ZERO, height_fraction)
            dy = FORWARD_Y * LENGTH_FRACTION * depth * toe_fade * foot_fade * weight * direction
            if abs(dy) > 1e-9:
                offsets[index] = (0.0, dy, 0.0)
    return offsets


def combine(*masks):
    result = {}
    for mask in masks:
        for index, delta in mask.items():
            old = result.get(index, (0.0, 0.0, 0.0))
            result[index] = tuple(old[axis] + delta[axis] for axis in range(3))
    return result


fore_toe = make_toe_spread("forepaws_toe", 1.0)
hind_toe = make_toe_spread("hindpaws_toe", 1.0)
fore_long = make_paw_length("forepaws", 1.0)
hind_long = make_paw_length("hindpaws", 1.0)

specifications = {
    "Paw_Length_Longer": combine(fore_long, hind_long),
    "Paw_Length_Shorter": combine(make_paw_length("forepaws", -1.0), make_paw_length("hindpaws", -1.0)),
    "Forepaw_Length_Longer": fore_long,
    "Forepaw_Length_Shorter": make_paw_length("forepaws", -1.0),
    "Hindpaw_Length_Longer": hind_long,
    "Hindpaw_Length_Shorter": make_paw_length("hindpaws", -1.0),
    "Paw_Toes_Spread": combine(fore_toe, hind_toe),
    "Paw_Toes_Closer": combine(make_toe_spread("forepaws_toe", -1.0), make_toe_spread("hindpaws_toe", -1.0)),
    "Forepaw_Toes_Spread": fore_toe,
    "Forepaw_Toes_Closer": make_toe_spread("forepaws_toe", -1.0),
    "Hindpaw_Toes_Spread": hind_toe,
    "Hindpaw_Toes_Closer": make_toe_spread("hindpaws_toe", -1.0),
}

key_values = {key.name: key.value for key in mesh.shape_keys.key_blocks}
key_mutes = {key.name: key.mute for key in mesh.shape_keys.key_blocks}
for key_name, mask in specifications.items():
    key = mesh.shape_keys.key_blocks.get(key_name)
    if key is None:
        key = obj.shape_key_add(name=key_name, from_mix=False)
        key.relative_key = basis
    for index, co in enumerate(coords):
        dx, dy, dz = mask.get(index, (0.0, 0.0, 0.0))
        key.data[index].co = (co.x + dx, co.y + dy, co.z + dz)
    key.value = key_values.get(key_name, 0.0)
    key.mute = key_mutes.get(key_name, False)

values_before_export = {key.name: key.value for key in mesh.shape_keys.key_blocks}
mutes_before_export = {key.name: key.mute for key in mesh.shape_keys.key_blocks}
selected_names = {selected.name for selected in bpy.context.selected_objects}
active_name = bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None
export_path = os.path.join(source_dir, PLANNER_FILENAME)
try:
    for key in mesh.shape_keys.key_blocks:
        if key.name != "Basis":
            key.value = 0.0
    for scene_obj in bpy.context.view_layer.objects:
        scene_obj.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=export_path,
        export_format="GLB",
        use_selection=True,
        export_morph=True,
        export_morph_normal=True,
        export_morph_tangent=False,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
finally:
    for key in mesh.shape_keys.key_blocks:
        key.value = values_before_export.get(key.name, 0.0)
        key.mute = mutes_before_export.get(key.name, False)
    for scene_obj in bpy.context.view_layer.objects:
        scene_obj.select_set(scene_obj.name in selected_names)
    bpy.context.view_layer.objects.active = bpy.data.objects.get(active_name) if active_name else None

bpy.ops.wm.save_as_mainfile(filepath=source_path)

print(
    "PAW_MORPHS_REFINED",
    "backup", backup_path,
    "planner", export_path,
    "vertices",
    {name: len(mask) for name, mask in specifications.items()},
    "forward_axis", "-Y",
)
