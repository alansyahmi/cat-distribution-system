"""Rebuild paw toe-spread shape keys from artist-authored vertex groups.

Run in Blender's Python Console with gray_tabby_cat_practice.blend open:
    exec(compile(open('/path/to/refine_paw_toe_morphs.py').read(), 'refine_paw_toe_morphs.py', 'exec'))
"""

import bpy
import os


OBJECT_NAME = "Gray Tabby Cat"
SOURCE_FILENAME = "gray_tabby_cat_practice.blend"
BACKUP_FILENAME = "gray_tabby_cat_practice.before_toe_group_morphs.blend"
TARGET_FILENAME = "gray_tabby_cat_planner.glb"
SPREAD_AMOUNT = 0.30
FADE_START = 0.15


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

backup_path = os.path.join(os.path.dirname(source_path), BACKUP_FILENAME)
if os.path.exists(backup_path):
    raise RuntimeError(f"Refusing to overwrite existing safety copy: {backup_path}")
bpy.ops.wm.save_as_mainfile(filepath=backup_path, copy=True)

vertices = list(mesh.vertices)
basis = mesh.shape_keys.key_blocks["Basis"]
toe_masks = {}

for group_name in ("forepaws_toe", "hindpaws_toe"):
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

    # Split the left and right paws so each toe fan widens around its own center.
    paws = {-1: [], 1: []}
    for index, group_weight in members.items():
        vertex = vertices[index]
        side = 1 if basis.data[index].co.x >= 0.0 else -1
        paws[side].append((index, group_weight))

    offsets = {}
    for side_members in paws.values():
        if not side_members:
            continue

        center_x = sum(basis.data[i].co.x * weight for i, weight in side_members) / sum(
            weight for _, weight in side_members
        )
        y_values = [basis.data[i].co.y for i, _ in side_members]
        rear_y = max(y_values)
        front_y = min(y_values)
        depth = max(1e-8, rear_y - front_y)

        for index, group_weight in side_members:
            co = basis.data[index].co
            frontness = (rear_y - co.y) / depth
            t = min(1.0, max(0.0, (frontness - FADE_START) / (1.0 - FADE_START)))
            falloff = t * t * (3.0 - 2.0 * t)
            offsets[index] = (co.x - center_x) * SPREAD_AMOUNT * falloff * group_weight

    toe_masks[group_name] = offsets


def combined_masks(*mask_names):
    combined = {}
    for mask_name in mask_names:
        combined.update(toe_masks[mask_name])
    return combined


specifications = (
    ("Paw_Toes_Spread", ("forepaws_toe", "hindpaws_toe"), 1.0),
    ("Paw_Toes_Closer", ("forepaws_toe", "hindpaws_toe"), -1.0),
    ("Forepaw_Toes_Spread", ("forepaws_toe",), 1.0),
    ("Forepaw_Toes_Closer", ("forepaws_toe",), -1.0),
    ("Hindpaw_Toes_Spread", ("hindpaws_toe",), 1.0),
    ("Hindpaw_Toes_Closer", ("hindpaws_toe",), -1.0),
)

for key_name, _, _ in specifications:
    old_key = mesh.shape_keys.key_blocks.get(key_name)
    if old_key is not None:
        obj.shape_key_remove(old_key)

for key_name, mask_names, direction in specifications:
    offsets = combined_masks(*mask_names)
    key = obj.shape_key_add(name=key_name, from_mix=False)
    key.relative_key = basis
    key.value = 0.0
    for vertex in vertices:
        index = vertex.index
        co = basis.data[index].co
        delta_x = offsets.get(index, 0.0) * direction
        key.data[index].co = (co.x + delta_x, co.y, co.z)

# Save the recovered artist state before exporting a neutral GLB. The second
# save below restores and keeps all existing slider values and selections.
bpy.ops.wm.save_as_mainfile(filepath=source_path)
shape_values = {key.name: key.value for key in mesh.shape_keys.key_blocks}
selected_names = {selected.name for selected in bpy.context.selected_objects}
active_name = bpy.context.view_layer.objects.active.name if bpy.context.view_layer.objects.active else None

try:
    for key in mesh.shape_keys.key_blocks:
        if key.name != "Basis":
            key.value = 0.0

    for scene_obj in bpy.context.view_layer.objects:
        scene_obj.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    bpy.ops.export_scene.gltf(
        filepath=os.path.join(os.path.dirname(source_path), TARGET_FILENAME),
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
        key.value = shape_values.get(key.name, 0.0)
    for scene_obj in bpy.context.view_layer.objects:
        scene_obj.select_set(scene_obj.name in selected_names)
    bpy.context.view_layer.objects.active = bpy.data.objects.get(active_name) if active_name else None
    bpy.ops.wm.save_as_mainfile(filepath=source_path)

print(
    "PAW_TOE_MORPHS_READY",
    {name: len(mask) for name, mask in toe_masks.items()},
    "keys",
    [name for name, _, _ in specifications],
)
