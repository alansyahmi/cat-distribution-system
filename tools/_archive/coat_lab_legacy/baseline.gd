extends Node3D

const PRESETS = {
    "Ginger tabby": [1,"ed984c","953f1c","dc7728","f5b745",0.,0.45,0.,0.,0.,0.,0.8],
    "Calico": [4,"fff4da","352a32","e88432","91b866",0.,1.,1.,0.9,0.,0.,1.],
    "Siamese": [0,"f1d8b4","402d32","a25232","ffc47b",1.,0.,0.,0.,0.,0.,0.],
    "Tuxedo": [0,"302d39","161422","ce712b","90cf78",0.,1.,1.,1.,0.8,0.,1.],
    "Classic tabby": [2,"b9ab9c","443634","dc8334","ebb458",0.,0.3,0.4,0.,0.,0.,0.7],
    "Spotted": [3,"d1a276","5a3229","e38440","86ce8b",0.,0.,0.,0.,0.,0.3,0.6],
    "Tortoiseshell": [5,"aa723e","362835","d07732","f2b548",0.,0.,0.,0.,0.,0.,0.],
    "Snow": [0,"fff8ef","796050","e5943f","90d1fc",0.,0.,0.,0.,0.,0.,0.]
}
const COLORS = ["base","dark","accent","eye","white","skin"]
const MASKS = ["points","bib","socks","blaze","tip","spotting","muzzle"]
const MAPS = {"fur":"fur","face_map":"regions_0","features":"regions_1","torso":"regions_2","pads":"regions_3","patterns":"patterns","markings":"markings","details":"details"}
const SHAPES = {
    "Neutral": {},
    "Compact": {"Body_Compact":0.85,"Torso_Wider":0.55,"Legs_Shorter":1.0,"Head_Larger":0.78},
    "Lean": {"Body_Longer":0.85,"Torso_Slimmer":0.75,"Legs_Longer":0.6}
}
var material := ShaderMaterial.new()
var cat: MeshInstance3D
var camera := Camera3D.new()
var yaw := 0.84
var pitch := 0.21
var panel := VBoxContainer.new()
var controls := {}
var stage := Node3D.new()

func _ready():
    add_child(stage)
    var model = preload("res://baseline_art/baseline.glb").instantiate()
    stage.add_child(model)
    cat = model if model is MeshInstance3D else model.find_children("*","MeshInstance3D",true,false)[0]
    material.shader = preload("res://baseline.gdshader")
    for slot in MAPS:
        material.set_shader_parameter(slot,load("res://baseline_art/"+MAPS[slot]+".png"))
    cat.material_override = material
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
    for angle in [Vector3(-48,35,0),Vector3(-22,-150,0)]:
        var sun := DirectionalLight3D.new()
        add_child(sun)
        sun.rotation_degrees = angle
        sun.light_color=Color("ffdfbc" if angle.y>0 else "fff2dc")
        sun.light_energy = 1.06 if angle.y>0 else 0.39
    var shadow := MeshInstance3D.new()
    shadow.mesh=PlaneMesh.new()
    shadow.mesh.size=Vector2(0.62,1.03)
    shadow.position=Vector3(0,-0.009,0.025)
    var shade := ShaderMaterial.new()
    shade.shader=Shader.new()
    shade.shader.code="shader_type spatial; render_mode unshaded; void fragment(){ ALBEDO=vec3(.095,.04,.019); ALPHA=.29*pow(max(0.,1.-length(UV-.5)*2.),1.5); }"
    shadow.material_override=shade
    stage.add_child(shadow)
    for x in [-1,1]:
        for z in [.22,-.17]:
            var paw=shadow.duplicate()
            paw.mesh=PlaneMesh.new()
            paw.mesh.size=Vector2(.19,.25)
            paw.position=Vector3(x*(.07 if z>0 else .11),-.005,z)
            stage.add_child(paw)
    orbit()
    build_panel()
    preset(0)
    if "--review" in OS.get_cmdline_user_args():
        review()

func orbit():
    var center := Vector3(0,0.41,0)
    camera.position = center+Vector3(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))*3
    camera.look_at(center)

func _unhandled_input(event):
    if event is InputEventMouseMotion and event.button_mask & MOUSE_BUTTON_MASK_LEFT:
        yaw -= event.relative.x*0.009
        pitch = clampf(pitch+event.relative.y*0.009,-1.56,1.56)
        orbit()
    if event is InputEventMouseButton and event.pressed:
        if event.button_index==MOUSE_BUTTON_WHEEL_UP: camera.size=maxf(.65,camera.size-.07)
        if event.button_index==MOUSE_BUTTON_WHEEL_DOWN: camera.size=minf(1.7,camera.size+.07)
        camera.h_offset=0.182*camera.size

func preset(i):
    var args = PRESETS.values()[i]
    controls.pattern.select(args[0])
    material.set_shader_parameter("pattern",args[0])
    for j in COLORS.size():
        var color = Color(args[j+1] if j<4 else ("fff6e7" if j==4 else "ef9596"))
        controls[COLORS[j]].color = color
        material.set_shader_parameter(COLORS[j],color)
    for j in MASKS.size():
        controls[MASKS[j]].value = args[5+j]
        material.set_shader_parameter(MASKS[j],args[5+j])

func row(title):
    var line := HBoxContainer.new()
    panel.add_child(line)
    var label := Label.new()
    label.text=title
    label.custom_minimum_size.x=89
    line.add_child(label)
    return line

func menu(title,items,action):
    var opt := OptionButton.new()
    row(title).add_child(opt)
    opt.size_flags_horizontal=Control.SIZE_EXPAND_FILL
    for item in items: opt.add_item(item)
    opt.item_selected.connect(action)
    return opt

func build_panel():
    var bg := PanelContainer.new()
    add_child(bg)
    bg.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE)
    bg.offset_left=-298
    var padding := MarginContainer.new()
    bg.add_child(padding)
    for side in ["left","right","top","bottom"]: padding.add_theme_constant_override("margin_"+side,16)
    padding.add_child(panel)
    panel.add_theme_constant_override("separation",5)
    var title := Label.new()
    title.text="Baseline Coat Studio"
    title.add_theme_font_size_override("font_size",26)
    panel.add_child(title)
    menu("Preset",PRESETS.keys(),preset)
    controls.pattern=menu("Pattern",["Solid","Tabby","Classic","Spots","Calico","Tortie"],func(i): material.set_shader_parameter("pattern",i))
    panel.add_child(HSeparator.new())
    for key in COLORS:
        var button := ColorPickerButton.new()
        row(key.capitalize()).add_child(button)
        button.size_flags_horizontal=Control.SIZE_EXPAND_FILL
        button.edit_alpha=false
        button.color_changed.connect(func(c): material.set_shader_parameter(key,c))
        controls[key]=button
    panel.add_child(HSeparator.new())
    for key in MASKS:
        var slider := HSlider.new()
        row(key.capitalize()).add_child(slider)
        slider.size_flags_horizontal=Control.SIZE_EXPAND_FILL
        slider.max_value=1
        slider.step=.01
        slider.value_changed.connect(func(v): material.set_shader_parameter(key,v))
        controls[key]=slider
    var softness := HSlider.new()
    row("Soft fur").add_child(softness)
    softness.size_flags_horizontal=Control.SIZE_EXPAND_FILL
    softness.max_value=1.0
    softness.step=.01
    softness.value=.9
    softness.value_changed.connect(func(v): material.set_shader_parameter("softness",v))
    for key in ["eye_enabled","ear_enabled","pads_enabled"]:
        var toggle=CheckButton.new()
        toggle.text={"eye_enabled":"Eye colour","ear_enabled":"Inner ears","pads_enabled":"Paw pads"}[key]
        toggle.button_pressed=true
        panel.add_child(toggle)
        toggle.toggled.connect(func(v): material.set_shader_parameter(key,v))
    for key in ["ear_color","pad_color"]:
        var picker=ColorPickerButton.new()
        row(key.capitalize()).add_child(picker)
        picker.size_flags_horizontal=Control.SIZE_EXPAND_FILL
        picker.color=Color("e07880" if key=="ear_color" else "a35f68")
        picker.color_changed.connect(func(c): material.set_shader_parameter(key,c))
        material.set_shader_parameter(key,picker.color)
    menu("View",["Coat","White mask","Tabby mask","Point mask"],func(i): material.set_shader_parameter("inspect",i))
    var hint := Label.new()
    hint.text="Drag to rotate · Scroll to zoom"
    hint.add_theme_font_size_override("font_size",14)
    panel.add_child(hint)

func review():
    var folder=ProjectSettings.globalize_path("res://../../docs/coat_review/baseline/")
    DirAccess.make_dir_recursive_absolute(folder)
    for i in [0,2,1,3]:
        preset(i)
        yaw=0.86
        pitch=0.21
        orbit()
        await RenderingServer.frame_post_draw
        var frame=get_viewport().get_texture().get_image()
        frame.get_region(Rect2i(0,0,820,800)).save_png(folder+PRESETS.keys()[i].to_snake_case()+".png")
        if i==0: frame.save_png(folder+"studio.png")
    get_tree().quit()

