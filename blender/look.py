import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
Z=np.load('/home/claude/human/shapes.npz'); reset()
def mk(P,Fc,x,mat,off):
    u=np.unique(Fc); r=-np.ones(len(P),int); r[u]=np.arange(len(u)); p=P[u]; me=bpy.data.meshes.new('m'); me.from_pydata([(a[0]+x,-a[2],a[1]-off) for a in p],[],r[Fc].tolist()); o=obj('m',me,mat); smooth(o,180); s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1; return o
def head(k):
    P=Z['B_body'];F=Z['headF'];u=np.unique(F);r=-np.ones(len(P),int);r[u]=np.arange(len(u));p=P[u];me=bpy.data.meshes.new('h');me.from_pydata([(a[0],-a[2],a[1]) for a in p],[],r[F].tolist())
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0);bm.to_mesh(me);bm.free();o=obj('head',me);active(o)
    q=o.modifiers.new('r','REMESH');q.mode='VOXEL';q.voxel_size=.055;apply_mods(o);bm=bmesh.new();bm.from_mesh(o.data)
    seen=set();best=[]
    for v in bm.verts:
        if v in seen: continue
        st=[v];seen.add(v);c=[]
        while st:
            w=st.pop();c.append(w)
            for e in w.link_edges:
                x=e.other_vert(w)
                if x not in seen: seen.add(x);st.append(x)
        if len(c)>len(best): best=c
    keep=set(best);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS');bm.to_mesh(o.data);bm.free()
    q=o.modifiers.new('s','SMOOTH');q.factor=.6;q.iterations=130;apply_mods(o);q=o.modifiers.new('d','DECIMATE');q.ratio=.35;apply_mods(o);return o
m=M('cast'); m.set('Base Color',(.05,.047,.044)); m.set('Metallic',.75); m.set('Roughness',.42); g=gold(); b=M('cloth'); b.set('Base Color',(.006,.006,.007)); b.set('Roughness',.8)
for i,k in enumerate('ABC'):
    off=Z[k+'_body'][:,1].min(); mk(Z[k+'_body'],Z['bodyF'],(i-1)*8,m.m,off); h=head(k); h.data.materials.append(m.m); smooth(h,180); h.location=((i-1)*8,0,-off)
    mk(Z[k+'_shorts'],Z['shortF'],(i-1)*8,b.m,off)
import mathutils
s=bpy.context.scene; c=bpy.data.cameras.new('c'); c.lens=60; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=(3,-48,10); o.rotation_euler=(Vector((0,0,8.2))-o.location).to_track_quat('-Z','Y').to_euler(); s.camera=o
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.01,.01,.012,1)
light((0,-6,26),(26,3),26000,(1,.95,.88),(0,0,8)); light((-24,4,12),(2,18),14000,(1,.75,.35),(0,0,9)); light((24,4,12),(2,18),14000,(1,.75,.35),(0,0,9)); light((-10,-30,16),(8,6),7000,(1,.97,.92),(0,0,9))
s.render.resolution_x,s.render.resolution_y=1500,950; s.cycles.samples=24; s.cycles.use_denoising=True; s.view_settings.view_transform='AgX'; s.render.filepath='/home/claude/human/look.png'; bpy.ops.render.render(write_still=True)
