"""Transfer the original baseline's painted stripe contrast to the main coat UV."""
from pathlib import Path
import bpy, numpy as np, struct, zlib
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import barycentric_transform
root=Path(__file__).resolve().parents[2]
art=root/"tools/coat_lab/art"
target=bpy.data.objects["Gray Tabby Feature UV Candidate"]
mesh=target.data
bpy.ops.import_scene.gltf(filepath=str(root/"assets/models/gray-tabby-cat-3d baseline-5k-quads.glb"))
source=[o for o in bpy.context.selected_objects if o.type=="MESH"][0]
sm=source.data
sm.calc_loop_triangles()
sp=[source.matrix_world@v.co for v in sm.vertices]
st=list(sm.loop_triangles)
tree=BVHTree.FromPolygons(sp,[tuple(t.vertices) for t in st],all_triangles=True)
suv=sm.uv_layers.active.data
tri_uv=[np.array([suv[i].uv[:] for i in t.loops],np.float32) for t in st]
im=next(i for i in bpy.data.images if "basecolor" in i.name)
# Blender exposes image pixels in linear colour space, bottom row first.
im.scale(2048,2048)
pixels=np.empty(2048*2048*4,np.float32)
im.pixels.foreach_get(pixels)
rgb=pixels.reshape(2048,2048,4)[:,:,:3]
rgb=np.where(rgb<=.0031308,12.92*rgb,1.055*np.maximum(rgb,0)**(1/2.4)-.055)
lum=rgb@np.array([.2126,.7152,.0722],np.float32)
valid_color=(lum>.035)&((rgb.max(2)-rgb.min(2))<.17)
def box(a,r):
    p=np.pad(a,((r,r),(r,r)),mode="edge")
    c=np.pad(p,((1,0),(1,0))).cumsum(0,dtype=np.float64).cumsum(1)
    k=2*r+1
    return ((c[k:,k:]-c[:-k,k:]-c[k:,:-k]+c[:-k,:-k])/(k*k)).astype(np.float32)
local=box(lum*valid_color,64)/np.maximum(.001,box(valid_color.astype(np.float32),64))
# Relative darkness preserves painted stripe shapes across light and dark coat areas.
contrast=(local-lum)/np.maximum(local,.09)
mask=np.clip((contrast-.035)/.27,0,1)
mask=mask*mask*(3-2*mask)*valid_color
size=1024
mesh.calc_loop_triangles()
uv=mesh.uv_layers["Coat_Paint_UV"].data
tri=np.full((size,size),-1,np.int32)
bary=np.zeros((size,size,3),np.float32)
ids=np.array([tuple(t.vertices) for t in mesh.loop_triangles])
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
    tri[y,x]=t.index; bary[y,x]=w
valid=tri>=0
P=np.array([list(target.matrix_world@v.co) for v in mesh.vertices],np.float32)
idx=ids[tri[valid]]; weights=bary[valid]
positions=sum(P[idx[:,i]]*weights[:,i,None] for i in range(3))
result=np.zeros((size,size),np.uint8)
values=np.empty(len(positions),np.uint8)
for i,p in enumerate(positions):
    hit,normal,j,d=tree.find_nearest(Vector(p))
    t=st[j]
    a,b,c=t.vertices
    w=barycentric_transform(hit,sp[a],sp[b],sp[c],Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)))
    u,v=np.asarray(w)@tri_uv[j]
    # Bilinear sampling in Blender's bottom-up image coordinates.
    xx=np.clip(u*2048-.5,0,2047); yy=np.clip(v*2048-.5,0,2047)
    x,y=int(xx),int(yy); fx,fy=xx-x,yy-y
    x1,y1=min(x+1,2047),min(y+1,2047)
    val=(1-fy)*((1-fx)*mask[y,x]+fx*mask[y,x1])+fy*((1-fx)*mask[y1,x]+fx*mask[y1,x1])
    values[i]=round(float(val)*255)
result[valid]=values
filled=valid.copy()
for _ in range(6):
    old=result.copy(); prev=filled.copy()
    for axis in (0,1):
        for d in (-1,1):
            take=np.roll(prev,d,axis)&~filled
            result[take]=np.roll(old,d,axis)[take]; filled[take]=True
def chunk(tag,data):
    return struct.pack(">I",len(data))+tag+data+struct.pack(">I",zlib.crc32(tag+data))
raw=b"".join(bytes([0])+row.tobytes() for row in result)
hdr=struct.pack(">2I5B",size,size,8,0,0,0,0)
(art/"original_tabby_mask.png").write_bytes(bytes([137,80,78,71,13,10,26,10])+chunk(b"IHDR",hdr)+chunk(b"IDAT",zlib.compress(raw))+chunk(b"IEND",b""))
print("Transferred",len(values),"texels; mean mask",values.mean()/255)

