extends MeshInstance3D

var roots = []

func attach(cat):
    material_override=cat.material_override
    var source=cat.mesh.surface_get_arrays(0)
    var morphs=cat.mesh.surface_get_blend_shape_arrays(0)
    var relative=cat.mesh.blend_shape_mode==Mesh.BLEND_SHAPE_MODE_RELATIVE
    var random=RandomNumberGenerator.new()
    random.seed=583
    for i in source[Mesh.ARRAY_VERTEX].size():
        var p:Vector3=source[Mesh.ARRAY_VERTEX][i]
        var n:Vector3=source[Mesh.ARRAY_NORMAL][i]
        var flow=Vector3.DOWN
        if p.z<-.34 and p.y>.45:
            flow=Vector3.UP
        elif p.z>.2 and p.z<.39 and abs(p.x)>.126 and n.x*p.x>.055 and p.y>.48:
            flow=Vector3(0,1 if p.y>.705 else -.7,-.55)
        elif not (p.y>.23 and p.y<.46 and p.z>.25 and n.z>.4):
            continue
        if random.randf()>.38: continue
        var root=p
        for j in morphs.size():
            var weight=cat.get_blend_shape_value(j)
            if weight!=0:
                root+=(morphs[j][Mesh.ARRAY_VERTEX][i]-(Vector3.ZERO if relative else p))*weight
        roots.append([root,n,flow,source[Mesh.ARRAY_TEX_UV][i],random.randf_range(.027,.055)])

func fluff(amount):
    visible=amount>0 and not roots.is_empty()
    if not visible: return
    var st=SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    for r in roots:
        var n:Vector3=r[1]
        var sweep:Vector3=r[2].slide(n).normalized()
        var size=r[4]*amount*(.24 if r[0].y>.67 else .55)
        var w=n.cross(sweep)*size*.22
        var base=r[0]-n*.002
        var tip=r[0]+(sweep+n*.27)*size
        st.set_uv(r[3])
        st.set_normal(n)
        st.add_vertex(base-w)
        st.add_vertex(base+w)
        st.add_vertex(tip)
    mesh=st.commit()
