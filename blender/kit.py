"""Shared: gold AS mark, PBR materials, atlas baking, GLB export, studio render."""
import bpy, bmesh, math, os, sys, re, numpy as np
from mathutils import Vector, Matrix
bpy.ops.preferences.addon_enable(module='cycles')
OUT='/home/claude/blend/out'; os.makedirs(OUT,exist_ok=True)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; return s
def obj(name,me,mat=None):
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def active(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def apply_mods(o):
    active(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
def smooth(o,ang=35):
    active(o); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def bevel(o,w,seg=4,ang=30):
    m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=seg; m.limit_method='ANGLE'; m.angle_limit=math.radians(ang); m.harden_normals=False
def lathe(name,prof,mat,seg=128,axis='X'):
    """prof: list of (r,x) closed or open, revolved about X"""
    bm=bmesh.new(); rings=[]
    for k in range(seg):
        a=2*math.pi*k/seg; rings.append([bm.verts.new((x,r*math.cos(a),r*math.sin(a))) for r,x in prof])
    n=len(prof)
    for k in range(seg):
        A,B=rings[k],rings[(k+1)%seg]
        for i in range(n-1):
            vs=[A[i],A[i+1],B[i+1],B[i]]
            try: bm.faces.new(vs)
            except ValueError: pass
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-6)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return obj(name,me,mat)
# ---- AS mark: the exact traced path
D="M232 402L390 118Q400 101 422 101H448Q470 101 480 118L592 323H846C872 323 872 283 846 283H710C582 283 582 101 710 101H938V178H712C686 178 686 218 712 218H848C973 218 973 401 848 401H545L520 355H375L410 291H490L436 190L328 402Z"
def as_points(n=10):
    t=re.findall(r'[MLHVQCZ]|-?\d+\.?\d*',D); i=0; P=[]; cur=None; cmd=None
    def num():
        nonlocal i; v=float(t[i]); i+=1; return v
    while i<len(t):
        if t[i].isalpha(): cmd=t[i]; i+=1
        if cmd=='Z': break
        if cmd in 'ML': cur=(num(),num()); P.append(cur)
        elif cmd=='H': cur=(num(),cur[1]); P.append(cur)
        elif cmd=='V': cur=(cur[0],num()); P.append(cur)
        elif cmd=='Q':
            a=cur;b=(num(),num());c=(num(),num())
            for k in range(1,n+1):
                u=k/n; P.append(tuple((1-u)**2*a[j]+2*u*(1-u)*b[j]+u*u*c[j] for j in(0,1)))
            cur=c
        elif cmd=='C':
            a=cur;b=(num(),num());c=(num(),num());d=(num(),num()); m=n*2
            for k in range(1,m+1):
                u=k/m; P.append(tuple((1-u)**3*a[j]+3*u*(1-u)**2*b[j]+3*u*u*(1-u)*c[j]+u**3*d[j] for j in(0,1)))
            cur=d
    # to local coords: width 1, centred, y up
    w=938+10-232; return [((x-590)/w,-(y-251.5)/w) for x,y in P]
def as_mark(name,width,line,depth,mat,n=8,bev=None):
    """raised outline ribbon in local XY plane, facing +Z"""
    P=[Vector((x*width,y*width)) for x,y in as_points(n)]
    Q=[P[0]]
    for p in P[1:]:
        if (p-Q[-1]).length>width*.002: Q.append(p)
    if (Q[0]-Q[-1]).length<width*.002: Q.pop()
    N=len(Q); L=[];R=[]
    for i in range(N):
        a,b,c=Q[i-1],Q[i],Q[(i+1)%N]; d1=(b-a).normalized(); d2=(c-b).normalized()
        n1=Vector((-d1.y,d1.x)); n2=Vector((-d2.y,d2.x)); m=(n1+n2).normalized(); k=line/2/max(.38,m.dot(n1))
        L.append(b+m*k); R.append(b-m*k)
    bm=bmesh.new(); T=[bm.verts.new((*v,depth)) for v in L]; U=[bm.verts.new((*v,depth)) for v in R]
    T0=[bm.verts.new((*v,0)) for v in L]; U0=[bm.verts.new((*v,0)) for v in R]
    for i in range(N):
        j=(i+1)%N
        for q in ((T[i],T[j],U[j],U[i]),(T0[i],T0[j],T[j],T[i]),(U[i],U[j],U0[j],U0[i])): bm.faces.new(q)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.z for f in bm.faces)<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=obj(name,me,mat)
    if bev: bevel(o,bev,2,50); apply_mods(o)
    return o
# ---- materials. every material exposes colour, metal, rough, bump so it can bake
class M:
    def __init__(s,name):
        s.m=bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.n=s.t.nodes; s.b=next(x for x in s.n if x.type=='BSDF_PRINCIPLED'); s.co=s.n.new('ShaderNodeTexCoord').outputs['Object']
    def noise(s,scale,detail=6,rough=.6,dist=0,stretch=None):
        x=s.n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value=scale; x.inputs['Detail'].default_value=detail; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist
        c=s.co
        if stretch:
            mp=s.n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=stretch; s.t.links.new(c,mp.inputs[0]); c=mp.outputs[0]
        s.t.links.new(c,x.inputs['Vector']); return x.outputs[0]
    def ramp(s,f,stops):
        r=s.n.new('ShaderNodeValToRGB'); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(.5)
        for q,(p,c) in zip(e,stops): q.position=p; q.color=(c,c,c,1) if isinstance(c,(int,float)) else (*c,1)
        s.t.links.new(f,r.inputs[0]); return r.outputs[0]
    def math(s,op,a,b,clamp=False):
        x=s.n.new('ShaderNodeMath'); x.operation=op; x.use_clamp=clamp
        for i,v in enumerate((a,b)):
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: s.t.links.new(v,x.inputs[i])
        return x.outputs[0]
    def mix(s,f,a,b):
        x=s.n.new('ShaderNodeMix'); x.data_type='RGBA'; I=[i for i in x.inputs if i.enabled]
        for i,v in zip(I,(f,a,b)):
            if isinstance(v,tuple): i.default_value=(*v,1)
            elif isinstance(v,(int,float)): i.default_value=v
            else: s.t.links.new(v,i)
        return next(o for o in x.outputs if o.enabled)
    def edge(s,radius=.03):
        """worn edges: angle between bevelled and true normal"""
        bv=s.n.new('ShaderNodeBevel'); bv.samples=8; bv.inputs['Radius'].default_value=radius; g=s.n.new('ShaderNodeNewGeometry')
        d=s.n.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; s.t.links.new(bv.outputs[0],d.inputs[0]); s.t.links.new(g.outputs['Normal'],d.inputs[1]); return s.math('SUBTRACT',1,d.outputs['Value'],True)
    def ao(s,dist=.25):
        a=s.n.new('ShaderNodeAmbientOcclusion'); a.samples=8; a.inputs['Distance'].default_value=dist; return a.outputs['AO']
    def set(s,k,v):
        i=s.b.inputs[k]
        if hasattr(v,'node'): s.t.links.new(v,i)
        else: i.default_value=(*v,1) if isinstance(v,tuple) else v
    def bump(s,h,strength,dist):
        b=s.n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=strength; b.inputs['Distance'].default_value=dist; s.t.links.new(h,b.inputs['Height']); s.t.links.new(b.outputs[0],s.b.inputs['Normal'])
def rubber(seed=0,chalk=.5):
    m=M('rubber'); grain=m.noise(95,4,.7); mott=m.noise(3.1,7,.65); scr=m.ramp(m.noise(7,3,.5,.6,(1,14,1.6)),[(.63,0),(.69,1)]); scr2=m.ramp(m.noise(6,3,.5,.4,(12,1,2)),[(.65,0),(.7,1)])
    wear=m.ramp(m.math('MULTIPLY',m.edge(.035),m.math('ADD',m.noise(9,5),.25)),[(.02,0),(.14,1)])
    dust=m.math('MULTIPLY',m.ramp(m.noise(1.7,8,.72,.5),[(.5,0),(.74,1)]),chalk)
    col=m.mix(m.ramp(mott,[(.3,0),(.75,1)]),(.0075,.0075,.0082),(.021,.0205,.021)); col=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',scr,scr2),.35),col,(.075,.073,.07)); col=m.mix(m.math('MULTIPLY',wear,.55),col,(.07,.067,.062)); col=m.mix(m.math('MULTIPLY',dust,.42),col,(.30,.285,.25))
    m.set('Base Color',col); m.set('Metallic',0.); m.set('Roughness',m.math('ADD',m.math('MULTIPLY',mott,.32),m.math('ADD',.32,m.math('MULTIPLY',dust,.25)),True))
    m.bump(m.math('SUBTRACT',m.math('MULTIPLY',grain,.6),m.math('MULTIPLY',m.math('MAXIMUM',scr,scr2),.8)),.38,.012); return m.m
def iron():
    m=M('iron'); g=m.noise(26,8,.72); big=m.noise(4,8,.7,.4); pit=m.ramp(m.noise(40,3,.6),[(.28,1),(.38,0)])
    wear=m.ramp(m.math('MULTIPLY',m.edge(.05),m.math('ADD',big,.3)),[(.02,0),(.13,1)]); rust=m.math('MULTIPLY',m.ramp(m.noise(2.6,9,.75,.8),[(.56,0),(.7,1)]),.6)
    col=m.mix(m.ramp(big,[(.3,0),(.7,1)]),(.011,.011,.012),(.034,.033,.033)); col=m.mix(rust,col,(.075,.032,.013)); col=m.mix(m.math('MULTIPLY',wear,.8),col,(.2,.19,.18))
    m.set('Base Color',col); m.set('Metallic',m.math('ADD',.35,m.math('MULTIPLY',wear,.6),True)); m.set('Roughness',m.math('SUBTRACT',m.math('ADD',.36,m.math('MULTIPLY',g,.34)),m.math('MULTIPLY',wear,.22),True)); m.bump(m.math('SUBTRACT',g,m.math('MULTIPLY',pit,.7)),.5,.03); return m.m
def steel(knurl=False):
    m=M('steel_k' if knurl else 'steel'); br=m.noise(8,4,.6,0,(1,60,60) if knurl else (40,1,1)); grime=m.ramp(m.noise(5,7,.7),[(.42,0),(.72,1)])
    col=m.mix(grime,(.60,.585,.56),(.27,.25,.225)); m.set('Metallic',1.); r=m.math('ADD',.2,m.math('MULTIPLY',m.math('ADD',grime,br),.17),True); m.set('Roughness',r); m.set('Base Color',col); m.bump(br,.12,.004); return m.m
def gold():
    m=M('gold'); n=m.noise(12,6,.65); wear=m.ramp(m.noise(5,8,.7),[(.55,0),(.8,1)])
    m.set('Base Color',m.mix(wear,(.90,.56,.075),(.62,.34,.05))); m.set('Metallic',1.); m.set('Roughness',m.math('ADD',.16,m.math('MULTIPLY',n,.24),True)); m.bump(n,.08,.006); return m.m
# ---- bake everything to one atlas
def bake(o,name,size=2048,samples=12,margin=.003):
    s=bpy.context.scene; active(o)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=margin,area_weight=.3); bpy.ops.uv.pack_islands(margin=margin,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    s.cycles.samples=samples; s.render.bake.margin=8
    mats=[x.material for x in o.material_slots]; img={}
    def tgt(im):
        for m in mats:
            nt=m.node_tree; t=nt.nodes.get('TGT') or nt.nodes.new('ShaderNodeTexImage'); t.name='TGT'; t.image=im; nt.nodes.active=t
    def new(k,srgb): 
        im=bpy.data.images.new(f'{name}_{k}',size,size,alpha=False,float_buffer=False); im.colorspace_settings.name='sRGB' if srgb else 'Non-Color'; img[k]=im; tgt(im); return im
    new('normal',False); bpy.ops.object.bake(type='NORMAL')
    keep={}
    for m in mats:
        nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); out=next(x for x in nt.nodes if x.type=='OUTPUT_MATERIAL'); em=nt.nodes.new('ShaderNodeEmission'); keep[m.name]=(b,out,em); nt.links.new(em.outputs[0],out.inputs[0])
    for k,sock,srgb in (('color','Base Color',True),('rough','Roughness',False),('metal','Metallic',False)):
        for m in mats:
            nt=m.node_tree; b,out,em=keep[m.name]; i=b.inputs[sock]
            for l in list(em.inputs[0].links): nt.links.remove(l)
            if i.links: nt.links.new(i.links[0].from_socket,em.inputs[0])
            else:
                v=i.default_value; em.inputs[0].default_value=(v,v,v,1) if isinstance(v,float) else tuple(v)
        new(k,srgb); bpy.ops.object.bake(type='EMIT')
    s.cycles.samples=max(24,samples); new('ao',False); bpy.ops.object.bake(type='AO')
    def px(k): 
        a=np.empty(size*size*4,np.float32); img[k].pixels.foreach_get(a); return a.reshape(-1,4)
    orm=np.ones((size*size,4),np.float32); orm[:,0]=px('ao')[:,0]; orm[:,1]=px('rough')[:,0]; orm[:,2]=px('metal')[:,0]
    oi=bpy.data.images.new(f'{name}_orm',size,size,alpha=False); oi.colorspace_settings.name='Non-Color'; oi.pixels.foreach_set(orm.ravel()); oi.update()
    pm=bpy.data.materials.new(name+'_pbr'); pm.use_nodes=True; nt=pm.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); L=nt.links.new
    def tx(im): t=nt.nodes.new('ShaderNodeTexImage'); im.pack() if not im.packed_file else None; t.image=im; return t
    L(tx(img['color']).outputs[0],b.inputs['Base Color']); sp=nt.nodes.new('ShaderNodeSeparateColor'); L(tx(oi).outputs[0],sp.inputs[0]); L(sp.outputs[1],b.inputs['Roughness']); L(sp.outputs[2],b.inputs['Metallic'])
    nm=nt.nodes.new('ShaderNodeNormalMap'); L(tx(img['normal']).outputs[0],nm.inputs['Color']); L(nm.outputs[0],b.inputs['Normal'])
    g=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree'); g.interface.new_socket('Occlusion',in_out='INPUT',socket_type='NodeSocketFloat'); gn=nt.nodes.new('ShaderNodeGroup'); gn.node_tree=g; L(sp.outputs[0],gn.inputs[0])
    o.data.materials.clear(); o.data.materials.append(pm)
    for p in o.data.polygons: p.material_index=0
def export(o,name):
    active(o); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb',export_format='GLB',use_selection=True,export_yup=True,export_tangents=False,export_image_format='AUTO'); print('EXPORT',name,len(o.data.polygons),os.path.getsize(f'{OUT}/{name}.glb')//1024,'KB')
def join(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for x in objs: x.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=name; return o
def light(loc,size,power,col,target=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size,l.size_y=size; l.energy=power; l.color=col; o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def studio(cam,look,path,res=(1200,750),samples=48,lens=60,fstop=None,floor=None):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; co=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(co); co.location=cam; co.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); s.camera=co
    if s.world is None: s.world=bpy.data.worlds.new('w')
    s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.004,.004,.005,1)
    light((0,0,7),(9,.9),900,(1,.95,.88)); light((-7,-2,2),(.7,6),420,(1,.78,.36)); light((6,4,2),(.6,5),520,(1,.72,.3)); light((3,-8,3),(5,2),90,(.8,.88,1))
    if floor is not None:
        bpy.ops.mesh.primitive_plane_add(size=60,location=(0,0,floor)); f=M('floor'); n=f.noise(1.2,8,.7); f.set('Base Color',(.012,.012,.013)); f.set('Roughness',f.math('ADD',.16,f.math('MULTIPLY',n,.4),True)); f.bump(f.noise(60,4),.1,.01); bpy.context.object.data.materials.append(f.m)
    s.render.resolution_x,s.render.resolution_y=res; s.cycles.samples=samples; s.cycles.use_denoising=True; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [i.identifier for i in s.view_settings.bl_rna.properties['look'].enum_items] else 'None'; s.render.filepath=path; bpy.ops.render.render(write_still=True)
