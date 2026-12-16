"""Bake an independent coat preview onto the original baseline UVs.
Run with gray_tabby_muzzle.blend loaded in background Blender.
"""
from pathlib import Path
import bpy, numpy as np, struct, zlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
root=Path(__file__).resolve().parents[2]
art=root/"tools/coat_lab/baseline_art"
art.mkdir(exist_ok=True,parents=True)
source=bpy.data.objects["Gray Tabby Feature UV Candidate"]
sm=source.data
sm.calc_loop_triangles()
sp=[source.matrix_world@v.co for v in sm.vertices]
si=[tuple(t.vertices) for t in sm.loop_triangles]
tree=BVHTree.FromPolygons(sp,si,all_triangles=True)
names=[g.name for g in source.vertex_groups]
weights=np.zeros((len(sp),len(names)),dtype=np.float32)
for v in sm.vertices:
    for g in v.groups: weights[v.index,g.group]=g.weight
bpy.ops.import_scene.gltf(filepath=str(root/"assets/models/gray-tabby-cat-3d baseline-5k-quads.glb"))
obj=[o for o in bpy.context.selected_objects if o.type=="MESH"][0]
mesh=obj.data
P=np.array([list(obj.matrix_world@v.co) for v in mesh.vertices],np.float32)
transferred=np.zeros((len(P),len(names)),np.float32)
dist=[]
for i,p in enumerate(P):
    hit,normal,idx,d=tree.find_nearest(Vector(p))
    a,b,c=si[idx]
    bary=barycentric_transform(hit,sp[a],sp[b],sp[c],Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)))
    transferred[i]=np.asarray(bary)@weights[[a,b,c]]
    dist.append(d)
print("Mask transfer distance median/max",np.median(dist),max(dist))
mesh.calc_loop_triangles()
uv=mesh.uv_layers.active.data
size=1024
tri=np.full((size,size),-1,np.int32)
bary=np.zeros((size,size,3),np.float32)
ids=np.array([tuple(t.vertices) for t in mesh.loop_triangles])
overlap=0
for t in mesh.loop_triangles:
    a,b,c=[np.array([uv[i].uv.x*size-.5,(1-uv[i].uv.y)*size-.5]) for i in t.loops]
    lo=np.maximum(0,np.ceil(np.min([a,b,c],axis=0)).astype(int))
    hi=np.minimum(size-1,np.floor(np.max([a,b,c],axis=0)).astype(int))
    if np.any(hi<lo): continue
    yy,xx=np.ogrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
    dx,dy=xx-a[0],yy-a[1]
    bx,by=b-a; cx,cy=c-a
    det=bx*cy-by*cx
    if abs(det)<1e-9: continue
    j,k=(dx*cy-dy*cx)/det,(dy*bx-dx*by)/det
    y,x=np.nonzero((j>=0)&(k>=0)&(j+k<=1))
    w=np.stack([1-j[y,x]-k[y,x],j[y,x],k[y,x]],1)
    y+=lo[1]; x+=lo[0]
    overlap+=np.count_nonzero((tri[y,x]>=0)&np.all(w>1e-4,axis=1))
    tri[y,x]=t.index; bary[y,x]=w
valid=tri>=0
print("UV covered pixels",valid.sum(),"repeated interior samples",overlap)
indices=ids[tri[valid]]; w=bary[valid]
def sample(data):
    return sum(data[indices[:,i]]*w[:,i,None] for i in range(3))
def chunk(tag,data):
    return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))
def png(path,arr):
    raw=b"".join(b"\0"+row.tobytes() for row in arr)
    hdr=struct.pack(">2I5B",size,size,8,6,0,0,0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",hdr)+chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))
def pack(name,values):
    img=np.zeros((size,size,4),np.uint8)
    img[valid]=np.rint(np.clip(values,0,1)*255).astype(np.uint8)
    filled=valid.copy()
    for _ in range(6):
        old=img.copy(); prev=filled.copy()
        for axis in (0,1):
            for d in (-1,1):
                take=np.roll(prev,d,axis)&~filled
                img[take]=np.roll(old,d,axis)[take]; filled[take]=True
    png(art/(name+".png"),img)
packs=[
["mask_eye_L","mask_eye_R","mask_inner_ear_L","mask_inner_ear_R"],
["mask_nose","muzzle","mask_chin","mask_tail_tip"],
["mask_chest","mask_belly","mask_forepaws","mask_hindpaws"],
["mask_fore_pawpads","mask_hind_pawpads","mask_muzzle_L","mask_muzzle_R"]]
for i,labels in enumerate(packs):
    pack("regions_%d"%i,sample(transferred[:,[names.index(n) for n in labels]]))
Psample=sample(P)
x,y,z=Psample.T
a=np.abs(x)
def smooth(lo,hi,v):
    t=np.clip((v-lo)/(hi-lo),0,1)
    return t*t*(3-2*t)
sin,cos=np.sin,np.cos
face=smooth(.41,.53,z)*smooth(.12,.28,-y)
tail=smooth(.28,.36,y)*smooth(.37,.51,z)
limbs=1-smooth(.17,.31,z)
noise=sin(65*x+47*y+17*z)*cos(35*z-39*y)+.25*sin(169*y+140*z+82*x)
# Short broken strokes follow the cheek, spine and sweep of the ribs.
fringe=.31*sin(700*z+75*y+sin(350*x))+.15*sin(410*x+350*y+1140*z)
def stripe(phase,width):
    return smooth(width-.16,width+.14,cos(phase+.29*noise+fringe))
height=smooth(.235,.52,z)
phase=83*y+2.8*sin(10*y+11*z)+12*a+1.3*sin(25*y+7*z)
taper=.99-.64*height+.23*sin(45*y+7*z)+.12*noise
back=stripe(phase,taper)*smooth(.22,.34,z)*(1-smooth(.24,.36,-y))
back=np.maximum(back,(1-smooth(.009,.031,a))*smooth(.435,.53,z))
legs=stripe(z*92+3*sin(x*11)+y*9,.56+.19*sin(57*z))*limbs*smooth(.034,.107,z)
tail_rings=stripe(83*z+42*y,.24)*(1-smooth(.462,.495,y)*smooth(.71,.77,z))
brow=stripe(163*a-28*z+2*sin(28*a),.82-.42*smooth(.65,.75,z))*smooth(.626,.696,z)*(1-smooth(.092,.147,a))
cheeks=stripe(z*122-y*39-17*a,.53+.25*cos(36*y))*smooth(.058,.138,a)*(1-smooth(.575,.63,z))
tabby=np.maximum(back,legs)*(1-face)+face*np.maximum(brow,cheeks)
tabby=tabby*(1-tail)+tail*tail_rings
field=sin(19*x+14*z+4*y)+cos(21*y-12*z+8*x)+.46*sin(34*z+17*y)+.17*noise
patch=smooth(.12,.35,field)
ink=smooth(-.09,.09,sin(25*y+9*x)+cos(20*z-17*x)+.2*noise)
points=np.maximum.reduce([smooth(.315,.434,-y)*face*(1-smooth(.625,.724,z)),face*smooth(.675,.79,z),1-smooth(.04,.19,z),tail*smooth(.40,.74,z)])
pack("patterns",np.stack([tabby,patch,ink,points],1))
blaze=(1-smooth(.009,.038,a))*face*smooth(.35,.43,-y)*(1-smooth(.56,.66,z))
white=smooth(.15,.32,sin(15*x+10*y)+cos(17*z+9*y)+.18*noise)
spots=smooth(1.25,1.55,cos(69*y+7*x+2*sin(33*z))+sin(76*z+20*x)+.2*noise)
classic=stripe(42*np.sqrt((y+.02)**2+(z-.33)**2)+1.9*sin(19*y+14*z),.25)
classic=classic*(1-face)+face*np.maximum(brow,cheeks)
pack("markings",np.stack([blaze,white,spots,classic*(1-tail)+tail*tail_rings],1))

# Painted eyes and subtle value variation. Eye weights isolate these coordinates.
ex=(a-.067)/.062
ez=(z-.601)/.064
radius=np.sqrt(ex**2+ez**2)
iris=1-smooth(.79,.88,radius+.12*ez)
pupil=1-smooth(.90,1.02,np.sqrt(((ex-.124)/.62)**2+((ez-.145)/.70)**2))
gleam=1-smooth(.096,.144,np.sqrt(((x-np.sign(x)*.077)/.062+.17)**2+(ez-.34)**2))
pack("details",np.stack([iris,pupil,gleam,np.clip(.5+.5*ez,0,1)],1))


pack("fur",np.stack([.5+.15*noise,np.full_like(x,.5),np.ones_like(x),np.full_like(x,.5)],1))
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.gltf(filepath=str(art/"baseline.glb"),use_selection=True,
    export_format="GLB",export_materials="NONE",export_animations=False,export_vertex_color="NONE")


