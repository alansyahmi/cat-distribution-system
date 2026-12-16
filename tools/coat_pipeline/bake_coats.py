"""Run in a disposable background Blender session with assets/models/cat/cat_base.blend."""
from pathlib import Path
import json, struct, zlib
import bpy
import numpy as np

root = Path(__file__).resolve().parents[2]
art = root / "tools/coat_lab/art"
masks = root / "assets/textures/coat_masks"
for folder in (art, art / "mesh", art / "regions", art / "masks", masks):
    folder.mkdir(exist_ok=True, parents=True)
size = 2048
obj = bpy.data.objects["Gray Tabby Feature UV Candidate"]
if obj.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")
mesh = obj.data
uv = mesh.uv_layers["Coat_Paint_UV"]
names = [g.name for g in obj.vertex_groups]
packs = [
    ["mask_eye_L","mask_eye_R","mask_inner_ear_L","mask_inner_ear_R"],
    ["mask_nose","muzzle","mask_chin","mask_tail_tip"],
    ["mask_chest","mask_belly","mask_forepaws","mask_hindpaws"],
    ["mask_fore_pawpads","mask_hind_pawpads","mask_muzzle_L","mask_muzzle_R"],
    ["mask_forepaw_L","mask_forepaw_R","mask_hindpaw_L","mask_hindpaw_R"],
    ["mask_fore_pawpad_L","mask_fore_pawpad_R","mask_hind_pawpad_L","mask_hind_pawpad_R"]
]
assert sorted(sum(packs, [])) == sorted(names)
weights = np.zeros((len(mesh.vertices),len(names)),np.float32)
for v in mesh.vertices:
    for g in v.groups:
        weights[v.index,g.group] = g.weight

def chunk(tag,data):
    return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))

def png(path,arr):
    gray = arr.ndim == 2
    raw = b"".join(b"\0"+row.tobytes() for row in arr)
    hdr = struct.pack(">2I5B",size,size,8,0 if gray else 6,0,0,0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",hdr)+chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))

# Sample the same loop UVs the GLB exporter uses. Blender V runs bottom to top.
tri = np.full((size,size),-1,np.int32)
bary = np.zeros((size,size,3),np.float32)
ids = np.array([p.vertices[:] for p in mesh.polygons],np.int32)
for p in mesh.polygons:
    a,b,c = [(uv.data[i].uv.x*size-.5,(1-uv.data[i].uv.y)*size-.5) for i in p.loop_indices]
    lo,hi = np.ceil(np.min([a,b,c],axis=0)).astype(int),np.floor(np.max([a,b,c],axis=0)).astype(int)
    if np.any(hi<lo): continue
    yy,xx = np.ogrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
    dx,dy = xx-a[0],yy-a[1]
    bx,by = b[0]-a[0],b[1]-a[1]
    cx,cy = c[0]-a[0],c[1]-a[1]
    det = bx*cy-by*cx
    j,k = (dx*cy-dy*cx)/det,(dy*bx-dx*by)/det
    y,x = np.nonzero((j>=0)&(k>=0)&(j+k<=1))
    w = np.stack([1-j[y,x]-k[y,x],j[y,x],k[y,x]],1)
    y+=lo[1]; x+=lo[0]
    tri[y,x]=p.index
    bary[y,x]=w

valid = tri>=0
indices = ids[tri[valid]]
w = bary[valid]
def sample(data):
    return sum(data[indices[:,i]]*w[:,i,None] for i in range(3))

# Expand into unused gutters only. Each pass uses the previous ring as source.
rings=[]
filled=valid.copy()
for step in range(5):
    source=np.full_like(tri,-1)
    flat=np.arange(size*size,dtype=np.int32).reshape(tri.shape)
    for axis in [0,1]:
        for d in [-1,1]:
            take=np.roll(filled,d,axis)&~filled
            if axis==0: take[0 if d==1 else -1,:]=False
            else: take[:,0 if d==1 else -1]=False
            source[take]=np.roll(flat,d,axis)[take]
    dst=np.flatnonzero(source>=0)
    rings.append((dst,source.flat[dst]))
    filled.flat[dst]=True

# Reconcile bilinear samples across each shared edge. Only the two texels
# bracketing the UV edge participate. Sample both sides at the same 3D fraction.
edges={}
for face in mesh.polygons:
    points=[tuple(uv.data[i].uv) for i in face.loop_indices]
    for i,a in enumerate(face.vertices):
        b=face.vertices[(i+1)%3]
        pair=(points[i],points[(i+1)%3])
        edges.setdefault(tuple(sorted((a,b))),[]).append(pair if a<b else pair[::-1])
def edge_samples(pair):
    corners=np.asarray(pair)*[size,-size]+[-.5,size-.5]
    count=max(2,int(np.ceil(2*np.linalg.norm(corners[:,1]-corners[:,0],axis=1).max())))
    return corners[:,0]+np.arange(count)[:,None,None]/count*(corners[:,1]-corners[:,0])
xy=np.concatenate([edge_samples(e) for e in edges.values() if len(e)==2 and e[0]!=e[1]])
ix,iy=np.floor(xy).astype(int).T
fx,fy=(xy-np.floor(xy)).T
neighbors=np.stack([iy*size+ix,iy*size+ix+1,(iy+1)*size+ix,(iy+1)*size+ix+1],2)
fraction=np.stack([(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy],2).astype(np.float32)
unique,inverse=np.unique(neighbors.ravel(),return_inverse=True)
inverse=inverse.reshape(neighbors.shape)
mass=np.bincount(inverse.ravel(),weights=fraction.ravel()).astype(np.float32)
def reconcile(pixels):
    patch=pixels[unique].astype(np.float32)
    for step in range(12):
        sides=(patch[inverse]*fraction[...,None]).sum(2)
        error=(sides.mean(0)-sides)*.92
        adjust=np.zeros_like(patch)
        for side in (0,1):
            for k in range(4):
                np.add.at(adjust,inverse[side,:,k],error[side]*fraction[side,:,k,None])
        patch=np.clip(patch+adjust/np.maximum(.15,mass[:,None]),0,255)
    pixels[unique]=np.rint(patch).astype(np.uint8)

def pack(name,values,labels=None):
    img=np.zeros((size,size,4),np.uint8)
    img[valid]=np.rint(np.clip(values,0,1)*255).astype(np.uint8)
    pixels=img.reshape(-1,4)
    for dst,src in rings: pixels[dst]=pixels[src]
    reconcile(pixels)
    sub = "regions" if name.startswith("regions_") else "masks"
    png(art / sub / (name + ".png"), img)
    if labels:
        for i,label in enumerate(labels):
            assert img[:,:,i].max()>0,label
            png(masks/(label+".png"),img[:,:,i])

manifest={}
for i,labels in enumerate(packs):
    name="regions_%d"%i
    pack(name,sample(weights[:,[names.index(n) for n in labels]]),labels)
    manifest[name]=labels
(masks/"channels.json").write_text(json.dumps(manifest,indent=2)+"\n")

# Evaluate coat patterns in rest space so separated UV islands agree at seams.
P=np.array([v.co[:] for v in mesh.shape_keys.key_blocks[0].data],np.float32)
x,y,z=sample(P).T
a=np.abs(x)
def smooth(lo,hi,v):
    t=np.clip((v-lo)/(hi-lo),0,1)
    return t*t*(3-2*t)
sin,cos=np.sin,np.cos
face=smooth(.41,.53,z)*smooth(.12,.28,-y)
tail=smooth(.28,.36,y)*smooth(.37,.51,z)
limbs=1-smooth(.17,.31,z)
noise=sin(65*x+47*y+17*z)*cos(35*z-39*y)+.25*sin(169*y+140*z+82*x)
# Directional fibres in rest space. Shorter on the face, vertical on legs and tail.
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import math

def cavity():
    tree=BVHTree.FromPolygons(P.tolist(),ids.tolist(),all_triangles=True)
    samples=48
    rays=[]
    for i in range(samples):
        r=math.sqrt((i+.5)/samples)
        rays.append(Vector((r*math.cos(i*2.4),r*math.sin(i*2.4),math.sqrt(1-r*r))))
    visibility=[]
    for vert in mesh.vertices:
        origin=vert.co+vert.normal*.0006
        rotation=vert.normal.to_track_quat("Z","Y")
        distances=[tree.ray_cast(origin,rotation@ray,.12)[3] for ray in rays]
        visibility.append(1-sum(1-d/.12 for d in distances if d is not None)/samples)
    return sample(np.array(visibility,np.float32)[:,None])[:,0]

rng=np.random.default_rng(37)
lattice=rng.random((128,128,128),dtype=np.float32)
def grain(u,v,wave):
    xyz=np.stack((u,v,wave),1)
    floors=np.floor(xyz).astype(np.int32)
    f=xyz-floors
    fx,fy,fz=(f*f*(3-2*f)).astype(np.float32).T
    ix,iy,iz=floors.T
    value=np.zeros_like(u)
    for i in range(2):
        for j in range(2):
            for k in range(2):
                value+=lattice[(ix+i)%128,(iy+j)%128,(iz+k)%128]*(fx if i else 1-fx)*(fy if j else 1-fy)*(fz if k else 1-fz)
    return value

def fibres(freq):
    bend=.006*sin(24*y+11*z)+.002*sin(51*z-16*x)
    flank=grain((x+bend)*freq,(z+.32*y+bend)*freq,y*freq*.16)
    upright=grain((x+bend)*freq,(y+.005*sin(21*z))*freq,z*freq*.18)
    cheek=grain(x*freq*.23,(z+.16*a+bend)*freq,(y-.18*a)*freq)
    return flank*(1-np.maximum(tail,limbs))*(1-face)+upright*np.maximum(tail,limbs)+cheek*face

pack("fur",np.stack([fibres(345),fibres(119),cavity(),fibres(38)],1))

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
# Legacy patterns/markings/details are no longer needed by coat_gen.gdshader (Nano masks only).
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

# Export only the paint UV as TEXCOORD_0. The source blend is never saved.
for key in mesh.shape_keys.key_blocks:
    key.value=0
for layer in list(mesh.uv_layers)[::-1]:
    if layer.name!="Coat_Paint_UV":
        mesh.uv_layers.remove(layer)
mesh.uv_layers[0].active_render=True
mesh.materials.clear()
bpy.ops.object.select_all(action="DESELECT")
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.gltf(filepath=str(art/"mesh/tabby.glb"),use_selection=True,
    export_format="GLB",export_materials="NONE",export_animations=False,
    export_morph=True,export_morph_normal=True,export_texcoords=True,
    export_vertex_color="NONE")



