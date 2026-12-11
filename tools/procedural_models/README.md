# Single Cat Morph Viewer

This browser prototype displays the latest planner cat as one model on a pedestal. Its eight torso controls use the exported `Body_Length`, `TorsoWider-2` for torso-side width, five regional shape keys, and the `arch_shape` back-arch key. Paw controls separately adjust width, length, and toe spread for all paws, forepaws, and hindpaws. Each paw slider moves in both directions around the baseline. Toe-spread morphs use the artist-authored `forepaws_toe` and `hindpaws_toe` vertex groups; rebuild them with `refine_paw_toe_morphs.py` from Blender's Python Console. The foreleg upper/lower thickness sliders use the four artist-authored shape keys exported from Blender. Leg length and stance spacing remain browser-generated previews derived from existing leg and forepaw morph targets; these preview morphs are not written back to Blender. Slider choices persist in this browser with local storage. The model asset is `assets/models/gray_tabby_cat_planner.glb`.

From the repository root, run python3 -m http.server 8000, then open http://localhost:8000/tools/procedural_models/.

The page loads Three.js from jsDelivr and requires an internet connection. Walk, meow, and pounce remain unavailable until the cat has a rig and animation clips.
