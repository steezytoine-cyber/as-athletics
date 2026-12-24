import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
fast='fast' in sys.argv
reset(); I=iron(); G=gold(); S=steel(); parts=[]
# body + handle fused with a voxel remesh so the horns flow into the bell like a real casting
bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=1.42); b=bpy.context.object; b.scale=(1,.94,.95); bpy.ops.object.transform_apply(scale=True)
bpy.ops.mesh.primitive_cube_add(size=6,location=(0,0,-3-1.16)); cut=bpy.context.object
m=b.modifiers.new('f','BOOLEAN'); m.operation='DIFFERENCE'; m.object=cut; apply_mods(b); bpy.data.objects.remove(cut)
bpy.ops.mesh.primitive_cube_add(size=6,location=(0,-3-1.16,0)); cut=bpy.context.object      # flat badge face, front (-Y)
m=b.modifiers.new('f','BOOLEAN'); m.operation='DIFFERENCE'; m.object=cut; apply_mods(b); bpy.data.objects.remove(cut)
cu=bpy.data.curves.new('h','CURVE'); cu.dimensions='3D'; cu.bevel_depth=.235; cu.bevel_resolution=10; cu.resolution_u=24; sp=cu.splines.new('BEZIER')
pts=[((-.86,0,.72),(-.95,0,.35),(-.93,0,1.15),1.35),((-.70,0,1.92),(-.99,0,1.68),(-.52,0,2.08),1.0),((.70,0,1.92),(.52,0,2.08),(.99,0,1.68),1.0),((.86,0,.72),(.93,0,1.15),(.95,0,.35),1.35)]
sp.bezier_points.add(3)
for q,(c,l,r,rad) in zip(sp.bezier_points,pts): q.co=c; q.handle_left=l; q.handle_right=r; q.radius=rad
cu.use_fill_caps=True; h=bpy.data.objects.new('h',cu); bpy.context.collection.objects.link(h); active(h); bpy.ops.object.convert(target='MESH'); h=bpy.context.object
o=join([b,h],'kb'); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.024; apply_mods(o)
s=o.modifiers.new('s','SMOOTH'); s.iterations=26; s.factor=.5; apply_mods(o)
d=o.modifiers.new('d','DECIMATE'); d.ratio=.16; apply_mods(o); o.data.materials.clear(); o.data.materials.append(I); smooth(o,60); parts.append(o)
a=as_mark('as',1.18,.054,.05,G,8,.008); a.matrix_world=Matrix.Translation((0,-1.135,.02))@Matrix.Rotation(math.pi/2,4,'X'); active(a); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); parts.append(a)
ring=lathe('ring',[(.80,-.02),(.80,.03),(.785,.045),(.765,.045),(.75,.03),(.75,-.02)],G,128); smooth(ring,40); ring.matrix_world=Matrix.Translation((0,-1.135,.02))@Matrix.Rotation(-math.pi/2,4,'Z'); active(ring); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); parts.append(ring)
o=join(parts,'kettlebell'); print('polys',len(o.data.polygons))
cam=((2.3,-7.2,1.5),(0,0,.42))
if fast: studio(*cam,OUT+'/kettlebell_test.png',(900,760),32,58,floor=-1.17)
else: bake(o,'kettlebell'); export(o,'kettlebell'); studio(*cam,OUT+'/kettlebell_baked.png',(900,760),32,58,floor=-1.17)
