import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
fast='fast' in sys.argv
reset(); K=steel(True); S=steel(); G=gold(); parts=[]
# shaft, true diamond knurl in the grip zones, smooth centre
L=5.0; nx,na=(520,56); bm=bmesh.new(); V=[]
for i in range(nx+1):
    x=-L+2*L*i/nx; ax=abs(x); z=1 if (1.1<ax<4.6 and not 3.0<ax<3.12) else 0; row=[]
    for k in range(na):
        a=2*math.pi*k/na; f=max(0,math.cos(a*14+x*70))*max(0,math.cos(a*14-x*70)); r=.118+z*.006*f**.6; row.append(bm.verts.new((x,r*math.cos(a),r*math.sin(a))))
    V.append(row)
for i in range(nx):
    for k in range(na): bm.faces.new((V[i][k],V[i][(k+1)%na],V[i+1][(k+1)%na],V[i+1][k]))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('s'); bm.to_mesh(me); bm.free(); g=obj('shaft',me,K); smooth(g,60); parts.append(g)
for d in (1,-1):
    prof=[(0,4.95),(.24,4.95),(.30,5.0),(.30,5.10),(.36,5.14),(.36,5.26),(.32,5.31),(.262,5.33)]
    for j in range(16): prof+=[(.262,5.4+j*.26),(.254,5.41+j*.26),(.254,5.43+j*.26),(.262,5.44+j*.26)]
    prof+=[(.262,9.75),(.245,9.8),(.12,9.8),(.12,9.77),(0,9.77)]
    s=lathe('sleeve',prof,S,64); smooth(s,30); r=lathe('gr',[(.302,5.02),(.312,5.03),(.312,5.07),(.302,5.08)],G,64); smooth(r,40)
    for x in (s,r):
        if d<0: active(x); x.matrix_world=Matrix.Rotation(math.pi,4,'Z'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        parts.append(x)
o=join(parts,'barbell'); print('polys',len(o.data.polygons)); bake(o,'barbell',1024,8); export(o,'barbell'); studio((8.5,-7,2.4),(5,0,0),OUT+'/barbell_baked.png',(900,500),32,58,floor=-1.4)
