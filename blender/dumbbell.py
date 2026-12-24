import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
fast='fast' in sys.argv
reset(); R=rubber(chalk=.5); K=steel(True); S=steel(); G=gold(); parts=[]
def hexhead(d):
    """head: six-sided, tapered shoulders, recessed end cap. axis X"""
    prof=[(.62,0),(.98,.16),(1.12,.42),(1.12,1.28),(1.03,1.5)]   # (radius, x)
    bm=bmesh.new(); rings=[[bm.verts.new((x,r*math.cos(math.pi/3*k+math.pi/6),r*math.sin(math.pi/3*k+math.pi/6))) for k in range(6)] for r,x in prof]
    for A,B in zip(rings,rings[1:]):
        for k in range(6): bm.faces.new((A[k],A[(k+1)%6],B[(k+1)%6],B[k]))
    bm.faces.new(rings[0]); cap=bm.faces.new(rings[-1])
    r=bmesh.ops.inset_individual(bm,faces=[cap],thickness=.17); 
    bmesh.ops.translate(bm,verts=list(cap.verts),vec=(-.09,0,0))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('h'); bm.to_mesh(me); bm.free(); o=obj('head',me,R); bevel(o,.075,5,12); apply_mods(o); smooth(o,40); return o
for d in (1,-1):
    h=hexhead(d); h.location.x=1.32
    c=lathe('collar',[(0.0,-.16),(.40,-.16),(.46,-.12),(.46,.0),(.52,.05),(.52,.2),(.0,.2)],S,96); smooth(c,30); c.location.x=1.18
    a=as_mark('as',1.28,.058,.05,G,8,.009); a.matrix_world=Matrix.Translation((1.32+1.5-.092,0,0))@Matrix.Rotation(math.pi/2,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'); 
    ring=lathe('ring',[(.985*.86,0),(.985*.86,.03),(.985*.80,.03),(.985*.80,0)],G,6) if False else None
    grp=[h,c,a]
    for x in grp:
        active(x); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        if d<0: x.matrix_world=Matrix.Rotation(math.pi,4,'Z'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    parts+=grp
# ergonomic handle with real diamond knurl geometry
L=1.06; nx,na=(150,132)
bm=bmesh.new(); V=[]
for i in range(nx+1):
    x=-L+2*L*i/nx; u=abs(x)/L; base=.232+.05*math.cos(u*math.pi/2)**1.2; kn=1 if u<.86 else 0
    row=[]
    for k in range(na):
        a=2*math.pi*k/na; f=max(0,math.cos(a*22+x*62))*max(0,math.cos(a*22-x*62)); row.append(bm.verts.new((x,(base+kn*.013*f**.6)*math.cos(a),(base+kn*.013*f**.6)*math.sin(a))))
    V.append(row)
for i in range(nx):
    for k in range(na): bm.faces.new((V[i][k],V[i][(k+1)%na],V[i+1][(k+1)%na],V[i+1][k]))
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('grip'); bm.to_mesh(me); bm.free(); g=obj('grip',me,K); smooth(g,60); parts.append(g)
o=join(parts,'dumbbell'); print('polys',len(o.data.polygons))
if fast: studio((5.6,-6.2,2.6),(0.35,0,-.05),OUT+'/dumbbell_test.png',(1000,625),32,58,floor=-1.02)
else: bake(o,'dumbbell'); export(o,'dumbbell'); studio((5.6,-6.2,2.6),(.35,0,-.05),OUT+'/dumbbell_baked.png',(1000,625),32,58,floor=-1.02)
