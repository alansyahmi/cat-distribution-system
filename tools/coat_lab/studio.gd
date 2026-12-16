extends Node3D

const LAYER_NAMES = [
    "Pattern", "Patch Overlay", "Points", "White Spotting",
    "Eye Halo", "Eye Rim", "Ear Rims", "Chin & Muzzle",
    "Chest", "Paws", "Tail Tip", "Whisker Points"
]
const SEG_NAMES = ["Forehead", "Cheeks", "Head-Back", "Torso", "Foreleg L", "Foreleg R", "Hindleg L", "Hindleg R", "Tail"]

const PRESETS = {
    "Cat A · Ginger Tabby": {"pattern":1,"base":"e6893c","dark":"8c3814","accent":"dc7728","eye":"8c5724","eye_bright":0.65,"eye_style":0,"pupil_size":0.38,"pupil_slit":0.30,"skin":"ecc0ab","ear_fur_color":"fff2dc","nose_pad":"b56668","eye_halo_var":1,"eye_halo_amt":0.65,"eye_halo_color":"ffefd4","eye_rim_var":1,"eye_rim_amt":0.95,"eye_rim_color":"1c1412","eye_rim_thick":0.32,"eye_rim_upper":0.48,"eye_rim_soft":0.12,"nose_rim_var":2,"nose_rim_amt":0.85,"nose_rim_color":"301914","nose_rim_thick":0.32,"nose_rim_soft":0.16,"mouth_var":1,"mouth_amt":0.85,"mouth_color":"281512","mouth_thick":0.34,"mouth_soft":0.18,"toe_var":1,"toe_amt":0.55,"toe_color":"5c2610","toe_thick":0.34,"chest_var":2,"chest_amt":0.55,"chin_var":1,"chin_amt":0.85,"whisker_pt_var":1,"whisker_pt_amt":0.6,"whisker_var":2,"fluff":0.55,"ear_fur_mask":6,"fur_paint_style":2,"fur_paint_amt":0.45,"body":1},
    "Cat B · Fluffy Persian": {"pattern":0,"base":"faf5ee","dark":"d6cec4","accent":"f2e7d8","eye":"945926","eye_bright":0.65,"eye_style":0,"pupil_size":0.40,"pupil_slit":0.20,"skin":"f2c4c4","ear_fur_color":"fffaf2","nose_pad":"e59b9e","eye_rim_var":2,"eye_rim_amt":0.55,"eye_rim_color":"5c4a46","eye_rim_thick":0.22,"eye_rim_upper":0.25,"eye_rim_soft":0.25,"nose_rim_var":4,"nose_rim_amt":0.45,"nose_rim_color":"8a6668","nose_rim_thick":0.25,"nose_rim_soft":0.40,"mouth_var":4,"mouth_amt":0.50,"mouth_color":"6b5552","mouth_thick":0.28,"mouth_soft":0.40,"toe_var":2,"toe_amt":0.45,"toe_color":"9e8d94","toe_thick":0.36,"chest_var":0,"chin_var":0,"fluff":1.0,"ear_fur_mask":3,"fur_paint_style":3,"fur_paint_amt":0.48,"body":1},
    "Cat C · Calico": {"pattern":0,"patch_layer":1,"base":"fff5e2","dark":"2e262c","accent":"e47e2c","eye":"c28029","eye_bright":0.60,"eye_style":1,"pupil_size":0.64,"pupil_slit":0.10,"skin":"d29494","ear_fur_color":"f7efe2","nose_pad":"d48286","eye_rim_var":1,"eye_rim_amt":0.85,"eye_rim_color":"1d161a","eye_rim_thick":0.30,"eye_rim_upper":0.42,"eye_rim_soft":0.12,"nose_rim_var":2,"nose_rim_amt":0.80,"nose_rim_color":"261a1c","nose_rim_thick":0.30,"nose_rim_soft":0.16,"mouth_var":1,"mouth_amt":0.80,"mouth_color":"24181a","mouth_thick":0.32,"mouth_soft":0.18,"toe_var":2,"toe_amt":0.45,"toe_color":"8a7d84","toe_thick":0.34,"chest_var":0,"chin_var":0,"fluff":0.0,"ear_fur_mask":5,"fur_paint_style":2,"fur_paint_amt":0.45,"body":1},
    "Cat D · Dark Shorthair": {"layer_order":[8,0,1,2,3,4,5,6,7,9,10,11],"pattern":4,"pattern_strength":0.88,"pattern_cover":0.02,"edge_soft":0.22,"base":"5c5f66","dark":"1d1f26","accent":"3e4048","eye":"efe098","eye_bright":0.72,"eye_style":1,"pupil_size":0.62,"pupil_slit":0.14,"skin":"ba8d93","ear_fur_color":"6b6e78","ear_depth":0.45,"nose_pad":"aa7b82","eye_halo_var":1,"eye_halo_amt":0.55,"eye_halo_color":"a4a8b2","eye_rim_var":1,"eye_rim_amt":0.95,"eye_rim_color":"121318","eye_rim_thick":0.30,"eye_rim_upper":0.42,"eye_rim_soft":0.14,"nose_rim_var":2,"nose_rim_amt":0.85,"nose_rim_color":"1a171c","nose_rim_thick":0.30,"nose_rim_soft":0.16,"mouth_var":1,"mouth_amt":0.85,"mouth_color":"1a171c","mouth_thick":0.32,"mouth_soft":0.18,"toe_var":1,"toe_amt":0.65,"toe_color":"181920","toe_thick":0.35,"chin_var":1,"chin_amt":0.38,"chin_color":"848892","chest_var":3,"chest_amt":0.42,"chest_color":"8a8e98","whisker_var":1,"whisker_color":"d6dae2","ear_rim_var":1,"ear_rim_amt":0.40,"ear_rim_color":"1d1f26","fluff":0.08,"ear_fur_mask":7,"fur_paint_style":1,"fur_paint_amt":0.48,"body":2},
    "Caliby (Tabby + Calico)": {"pattern":1,"pattern_strength":0.95,"patch_layer":1,"tabby_bleed":0.65,"base":"fff5e2","dark":"2e262c","accent":"e47e2c","eye":"91b866","skin":"ecc0ab","ear_fur_color":"fff2dc","nose_pad":"b56668","chest_var":0,"chin_var":0,"fluff":0.35,"ear_fur_mask":2,"body":1},
    "Lynx-Point Siamese": {"pattern":1,"pattern_strength":0.55,"points":1.0,"base":"f1d8b4","dark":"402d32","accent":"a25232","eye":"66b8ff","skin":"d88e90","ear_fur_color":"e8d2b5","nose_pad":"36262a","chest_var":0,"chin_var":0,"fluff":0.15,"ear_fur_mask":0,"body":2},
    "Classic Silver Swirl": {"pattern":2,"base":"b8bec9","dark":"23242b","accent":"6a7180","eye":"90cf78","skin":"ef9596","ear_fur_color":"eceff5","nose_pad":"3b363d","chest_var":2,"chest_amt":0.35,"paw_var":2,"paw_amt":1.0,"chin_var":1,"chin_amt":0.7,"fluff":0.30,"ear_fur_mask":2,"body":1},
    "Ocelot Spotted": {"pattern":3,"base":"d9a86c","dark":"3d2418","accent":"c4762d","eye":"86ce8b","skin":"ecc0ab","ear_fur_color":"f2d7b6","nose_pad":"6d3f35","ear_rim_var":4,"ear_rim_amt":1.0,"ear_rim_color":"fff5e2","eye_halo_var":2,"eye_halo_amt":0.65,"eye_halo_color":"fff2dc","eye_rim_var":3,"eye_rim_amt":0.95,"eye_rim_color":"2c1912","eye_rim_thick":0.36,"eye_rim_upper":0.55,"eye_rim_soft":0.10,"chin_var":1,"chin_amt":0.55,"chest_var":0,"fluff":0.15,"ear_fur_mask":4,"body":2},
    "Tortie & White": {"pattern":0,"patch_layer":2,"spotting":0.42,"base":"e6893c","dark":"282026","accent":"e47e2c","eye":"f2b548","skin":"ef9596","ear_fur_color":"f5d0a9","nose_pad":"4b3539","chest_var":0,"chin_var":0,"fluff":0.35,"ear_fur_mask":2,"body":0},
    "Tuxedo Mantle": {"pattern":0,"spotting":0.50,"base":"23222a","dark":"15141a","accent":"3f3d4d","eye":"90cf78","skin":"ef9596","ear_fur_color":"fff6e7","nose_pad":"362c34","chest_var":0,"chin_var":0,"fluff":0.45,"ear_fur_mask":7,"body":1},
    "Dilute Calico": {"pattern":0,"patch_layer":1,"patch_cover":-0.10,"mirror_patch":true,"base":"faf2e4","dark":"727e91","accent":"ebb07b","eye":"d98d36","skin":"ecc0ab","ear_fur_color":"faf2e4","nose_pad":"d48286","chest_var":0,"chin_var":0,"fluff":0.15,"ear_fur_mask":2,"body":1},
    "Bengal Rosette": {"pattern":3,"pattern_cover":0.06,"base":"d9a66b","dark":"4a2818","accent":"c9742a","eye":"86ce8b","skin":"ef9596","ear_fur_color":"f0d5b4","nose_pad":"6d3f35","chin_var":1,"chin_amt":0.55,"chest_var":0,"fluff":0.20,"ear_fur_mask":0,"body":2},
    "Bengal · Brown Rosette": {"pattern":5,"pattern_cover":0.01,"edge_soft":0.16,"base":"e8c488","dark":"1c1614","accent":"c9651e","eye":"92c858","skin":"ecc0ab","ear_fur_color":"f5dfbd","nose_pad":"a85548","belly_lift":0.60,"chin_var":1,"chin_amt":0.70,"eye_rim_var":1,"eye_rim_amt":0.85,"nose_rim_var":2,"mouth_var":1,"fluff":0.05,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.48,"body":2},
    "Bengal · Silver Rosette": {"pattern":5,"pattern_cover":0.01,"edge_soft":0.16,"base":"e4e6ea","dark":"1c1d22","accent":"7a808c","eye":"78cc7a","skin":"d8b4b8","ear_fur_color":"eceef2","nose_pad":"8e5a60","belly_lift":0.50,"chin_var":1,"chin_amt":0.60,"eye_rim_var":1,"eye_rim_amt":0.85,"nose_rim_var":2,"mouth_var":1,"fluff":0.05,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.48,"body":2},
    "Toyger": {"pattern":6,"pattern_cover":0.01,"edge_soft":0.16,"base":"df7f28","dark":"181414","accent":"c86018","eye":"82c458","skin":"ecc0ab","ear_fur_color":"f2cda6","nose_pad":"a85548","belly_lift":0.55,"chin_var":1,"chin_amt":0.75,"eye_rim_var":1,"eye_rim_amt":0.85,"nose_rim_var":2,"mouth_var":1,"fluff":0.08,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.48,"body":2},
    "Bullseye Marbled": {"pattern":7,"pattern_cover":0.0,"edge_soft":0.17,"base":"d2d6de","dark":"22242c","accent":"626874","eye":"92c868","skin":"ecc0ab","ear_fur_color":"eaedf2","nose_pad":"96666a","eye_rim_var":1,"eye_rim_amt":0.80,"nose_rim_var":2,"mouth_var":1,"fluff":0.10,"ear_fur_mask":2,"fur_paint_style":1,"fur_paint_amt":0.50,"body":1},
    "Abyssinian · Ruddy": {"pattern":8,"pattern_strength":0.95,"pattern_cover":0.02,"base":"c4763a","dark":"2a1d16","accent":"d88e4e","eye":"a8cc44","skin":"d69a8c","ear_fur_color":"e6bc98","nose_pad":"9e5248","dorsal_shade":0.45,"belly_lift":0.45,"chin_var":1,"chin_amt":0.55,"eye_rim_var":1,"eye_rim_amt":0.80,"nose_rim_var":2,"mouth_var":1,"fluff":0.05,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.45,"body":2},
    "British · Golden Shaded": {"pattern":8,"pattern_strength":0.65,"pattern_cover":-0.10,"base":"f2d08a","dark":"6a4424","accent":"e2ae5c","eye":"38b878","skin":"ecc0ab","ear_fur_color":"fae4b8","nose_pad":"c47474","belly_lift":0.60,"eye_rim_var":1,"eye_rim_amt":0.85,"nose_rim_var":2,"mouth_var":1,"fluff":0.35,"ear_fur_mask":2,"fur_paint_style":6,"fur_paint_amt":0.60,"body":1},
    "Ragdoll · Bicolor": {"pattern":0,"white_style":1,"spotting":0.55,"base":"6e5c52","dark":"3e322c","accent":"8a766a","white":"faf6f0","eye":"4ca4ff","skin":"f2c4c4","ear_fur_color":"faf6f0","nose_pad":"e29a9e","eye_rim_var":2,"eye_rim_amt":0.45,"eye_rim_color":"4a3c36","nose_rim_var":4,"mouth_var":4,"fluff":0.90,"ear_fur_mask":3,"fur_paint_style":3,"fur_paint_amt":0.45,"body":1},
    "Japanese Bobtail · Mi-Ke": {"pattern":0,"patch_layer":4,"base":"faf5ee","dark":"1a181a","accent":"e87220","eye":"d89228","odd_eyes":true,"eye_r":"4ca8ff","skin":"f0b8b8","ear_fur_color":"faf5ee","nose_pad":"e29498","eye_rim_var":1,"eye_rim_amt":0.70,"nose_rim_var":2,"mouth_var":1,"fluff":0.08,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.40,"body":2},
    "Siamese · Blue Point": {"pattern":0,"points":1.0,"base":"eeeae4","dark":"4a5260","accent":"8c94a2","eye":"4298ff","skin":"b4a6ae","ear_fur_color":"646c7a","nose_pad":"3c404a","eye_rim_var":1,"eye_rim_amt":0.65,"nose_rim_var":2,"mouth_var":1,"fluff":0.02,"ear_fur_mask":0,"fur_paint_style":1,"fur_paint_amt":0.38,"body":2},
    "Devon Rex · Curly": {"pattern":0,"white_style":0,"spotting":0.45,"base":"7c5842","dark":"483024","accent":"9a7056","white":"faf4ec","eye":"8cd068","skin":"ecc0ab","ear_fur_color":"f5eadc","nose_pad":"8c5c54","eye_rim_var":1,"eye_rim_amt":0.65,"nose_rim_var":2,"mouth_var":1,"fluff":0.0,"ear_fur_mask":0,"fur_paint_style":4,"fur_paint_amt":0.82,"body":2},
    "Sphynx · Hairless": {"pattern":0,"points":0.35,"base":"dfc2b4","dark":"9e7d72","accent":"caa89a","eye":"92c868","skin":"d8a49c","ear_fur_color":"dfc2b4","nose_pad":"b8847e","eye_rim_var":2,"eye_rim_amt":0.40,"nose_rim_var":4,"mouth_var":4,"fluff":0.0,"softness":0.35,"ear_fur_mask":0,"fur_paint_style":5,"fur_paint_amt":0.72,"body":2}
}

const DEFAULT_COAT = {
    "pattern": 1, "pattern_strength": 1.0, "pattern_cover": 0.0, "edge_soft": 0.08, "mirror_pattern": false,
    "patch_layer": 0, "patch_amount": 1.0, "patch_cover": 0.0, "tabby_bleed": 0.55, "mirror_patch": false,
    "mirror_white": false, "white_style": 0, "points": 0.0, "spotting": 0.0, "blaze": 0.0,
    "eye_halo_var": 0, "eye_halo_amt": 0.65, "eye_halo_color": "ffefd4",
    "eye_rim_var": 0, "eye_rim_amt": 0.95, "eye_rim_color": "1c1412",
    "eye_rim_thick": 0.32, "eye_rim_upper": 0.45, "eye_rim_soft": 0.12,
    "nose_rim_var": 0, "nose_rim_amt": 0.85, "nose_rim_color": "301914", "nose_rim_thick": 0.32, "nose_rim_soft": 0.16,
    "mouth_var": 0, "mouth_amt": 0.85, "mouth_color": "281512", "mouth_thick": 0.34, "mouth_soft": 0.18,
    "ear_rim_var": 0, "ear_rim_amt": 1.0, "ear_rim_color": "2c2529",
    "chin_var": 0, "chin_amt": 0.85, "chin_color": "fff6e7",
    "chest_var": 0, "chest_amt": 0.5, "chest_color": "fff6e7",
    "paw_var": 0, "paw_amt": 1.0, "paw_color": "fff6e7",
    "tail_tip_var": 0, "tail_tip_amt": 1.0, "tail_tip_color": "fff6e7",
    "whisker_pt_var": 0, "whisker_pt_amt": 0.85, "whisker_pt_color": "382b29",
    "whisker_var": 0, "whisker_color": "fff6e7",
    "base": "ed984c", "dark": "953f1c", "accent": "dc7728", "eye": "f5b745", "odd_eyes": false, "eye_r": "66b8ff", "white": "fff6e7", "skin": "ef9596", "ear_fur_color": "fff2dc", "nose_pad": "b56668",
    "ear_depth": 0.55, "ear_fur_mask": 2, "ear_fur_amt": 0.85, "body": 1, "seed": 1, "painterly": 0.85, "belly_lift": 0.0, "dorsal_shade": 0.0, "fur_paint_style": 2, "fur_paint_amt": 0.45, "eye_bright": 0.60, "eye_style": 1, "pupil_size": 0.62, "pupil_slit": 0.10, "pupil_dilation": 0.50, "dynamic_constriction": false, "toe_var": 1, "toe_amt": 0.55, "toe_color": "2c2529", "toe_thick": 0.35, "softness": 0.9, "fluff": 0.32
}

const SHAPES = {
    "Neutral": {},
    "Compact": {"Body_Compact":0.85,"Torso_Wider":0.55,"Legs_Shorter":1.0,"Head_Larger":0.78},
    "Lean": {"Body_Longer":0.85,"Torso_Slimmer":0.75,"Legs_Longer":0.6}
}
const MAPS = {"fur":"masks/fur","painted_fur":"masks/painted_fur","painted_fur_2":"masks/painted_fur_2","face_map":"regions/regions_0","features":"regions/regions_1","pads":"regions/regions_3"}
const GEN_MAPS = {
    "rest_pos_hi":"rest/rest_pos_hi","rest_pos_lo":"rest/rest_pos_lo","rest_norm":"rest/rest_norm",
    "face_map":"regions/regions_0","features":"regions/regions_1","torso":"regions/regions_2"
}

var layer_order := PackedInt32Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
var layer_labels: Array = []
var seg_pattern := PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
var seg_strength := PackedFloat32Array([1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])
var seg_mirror := PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
var paw_legs := Vector4(1.0, 1.0, 1.0, 1.0)
var seg_pat_ctrls: Array = []
var seg_str_ctrls: Array = []
var seg_mir_ctrls: Array = []
var seg_patch := PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
var seg_patch_amt := PackedFloat32Array([1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])
var seg_patch_mirror := PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
var seg_patch_ctrls: Array = []
var seg_pamt_ctrls: Array = []
var seg_pmir_ctrls: Array = []
var paw_leg_btns: Array = []
var dynamic_constriction := false
var base_pupil_dilation := 0.50
var current_pupil_dilation := 0.50
var dilation_time := 0.0
var scene_lights: Array[DirectionalLight3D] = []
var preset_entries: Array = []
var all_preset_entries: Array = []
var breed_rules: Dictionary = {}
var breed_filter_opt: OptionButton
var preset_opt: OptionButton
var preset_name_edit: LineEdit
var preset_kind_opt: OptionButton
var breed_tag_edit: LineEdit
var delete_preset_btn: Button
var preset_status_lbl: Label
var load_dialog: FileDialog

var material := ShaderMaterial.new()
var gen_mat := ShaderMaterial.new()
var coat_baker := SubViewport.new()
var cat: MeshInstance3D
var camera := Camera3D.new()
var orbit_center := Vector3(0, 0.41, 0)
var yaw := 0.84
var pitch := 0.21
var panel := VBoxContainer.new()
var controls := {}
var tufts = preload("res://tufts.gd").new()
var stage := Node3D.new()
var rng := RandomNumberGenerator.new()

func build_nano_atlas() -> ImageTexture:
    var atlas := Image.create(4096, 4096, false, Image.FORMAT_RGBA8)
    var paths := [
        "res://art/masks/nano_masks.png",
        "res://art/masks/nano_masks_2.png",
        "res://art/masks/nano_masks_3.png",
        "res://art/masks/nano_masks_4.png",
        "res://art/masks/nano_masks_5.png",
        "res://art/masks/nano_masks_6.png",
    ]
    for slot in paths.size():
        var img: Image = load(paths[slot]).get_image()
        if img.is_compressed():
            img.decompress()
        if img.get_format() != Image.FORMAT_RGBA8:
            img.convert(Image.FORMAT_RGBA8)
        if img.get_width() != 1024 or img.get_height() != 1024:
            img.resize(1024, 1024, Image.INTERPOLATE_BILINEAR)
        atlas.blit_rect(img, Rect2i(0, 0, 1024, 1024), Vector2i((slot % 4) * 1024, (slot / 4) * 1024))
    return ImageTexture.create_from_image(atlas)

func rebake():
    coat_baker.render_target_update_mode = SubViewport.UPDATE_ONCE

func set_gen(param: String, val):
    gen_mat.set_shader_parameter(param, val)
    if param in ["points", "inspect"]:
        material.set_shader_parameter(param, val)
    rebake()

func refresh_layer_ui():
    for i in layer_labels.size():
        layer_labels[i].text = "%d. %s" % [i + 1, LAYER_NAMES[layer_order[i]]]

func move_layer(idx: int, dir: int):
    var target := idx + dir
    if target < 0 or target >= layer_order.size():
        return
    var tmp := layer_order[idx]
    layer_order[idx] = layer_order[target]
    layer_order[target] = tmp
    refresh_layer_ui()
    set_gen("layer_order", layer_order)

func reset_layer_order():
    layer_order = PackedInt32Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    refresh_layer_ui()
    set_gen("layer_order", layer_order)

func push_segments():
    set_gen("seg_pattern", seg_pattern)
    set_gen("seg_strength", seg_strength)
    set_gen("seg_mirror", seg_mirror)
    set_gen("seg_patch", seg_patch)
    set_gen("seg_patch_amt", seg_patch_amt)
    set_gen("seg_patch_mirror", seg_patch_mirror)
    set_gen("paw_legs", paw_legs)
    for i in seg_pat_ctrls.size():
        seg_pat_ctrls[i].select(seg_pattern[i])
        seg_str_ctrls[i].value = seg_strength[i]
        seg_mir_ctrls[i].button_pressed = seg_mirror[i] == 1
    for i in seg_patch_ctrls.size():
        seg_patch_ctrls[i].select(seg_patch[i])
        seg_pamt_ctrls[i].value = seg_patch_amt[i]
        seg_pmir_ctrls[i].button_pressed = seg_patch_mirror[i] == 1
    for i in paw_leg_btns.size():
        paw_leg_btns[i].button_pressed = paw_legs[i] > 0.5

func reset_segments():
    seg_pattern = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
    seg_strength = PackedFloat32Array([1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])
    seg_mirror = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
    push_segments()

func set_seg_pattern(idx: int, val: int):
    seg_pattern[idx] = val
    set_gen("seg_pattern", seg_pattern)

func set_seg_strength(idx: int, val: float):
    seg_strength[idx] = val
    set_gen("seg_strength", seg_strength)

func set_seg_mirror(idx: int, on: bool):
    seg_mirror[idx] = 1 if on else 0
    set_gen("seg_mirror", seg_mirror)

func set_paw_leg(idx: int, on: bool):
    paw_legs[idx] = 1.0 if on else 0.0
    set_gen("paw_legs", paw_legs)

func reset_patch_segments():
    seg_patch = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
    seg_patch_amt = PackedFloat32Array([1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0])
    seg_patch_mirror = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 0])
    push_segments()

func set_seg_patch(idx: int, val: int):
    seg_patch[idx] = val
    set_gen("seg_patch", seg_patch)

func set_seg_patch_amt(idx: int, val: float):
    seg_patch_amt[idx] = val
    set_gen("seg_patch_amt", seg_patch_amt)

func set_seg_patch_mirror(idx: int, on: bool):
    seg_patch_mirror[idx] = 1 if on else 0
    set_gen("seg_patch_mirror", seg_patch_mirror)

func _ready():
    rng.randomize()
    coat_baker.size = Vector2i(2048, 2048)
    coat_baker.render_target_update_mode = SubViewport.UPDATE_ONCE
    coat_baker.render_target_clear_mode = SubViewport.CLEAR_MODE_ALWAYS
    add_child(coat_baker)

    gen_mat.shader = preload("res://coat_gen.gdshader")
    for slot in GEN_MAPS:
        gen_mat.set_shader_parameter(slot, load("res://art/" + GEN_MAPS[slot] + ".png"))
    gen_mat.set_shader_parameter("nano_atlas", build_nano_atlas())
    gen_mat.set_shader_parameter("layer_order", layer_order)
    gen_mat.set_shader_parameter("seg_pattern", seg_pattern)
    gen_mat.set_shader_parameter("seg_strength", seg_strength)
    gen_mat.set_shader_parameter("seg_mirror", seg_mirror)
    gen_mat.set_shader_parameter("seg_patch", seg_patch)
    gen_mat.set_shader_parameter("seg_patch_amt", seg_patch_amt)
    gen_mat.set_shader_parameter("seg_patch_mirror", seg_patch_mirror)
    gen_mat.set_shader_parameter("paw_legs", paw_legs)
    var rect := ColorRect.new()
    rect.size = Vector2(2048, 2048)
    rect.material = gen_mat
    coat_baker.add_child(rect)

    add_child(stage)
    var model = preload("res://art/mesh/tabby.glb").instantiate()
    stage.add_child(model)
    cat = model if model is MeshInstance3D else model.find_children("*", "MeshInstance3D", true, false)[0]

    material.shader = preload("res://coat.gdshader")
    for slot in MAPS:
        material.set_shader_parameter(slot, load("res://art/" + MAPS[slot] + ".png"))
    material.set_shader_parameter("baked_coat", coat_baker.get_texture())
    cat.material_override = material
    cat.add_child(tufts)

    add_child(camera)
    camera.projection = Camera3D.PROJECTION_ORTHOGONAL
    camera.size = 1.14
    camera.h_offset = 0.205
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("e8decb")
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color("e9e5ff")
    env.ambient_light_energy = 0.54
    camera.environment = env

    for angle in [Vector3(-48, 35, 0), Vector3(-22, -150, 0)]:
        var sun := DirectionalLight3D.new()
        add_child(sun)
        sun.rotation_degrees = angle
        sun.light_color = Color("ffdfbc" if angle.y > 0 else "fff2dc")
        sun.light_energy = 1.06 if angle.y > 0 else 0.39
        scene_lights.append(sun)

    var shadow := MeshInstance3D.new()
    shadow.mesh = PlaneMesh.new()
    shadow.mesh.size = Vector2(0.62, 1.03)
    shadow.position = Vector3(0, -0.009, 0.025)
    var shade := ShaderMaterial.new()
    shade.shader = Shader.new()
    shade.shader.code = "shader_type spatial; render_mode unshaded; void fragment(){ ALBEDO=vec3(.095,.04,.019); ALPHA=.29*pow(max(0.,1.-length(UV-.5)*2.),1.5); }"
    shadow.material_override = shade
    stage.add_child(shadow)
    for x in [-1, 1]:
        for z in [0.22, -0.17]:
            var paw = shadow.duplicate()
            paw.mesh = PlaneMesh.new()
            paw.mesh.size = Vector2(0.19, 0.25)
            paw.position = Vector3(x * (0.07 if z > 0 else 0.11), -0.005, z)
            stage.add_child(paw)

    orbit()
    build_panel()
    ensure_preset_dirs()
    refresh_preset_list()
    preset(0)
    var args = OS.get_cmdline_user_args()
    if "--masks-review" in args:
        masks_review()
    elif "--nano-review" in args:
        nano_review()
    elif "--breed-review" in args:
        breed_review()
    elif "--baseline-review" in args:
        baseline_review()
    elif "--stack-review" in args:
        stack_review()
    elif "--export-breed-presets" in args:
        export_breed_presets()
    elif "--export-breed-library" in args:
        export_breed_library()
    elif "--variant-review" in args:
        variant_review()
    elif "--test-presets" in args:
        test_presets()
    elif "--review" in args or "--procedural-review" in args:
        review("--procedural-review" in args)

func orbit():
    camera.position = orbit_center + Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * 3.0
    camera.look_at(orbit_center)

func _unhandled_input(event):
    if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
        yaw -= event.relative.x * 0.009
        pitch = clampf(pitch + event.relative.y * 0.009, -1.56, 1.56)
        orbit()
    if event is InputEventMouseButton and event.pressed:
        if event.button_index == MOUSE_BUTTON_WHEEL_UP: camera.size = maxf(0.65, camera.size - 0.07)
        if event.button_index == MOUSE_BUTTON_WHEEL_DOWN: camera.size = minf(1.7, camera.size + 0.07)
        camera.h_offset = 0.182 * camera.size

func shape(i):
    var settings = SHAPES[SHAPES.keys()[i]]
    for j in cat.get_blend_shape_count():
        cat.set_blend_shape_value(j, settings.get(String(cat.mesh.get_blend_shape_name(j)), 0.0))
    tufts.roots.clear()
    tufts.attach(cat)
    tufts.fluff(controls.fluff.value)

func apply_fur_paint(style: int, amt: float):
    material.set_shader_parameter("nano_fur_style", style)
    material.set_shader_parameter("nano_fur_amt", amt if style > 0 else 0.0)

func apply_ctrl(key: String, val):
    var c = controls[key]
    if c is OptionButton:
        var idx := clampi(int(val), 0, c.item_count - 1)
        c.select(idx)
        if key == "body": shape(idx)
        elif key == "fur_paint_style": apply_fur_paint(idx, controls.fur_paint_amt.value)
        elif key == "eye_style": material.set_shader_parameter("eye_style", idx)
        else: set_gen(key, idx)
    elif c is CheckButton:
        var b := bool(val)
        c.button_pressed = b
        if key == "odd_eyes": material.set_shader_parameter("odd_eyes", b)
        elif key == "dynamic_constriction":
            dynamic_constriction = b
            if not b:
                current_pupil_dilation = base_pupil_dilation
                material.set_shader_parameter("pupil_dilation", base_pupil_dilation)
        else: set_gen(key, b)
    elif c is ColorPickerButton:
        var col = Color(val)
        c.color = col
        if key in ["eye", "eye_r"]: material.set_shader_parameter(key, col)
        elif key == "nose_pad":
            material.set_shader_parameter(key, col)
            set_gen(key, col)
        else: set_gen(key, col)
    elif c is SpinBox:
        var f := float(val)
        c.value = f
        set_gen(key, f)
    elif c is HSlider:
        var f := float(val)
        c.value = f
        if key == "fluff": tufts.fluff(f)
        elif key in ["softness", "eye_bright", "pupil_size", "pupil_slit"]: material.set_shader_parameter(key, f)
        elif key == "pupil_dilation":
            base_pupil_dilation = f
            if not dynamic_constriction:
                current_pupil_dilation = f
                material.set_shader_parameter("pupil_dilation", f)
        elif key == "fur_paint_amt": apply_fur_paint(controls.fur_paint_style.selected, f)
        else: set_gen(key, f)

func preset_root_dir() -> String:
    return ProjectSettings.globalize_path("res://../../resources/coat_presets/")

func slugify(text: String) -> String:
    var s := text.strip_edges().to_lower()
    var out := ""
    var prev_us := false
    for i in s.length():
        var ch := s[i]
        var is_alnum := (ch >= "a" and ch <= "z") or (ch >= "0" and ch <= "9")
        if is_alnum:
            out += ch
            prev_us = false
        elif not prev_us and out.length() > 0:
            out += "_"
            prev_us = true
    while out.ends_with("_"):
        out = out.substr(0, out.length() - 1)
    return out if out.length() > 0 else "untitled_preset"

func ensure_preset_dirs():
    var root := preset_root_dir()
    DirAccess.make_dir_recursive_absolute(root + "breeds")
    DirAccess.make_dir_recursive_absolute(root + "custom")

func serialize_coat(preset_name: String, kind: String, breed_tag: String) -> Dictionary:
    var coat := {}
    for key in DEFAULT_COAT:
        var c = controls[key]
        if c is OptionButton:
            coat[key] = c.selected
        elif c is CheckButton:
            coat[key] = c.button_pressed
        elif c is ColorPickerButton:
            coat[key] = c.color.to_html(false)
        elif c is SpinBox:
            coat[key] = int(round(c.value))
        elif c is HSlider:
            var v: float = base_pupil_dilation if key == "pupil_dilation" else c.value
            coat[key] = snappedf(v, 0.0001)
    coat["layer_order"] = Array(layer_order)
    coat["seg_pattern"] = Array(seg_pattern)
    var s_str: Array = []
    for v in seg_strength:
        s_str.append(snappedf(v, 0.0001))
    coat["seg_strength"] = s_str
    coat["seg_mirror"] = Array(seg_mirror)
    coat["seg_patch"] = Array(seg_patch)
    var sp_amt: Array = []
    for v in seg_patch_amt:
        sp_amt.append(snappedf(v, 0.0001))
    coat["seg_patch_amt"] = sp_amt
    coat["seg_patch_mirror"] = Array(seg_patch_mirror)
    coat["paw_legs"] = [
        snappedf(paw_legs.x, 0.0001),
        snappedf(paw_legs.y, 0.0001),
        snappedf(paw_legs.z, 0.0001),
        snappedf(paw_legs.w, 0.0001),
    ]
    return {
        "schema_version": 1,
        "name": preset_name,
        "kind": kind,
        "breed": breed_tag,
        "coat": coat,
    }

func _to_int_array(raw_arr, expected_len: int, fill_val: int) -> PackedInt32Array:
    var out := PackedInt32Array()
    out.resize(expected_len)
    for i in expected_len:
        out[i] = int(raw_arr[i]) if (raw_arr is Array or raw_arr is PackedInt32Array) and i < raw_arr.size() else fill_val
    return out

func _to_float_array(raw_arr, expected_len: int, fill_val: float) -> PackedFloat32Array:
    var out := PackedFloat32Array()
    out.resize(expected_len)
    for i in expected_len:
        out[i] = float(raw_arr[i]) if (raw_arr is Array or raw_arr is PackedFloat32Array) and i < raw_arr.size() else fill_val
    return out

func apply_coat_dict(raw: Dictionary):
    var p: Dictionary = raw["coat"] if raw.has("coat") and raw["coat"] is Dictionary else raw
    seg_pattern = _to_int_array(p.get("seg_pattern", []), 9, 0)
    seg_strength = _to_float_array(p.get("seg_strength", []), 9, 1.0)
    seg_mirror = _to_int_array(p.get("seg_mirror", []), 9, 0)
    seg_patch = _to_int_array(p.get("seg_patch", []), 9, 0)
    seg_patch_amt = _to_float_array(p.get("seg_patch_amt", []), 9, 1.0)
    seg_patch_mirror = _to_int_array(p.get("seg_patch_mirror", []), 9, 0)
    var pl_raw = p.get("paw_legs", Vector4(1.0, 1.0, 1.0, 1.0))
    if pl_raw is Vector4:
        paw_legs = pl_raw
    elif pl_raw is Array and pl_raw.size() >= 4:
        paw_legs = Vector4(float(pl_raw[0]), float(pl_raw[1]), float(pl_raw[2]), float(pl_raw[3]))
    else:
        paw_legs = Vector4(1.0, 1.0, 1.0, 1.0)
    push_segments()
    if p.has("layer_order"):
        layer_order = _to_int_array(p["layer_order"], 12, 0)
        refresh_layer_ui()
        set_gen("layer_order", layer_order)
    else:
        reset_layer_order()
    for k in DEFAULT_COAT:
        apply_ctrl(k, p.get(k, DEFAULT_COAT[k]))

func save_preset_file(preset_name: String, kind: String, breed_tag: String) -> String:
    ensure_preset_dirs()
    var dir_path := ""
    if kind == "breed" and breed_tag.strip_edges() != "":
        dir_path = preset_root_dir() + "breeds/" + slugify(breed_tag) + "/"
    else:
        dir_path = preset_root_dir() + ("breeds/" if kind == "breed" else "custom/")
    DirAccess.make_dir_recursive_absolute(dir_path)
    var path := dir_path + slugify(preset_name) + ".json"
    var data := serialize_coat(preset_name, kind, breed_tag)
    var f := FileAccess.open(path, FileAccess.WRITE)
    if f == null:
        if preset_status_lbl:
            preset_status_lbl.text = "Error saving preset"
        return ""
    f.store_string(JSON.stringify(data, "\t", false) + "\n")
    f.close()
    return path

func load_preset_file(path: String) -> Dictionary:
    var txt := FileAccess.get_file_as_string(path)
    if txt.is_empty():
        if preset_status_lbl:
            preset_status_lbl.text = "Failed to read file"
        return {}
    var parsed = JSON.parse_string(txt)
    if not (parsed is Dictionary):
        if preset_status_lbl:
            preset_status_lbl.text = "Invalid preset JSON"
        return {}
    apply_coat_dict(parsed)
    var pname := str(parsed.get("name", path.get_file().get_basename()))
    var pkind := str(parsed.get("kind", "custom"))
    var pbreed := str(parsed.get("breed", ""))
    if preset_name_edit:
        preset_name_edit.text = pname
    if preset_kind_opt:
        preset_kind_opt.select(1 if pkind == "breed" else 0)
    if breed_tag_edit:
        breed_tag_edit.text = pbreed
    if preset_status_lbl:
        preset_status_lbl.text = "Loaded: " + path.get_file()
    return parsed

func _scan_preset_folder(folder: String, kind: String, inherited_breed := ""):
    var d := DirAccess.open(folder)
    if d == null:
        return
    var files: Array[String] = []
    var subdirs: Array[String] = []
    d.list_dir_begin()
    var fname := d.get_next()
    while fname != "":
        if not fname.begins_with("."):
            if d.current_is_dir():
                subdirs.append(fname)
            elif fname.ends_with(".json"):
                files.append(fname)
        fname = d.get_next()
    d.list_dir_end()
    files.sort()
    subdirs.sort()
    var tag := "[Breed] " if kind == "breed" else "[Custom] "
    for fn in files:
        var full := folder + fn
        var parsed = JSON.parse_string(FileAccess.get_file_as_string(full))
        if fn == "_breed.json" and parsed is Dictionary:
            var bname := str(parsed.get("breed", inherited_breed))
            if bname != "":
                breed_rules[bname] = parsed
            continue
        var pname := str(parsed.get("name", fn.get_basename())) if parsed is Dictionary else fn.get_basename()
        var pbreed := str(parsed.get("breed", inherited_breed)) if parsed is Dictionary else inherited_breed
        all_preset_entries.append({
            "label": tag + pname,
            "name": pname,
            "kind": kind,
            "breed": pbreed,
            "path": full,
            "builtin_idx": -1,
        })
    for sd in subdirs:
        var sub_breed := sd.replace("_", " ").capitalize()
        _scan_preset_folder(folder + sd + "/", kind, sub_breed)

func _apply_breed_filter(select_path := ""):
    var filt := "All"
    if breed_filter_opt and breed_filter_opt.selected >= 0:
        filt = breed_filter_opt.get_item_text(breed_filter_opt.selected)
    preset_entries.clear()
    for e in all_preset_entries:
        if filt == "All":
            preset_entries.append(e)
        elif filt == "Custom" and e["kind"] == "custom":
            preset_entries.append(e)
        elif filt == "Built-in" and e["kind"] == "builtin":
            preset_entries.append(e)
        elif e["kind"] == "breed" and e["breed"] == filt:
            preset_entries.append(e)
    if preset_opt == null:
        return
    preset_opt.clear()
    var sel := -1
    for i in preset_entries.size():
        preset_opt.add_item(preset_entries[i]["label"])
        if select_path != "" and preset_entries[i]["path"] == select_path:
            sel = i
    if sel >= 0:
        preset_opt.select(sel)
        if delete_preset_btn:
            delete_preset_btn.disabled = preset_entries[sel]["kind"] == "builtin"
    elif preset_entries.size() > 0:
        preset_opt.select(0)
        if delete_preset_btn:
            delete_preset_btn.disabled = preset_entries[0]["kind"] == "builtin"

func refresh_preset_list(select_path := ""):
    all_preset_entries.clear()
    breed_rules.clear()
    var root := preset_root_dir()
    _scan_preset_folder(root + "breeds/", "breed")
    _scan_preset_folder(root + "custom/", "custom")
    var bkeys := PRESETS.keys()
    for i in bkeys.size():
        all_preset_entries.append({
            "label": "[Built-in] " + bkeys[i],
            "name": bkeys[i],
            "kind": "builtin",
            "breed": "",
            "path": "",
            "builtin_idx": i,
        })
    if breed_filter_opt:
        var prev_filt := breed_filter_opt.get_item_text(breed_filter_opt.selected) if breed_filter_opt.selected >= 0 else "All"
        breed_filter_opt.clear()
        breed_filter_opt.add_item("All")
        breed_filter_opt.add_item("Custom")
        breed_filter_opt.add_item("Built-in")
        var bset := {}
        for b in breed_rules:
            bset[b] = true
        for e in all_preset_entries:
            if e["kind"] == "breed" and e["breed"] != "":
                bset[e["breed"]] = true
        var bnames := bset.keys()
        bnames.sort()
        for b in bnames:
            breed_filter_opt.add_item(str(b))
        var fidx := 0
        for i in breed_filter_opt.item_count:
            if breed_filter_opt.get_item_text(i) == prev_filt:
                fidx = i
                break
        breed_filter_opt.select(fidx)
    _apply_breed_filter(select_path)

func on_preset_selected(idx: int):
    if idx < 0 or idx >= preset_entries.size():
        return
    var entry: Dictionary = preset_entries[idx]
    if entry["kind"] == "builtin":
        preset(entry["builtin_idx"])
        if preset_name_edit:
            preset_name_edit.text = entry["name"]
        var is_b: bool = (" · " in entry["name"]) or entry["name"] in ["Toyger", "Bullseye Marbled", "Lynx-Point Siamese"]
        if preset_kind_opt:
            preset_kind_opt.select(1 if is_b else 0)
        if breed_tag_edit:
            breed_tag_edit.text = entry["name"].split(" · ")[0] if " · " in entry["name"] else entry["name"]
        if delete_preset_btn:
            delete_preset_btn.disabled = true
        if preset_status_lbl:
            preset_status_lbl.text = "Built-in: " + entry["name"]
    else:
        load_preset_file(entry["path"])
        if delete_preset_btn:
            delete_preset_btn.disabled = false

func on_save_preset_pressed():
    var pname := preset_name_edit.text.strip_edges() if preset_name_edit else "Custom Coat"
    if pname.is_empty():
        pname = "Custom Coat"
    var kind := "breed" if (preset_kind_opt and preset_kind_opt.selected == 1) else "custom"
    var breed_tag := breed_tag_edit.text.strip_edges() if breed_tag_edit else ""
    var saved := save_preset_file(pname, kind, breed_tag)
    if saved != "":
        refresh_preset_list(saved)
        if preset_status_lbl:
            preset_status_lbl.text = "Saved: %s/%s" % ["breeds" if kind == "breed" else "custom", saved.get_file()]

func on_delete_preset_pressed():
    if preset_opt == null:
        return
    var idx := preset_opt.selected
    if idx < 0 or idx >= preset_entries.size():
        return
    var entry: Dictionary = preset_entries[idx]
    if entry["kind"] == "builtin" or entry["path"] == "":
        return
    DirAccess.remove_absolute(entry["path"])
    refresh_preset_list()
    if preset_status_lbl:
        preset_status_lbl.text = "Deleted: " + entry["name"]

func preset(i):
    apply_coat_dict(PRESETS.values()[i])
    var pname := str(PRESETS.keys()[i])
    if preset_name_edit:
        preset_name_edit.text = pname
    if delete_preset_btn:
        delete_preset_btn.disabled = true

func randomize_coat():
    var palettes = [
        ["ed984c", "953f1c", "dc7728", "b56668"],
        ["8293ac", "252438", "5a677d", "4a3d45"],
        ["c8a478", "463022", "a67546", "583a38"],
        ["f1d8b4", "402d32", "a25232", "36262a"],
        ["302d39", "161422", "504c62", "362c34"],
        ["d9a66b", "4a2818", "c9742a", "6d3f35"],
        ["fff4da", "352a32", "e88432", "d67a7e"]
    ]
    var p = palettes[rng.randi() % palettes.size()]
    apply_ctrl("base", p[0])
    apply_ctrl("dark", p[1])
    apply_ctrl("accent", p[2])
    apply_ctrl("nose_pad", p[3])
    var eyes = ["f5b745", "86ce8b", "66b8ff", "ebb458"]
    apply_ctrl("eye", eyes[rng.randi() % eyes.size()])
    var odd := rng.randf() < 0.15
    apply_ctrl("odd_eyes", odd)
    apply_ctrl("eye_r", eyes[rng.randi() % eyes.size()])
    apply_ctrl("belly_lift", rng.randf_range(0.25, 0.75) if rng.randf() < 0.30 else 0.0)
    apply_ctrl("dorsal_shade", rng.randf_range(0.25, 0.75) if rng.randf() < 0.30 else 0.0)

    apply_ctrl("pattern", rng.randi() % 12)
    apply_ctrl("pattern_strength", rng.randf_range(0.65, 1.0))
    apply_ctrl("mirror_pattern", rng.randf() < 0.5)
    var pl = rng.randi() % 6 if rng.randf() < 0.35 else 0
    apply_ctrl("patch_layer", pl)
    apply_ctrl("mirror_patch", rng.randf() < 0.5)
    apply_ctrl("patch_cover", rng.randf_range(-0.18, 0.15))
    apply_ctrl("tabby_bleed", rng.randf_range(0.2, 0.8))
    apply_ctrl("white_style", rng.randi() % 5)
    apply_ctrl("mirror_white", rng.randf() < 0.5)
    apply_ctrl("spotting", rng.randf_range(0.2, 0.65) if rng.randf() < 0.4 else 0.0)
    apply_ctrl("points", 1.0 if (pl == 0 and rng.randf() < 0.2) else 0.0)
    apply_ctrl("eye_halo_var", rng.randi() % 6 if rng.randf() < 0.35 else 0)
    apply_ctrl("eye_halo_color", "ffefd4" if rng.randf() < 0.7 else p[1])
    apply_ctrl("eye_rim_var", rng.randi() % 6 if rng.randf() < 0.60 else 0)
    apply_ctrl("eye_rim_color", "1c1412" if rng.randf() < 0.7 else p[1])
    apply_ctrl("eye_rim_thick", rng.randf_range(0.15, 0.55))
    apply_ctrl("eye_rim_upper", rng.randf_range(0.10, 0.75))
    apply_ctrl("eye_rim_soft", rng.randf_range(0.05, 0.35))
    apply_ctrl("nose_rim_var", rng.randi() % 6 if rng.randf() < 0.65 else 0)
    apply_ctrl("nose_rim_thick", rng.randf_range(0.20, 0.50))
    apply_ctrl("nose_rim_soft", rng.randf_range(0.10, 0.35))
    apply_ctrl("mouth_var", rng.randi() % 6 if rng.randf() < 0.65 else 0)
    apply_ctrl("mouth_thick", rng.randf_range(0.20, 0.50))
    apply_ctrl("mouth_soft", rng.randf_range(0.10, 0.35))
    apply_ctrl("ear_rim_var", rng.randi() % 6 if rng.randf() < 0.4 else 0)
    apply_ctrl("ear_rim_color", p[1] if rng.randf() < 0.7 else "fff6e7")
    apply_ctrl("chin_var", rng.randi() % 6 if rng.randf() < 0.5 else 0)
    apply_ctrl("chest_var", rng.randi() % 6 if rng.randf() < 0.5 else 0)
    apply_ctrl("paw_var", rng.randi() % 8 if rng.randf() < 0.45 else 0)
    reset_segments()
    reset_patch_segments()
    if rng.randf() < 0.35:
        for _k in range(2 + (rng.randi() % 2)):
            var si = rng.randi() % 9
            seg_pattern[si] = 1 + (rng.randi() % 5)
            seg_strength[si] = rng.randf_range(0.4, 1.0)
            seg_mirror[si] = 1 if rng.randf() < 0.4 else 0
        push_segments()
    if pl > 0 and rng.randf() < 0.35:
        for _k in range(2 + (rng.randi() % 2)):
            var si = rng.randi() % 9
            seg_patch[si] = 1 + (rng.randi() % 5)
            seg_patch_amt[si] = rng.randf_range(0.5, 1.0)
            seg_patch_mirror[si] = 1 if rng.randf() < 0.4 else 0
        push_segments()
    if controls.paw_var.selected > 0 and rng.randf() < 0.3:
        paw_legs = Vector4(
            1.0 if rng.randf() < 0.65 else 0.0,
            1.0 if rng.randf() < 0.65 else 0.0,
            1.0 if rng.randf() < 0.65 else 0.0,
            1.0 if rng.randf() < 0.65 else 0.0
        )
        push_segments()
    apply_ctrl("tail_tip_var", rng.randi() % 6 if rng.randf() < 0.35 else 0)
    apply_ctrl("whisker_pt_var", rng.randi() % 6 if rng.randf() < 0.4 else 0)
    apply_ctrl("whisker_var", rng.randi() % 4)
    apply_ctrl("ear_fur_mask", rng.randi() % 8)
    apply_ctrl("ear_fur_amt", rng.randf_range(0.55, 1.0))
    apply_ctrl("ear_fur_color", p[0] if rng.randf() < 0.4 else "fff6e7")
    apply_ctrl("fur_paint_style", 1 + (rng.randi() % 6))
    apply_ctrl("fur_paint_amt", rng.randf_range(0.35, 0.75))
    apply_ctrl("toe_var", 1 + (rng.randi() % 2))
    apply_ctrl("toe_color", p[1])
    apply_ctrl("eye_bright", rng.randf_range(0.60, 0.90))
    apply_ctrl("seed", rng.randi_range(1, 999))

func row(title):
    var line := HBoxContainer.new()
    panel.add_child(line)
    var label := Label.new()
    label.text = title
    label.custom_minimum_size.x = 86
    line.add_child(label)
    return line

func menu(title, items, action):
    var opt := OptionButton.new()
    row(title).add_child(opt)
    opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    for item in items: opt.add_item(item)
    opt.item_selected.connect(action)
    return opt

func add_slider(label, key, lo, hi, step, val, cb):
    var s := HSlider.new()
    row(label).add_child(s)
    s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    s.min_value = lo
    s.max_value = hi
    s.step = step
    s.value = val
    s.value_changed.connect(cb)
    controls[key] = s
    return s

func add_check(label, key, val, cb):
    var c := CheckButton.new()
    c.text = label
    c.button_pressed = val
    panel.add_child(c)
    c.toggled.connect(cb)
    controls[key] = c
    return c

func add_mask_group(title: String, var_key: String, var_items: Array, amt_key: String, col_key: String):
    controls[var_key] = menu(title, var_items, func(i): set_gen(var_key, i))
    var line = row("  Amt / Col")
    var s := HSlider.new()
    s.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    s.min_value = 0.0
    s.max_value = 1.0
    s.step = 0.01
    s.value = 1.0
    s.value_changed.connect(func(v): set_gen(amt_key, v))
    line.add_child(s)
    controls[amt_key] = s
    var btn := ColorPickerButton.new()
    btn.custom_minimum_size.x = 44
    btn.edit_alpha = false
    btn.color_changed.connect(func(c): set_gen(col_key, c))
    line.add_child(btn)
    controls[col_key] = btn

func build_panel():
    var bg := PanelContainer.new()
    add_child(bg)
    bg.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
    bg.offset_left = -310
    var scroll := ScrollContainer.new()
    scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
    bg.add_child(scroll)
    var padding := MarginContainer.new()
    padding.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    scroll.add_child(padding)
    for side in ["left", "right", "top", "bottom"]:
        padding.add_theme_constant_override("margin_" + side, 14)
    padding.add_child(panel)
    panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    panel.add_theme_constant_override("separation", 4)

    var title := Label.new()
    title.text = "Coat Studio"
    title.add_theme_font_size_override("font_size", 24)
    panel.add_child(title)

    var btn_row := HBoxContainer.new()
    panel.add_child(btn_row)
    var rand_btn := Button.new()
    rand_btn.text = "Randomize Coat"
    rand_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    rand_btn.pressed.connect(randomize_coat)
    btn_row.add_child(rand_btn)
    var seed_btn := Button.new()
    seed_btn.text = "New Seed"
    seed_btn.pressed.connect(func(): apply_ctrl("seed", rng.randi_range(1, 999)))
    btn_row.add_child(seed_btn)

    var bf_row := HBoxContainer.new()
    panel.add_child(bf_row)
    var bf_lbl := Label.new()
    bf_lbl.text = "Filter"
    bf_lbl.custom_minimum_size.x = 52
    bf_row.add_child(bf_lbl)
    breed_filter_opt = OptionButton.new()
    breed_filter_opt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    breed_filter_opt.item_selected.connect(func(_i): _apply_breed_filter())
    bf_row.add_child(breed_filter_opt)
    var roll_btn := Button.new()
    roll_btn.text = "Roll Breed"
    roll_btn.pressed.connect(func(): roll_breed_variant())
    bf_row.add_child(roll_btn)

    preset_opt = menu("Preset", [], on_preset_selected)
    var name_row := HBoxContainer.new()
    panel.add_child(name_row)
    preset_name_edit = LineEdit.new()
    preset_name_edit.placeholder_text = "Preset name..."
    preset_name_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    name_row.add_child(preset_name_edit)
    preset_kind_opt = OptionButton.new()
    preset_kind_opt.add_item("Custom")
    preset_kind_opt.add_item("Breed")
    preset_kind_opt.custom_minimum_size.x = 84
    name_row.add_child(preset_kind_opt)

    breed_tag_edit = LineEdit.new()
    breed_tag_edit.placeholder_text = "e.g. Bengal, Siamese..."
    breed_tag_edit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    row("Breed").add_child(breed_tag_edit)

    var pbtn_row := HBoxContainer.new()
    panel.add_child(pbtn_row)
    var save_btn := Button.new()
    save_btn.text = "Save"
    save_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    save_btn.pressed.connect(on_save_preset_pressed)
    pbtn_row.add_child(save_btn)
    var load_btn := Button.new()
    load_btn.text = "Load..."
    load_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    load_btn.pressed.connect(func():
        load_dialog.current_dir = preset_root_dir()
        load_dialog.popup_centered(Vector2i(620, 440))
    )
    pbtn_row.add_child(load_btn)
    delete_preset_btn = Button.new()
    delete_preset_btn.text = "Delete"
    delete_preset_btn.disabled = true
    delete_preset_btn.pressed.connect(on_delete_preset_pressed)
    pbtn_row.add_child(delete_preset_btn)

    preset_status_lbl = Label.new()
    preset_status_lbl.add_theme_font_size_override("font_size", 11)
    preset_status_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
    panel.add_child(preset_status_lbl)

    load_dialog = FileDialog.new()
    load_dialog.access = FileDialog.ACCESS_FILESYSTEM
    load_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
    load_dialog.filters = PackedStringArray(["*.json ; Coat Preset JSON"])
    load_dialog.current_dir = preset_root_dir()
    load_dialog.file_selected.connect(func(p: String):
        var res := load_preset_file(p)
        if not res.is_empty():
            refresh_preset_list(p)
    )
    add_child(load_dialog)

    controls.body = menu("Body", SHAPES.keys(), shape)

    panel.add_child(HSeparator.new())
    var lo_head := HBoxContainer.new()
    panel.add_child(lo_head)
    var lo_lbl := Label.new()
    lo_lbl.text = "Layer Order"
    lo_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    lo_head.add_child(lo_lbl)
    var rst_btn := Button.new()
    rst_btn.text = "Reset"
    rst_btn.pressed.connect(reset_layer_order)
    lo_head.add_child(rst_btn)
    for i in LAYER_NAMES.size():
        var lrow := HBoxContainer.new()
        panel.add_child(lrow)
        var lbl := Label.new()
        lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        lbl.add_theme_font_size_override("font_size", 12)
        lrow.add_child(lbl)
        layer_labels.append(lbl)
        var up_b := Button.new()
        up_b.text = "▲"
        up_b.custom_minimum_size.x = 26
        var idx := i
        up_b.pressed.connect(func(): move_layer(idx, -1))
        lrow.add_child(up_b)
        var dn_b := Button.new()
        dn_b.text = "▼"
        dn_b.custom_minimum_size.x = 26
        dn_b.pressed.connect(func(): move_layer(idx, 1))
        lrow.add_child(dn_b)
    refresh_layer_ui()

    panel.add_child(HSeparator.new())
    controls.pattern = menu("Pattern", ["Solid", "Nano Tiger", "Nano Classic", "Nano Spotted", "Original Tabby", "Nano Bengal", "Nano Toyger", "Nano Marble", "Nano Ticked", "Nano Broken Mackerel", "Nano Clouded Rosette", "Nano Dorsal Marble"], func(i): set_gen("pattern", i))
    add_slider("Strength", "pattern_strength", 0.0, 1.0, 0.01, 1.0, func(v): set_gen("pattern_strength", v))
    add_slider("Pat cover", "pattern_cover", -0.35, 0.35, 0.01, 0.0, func(v): set_gen("pattern_cover", v))
    add_slider("Edge soft", "edge_soft", 0.02, 0.30, 0.01, 0.08, func(v): set_gen("edge_soft", v))
    add_check("Mirror pattern", "mirror_pattern", false, func(v): set_gen("mirror_pattern", v))

    var seg_hdr := HBoxContainer.new()
    panel.add_child(seg_hdr)
    var seg_tog := Button.new()
    seg_tog.text = "Pattern Segments ▸"
    seg_tog.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    seg_tog.alignment = HORIZONTAL_ALIGNMENT_LEFT
    seg_hdr.add_child(seg_tog)
    var seg_rst := Button.new()
    seg_rst.text = "Reset"
    seg_rst.pressed.connect(reset_segments)
    seg_hdr.add_child(seg_rst)
    var seg_box := VBoxContainer.new()
    seg_box.visible = false
    panel.add_child(seg_box)
    seg_tog.pressed.connect(func():
        seg_box.visible = !seg_box.visible
        seg_tog.text = "Pattern Segments ▾" if seg_box.visible else "Pattern Segments ▸"
    )
    for si in SEG_NAMES.size():
        var srow := HBoxContainer.new()
        seg_box.add_child(srow)
        var slbl := Label.new()
        slbl.text = SEG_NAMES[si]
        slbl.custom_minimum_size.x = 66
        slbl.add_theme_font_size_override("font_size", 11)
        srow.add_child(slbl)
        var sopt := OptionButton.new()
        sopt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        for item in ["Follow", "Solid", "Tiger", "Classic", "Spotted", "Orig", "Bengal", "Toyger", "Marble", "Ticked", "Mackerel", "Clouded", "Dorsal"]:
            sopt.add_item(item)
        var sidx := si
        sopt.item_selected.connect(func(v): set_seg_pattern(sidx, v))
        srow.add_child(sopt)
        seg_pat_ctrls.append(sopt)
        var sstr := HSlider.new()
        sstr.min_value = 0.0
        sstr.max_value = 1.0
        sstr.step = 0.05
        sstr.value = 1.0
        sstr.custom_minimum_size.x = 54
        sstr.value_changed.connect(func(v): set_seg_strength(sidx, v))
        srow.add_child(sstr)
        seg_str_ctrls.append(sstr)
        var smir := Button.new()
        smir.text = "M"
        smir.toggle_mode = true
        smir.custom_minimum_size.x = 24
        smir.toggled.connect(func(on): set_seg_mirror(sidx, on))
        srow.add_child(smir)
        seg_mir_ctrls.append(smir)

    panel.add_child(HSeparator.new())
    controls.patch_layer = menu("Patch", ["None", "Nano Calico", "Nano Tortie", "3D Calico", "3D Mi-Ke Van", "3D Harlequin"], func(i): set_gen("patch_layer", i))
    add_slider("Patch amt", "patch_amount", 0.0, 1.0, 0.01, 1.0, func(v): set_gen("patch_amount", v))
    add_slider("Patch cover", "patch_cover", -0.35, 0.35, 0.01, 0.0, func(v): set_gen("patch_cover", v))
    add_slider("Tabby bleed", "tabby_bleed", 0.0, 1.0, 0.01, 0.55, func(v): set_gen("tabby_bleed", v))
    add_check("Mirror patch", "mirror_patch", false, func(v): set_gen("mirror_patch", v))

    var pseg_hdr := HBoxContainer.new()
    panel.add_child(pseg_hdr)
    var pseg_tog := Button.new()
    pseg_tog.text = "Patch Segments ▸"
    pseg_tog.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    pseg_tog.alignment = HORIZONTAL_ALIGNMENT_LEFT
    pseg_hdr.add_child(pseg_tog)
    var pseg_rst := Button.new()
    pseg_rst.text = "Reset"
    pseg_rst.pressed.connect(reset_patch_segments)
    pseg_hdr.add_child(pseg_rst)
    var pseg_box := VBoxContainer.new()
    pseg_box.visible = false
    panel.add_child(pseg_box)
    pseg_tog.pressed.connect(func():
        pseg_box.visible = !pseg_box.visible
        pseg_tog.text = "Patch Segments ▾" if pseg_box.visible else "Patch Segments ▸"
    )
    for si in SEG_NAMES.size():
        var srow := HBoxContainer.new()
        pseg_box.add_child(srow)
        var slbl := Label.new()
        slbl.text = SEG_NAMES[si]
        slbl.custom_minimum_size.x = 66
        slbl.add_theme_font_size_override("font_size", 11)
        srow.add_child(slbl)
        var sopt := OptionButton.new()
        sopt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        for item in ["Follow", "None", "Nano Cal", "Tortie", "3D Cal", "Mi-Ke", "Harlequin"]:
            sopt.add_item(item)
        var sidx := si
        sopt.item_selected.connect(func(v): set_seg_patch(sidx, v))
        srow.add_child(sopt)
        seg_patch_ctrls.append(sopt)
        var sstr := HSlider.new()
        sstr.min_value = 0.0
        sstr.max_value = 1.0
        sstr.step = 0.05
        sstr.value = 1.0
        sstr.custom_minimum_size.x = 54
        sstr.value_changed.connect(func(v): set_seg_patch_amt(sidx, v))
        srow.add_child(sstr)
        seg_pamt_ctrls.append(sstr)
        var smir := Button.new()
        smir.text = "M"
        smir.toggle_mode = true
        smir.custom_minimum_size.x = 24
        smir.toggled.connect(func(on): set_seg_patch_mirror(sidx, on))
        srow.add_child(smir)
        seg_pmir_ctrls.append(smir)

    panel.add_child(HSeparator.new())
    controls.white_style = menu("White style", ["Nano Mantle", "Nano Ragdoll", "Nano Van", "Nano Harlequin", "Nano Cap & Saddle"], func(i): set_gen("white_style", i))
    add_check("Mirror white", "mirror_white", false, func(v): set_gen("mirror_white", v))
    for key in ["points", "spotting", "blaze"]:
        var k = key
        add_slider(key.capitalize(), k, 0.0, 1.0, 0.01, 0.0, func(v): set_gen(k, v))

    panel.add_child(HSeparator.new())
    add_mask_group("Eye halo", "eye_halo_var", ["Off", "Soft Eye Halo", "Crisp Spectacles", "Under-Eye & Brow", "Bandit Mask", "Panda Patches"], "eye_halo_amt", "eye_halo_color")
    add_mask_group("Eye rim", "eye_rim_var", ["Off", "Lash Rim", "Even Tight Rim", "Cat-Eye Wing", "Corner Accents", "Smokey Crease"], "eye_rim_amt", "eye_rim_color")
    add_slider("  Rim thick", "eye_rim_thick", 0.0, 1.0, 0.01, 0.32, func(v): set_gen("eye_rim_thick", v))
    add_slider("  Upper lash", "eye_rim_upper", 0.0, 1.0, 0.01, 0.45, func(v): set_gen("eye_rim_upper", v))
    add_slider("  Rim soft", "eye_rim_soft", 0.0, 1.0, 0.01, 0.12, func(v): set_gen("eye_rim_soft", v))
    add_mask_group("Nose rim", "nose_rim_var", ["Off", "Full Outline", "Outline + Nostrils", "Lower V & Nostrils", "Soft Nose Shadow", "Bridge Glow + Rim"], "nose_rim_amt", "nose_rim_color")
    add_slider("  Nose thick", "nose_rim_thick", 0.0, 1.0, 0.01, 0.32, func(v): set_gen("nose_rim_thick", v))
    add_slider("  Nose soft", "nose_rim_soft", 0.0, 1.0, 0.01, 0.16, func(v): set_gen("nose_rim_soft", v))
    add_mask_group("Mouth line", "mouth_var", ["Off", "Classic :3 Mouth", "Smile Flick", "Mouth + Muzzle Edge", "Soft Lip Crease", "Grumpy Flat"], "mouth_amt", "mouth_color")
    add_slider("  Mouth thick", "mouth_thick", 0.0, 1.0, 0.01, 0.34, func(v): set_gen("mouth_thick", v))
    add_slider("  Mouth soft", "mouth_soft", 0.0, 1.0, 0.01, 0.18, func(v): set_gen("mouth_soft", v))
    add_mask_group("Paw toes", "toe_var", ["Off", "Crisp Toe Lines", "Soft Toe Shadow"], "toe_amt", "toe_color")
    add_slider("  Toe thick", "toe_thick", 0.0, 1.0, 0.01, 0.35, func(v): set_gen("toe_thick", v))
    add_mask_group("Ear rims", "ear_rim_var", ["Off", "Thin Edge Rim", "Dipped Tips", "Full Back & Rim", "Thumbprint Ocelli", "Lynx Pencils"], "ear_rim_amt", "ear_rim_color")
    add_mask_group("Chin / Muzzle", "chin_var", ["Off", "Peanut Muzzle", "Broad Chin & Throat", "Wide Cheek Smile", "Chin Goatee", "Blaze & Broad Chin"], "chin_amt", "chin_color")
    add_mask_group("Chest", "chest_var", ["Off", "Small Locket", "Classic Bib", "Full Chest & Belly", "V-Neck Tuxedo", "Wide Fluff Ruff"], "chest_amt", "chest_color")
    add_mask_group("Paws", "paw_var", ["Off", "Tipped Toes", "Ankle Mittens", "Tall Boots", "Mismatched", "Forepaws Only", "Single Lucky Paw", "Full Leg"], "paw_amt", "paw_color")
    var pl_row = row("  Paw legs")
    for li in ["FL", "FR", "HL", "HR"].size():
        var lbtn := Button.new()
        lbtn.text = ["FL", "FR", "HL", "HR"][li]
        lbtn.toggle_mode = true
        lbtn.button_pressed = true
        lbtn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        var lidx := li
        lbtn.toggled.connect(func(on): set_paw_leg(lidx, on))
        pl_row.add_child(lbtn)
        paw_leg_btns.append(lbtn)
    add_mask_group("Tail tip", "tail_tip_var", ["Off", "Candle Tip", "Dipped Brush", "Half-Tail", "Ringed Tip", "Full Tail"], "tail_tip_amt", "tail_tip_color")
    add_mask_group("Whisker pts", "whisker_pt_var", ["Off", "Root Follicles (3)", "Root + Inner Row (6)", "Bold Root Dots", "Roots + Shaded Pads", "Roots + Freckles"], "whisker_pt_amt", "whisker_pt_color")

    var wrow = row("Whiskers")
    var wopt := OptionButton.new()
    wopt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    for item in ["Inherit", "Solid", "Dark->Light", "Light->Dark"]: wopt.add_item(item)
    wopt.item_selected.connect(func(i): set_gen("whisker_var", i))
    wrow.add_child(wopt)
    controls["whisker_var"] = wopt
    var wcol := ColorPickerButton.new()
    wcol.custom_minimum_size.x = 44
    wcol.edit_alpha = false
    wcol.color_changed.connect(func(c): set_gen("whisker_color", c))
    wrow.add_child(wcol)
    controls["whisker_color"] = wcol

    panel.add_child(HSeparator.new())
    var ear_skin_btn := ColorPickerButton.new()
    row("Ear skin").add_child(ear_skin_btn)
    ear_skin_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    ear_skin_btn.edit_alpha = false
    ear_skin_btn.color_changed.connect(func(c): set_gen("skin", c))
    controls["skin"] = ear_skin_btn
    add_slider("Ear depth", "ear_depth", 0.0, 1.0, 0.01, 0.55, func(v): set_gen("ear_depth", v))
    controls.ear_fur_mask = menu("Ear fur", ["Bare", "Edge Fringe", "Medial Wisps", "Plush", "Tufted", "Minimal Base", "Minimal Wisps", "Minimal Rim"], func(i): set_gen("ear_fur_mask", i))
    add_slider("Ear fur amt", "ear_fur_amt", 0.0, 1.0, 0.01, 0.85, func(v): set_gen("ear_fur_amt", v))
    var ear_fur_btn := ColorPickerButton.new()
    row("Ear fur col").add_child(ear_fur_btn)
    ear_fur_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    ear_fur_btn.edit_alpha = false
    ear_fur_btn.color_changed.connect(func(c): set_gen("ear_fur_color", c))
    controls["ear_fur_color"] = ear_fur_btn

    panel.add_child(HSeparator.new())
    for pair in [["Base", "base", true], ["Dark", "dark", true], ["Accent", "accent", true], ["Eye", "eye", false], ["Eye R", "eye_r", false], ["White", "white", true], ["Nose/Pads", "nose_pad", false]]:
        var button := ColorPickerButton.new()
        row(pair[0]).add_child(button)
        button.size_flags_horizontal = Control.SIZE_EXPAND_FILL
        button.edit_alpha = false
        var key = pair[1]
        var is_gen = pair[2]
        button.color_changed.connect(func(c):
            if is_gen: set_gen(key, c)
            elif key == "nose_pad":
                material.set_shader_parameter(key, c)
                set_gen(key, c)
            else: material.set_shader_parameter(key, c)
        )
        controls[key] = button
    add_check("Odd eyes", "odd_eyes", false, func(v): material.set_shader_parameter("odd_eyes", v))

    panel.add_child(HSeparator.new())
    var sb := SpinBox.new()
    sb.min_value = 0
    sb.max_value = 999
    sb.value = 1
    sb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
    sb.value_changed.connect(func(v): set_gen("seed", float(v)))
    row("Seed").add_child(sb)
    controls.seed = sb
    controls.fur_paint_style = menu("Fur paint", ["Off", "Nano Sleek", "Nano Gouache", "Nano Fluffy", "Nano Devon Curly", "Nano Sphynx", "Nano Plush"], func(i): apply_fur_paint(i, controls.fur_paint_amt.value))
    add_slider("Fur opacity", "fur_paint_amt", 0.0, 1.0, 0.01, 0.45, func(v): apply_fur_paint(controls.fur_paint_style.selected, v))
    add_slider("Painterly", "painterly", 0.0, 1.0, 0.01, 0.85, func(v): set_gen("painterly", v))
    add_slider("Belly lift", "belly_lift", 0.0, 1.0, 0.01, 0.0, func(v): set_gen("belly_lift", v))
    add_slider("Dorsal shade", "dorsal_shade", 0.0, 1.0, 0.01, 0.0, func(v): set_gen("dorsal_shade", v))
    add_slider("Soft fur", "softness", 0.0, 1.0, 0.01, 0.9, func(v): material.set_shader_parameter("softness", v))
    add_slider("Eye bright", "eye_bright", 0.0, 1.0, 0.01, 0.78, func(v): material.set_shader_parameter("eye_bright", v))
    controls.eye_style = menu("Eye style", ["Storybook Sclera", "Soulful Iris", "Solid Doll Eye"], func(i): material.set_shader_parameter("eye_style", i))
    add_slider("Pupil size", "pupil_size", 0.15, 0.85, 0.01, 0.50, func(v): material.set_shader_parameter("pupil_size", v))
    add_slider("Pupil slit", "pupil_slit", 0.0, 1.0, 0.01, 0.15, func(v): material.set_shader_parameter("pupil_slit", v))
    add_slider("Pupil dilation", "pupil_dilation", 0.0, 1.0, 0.01, 0.50, func(v):
        base_pupil_dilation = v
        if not dynamic_constriction:
            current_pupil_dilation = v
            material.set_shader_parameter("pupil_dilation", v)
    )
    add_check("Dynamic constriction", "dynamic_constriction", false, func(v):
        dynamic_constriction = v
        if not v:
            current_pupil_dilation = base_pupil_dilation
            material.set_shader_parameter("pupil_dilation", base_pupil_dilation)
    )
    add_slider("Tufts", "fluff", 0.0, 1.0, 0.01, 0.32, tufts.fluff)
    menu("View", ["Coat", "White mask", "Pattern mask", "Point mask", "Ear mask", "Essential masks", "Segments"], func(i): set_gen("inspect", i))

func snap_frames():
    rebake()
    await RenderingServer.frame_post_draw
    await RenderingServer.frame_post_draw
    return get_viewport().get_texture().get_image()

func masks_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/essential_masks/")
    DirAccess.make_dir_recursive_absolute(folder)

    preset(0)
    yaw = 0.86
    pitch = 0.21
    camera.size = 1.14
    orbit_center = Vector3(0, 0.41, 0)
    orbit()
    var fs = await snap_frames()
    fs.save_png(folder + "studio.png")

    # Face close-ups for Eye Rim & Eye Halo
    orbit_center = Vector3(0, 0.59, 0.34)
    yaw = 0.25
    pitch = 0.08
    camera.size = 0.38
    orbit()
    preset(0)
    var fer = await snap_frames()
    fer.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "eye_ref_combo.png")

    for spec in [
        [1, 0.65, "ffefd4", 1, 0.95, "1c1412", 0.12, 0.20, 0.06, "eye_rim_thin.png"],
        [2, 0.65, "fff2dc", 3, 0.95, "1c1412", 0.36, 0.55, 0.10, "eye_rim_wing.png"],
        [3, 0.75, "ffefd4", 1, 0.95, "1c1412", 0.68, 0.80, 0.10, "eye_rim_bold_underbrow.png"],
        [4, 0.95, "241c1a", 2, 0.95, "141012", 0.32, 0.25, 0.12, "eye_bandit.png"],
    ]:
        preset(0)
        apply_ctrl("eye_halo_var", spec[0])
        apply_ctrl("eye_halo_amt", spec[1])
        apply_ctrl("eye_halo_color", spec[2])
        apply_ctrl("eye_rim_var", spec[3])
        apply_ctrl("eye_rim_amt", spec[4])
        apply_ctrl("eye_rim_color", spec[5])
        apply_ctrl("eye_rim_thick", spec[6])
        apply_ctrl("eye_rim_upper", spec[7])
        apply_ctrl("eye_rim_soft", spec[8])
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + spec[9])

    # Chin + Whisker Points + Gradient Whiskers close-up
    preset(0)
    apply_ctrl("chin_var", 2)
    apply_ctrl("chin_amt", 1.0)
    apply_ctrl("whisker_pt_var", 1)
    apply_ctrl("whisker_pt_amt", 1.0)
    apply_ctrl("whisker_var", 2)
    var fcw = await snap_frames()
    fcw.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "chin_whiskers_closeup.png")

    apply_ctrl("whisker_pt_var", 2)
    var fcw6 = await snap_frames()
    fcw6.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "whisker_roots_6dot.png")

    # Tight Nose & Mouth close-ups
    orbit_center = Vector3(0, 0.54, 0.42)
    yaw = 0.18
    pitch = 0.04
    camera.size = 0.26
    orbit()
    preset(0)
    var fnm1 = await snap_frames()
    fnm1.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "nose_mouth_classic.png")

    apply_ctrl("nose_rim_var", 5)
    apply_ctrl("mouth_var", 3)
    var fnm2 = await snap_frames()
    fnm2.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "nose_mouth_smile_muzzle.png")

    apply_ctrl("nose_rim_var", 3)
    apply_ctrl("mouth_var", 5)
    var fnm3 = await snap_frames()
    fnm3.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "nose_mouth_grumpy.png")

    # Ear Rims (Dipped + Back Thumbprint Ocelli)
    orbit_center = Vector3(0, 0.45, 0.0)
    camera.size = 1.05
    yaw = 0.86
    pitch = 0.25
    orbit()
    preset(0)
    apply_ctrl("ear_rim_var", 2)
    apply_ctrl("ear_rim_color", "241c1a")
    var fed = await snap_frames()
    fed.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "ear_rims_dipped.png")

    yaw = 2.65
    pitch = 0.35
    orbit()
    preset(7)
    var fet = await snap_frames()
    fet.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "ear_rims_thumbprint.png")

    # Chest (V-Neck) + Paws (Mismatched) + Tail Tip (Ringed)
    yaw = 0.86
    pitch = 0.21
    camera.size = 1.14
    orbit_center = Vector3(0, 0.41, 0)
    orbit()
    preset(0)
    apply_ctrl("chest_var", 4)
    apply_ctrl("chest_amt", 1.0)
    apply_ctrl("paw_var", 4)
    apply_ctrl("paw_amt", 1.0)
    apply_ctrl("tail_tip_var", 4)
    apply_ctrl("tail_tip_amt", 1.0)
    var fcpt = await snap_frames()
    fcpt.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "chest_paws_tail.png")

    # Layer Order A/B proof: Chest over Tabby vs Tabby over Chest
    preset(0)
    apply_ctrl("chest_var", 3)
    apply_ctrl("chest_amt", 1.0)
    var fo1 = await snap_frames()
    fo1.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "order_chest_over_tabby.png")

    # Move Pattern (0) after Chest (8)
    layer_order = PackedInt32Array([1, 2, 3, 4, 5, 6, 7, 8, 0, 9, 10, 11])
    refresh_layer_ui()
    set_gen("layer_order", layer_order)
    var fo2 = await snap_frames()
    fo2.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "order_tabby_over_chest.png")

    get_tree().quit()

func stack_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/stack_showcase/")
    DirAccess.make_dir_recursive_absolute(folder)
    yaw = 0.86
    pitch = 0.21
    camera.size = 1.14
    orbit()
    preset(0)
    var fs = await snap_frames()
    fs.save_png(folder + "studio.png")
    get_tree().quit()

func nano_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/nano_v2/")
    DirAccess.make_dir_recursive_absolute(folder)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    for spec in [
        [0, 0.86, 0.21, "tiger_tabby.png"],
        [6, 0.86, 0.21, "classic_swirl.png"],
        [7, 0.86, 0.21, "ocelot_spotted.png"],
        [2, 0.86, 0.21, "calico_left.png"],
        [2, -0.86, 0.21, "calico_right.png"],
        [9, 0.86, 0.21, "tuxedo_mantle_front34.png"],
        [9, 0.55, -0.08, "tuxedo_mantle_lowchin.png"],
        [8, 0.86, 0.21, "tortie_and_white.png"],
    ]:
        preset(spec[0])
        yaw = spec[1]
        pitch = spec[2]
        orbit()
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + spec[3])
    get_tree().quit()

func breed_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/breeds/")
    DirAccess.make_dir_recursive_absolute(folder)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    var keys = PRESETS.keys()
    for name in [
        "Bengal · Brown Rosette", "Bengal · Silver Rosette", "Toyger", "Bullseye Marbled",
        "Abyssinian · Ruddy", "British · Golden Shaded", "Ragdoll · Bicolor",
        "Japanese Bobtail · Mi-Ke", "Siamese · Blue Point", "Devon Rex · Curly", "Sphynx · Hairless"
    ]:
        var idx = keys.find(name)
        preset(idx)
        yaw = 0.86
        pitch = 0.21
        orbit()
        var f = await snap_frames()
        var slug = name.to_lower().replace(" · ", "_").replace(" ", "_").replace("-", "_")
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + slug + ".png")
        if name == "Bullseye Marbled" or name == "Toyger":
            yaw = 0.0
            pitch = 1.45
            orbit()
            var ft = await snap_frames()
            ft.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + slug + "_top.png")
    get_tree().quit()

func fur_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/fur_paint/")
    DirAccess.make_dir_recursive_absolute(folder)
    orbit_center = Vector3(0, 0.41, 0)
    yaw = 0.86
    pitch = 0.21
    camera.size = 1.14
    orbit()
    for spec in [[0, "cat_a_ginger.png"], [1, "cat_b_persian.png"], [2, "cat_c_calico.png"], [3, "cat_d_dark.png"]]:
        preset(spec[0])
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + spec[1])

    orbit_center = Vector3(0, 0.45, 0.12)
    camera.size = 0.62
    orbit()
    for spec in [[0, "cat_a_closeup.png"], [1, "cat_b_closeup.png"], [3, "cat_d_closeup.png"]]:
        preset(spec[0])
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + spec[1])

    preset(1)
    apply_ctrl("fur_paint_style", 0)
    var f_off = await snap_frames()
    f_off.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_b_off.png")

    preset(1)
    apply_ctrl("fur_paint_amt", 1.0)
    var f_full = await snap_frames()
    f_full.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_b_full.png")
    get_tree().quit()

func baseline_review():
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/latest/")
    DirAccess.make_dir_recursive_absolute(folder)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    for spec in [
        [3, 0.86, 0.21, "cat_d_34.png"],
        [3, 0.00, 0.05, "cat_d_front.png"],
        [3, 1.57, 0.05, "cat_d_side.png"],
        [0, 0.86, 0.21, "cat_a_34.png"],
        [1, 0.86, 0.21, "cat_b_34.png"],
        [2, 0.86, 0.21, "cat_c_34.png"],
    ]:
        preset(spec[0])
        yaw = spec[1]
        pitch = spec[2]
        orbit()
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + spec[3])

    preset(3)
    orbit_center = Vector3(0, 0.09, 0.20)
    camera.size = 0.34
    yaw = 0.25
    pitch = 0.18
    orbit()
    var fp = await snap_frames()
    fp.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_paws_closeup.png")

    orbit_center = Vector3(0, 0.12, 0.18)
    camera.size = 0.38
    yaw = 3.14159
    pitch = -1.15
    orbit()
    var fl_rear = await snap_frames()
    fl_rear.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_forelegs_rear.png")

    orbit_center = Vector3(0, 0.58, 0.34)
    camera.size = 0.40
    yaw = 0.18
    pitch = 0.06
    orbit()
    var fd_face = await snap_frames()
    fd_face.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_face.png")

    preset(0)
    var fa_cart = await snap_frames()
    fa_cart.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_a_cartoon_eyes.png")

    preset(3)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    yaw = 0.0
    pitch = 0.05
    orbit()
    apply_ctrl("blaze", 0.55)
    var fd_bm = await snap_frames()
    fd_bm.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_blaze_mid.png")
    apply_ctrl("blaze", 1.0)
    var fd_bf = await snap_frames()
    fd_bf.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_blaze_full.png")

    preset(3)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    yaw = 0.86
    pitch = 0.21
    orbit()
    set_gen("inspect", 6)
    var fd_seg_map = await snap_frames()
    fd_seg_map.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_segments_map.png")

    set_gen("inspect", 0)
    seg_pattern = PackedInt32Array([5, 2, 5, 4, 3, 1, 2, 5, 3])
    seg_mirror = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 1, 0])
    paw_legs = Vector4(1.0, 0.0, 0.0, 1.0)
    push_segments()
    apply_ctrl("paw_var", 3)
    apply_ctrl("paw_amt", 1.0)
    var fd_seg_mix = await snap_frames()
    fd_seg_mix.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_seg_mix.png")

    preset(1)
    set_gen("inspect", 0)
    yaw = 0.38
    pitch = 0.12
    orbit()
    apply_ctrl("eye_style", 1)
    apply_ctrl("pattern", 10)
    apply_ctrl("white_style", 3)
    apply_ctrl("odd_eyes", true)
    apply_ctrl("eye", "d9952a")
    apply_ctrl("eye_r", "4da6ff")
    apply_ctrl("dorsal_shade", 0.72)
    apply_ctrl("belly_lift", 0.55)
    var fb_odd = await snap_frames()
    fb_odd.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_b_odd_eyes_shaded.png")

    preset(2)
    set_gen("inspect", 0)
    yaw = 0.86
    pitch = 0.21
    orbit()
    seg_patch = PackedInt32Array([2, 2, 2, 3, 1, 2, 3, 1, 2])
    seg_patch_mirror = PackedInt32Array([0, 0, 0, 0, 0, 0, 0, 0, 1])
    push_segments()
    apply_ctrl("belly_lift", 0.40)
    var fc_seg = await snap_frames()
    fc_seg.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_c_seg_patches.png")

    preset(3)
    set_gen("inspect", 0)
    orbit_center = Vector3(0, 0.58, 0.34)
    camera.size = 0.40
    yaw = 0.18
    pitch = 0.06
    orbit()
    apply_ctrl("pupil_dilation", 0.05)
    var fd_pslit = await snap_frames()
    fd_pslit.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_pupil_slit.png")
    apply_ctrl("pupil_dilation", 0.95)
    var fd_pdil = await snap_frames()
    fd_pdil.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + "cat_d_pupil_dilated.png")
    get_tree().quit()

func _process(delta):
    if not dynamic_constriction or cat == null:
        return
    dilation_time += delta
    var eye_fwd := cat.global_transform.basis.z.normalized()
    var light_load := camera.environment.ambient_light_energy * 0.35
    for l in scene_lights:
        var to_light := l.global_transform.basis.z.normalized()
        light_load += maxf(0.0, eye_fwd.dot(to_light)) * l.light_energy
    var zoom_focus := clampf((1.14 - camera.size) / 0.50, 0.0, 1.0) * 0.24
    var light_constrict := clampf((light_load - 0.55) * 0.55, -0.25, 0.38)
    var hippus := sin(dilation_time * 1.35) * 0.045 + sin(dilation_time * 2.9 + 1.1) * 0.020
    var target := clampf(base_pupil_dilation - light_constrict + zoom_focus + hippus, 0.0, 1.0)
    var speed := 6.5 if target < current_pupil_dilation else 3.2
    current_pupil_dilation = lerpf(current_pupil_dilation, target, clampf(delta * speed, 0.0, 1.0))
    material.set_shader_parameter("pupil_dilation", current_pupil_dilation)

func review(procedural := true):
    var folder = ProjectSettings.globalize_path("res://../../docs/coat_review/procedural/" if procedural else "res://../../docs/coat_review/story/")
    DirAccess.make_dir_recursive_absolute(folder)
    for i in PRESETS.size():
        preset(i)
        yaw = 0.86
        pitch = 0.21
        camera.size = 1.14
        orbit_center = Vector3(0, 0.41, 0)
        orbit()
        var frame = await snap_frames()
        var pname = PRESETS.keys()[i].to_snake_case()
        if i == 0:
            frame.save_png(folder + "studio.png")
        frame.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + pname + ".png")
    get_tree().quit()

func roll_breed_variant(breed_name := "") -> Dictionary:
    if breed_rules.is_empty():
        return {}
    var target := breed_name
    if target == "" and breed_filter_opt and breed_filter_opt.selected >= 0:
        var ft := breed_filter_opt.get_item_text(breed_filter_opt.selected)
        if breed_rules.has(ft):
            target = ft
    if target == "" and breed_tag_edit:
        var bt := breed_tag_edit.text.strip_edges()
        if breed_rules.has(bt):
            target = bt
    if target == "" or not breed_rules.has(target):
        var bkeys := breed_rules.keys()
        target = str(bkeys[rng.randi() % bkeys.size()])

    var rule: Dictionary = breed_rules[target]
    var coat: Dictionary = DEFAULT_COAT.duplicate(true)
    var bodies: Array = rule.get("bodies", [1])
    coat["body"] = int(bodies[rng.randi() % bodies.size()])
    var fl_r: Array = rule.get("fluff_range", [0.05, 0.35])
    coat["fluff"] = snappedf(rng.randf_range(float(fl_r[0]), float(fl_r[1])), 0.01)
    var fstyles: Array = rule.get("fur_paint_styles", [1])
    coat["fur_paint_style"] = int(fstyles[rng.randi() % fstyles.size()])
    var famt_r: Array = rule.get("fur_paint_amt_range", [0.40, 0.58])
    coat["fur_paint_amt"] = snappedf(rng.randf_range(float(famt_r[0]), float(famt_r[1])), 0.01)
    var pats: Array = rule.get("patterns", [0])
    coat["pattern"] = int(pats[rng.randi() % pats.size()])
    coat["pattern_cover"] = float(rule.get("pattern_cover", 0.0))
    coat["edge_soft"] = float(rule.get("edge_soft", 0.16))
    coat["mirror_pattern"] = rng.randf() < 0.5
    var pls: Array = rule.get("patch_layers", [0])
    coat["patch_layer"] = int(pls[rng.randi() % pls.size()])
    coat["mirror_patch"] = rng.randf() < 0.5
    var wstyles: Array = rule.get("white_styles", [0])
    coat["white_style"] = int(wstyles[rng.randi() % wstyles.size()])
    coat["mirror_white"] = rng.randf() < 0.5
    var sp_r: Array = rule.get("spotting_range", [0.0, 0.0])
    var sp_v := rng.randf_range(float(sp_r[0]), float(sp_r[1]))
    coat["spotting"] = snappedf(sp_v if sp_v > 0.05 else 0.0, 0.01)
    coat["points"] = 1.0 if rng.randf() < float(rule.get("points_chance", 0.0)) else 0.0
    var pals: Array = rule.get("palettes", [])
    var pal_name := "Standard"
    if pals.size() > 0:
        var pal: Dictionary = pals[rng.randi() % pals.size()]
        pal_name = str(pal.get("name", "Standard"))
        for k in ["base", "dark", "accent", "nose_pad", "white", "skin", "ear_fur_color"]:
            if pal.has(k):
                coat[k] = pal[k]
        if pal.has("eyes") and pal["eyes"] is Array and pal["eyes"].size() > 0:
            var eyes: Array = pal["eyes"]
            coat["eye"] = str(eyes[rng.randi() % eyes.size()])
            if rng.randf() < float(pal.get("odd_eyes_chance", 0.0)):
                coat["odd_eyes"] = true
                coat["eye_r"] = str(eyes[rng.randi() % eyes.size()])
        for ov_k in ["points", "dorsal_shade", "belly_lift", "eye_halo_var", "eye_halo_amt", "eye_halo_color", "ear_rim_var", "ear_rim_amt", "ear_rim_color", "chest_var", "chest_amt", "paw_var", "paw_amt", "chin_var", "chin_amt", "ear_fur_mask", "eye_rim_var", "eye_rim_amt", "nose_rim_var", "mouth_var"]:
            if pal.has(ov_k):
                coat[ov_k] = pal[ov_k]
    coat["seed"] = rng.randi_range(1, 999)
    if bool(rule.get("allow_segment_mix", false)) and rng.randf() < 0.45 and pats.size() > 1:
        var segs := [0, 0, 0, 0, 0, 0, 0, 0, 0]
        for _k in range(2):
            var si := rng.randi() % 9
            segs[si] = 1 + int(pats[rng.randi() % pats.size()])
        coat["seg_pattern"] = segs

    apply_coat_dict({"coat": coat})
    if preset_name_edit:
        preset_name_edit.text = "%s · %s #%d" % [target, pal_name, rng.randi_range(10, 99)]
    if preset_kind_opt:
        preset_kind_opt.select(1)
    if breed_tag_edit:
        breed_tag_edit.text = target
    if delete_preset_btn:
        delete_preset_btn.disabled = true
    if preset_status_lbl:
        preset_status_lbl.text = "Rolled %s (%s)" % [target, pal_name]
    return coat

func _write_json_file(path: String, data: Dictionary):
    DirAccess.make_dir_recursive_absolute(path.get_base_dir())
    var f := FileAccess.open(path, FileAccess.WRITE)
    if f != null:
        f.store_string(JSON.stringify(data, "\t", false) + "\n")
        f.close()

func _save_breed_variant(breed: String, vname: String, overrides: Dictionary):
    apply_coat_dict(overrides)
    save_preset_file(vname, "breed", breed)

func export_breed_library():
    ensure_preset_dirs()
    var breeds_root := preset_root_dir() + "breeds/"
    var d_old := DirAccess.open(breeds_root)
    if d_old != null:
        d_old.list_dir_begin()
        var fn := d_old.get_next()
        while fn != "":
            if not d_old.current_is_dir() and fn.ends_with(".json"):
                DirAccess.remove_absolute(breeds_root + fn)
            fn = d_old.get_next()
        d_old.list_dir_end()

    var base_sharp := {"eye_rim_var": 1, "eye_rim_amt": 0.85, "nose_rim_var": 2, "mouth_var": 1, "edge_soft": 0.16}
    var save_v := func(breed: String, vname: String, ov: Dictionary):
        var merged := base_sharp.duplicate()
        for k in ov:
            merged[k] = ov[k]
        _save_breed_variant(breed, vname, merged)

    # 1. Bengal (6)
    save_v.call("Bengal", "Bengal · Brown Rosette", {"pattern": 5, "pattern_cover": 0.01, "base": "e8c488", "dark": "1c1614", "accent": "c9651e", "eye": "92c858", "nose_pad": "a85548", "belly_lift": 0.60, "chin_var": 1, "chin_amt": 0.70, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 2})
    save_v.call("Bengal", "Bengal · Silver Rosette", {"pattern": 5, "pattern_cover": 0.01, "base": "e4e6ea", "dark": "1c1d22", "accent": "7a808c", "eye": "78cc7a", "nose_pad": "8e5a60", "belly_lift": 0.50, "chin_var": 1, "chin_amt": 0.60, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 2})
    save_v.call("Bengal", "Bengal · Snow Lynx", {"pattern": 5, "pattern_strength": 0.55, "points": 0.85, "base": "f6efe4", "dark": "6e5a4c", "accent": "d6c2a8", "eye": "4ca8ff", "nose_pad": "c88484", "belly_lift": 0.45, "chin_var": 1, "chin_amt": 0.60, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.45, "body": 2})
    save_v.call("Bengal", "Bengal · Snow Mink", {"pattern": 5, "pattern_strength": 0.82, "points": 0.45, "base": "efe0ca", "dark": "543c2c", "accent": "c49a6c", "eye": "48c4b8", "nose_pad": "a8685c", "belly_lift": 0.50, "chin_var": 1, "chin_amt": 0.65, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.46, "body": 2})
    save_v.call("Bengal", "Bengal · Charcoal Clouded", {"pattern": 10, "pattern_cover": 0.02, "base": "747276", "dark": "18181c", "accent": "4a4648", "eye": "e2b242", "nose_pad": "383234", "dorsal_shade": 0.45, "eye_halo_var": 2, "eye_halo_amt": 0.72, "eye_halo_color": "e6e2dc", "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 2})
    save_v.call("Bengal", "Bengal · Blue Rosette", {"pattern": 5, "pattern_cover": 0.0, "base": "a8b2c2", "dark": "364054", "accent": "728098", "eye": "90c868", "nose_pad": "565e6c", "belly_lift": 0.45, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.46, "body": 2})
    _write_json_file(breeds_root + "bengal/_breed.json", {
        "breed": "Bengal", "bodies": [2], "fluff_range": [0.02, 0.12], "fur_paint_styles": [1], "fur_paint_amt_range": [0.42, 0.52],
        "patterns": [5, 10, 3], "pattern_cover": 0.01, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.0], "points_chance": 0.15, "allow_segment_mix": true,
        "palettes": [
            {"name": "Brown", "base": "e8c488", "dark": "1c1614", "accent": "c9651e", "nose_pad": "a85548", "eyes": ["92c858", "e2b242"], "belly_lift": 0.60},
            {"name": "Silver", "base": "e4e6ea", "dark": "1c1d22", "accent": "7a808c", "nose_pad": "8e5a60", "eyes": ["78cc7a", "e2b242"], "belly_lift": 0.50},
            {"name": "Snow Lynx", "base": "f6efe4", "dark": "6e5a4c", "accent": "d6c2a8", "nose_pad": "c88484", "eyes": ["4ca8ff"], "points": 0.85},
            {"name": "Charcoal", "base": "747276", "dark": "18181c", "accent": "4a4648", "nose_pad": "383234", "eyes": ["e2b242", "92c858"], "eye_halo_var": 2, "eye_halo_amt": 0.72, "eye_halo_color": "e6e2dc"},
            {"name": "Blue", "base": "a8b2c2", "dark": "364054", "accent": "728098", "nose_pad": "565e6c", "eyes": ["90c868", "e2b242"]},
        ]
    })

    # 2. Ragdoll (4)
    save_v.call("Ragdoll", "Ragdoll · Seal Bicolor", {"pattern": 0, "white_style": 1, "spotting": 0.55, "base": "6e5c52", "dark": "3e322c", "accent": "8a766a", "white": "faf6f0", "eye": "4ca4ff", "nose_pad": "e29a9e", "eye_rim_var": 2, "eye_rim_amt": 0.45, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.90, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.45, "body": 1})
    save_v.call("Ragdoll", "Ragdoll · Blue Lynx Bicolor", {"pattern": 1, "pattern_strength": 0.55, "white_style": 1, "spotting": 0.55, "base": "b8bec8", "dark": "5c6676", "accent": "8c94a4", "white": "faf6f0", "eye": "4ca4ff", "nose_pad": "e2a4aa", "eye_rim_var": 2, "eye_rim_amt": 0.45, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.92, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.45, "body": 1})
    save_v.call("Ragdoll", "Ragdoll · Seal Mitted", {"pattern": 0, "points": 1.0, "paw_var": 2, "paw_amt": 1.0, "chin_var": 1, "chin_amt": 0.9, "base": "f2ebe2", "dark": "42322a", "accent": "8a7264", "white": "faf6f0", "eye": "4ca4ff", "nose_pad": "42322a", "fluff": 0.88, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.45, "body": 1})
    save_v.call("Ragdoll", "Ragdoll · Blue Van Bicolor", {"pattern": 0, "white_style": 2, "spotting": 0.65, "base": "8690a0", "dark": "4a5464", "accent": "a2acb8", "white": "faf6f0", "eye": "4ca4ff", "nose_pad": "e2a4aa", "eye_rim_var": 2, "eye_rim_amt": 0.45, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.92, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.45, "body": 1})
    _write_json_file(breeds_root + "ragdoll/_breed.json", {
        "breed": "Ragdoll", "bodies": [1], "fluff_range": [0.75, 1.0], "fur_paint_styles": [3], "fur_paint_amt_range": [0.40, 0.52],
        "patterns": [0, 1], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [1, 2], "spotting_range": [0.45, 0.70], "points_chance": 0.25,
        "palettes": [
            {"name": "Seal", "base": "6e5c52", "dark": "3e322c", "accent": "8a766a", "nose_pad": "e29a9e", "eyes": ["4ca4ff"]},
            {"name": "Blue", "base": "8690a0", "dark": "4a5464", "accent": "a2acb8", "nose_pad": "e2a4aa", "eyes": ["4ca4ff"]},
            {"name": "Lilac", "base": "b8aeb4", "dark": "7c7078", "accent": "cabec4", "nose_pad": "e8acb2", "eyes": ["4ca4ff"]},
        ]
    })

    # 3. Siamese (4)
    save_v.call("Siamese", "Siamese · Seal Point", {"pattern": 0, "points": 1.0, "base": "f2e8da", "dark": "2c201a", "accent": "6e584a", "eye": "3890ff", "nose_pad": "2c201a", "ear_fur_color": "3c2e26", "fluff": 0.02, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.38, "body": 2})
    save_v.call("Siamese", "Siamese · Blue Point", {"pattern": 0, "points": 1.0, "base": "eeeae4", "dark": "4a5260", "accent": "8c94a2", "eye": "4298ff", "nose_pad": "3c404a", "ear_fur_color": "646c7a", "fluff": 0.02, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.38, "body": 2})
    save_v.call("Siamese", "Siamese · Lilac Point", {"pattern": 0, "points": 1.0, "base": "f8f4f2", "dark": "8c7e86", "accent": "b8aeb4", "eye": "58a8ff", "nose_pad": "b8969e", "ear_fur_color": "a4969e", "fluff": 0.02, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.36, "body": 2})
    save_v.call("Siamese", "Siamese · Lynx Point", {"pattern": 1, "pattern_strength": 0.55, "points": 1.0, "base": "f1d8b4", "dark": "402d32", "accent": "a25232", "eye": "66b8ff", "nose_pad": "36262a", "ear_fur_color": "e8d2b5", "fluff": 0.10, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.38, "body": 2})
    _write_json_file(breeds_root + "siamese/_breed.json", {
        "breed": "Siamese", "bodies": [2], "fluff_range": [0.0, 0.08], "fur_paint_styles": [1], "fur_paint_amt_range": [0.34, 0.44],
        "patterns": [0, 1], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.0], "points_chance": 1.0,
        "palettes": [
            {"name": "Seal", "base": "f2e8da", "dark": "2c201a", "accent": "6e584a", "nose_pad": "2c201a", "eyes": ["3890ff"]},
            {"name": "Blue", "base": "eeeae4", "dark": "4a5260", "accent": "8c94a2", "nose_pad": "3c404a", "eyes": ["4298ff"]},
            {"name": "Lilac", "base": "f8f4f2", "dark": "8c7e86", "accent": "b8aeb4", "nose_pad": "b8969e", "eyes": ["58a8ff"]},
            {"name": "Chocolate", "base": "f6efe4", "dark": "5c3c28", "accent": "8c6850", "nose_pad": "724e44", "eyes": ["4298ff"]},
        ]
    })

    # 4. Maine Coon (4)
    save_v.call("Maine Coon", "Maine Coon · Silver Classic Tabby", {"pattern": 11, "pattern_cover": 0.01, "base": "cfd4dc", "dark": "282a30", "accent": "7a808c", "eye": "82c868", "nose_pad": "a8686c", "ear_rim_var": 5, "ear_rim_amt": 0.85, "ear_rim_color": "282a30", "chest_var": 5, "chest_amt": 0.92, "chest_color": "f4f6f9", "fluff": 0.92, "ear_fur_mask": 4, "fur_paint_style": 3, "fur_paint_amt": 0.50, "body": 2})
    save_v.call("Maine Coon", "Maine Coon · Brown Tabby Harlequin", {"pattern": 2, "white_style": 3, "spotting": 0.52, "base": "a87c4c", "dark": "281c14", "accent": "7a5230", "white": "faf6ee", "eye": "d8b240", "nose_pad": "c87c78", "ear_rim_var": 5, "ear_rim_amt": 0.85, "ear_rim_color": "281c14", "fluff": 0.95, "ear_fur_mask": 4, "fur_paint_style": 3, "fur_paint_amt": 0.50, "body": 2})
    save_v.call("Maine Coon", "Maine Coon · Red Tabby White", {"pattern": 1, "base": "e48434", "dark": "8c3814", "accent": "dc7424", "eye": "e2a434", "nose_pad": "d47c74", "ear_rim_var": 5, "ear_rim_amt": 0.75, "ear_rim_color": "8c3814", "chest_var": 5, "chest_amt": 0.85, "paw_var": 2, "paw_amt": 0.95, "fluff": 0.92, "ear_fur_mask": 4, "fur_paint_style": 3, "fur_paint_amt": 0.48, "body": 2})
    save_v.call("Maine Coon", "Maine Coon · Black Smoke", {"pattern": 0, "dorsal_shade": 0.75, "belly_lift": 0.20, "base": "32343a", "dark": "14151a", "accent": "585c66", "eye": "e8aa38", "nose_pad": "242228", "ear_rim_var": 5, "ear_rim_amt": 0.85, "ear_rim_color": "14151a", "chest_var": 5, "chest_amt": 0.45, "chest_color": "b4b8c2", "fluff": 0.95, "ear_fur_mask": 4, "fur_paint_style": 3, "fur_paint_amt": 0.52, "body": 2})
    _write_json_file(breeds_root + "maine_coon/_breed.json", {
        "breed": "Maine Coon", "bodies": [1, 2], "fluff_range": [0.80, 1.0], "fur_paint_styles": [3], "fur_paint_amt_range": [0.45, 0.55],
        "patterns": [1, 2, 11], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0, 3], "spotting_range": [0.0, 0.55], "points_chance": 0.0,
        "palettes": [
            {"name": "Silver Tabby", "base": "cfd4dc", "dark": "282a30", "accent": "7a808c", "nose_pad": "a8686c", "eyes": ["82c868", "e2b242"], "ear_rim_var": 5, "ear_rim_amt": 0.85},
            {"name": "Brown Tabby", "base": "a87c4c", "dark": "281c14", "accent": "7a5230", "nose_pad": "c87c78", "eyes": ["d8b240", "82c868"], "ear_rim_var": 5, "ear_rim_amt": 0.85},
            {"name": "Red Tabby", "base": "e48434", "dark": "8c3814", "accent": "dc7424", "nose_pad": "d47c74", "eyes": ["e2a434", "82c868"], "ear_rim_var": 5, "ear_rim_amt": 0.75},
        ]
    })

    # 5. Japanese Bobtail (4)
    save_v.call("Japanese Bobtail", "Japanese Bobtail · Mi-Ke Van", {"pattern": 0, "patch_layer": 4, "base": "faf5ee", "dark": "1a181a", "accent": "e87220", "eye": "d89228", "odd_eyes": true, "eye_r": "4ca8ff", "nose_pad": "e29498", "fluff": 0.08, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.40, "body": 2})
    save_v.call("Japanese Bobtail", "Japanese Bobtail · Mi-Ke Harlequin", {"pattern": 0, "patch_layer": 5, "patch_cover": 0.0, "mirror_patch": false, "base": "faf5ee", "dark": "1a181a", "accent": "e87220", "eye": "92b848", "nose_pad": "e29498", "fluff": 0.10, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.40, "body": 2})
    save_v.call("Japanese Bobtail", "Japanese Bobtail · Silver Tabby White", {"pattern": 2, "white_style": 0, "spotting": 0.35, "base": "b8bec8", "dark": "24262e", "accent": "747a86", "eye": "a8c848", "nose_pad": "c87a80", "chin_var": 1, "chin_amt": 0.85, "fluff": 0.10, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.42, "body": 2})
    save_v.call("Japanese Bobtail", "Japanese Bobtail · Red Mackerel", {"pattern": 9, "pattern_cover": 0.01, "base": "e88c38", "dark": "9e4214", "accent": "d87424", "eye": "d89830", "nose_pad": "d8847c", "belly_lift": 0.35, "fluff": 0.08, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.42, "body": 2})
    _write_json_file(breeds_root + "japanese_bobtail/_breed.json", {
        "breed": "Japanese Bobtail", "bodies": [2], "fluff_range": [0.05, 0.20], "fur_paint_styles": [1], "fur_paint_amt_range": [0.38, 0.48],
        "patterns": [0, 9, 2], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [4, 5, 3, 0], "white_styles": [0, 2], "spotting_range": [0.0, 0.45], "points_chance": 0.0,
        "palettes": [
            {"name": "Mi-Ke", "base": "faf5ee", "dark": "1a181a", "accent": "e87220", "nose_pad": "e29498", "eyes": ["d89228", "4ca8ff"], "odd_eyes_chance": 0.45},
            {"name": "Red Mackerel", "base": "e88c38", "dark": "9e4214", "accent": "d87424", "nose_pad": "d8847c", "eyes": ["d89830", "92b848"]},
            {"name": "Silver Tabby", "base": "b8bec8", "dark": "24262e", "accent": "747a86", "nose_pad": "c87a80", "eyes": ["a8c848", "d89228"]},
        ]
    })

    # 6. British Shorthair (4)
    save_v.call("British Shorthair", "British · Blue", {"pattern": 0, "base": "747e90", "dark": "525a68", "accent": "8c96a8", "eye": "e89420", "nose_pad": "4c525e", "ear_fur_color": "8892a4", "fluff": 0.30, "ear_fur_mask": 2, "fur_paint_style": 6, "fur_paint_amt": 0.65, "body": 1})
    save_v.call("British Shorthair", "British · Golden Shaded", {"pattern": 8, "pattern_strength": 0.65, "pattern_cover": -0.10, "base": "f2d08a", "dark": "6a4424", "accent": "e2ae5c", "eye": "38b878", "nose_pad": "c47474", "belly_lift": 0.60, "fluff": 0.35, "ear_fur_mask": 2, "fur_paint_style": 6, "fur_paint_amt": 0.60, "body": 1})
    save_v.call("British Shorthair", "British · Silver Shaded", {"pattern": 8, "pattern_strength": 0.60, "pattern_cover": -0.12, "base": "eef2f6", "dark": "3e4450", "accent": "b4bcc8", "eye": "44c47a", "nose_pad": "c87a7e", "belly_lift": 0.55, "fluff": 0.35, "ear_fur_mask": 2, "fur_paint_style": 6, "fur_paint_amt": 0.60, "body": 1})
    save_v.call("British Shorthair", "British · Cream Bicolor", {"pattern": 0, "white_style": 0, "spotting": 0.48, "base": "ecd0a4", "dark": "c8a472", "accent": "f4dfc0", "white": "faf6ee", "eye": "e89624", "nose_pad": "e29a9a", "fluff": 0.35, "ear_fur_mask": 2, "fur_paint_style": 6, "fur_paint_amt": 0.62, "body": 1})
    _write_json_file(breeds_root + "british_shorthair/_breed.json", {
        "breed": "British Shorthair", "bodies": [1], "fluff_range": [0.25, 0.45], "fur_paint_styles": [6], "fur_paint_amt_range": [0.55, 0.70],
        "patterns": [0, 8], "pattern_cover": -0.10, "edge_soft": 0.18, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.48], "points_chance": 0.0,
        "palettes": [
            {"name": "British Blue", "base": "747e90", "dark": "525a68", "accent": "8c96a8", "nose_pad": "4c525e", "eyes": ["e89420"]},
            {"name": "Golden Shaded", "base": "f2d08a", "dark": "6a4424", "accent": "e2ae5c", "nose_pad": "c47474", "eyes": ["38b878"]},
            {"name": "Silver Shaded", "base": "eef2f6", "dark": "3e4450", "accent": "b4bcc8", "nose_pad": "c87a7e", "eyes": ["44c47a"]},
            {"name": "Cream", "base": "ecd0a4", "dark": "c8a472", "accent": "f4dfc0", "nose_pad": "e29a9a", "eyes": ["e89624"]},
        ]
    })

    # 7. American Shorthair (4)
    save_v.call("American Shorthair", "ASH · Classic Silver Tabby", {"pattern": 2, "base": "b8bec9", "dark": "23242b", "accent": "6a7180", "eye": "90cf78", "nose_pad": "a85c60", "chest_var": 2, "chest_amt": 0.35, "chin_var": 1, "chin_amt": 0.70, "fluff": 0.25, "ear_fur_mask": 2, "fur_paint_style": 2, "fur_paint_amt": 0.45, "body": 1})
    save_v.call("American Shorthair", "ASH · Silver Tabby Bicolor", {"pattern": 2, "white_style": 0, "spotting": 0.42, "base": "c2c8d2", "dark": "24262e", "accent": "727886", "white": "faf8f4", "eye": "a8c850", "nose_pad": "d88488", "fluff": 0.25, "ear_fur_mask": 2, "fur_paint_style": 2, "fur_paint_amt": 0.45, "body": 1})
    save_v.call("American Shorthair", "ASH · Bullseye Marbled", {"pattern": 7, "pattern_cover": 0.0, "edge_soft": 0.17, "base": "d2d6de", "dark": "22242c", "accent": "626874", "eye": "92c868", "nose_pad": "96666a", "fluff": 0.15, "ear_fur_mask": 2, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 1})
    save_v.call("American Shorthair", "ASH · Brown Classic Tabby", {"pattern": 2, "base": "c49a68", "dark": "2e1e14", "accent": "8c5c34", "eye": "c8b038", "nose_pad": "a85e54", "chin_var": 1, "chin_amt": 0.70, "fluff": 0.25, "ear_fur_mask": 2, "fur_paint_style": 2, "fur_paint_amt": 0.45, "body": 1})
    _write_json_file(breeds_root + "american_shorthair/_breed.json", {
        "breed": "American Shorthair", "bodies": [1], "fluff_range": [0.15, 0.35], "fur_paint_styles": [1, 2], "fur_paint_amt_range": [0.42, 0.52],
        "patterns": [2, 7, 9], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.45], "points_chance": 0.0,
        "palettes": [
            {"name": "Silver Tabby", "base": "b8bec9", "dark": "23242b", "accent": "6a7180", "nose_pad": "a85c60", "eyes": ["90cf78", "e2b242"]},
            {"name": "Brown Tabby", "base": "c49a68", "dark": "2e1e14", "accent": "8c5c34", "nose_pad": "a85e54", "eyes": ["c8b038", "90cf78"]},
            {"name": "Red Tabby", "base": "e6893c", "dark": "8c3814", "accent": "dc7728", "nose_pad": "b56668", "eyes": ["e2a434"]},
        ]
    })

    # 8. Persian (4)
    save_v.call("Persian", "Persian · White", {"pattern": 0, "base": "faf5ee", "dark": "d6cec4", "accent": "f2e7d8", "eye": "945926", "nose_pad": "e59b9e", "eye_rim_var": 2, "eye_rim_amt": 0.55, "nose_rim_var": 4, "mouth_var": 4, "fluff": 1.0, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.48, "body": 1})
    save_v.call("Persian", "Persian · Chinchilla Silver", {"pattern": 8, "pattern_strength": 0.42, "pattern_cover": -0.18, "base": "faf8f5", "dark": "545862", "accent": "c8ccd4", "eye": "38c288", "nose_pad": "c87478", "fluff": 1.0, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.50, "body": 1})
    save_v.call("Persian", "Persian · Seal Himalayan", {"pattern": 0, "points": 1.0, "base": "f5ede0", "dark": "36261e", "accent": "7a6252", "eye": "449eff", "nose_pad": "36261e", "eye_rim_var": 2, "eye_rim_amt": 0.50, "fluff": 1.0, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.48, "body": 1})
    save_v.call("Persian", "Persian · Calico Bicolor", {"pattern": 0, "patch_layer": 3, "base": "fff5e2", "dark": "2e262c", "accent": "e47e2c", "eye": "d88e28", "nose_pad": "d48286", "fluff": 1.0, "ear_fur_mask": 3, "fur_paint_style": 3, "fur_paint_amt": 0.48, "body": 1})
    _write_json_file(breeds_root + "persian/_breed.json", {
        "breed": "Persian", "bodies": [1], "fluff_range": [0.90, 1.0], "fur_paint_styles": [3], "fur_paint_amt_range": [0.45, 0.55],
        "patterns": [0, 8], "pattern_cover": -0.14, "edge_soft": 0.18, "patch_layers": [0, 3], "white_styles": [0], "spotting_range": [0.0, 0.0], "points_chance": 0.25,
        "palettes": [
            {"name": "White", "base": "faf5ee", "dark": "d6cec4", "accent": "f2e7d8", "nose_pad": "e59b9e", "eyes": ["945926", "4ca8ff"]},
            {"name": "Chinchilla", "base": "faf8f5", "dark": "545862", "accent": "c8ccd4", "nose_pad": "c87478", "eyes": ["38c288"]},
            {"name": "Himalayan", "base": "f5ede0", "dark": "36261e", "accent": "7a6252", "nose_pad": "36261e", "eyes": ["449eff"], "points": 1.0},
        ]
    })

    # 9. Abyssinian (4)
    save_v.call("Abyssinian", "Abyssinian · Ruddy", {"pattern": 8, "pattern_strength": 0.95, "pattern_cover": 0.02, "base": "c4763a", "dark": "2a1d16", "accent": "d88e4e", "eye": "a8cc44", "nose_pad": "9e5248", "dorsal_shade": 0.45, "belly_lift": 0.45, "chin_var": 1, "chin_amt": 0.55, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.45, "body": 2})
    save_v.call("Abyssinian", "Abyssinian · Sorrel Cinnamon", {"pattern": 8, "pattern_strength": 0.90, "pattern_cover": 0.02, "base": "df8a4c", "dark": "7c3416", "accent": "ecaa6c", "eye": "98cc48", "nose_pad": "c87464", "dorsal_shade": 0.38, "belly_lift": 0.45, "chin_var": 1, "chin_amt": 0.55, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.45, "body": 2})
    save_v.call("Abyssinian", "Abyssinian · Blue", {"pattern": 8, "pattern_strength": 0.90, "pattern_cover": 0.02, "base": "8e96a4", "dark": "3a4250", "accent": "c8bea8", "eye": "a8cc58", "nose_pad": "7c6c74", "dorsal_shade": 0.40, "belly_lift": 0.45, "chin_var": 1, "chin_amt": 0.50, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.45, "body": 2})
    save_v.call("Abyssinian", "Abyssinian · Fawn", {"pattern": 8, "pattern_strength": 0.85, "pattern_cover": 0.0, "base": "dfc4a4", "dark": "8c6e58", "accent": "f0dec4", "eye": "b2cc58", "nose_pad": "c8948e", "dorsal_shade": 0.35, "belly_lift": 0.45, "chin_var": 1, "chin_amt": 0.50, "fluff": 0.05, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.45, "body": 2})
    _write_json_file(breeds_root + "abyssinian/_breed.json", {
        "breed": "Abyssinian", "bodies": [2], "fluff_range": [0.02, 0.10], "fur_paint_styles": [1], "fur_paint_amt_range": [0.40, 0.50],
        "patterns": [8], "pattern_cover": 0.02, "edge_soft": 0.18, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.0], "points_chance": 0.0,
        "palettes": [
            {"name": "Ruddy", "base": "c4763a", "dark": "2a1d16", "accent": "d88e4e", "nose_pad": "9e5248", "eyes": ["a8cc44", "d89830"], "dorsal_shade": 0.45},
            {"name": "Sorrel", "base": "df8a4c", "dark": "7c3416", "accent": "ecaa6c", "nose_pad": "c87464", "eyes": ["98cc48", "e2a434"], "dorsal_shade": 0.38},
            {"name": "Blue", "base": "8e96a4", "dark": "3a4250", "accent": "c8bea8", "nose_pad": "7c6c74", "eyes": ["a8cc58"], "dorsal_shade": 0.40},
            {"name": "Fawn", "base": "dfc4a4", "dark": "8c6e58", "accent": "f0dec4", "nose_pad": "c8948e", "eyes": ["b2cc58"], "dorsal_shade": 0.35},
        ]
    })

    # 10. Devon Rex (4)
    save_v.call("Devon Rex", "Devon Rex · Chocolate Bicolor", {"pattern": 0, "white_style": 0, "spotting": 0.45, "base": "7c5842", "dark": "483024", "accent": "9a7056", "white": "faf4ec", "eye": "8cd068", "nose_pad": "8c5c54", "fluff": 0.0, "ear_fur_mask": 0, "fur_paint_style": 4, "fur_paint_amt": 0.82, "body": 2})
    save_v.call("Devon Rex", "Devon Rex · Seal Point", {"pattern": 0, "points": 1.0, "base": "f0e4d4", "dark": "382820", "accent": "786050", "eye": "4ca8ff", "nose_pad": "382820", "fluff": 0.0, "ear_fur_mask": 0, "fur_paint_style": 4, "fur_paint_amt": 0.80, "body": 2})
    save_v.call("Devon Rex", "Devon Rex · Calico", {"pattern": 0, "patch_layer": 3, "base": "faf4ea", "dark": "2e262c", "accent": "e47e2c", "eye": "d8942c", "nose_pad": "d48286", "fluff": 0.0, "ear_fur_mask": 0, "fur_paint_style": 4, "fur_paint_amt": 0.80, "body": 2})
    save_v.call("Devon Rex", "Devon Rex · Tabby Van", {"pattern": 1, "white_style": 2, "spotting": 0.62, "base": "b8bec8", "dark": "2c2e38", "accent": "747a86", "white": "faf6f0", "eye": "8cd068", "nose_pad": "c87c80", "fluff": 0.0, "ear_fur_mask": 0, "fur_paint_style": 4, "fur_paint_amt": 0.82, "body": 2})
    _write_json_file(breeds_root + "devon_rex/_breed.json", {
        "breed": "Devon Rex", "bodies": [2], "fluff_range": [0.0, 0.0], "fur_paint_styles": [4], "fur_paint_amt_range": [0.75, 0.88],
        "patterns": [0, 1], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0, 3], "white_styles": [0, 2, 3], "spotting_range": [0.35, 0.65], "points_chance": 0.25,
        "palettes": [
            {"name": "Chocolate", "base": "7c5842", "dark": "483024", "accent": "9a7056", "nose_pad": "8c5c54", "eyes": ["8cd068", "4ca8ff"]},
            {"name": "Seal Point", "base": "f0e4d4", "dark": "382820", "accent": "786050", "nose_pad": "382820", "eyes": ["4ca8ff"], "points": 1.0},
            {"name": "Silver Tabby", "base": "b8bec8", "dark": "2c2e38", "accent": "747a86", "nose_pad": "c87c80", "eyes": ["8cd068"]},
        ]
    })

    # 11. Sphynx (3)
    save_v.call("Sphynx", "Sphynx · Pink Hairless", {"pattern": 0, "points": 0.35, "base": "dfc2b4", "dark": "9e7d72", "accent": "caa89a", "eye": "92c868", "nose_pad": "b8847e", "eye_rim_var": 2, "eye_rim_amt": 0.40, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.0, "softness": 0.35, "ear_fur_mask": 0, "fur_paint_style": 5, "fur_paint_amt": 0.72, "body": 2})
    save_v.call("Sphynx", "Sphynx · Seal Point", {"pattern": 0, "points": 0.85, "base": "e8d8cc", "dark": "42322c", "accent": "927c70", "eye": "4ca4ff", "nose_pad": "42322c", "eye_rim_var": 2, "eye_rim_amt": 0.40, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.0, "softness": 0.35, "ear_fur_mask": 0, "fur_paint_style": 5, "fur_paint_amt": 0.72, "body": 2})
    save_v.call("Sphynx", "Sphynx · Blue Bicolor", {"pattern": 0, "white_style": 0, "spotting": 0.48, "base": "989ca8", "dark": "545864", "accent": "b4b8c2", "white": "ecd4c8", "eye": "92c868", "nose_pad": "a4787c", "eye_rim_var": 2, "eye_rim_amt": 0.40, "nose_rim_var": 4, "mouth_var": 4, "fluff": 0.0, "softness": 0.35, "ear_fur_mask": 0, "fur_paint_style": 5, "fur_paint_amt": 0.72, "body": 2})
    _write_json_file(breeds_root + "sphynx/_breed.json", {
        "breed": "Sphynx", "bodies": [2], "fluff_range": [0.0, 0.0], "fur_paint_styles": [5], "fur_paint_amt_range": [0.65, 0.80],
        "patterns": [0], "pattern_cover": 0.0, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0, 3], "spotting_range": [0.0, 0.50], "points_chance": 0.35,
        "palettes": [
            {"name": "Pink", "base": "dfc2b4", "dark": "9e7d72", "accent": "caa89a", "nose_pad": "b8847e", "eyes": ["92c868", "e2b242"]},
            {"name": "Seal Point", "base": "e8d8cc", "dark": "42322c", "accent": "927c70", "nose_pad": "42322c", "eyes": ["4ca4ff"], "points": 0.85},
            {"name": "Blue", "base": "989ca8", "dark": "545864", "accent": "b4b8c2", "nose_pad": "a4787c", "eyes": ["92c868", "4ca4ff"]},
        ]
    })

    # 12. Toyger (2)
    save_v.call("Toyger", "Toyger · Classic Orange", {"pattern": 6, "pattern_cover": 0.01, "base": "df7f28", "dark": "181414", "accent": "c86018", "eye": "82c458", "nose_pad": "a85548", "belly_lift": 0.55, "chin_var": 1, "chin_amt": 0.75, "fluff": 0.08, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 2})
    save_v.call("Toyger", "Toyger · Warm Gold", {"pattern": 6, "pattern_cover": 0.0, "base": "eab058", "dark": "241812", "accent": "d48828", "eye": "8cd060", "nose_pad": "b86454", "belly_lift": 0.60, "chin_var": 1, "chin_amt": 0.80, "fluff": 0.08, "ear_fur_mask": 0, "fur_paint_style": 1, "fur_paint_amt": 0.48, "body": 2})
    _write_json_file(breeds_root + "toyger/_breed.json", {
        "breed": "Toyger", "bodies": [2], "fluff_range": [0.05, 0.12], "fur_paint_styles": [1], "fur_paint_amt_range": [0.42, 0.52],
        "patterns": [6], "pattern_cover": 0.01, "edge_soft": 0.16, "patch_layers": [0], "white_styles": [0], "spotting_range": [0.0, 0.0], "points_chance": 0.0,
        "palettes": [
            {"name": "Classic Orange", "base": "df7f28", "dark": "181414", "accent": "c86018", "nose_pad": "a85548", "eyes": ["82c458", "e2b242"]},
            {"name": "Warm Gold", "base": "eab058", "dark": "241812", "accent": "d48828", "nose_pad": "b86454", "eyes": ["8cd060"]},
        ]
    })

    print("Exported 12 breed packs to ", breeds_root)
    get_tree().quit(0)

func variant_review():
    var folder := ProjectSettings.globalize_path("res://../../docs/coat_review/variants/")
    DirAccess.make_dir_recursive_absolute(folder)
    orbit_center = Vector3(0, 0.41, 0)
    camera.size = 1.14
    yaw = 0.86
    pitch = 0.21
    orbit()
    var shots := [
        ["bengal/bengal_charcoal_clouded.json", "bengal_charcoal_clouded.png"],
        ["bengal/bengal_snow_lynx.json", "bengal_snow_lynx.png"],
        ["maine_coon/maine_coon_silver_classic_tabby.json", "maine_coon_silver_dorsal.png"],
        ["maine_coon/maine_coon_brown_tabby_harlequin.json", "maine_coon_brown_harlequin.png"],
        ["japanese_bobtail/japanese_bobtail_mi_ke_harlequin.json", "bobtail_mi_ke_harlequin.png"],
        ["japanese_bobtail/japanese_bobtail_red_mackerel.json", "bobtail_red_mackerel.png"],
        ["american_shorthair/ash_silver_tabby_bicolor.json", "ash_silver_bicolor.png"],
        ["ragdoll/ragdoll_blue_van_bicolor.json", "ragdoll_blue_van.png"],
        ["british_shorthair/british_blue.json", "bsh_british_blue.png"],
        ["persian/persian_seal_himalayan.json", "persian_himalayan.png"],
    ]
    for s in shots:
        load_preset_file(preset_root_dir() + "breeds/" + s[0])
        var f = await snap_frames()
        f.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + s[1])
    for pair in [
        ["japanese_bobtail/japanese_bobtail_mi_ke_van.json", "bobtail_mi_ke_van"],
        ["persian/persian_calico_bicolor.json", "calico"],
    ]:
        load_preset_file(preset_root_dir() + "breeds/" + pair[0])
        yaw = 0.86
        orbit()
        var fl = await snap_frames()
        fl.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + pair[1] + "_left.png")
        yaw = -0.86
        orbit()
        var fr = await snap_frames()
        fr.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + pair[1] + "_right.png")
    yaw = 0.86
    orbit()
    for sshot in [
        ["persian/persian_calico_bicolor.json", 17, "calico_seed17.png"],
        ["japanese_bobtail/japanese_bobtail_mi_ke_van.json", 29, "mike_seed29.png"],
        ["japanese_bobtail/japanese_bobtail_mi_ke_harlequin.json", 42, "harlequin_seed42.png"],
    ]:
        load_preset_file(preset_root_dir() + "breeds/" + sshot[0])
        apply_ctrl("seed", sshot[1])
        var fs = await snap_frames()
        fs.get_region(Rect2i(0, 0, 810, 800)).save_png(folder + sshot[2])
    get_tree().quit(0)

func export_breed_presets():
    ensure_preset_dirs()
    var keys := PRESETS.keys()
    var specs := [
        ["Cat B · Fluffy Persian", "Persian · White", "Persian"],
        ["British · Golden Shaded", "British · Golden Shaded", "British Shorthair"],
        ["Bullseye Marbled", "Bullseye Marbled", "American Shorthair"],
        ["Classic Silver Swirl", "Classic Silver Swirl", "American Shorthair"],
        ["Siamese · Blue Point", "Siamese · Blue Point", "Siamese"],
        ["Lynx-Point Siamese", "Lynx-Point Siamese", "Siamese"],
        ["Ragdoll · Bicolor", "Ragdoll · Bicolor", "Ragdoll"],
        ["Bengal · Brown Rosette", "Bengal · Brown Rosette", "Bengal"],
        ["Bengal · Silver Rosette", "Bengal · Silver Rosette", "Bengal"],
        ["Toyger", "Toyger", "Toyger"],
        ["Abyssinian · Ruddy", "Abyssinian · Ruddy", "Abyssinian"],
        ["Devon Rex · Curly", "Devon Rex · Curly", "Devon Rex"],
        ["Sphynx · Hairless", "Sphynx · Hairless", "Sphynx"],
        ["Japanese Bobtail · Mi-Ke", "Japanese Bobtail · Mi-Ke", "Japanese Bobtail"],
    ]
    for s in specs:
        var idx := keys.find(s[0])
        if idx >= 0:
            preset(idx)
            save_preset_file(s[1], "breed", s[2])
    print("Exported ", specs.size(), " breed presets to ", preset_root_dir() + "breeds/")
    get_tree().quit(0)

func test_presets():
    ensure_preset_dirs()
    preset(3)
    layer_order = PackedInt32Array([8, 2, 0, 1, 3, 4, 5, 6, 7, 9, 10, 11])
    refresh_layer_ui()
    set_gen("layer_order", layer_order)
    seg_pattern = PackedInt32Array([0, 2, 0, 5, 0, 1, 0, 0, 3])
    seg_strength = PackedFloat32Array([1.0, 0.75, 1.0, 0.85, 1.0, 0.6, 1.0, 1.0, 0.9])
    seg_mirror = PackedInt32Array([0, 1, 0, 0, 0, 1, 0, 0, 0])
    seg_patch = PackedInt32Array([0, 0, 1, 0, 2, 0, 0, 3, 0])
    seg_patch_amt = PackedFloat32Array([1.0, 1.0, 0.8, 1.0, 0.5, 1.0, 1.0, 0.7, 1.0])
    seg_patch_mirror = PackedInt32Array([0, 0, 1, 0, 0, 0, 0, 1, 0])
    paw_legs = Vector4(1.0, 0.0, 1.0, 0.0)
    push_segments()
    apply_ctrl("pattern", 10)
    apply_ctrl("white_style", 3)
    apply_ctrl("odd_eyes", true)
    apply_ctrl("eye_r", "44aaff")
    apply_ctrl("dynamic_constriction", true)
    apply_ctrl("pupil_dilation", 0.77)
    apply_ctrl("belly_lift", 0.42)
    apply_ctrl("dorsal_shade", 0.33)

    var expected := serialize_coat("_roundtrip_test", "custom", "TestBreed")
    var saved_path := save_preset_file("_roundtrip_test", "custom", "TestBreed")
    if saved_path == "":
        push_error("Failed to save _roundtrip_test")
        get_tree().quit(1)
        return
    preset(1)
    var loaded := load_preset_file(saved_path)
    if loaded.is_empty():
        push_error("Failed to load _roundtrip_test")
        get_tree().quit(1)
        return
    var actual := serialize_coat("_roundtrip_test", "custom", "TestBreed")
    if JSON.stringify(expected) != JSON.stringify(actual):
        var ec: Dictionary = expected["coat"]
        var ac: Dictionary = actual["coat"]
        for k in ec:
            if JSON.stringify(ec[k]) != JSON.stringify(ac.get(k)):
                push_error("Roundtrip mismatch on key '%s': %s vs %s" % [k, str(ec[k]), str(ac.get(k))])
        get_tree().quit(1)
        return

    for e in all_preset_entries:
        if e["kind"] == "breed" and e["path"] != "":
            var res := load_preset_file(e["path"])
            if res.is_empty():
                push_error("Failed to load breed preset: " + e["path"])
                get_tree().quit(1)
                return
    for b in breed_rules:
        var rolled := roll_breed_variant(b)
        if rolled.is_empty():
            push_error("Failed to roll breed variant: " + str(b))
            get_tree().quit(1)
            return

    DirAccess.remove_absolute(saved_path)
    refresh_preset_list()
    on_preset_selected(0)
    var folder := ProjectSettings.globalize_path("res://../../docs/coat_review/latest/")
    DirAccess.make_dir_recursive_absolute(folder)
    var frame = await snap_frames()
    frame.save_png(folder + "studio_presets_ui.png")
    print("PRESET ROUNDTRIP OK")
    get_tree().quit(0)

func render_turnaround_sheets():
    get_tree().quit()
