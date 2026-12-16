# Original mesh coat trial

Open baseline.tscn in Godot and run the current scene (F6). The regular studio remains the project main scene. Drag to rotate and scroll to zoom.

The baseline uses the original gray-tabby-cat-3d baseline-5k-quads.glb geometry and UVs. The separate export in baseline_art is triangulated for glTF. It has no body morphs. The eye, inner ear and paw pad masks can be switched individually and their colours edited. Switches off reveal the coat, except eye colour off uses a default amber iris.

The bake transfers the anatomical weights from the existing Blender feature mesh by nearest surface interpolation. At 1024² the raster pass found zero repeated interior samples. This is a sampled check and does not certify every UV edge. The median transfer distance was 0.00088 and the maximum was 0.029 in Blender units. Inspect the muzzle and eyes closely before production use. The preview has no independent eyeball geometry or fur silhouette additions.

To rebuild from the repository root, open assets/models/gray_tabby_muzzle.blend in background Blender with tools/procedural_models/bake_baseline_coat.py. This overwrites baseline_art only. Reimport the project in Godot afterward. Original assets remain unchanged.

Preview renders are in docs/coat_review/baseline/.

