extends SceneTree

func sheet(folder, names, file):
    var result = Image.create(1312,320*ceili(names.size()/4.0),false,Image.FORMAT_RGB8)
    for i in names.size():
        var tile = Image.load_from_file(folder+names[i]+".png")
        tile.convert(Image.FORMAT_RGB8)
        tile.resize(328,320,Image.INTERPOLATE_LANCZOS)
        result.blit_rect(tile,Rect2i(0,0,328,320),Vector2i(i%4*328,floori(i/4.0)*320))
    assert(result.save_png(folder+file+".png")==OK)

func _initialize():
    var root = ProjectSettings.globalize_path("res://../../")
    var path = root+"assets/textures/coat_masks/"
    var channels = JSON.parse_string(FileAccess.get_file_as_string(path+"channels.json"))
    var count=0
    for name in channels:
        var tex = load("res://art/regions/"+name+".png").get_image()
        tex.convert(Image.FORMAT_RGBA8)
        var data=tex.get_data()
        for channel in 4:
            var mask=Image.load_from_file(path+channels[name][channel]+".png")
            mask.convert(Image.FORMAT_L8)
            var gray=mask.get_data()
            assert(gray.size()==2048*2048)
            for i in gray.size():
                if gray[i]!=data[4*i+channel]:
                    push_error("Channel mismatch "+channels[name][channel])
                    quit(1)
                    return
            count+=1
    print("Identical channels ",count)
    quit(0 if count==24 else 1)


