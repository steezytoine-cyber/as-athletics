import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
want=sys.argv[1].split(','); test='test' in sys.argv
def load(n,loc=(0,0,0),rot=(0,0,0),s=1):
    bpy.ops.import_scene.gltf(filepath=f'{OUT}/{n}.glb'); o=[x for x in bpy.context.selected_objects if x.type=='MESH'][0]; o.rotation_mode='XYZ'; o.rotation_euler=[math.radians(a) for a in rot]; o.location=loc; o.scale=(s,)*3; return o
def dup(o,loc,rot,s=1):
    q=o.copy(); bpy.context.collection.objects.link(q); q.location=loc; q.rotation_euler=[math.radians(a) for a in rot]; q.scale=(s,)*3; return q
def floor(z,wet=.2,wall=None):
    f=M('floor'); n=f.noise(.9,9,.72); n2=f.noise(22,6,.7); f.set('Base Color',f.mix(n2,(.010,.010,.011),(.028,.027,.026))); f.set('Roughness',f.math('ADD',wet,f.math('MULTIPLY',f.ramp(n,[(.35,0),(.7,1)]),.42),True)); f.bump(n2,.16,.015)
    bpy.ops.mesh.primitive_plane_add(size=90,location=(0,0,z)); bpy.context.object.data.materials.append(f.m)
    if wall is not None:
        w=M('wall'); a=w.noise(1.1,9,.7); w.set('Base Color',w.mix(a,(.018,.018,.019),(.055,.053,.05))); w.set('Roughness',.75); w.bump(w.noise(9,8,.7),.3,.05)
        bpy.ops.mesh.primitive_plane_add(size=90,location=(0,wall,0),rotation=(math.pi/2,0,0)); bpy.context.object.data.materials.append(w.m)
def sign(loc,w,power=9):
    cu=bpy.data.curves.new('n','CURVE'); cu.dimensions='3D'; cu.bevel_depth=w*.0085; P=as_points(10); sp=cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.use_cyclic_u=True
    for q,(x,y) in zip(sp.points,P): q.co=(x*w,0,y*w,1)
    m=bpy.data.materials.new('neon'); m.use_nodes=True; b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Emission Color'].default_value=(1,.55,.07,1); b.inputs['Emission Strength'].default_value=power; b.inputs['Base Color'].default_value=(0,0,0,1)
    o=bpy.data.objects.new('n',cu); o.location=loc; cu.materials.append(m); bpy.context.collection.objects.link(o); return o
def fog(d):
    bpy.ops.mesh.primitive_cube_add(size=60); o=bpy.context.object; m=bpy.data.materials.new('fog'); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); v=n.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value=d; v.inputs['Anisotropy'].default_value=.4; u=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(v.outputs[0],u.inputs['Volume']); o.data.materials.append(m)
def shoot(name,cam,look,res,lens=55,f=2.8,focus=None,n=44,exp=0):
    s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=lens; c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or look)-Vector(cam)).length; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=cam; o.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); s.camera=o
    if s.world is None: s.world=bpy.data.worlds.new('w')
    s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.003,.003,.004,1)
    k=.4 if test else 1; s.render.resolution_x,s.render.resolution_y=int(res[0]*k),int(res[1]*k); s.cycles.samples=18 if test else n; s.cycles.use_denoising=True; s.cycles.max_bounces=6; s.cycles.volume_bounces=0; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.view_settings.exposure=exp; s.render.filepath=f'{OUT}/still_{name}{"_t" if test else ""}.png'; bpy.ops.render.render(write_still=True); print('STILL',name,flush=True)
P=(1120,984); W=(1.,.94,.86); A=(1.,.72,.3)
def go(name):
    reset()
    if name=='strength':
        p=load('plate',(0,0,0),(0,0,-62)); dup(p,(.9,1.0,0),(0,0,-58)); dup(p,(1.9,2.1,0),(0,0,-52)); floor(-1.8); light((-1,-3,7),(6,.8),900,W); light((-7,1,2),(.7,6),500,A,(0,0,0)); light((7,5,3),(.7,6),600,A); light((-3.5,-8,4.5),(3,.6),520,W,(0,0,.3)); shoot(name,(-1.2,-8.6,1.0),(.55,0,.1),P,52,4)
    if name=='performance':
        load('kettlebell',(0,0,0),(0,0,22)); floor(-1.16); light((0,1,8),(5,.7),1100,W,(0,0,1)); light((-6,2,2.5),(.6,6),650,A,(0,0,.5)); light((6,3,2),(.6,6),520,A,(0,0,.5)); light((-2.5,-7,4),(3,.6),420,W,(0,0,0)); shoot(name,(1.0,-6.6,-.55),(0,0,.72),P,38,3.5,(0,-1.1,0))
    if name=='conditioning':
        k=load('kettlebell',(-2.6,-1.3,0),(0,0,12)); dup(k,(.4,1.0,0),(0,0,6)); dup(k,(3.3,3.4,0),(0,0,0)); floor(-1.16); light((0,0,8),(9,.8),1300,W); light((-7,-1,2),(.7,6),500,A); light((8,6,3),(.7,6),700,A); light((-2,-8,3),(4,.7),420,W,(-1,0,0)); shoot(name,(-4.6,-8.6,1.5),(-.1,.4,.35),P,48,2.4,(-2.5,-2.3,.2))
    if name=='recomposition':
        d=load('dumbbell',(-.4,-1.1,0),(0,0,24)); dup(d,(.5,1.9,0),(0,0,-14)); floor(-.97); light((-2,2,7),(6,.7),900,W); light((-7,-3,1.6),(.6,6),420,A); light((7,3,2),(.6,6),520,A); shoot(name,(1.6,-5.2,6.6),(0,.3,-.4),P,42,4,(.2,-1.2,.6))
    if name=='mobility':
        p=load('plate',(0,0,0),(0,-90,-78)); floor(-.24,.1); light((-3,3,4.5),(5,.6),520,W); light((6,1,1.4),(.5,6),380,A); light((0,-6,2.4),(3,.4),60,W); shoot(name,(-2.6,-5.4,2.6),(.1,.1,0),P,50,2.8,(-.1,-.9,.2))
    if name=='personal':
        load('dumbbell',(0,0,0),(0,0,0)); floor(-1.02); light((5.5,-3.2,3.2),(.5,4),260,W,(2.8,0,0)); light((6,4,1.5),(.5,5),420,A,(2.8,0,0)); light((1,-1,6),(5,.6),500,W); shoot(name,(6.5,-2.1,.75),(2.82,.02,.02),P,72,2.2,(2.82,0,.0))
    if name in('before','after'):
        o=load('kettlebell',(0,0,0),(0,0,14)); 
        if name=='before':
            m=o.material_slots[0].material; h=M('x'); nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); h.m=m;h.t=nt;h.n=nt.nodes;h.b=b;h.co=nt.nodes.new('ShaderNodeTexCoord').outputs['Object']
            src=b.inputs['Base Color'].links[0].from_socket; r=h.ramp(h.noise(2.4,10,.75,.7),[(.33,0),(.5,1)]); r2=h.noise(9,9,.75); rust=h.mix(r2,(.022,.008,.004),(.135,.043,.012)); h.set('Base Color',h.mix(r,src,rust)); 
            for k,v in (('Metallic',.05),('Roughness',.86)):
                for l in list(b.inputs[k].links): nt.links.remove(l)
                b.inputs[k].default_value=v
            for l in list(b.inputs['Normal'].links): nt.links.remove(l)
            h.bump(h.math('ADD',r2,h.noise(30,8,.8)),.75,.05)
        floor(-1.16,.2,9); light((-1,-1,7.5),(5,1),950,W,(0,0,.4)); light((-6,-2,2),(.7,6),380,A if name=='after' else W,(0,0,.4)); light((6,2,2.5),(.7,6),560,A if name=='after' else W,(0,0,.4)); light((1,-8,2.5),(5,2),170,W,(0,0,.3)); shoot(name,(0,-8.4,1.1),(0,0,.42),(1200,1000),50,5,(0,-1.1,0))
    if name=='dre':
        floor(-2.6,.08,14); sign((1.2,13.7,3.4),13,14); d=load('dumbbell',(5.4,2.2,-1.62),(0,0,-28)); k=load('kettlebell',(-5.4,4.6,-1.44),(0,0,20)); p=load('plate',(8.4,8.0,-.82),(0,8,-64)); light((0,4,9),(12,.4),420,W,(0,4,0)); light((-12,2,4),(.6,8),420,A,(0,5,-1)); shoot(name,(-.6,-13.5,-.7),(.8,8,1.35),(1700,1020),34,5.6,(3,3,-1),72)
    if name=='hero':
        load('dumbbell',(0,0,0),(10,-9,0)); floor(-1.5,.1); light((0,0,7),(9,.9),900,W); light((-7,-2,2),(.7,6),420,A); light((6,4,2),(.6,5),520,A); light((3,-8,3),(5,2),110,W); shoot(name,(6.4,-7.6,2.0),(.2,0,-.05),(1700,1020),50,5)
for w in want: go(w)
