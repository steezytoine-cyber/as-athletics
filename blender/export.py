import sys; sys.path.insert(0,'/home/claude/blend'); src=open('/home/claude/human/look.py').read()
from kit import *
Z=np.load('/home/claude/human/shapes.npz'); s=reset(); exec(src[src.index("def head(k):"):src.index("m=M('cast')")])
import struct
P0=Z['B_body']; hd=head('B'); hv=np.array([v.co[:] for v in hd.data.vertices]); hv=np.c_[hv[:,0],hv[:,2],-hv[:,1]]; hf=[list(p.vertices) for p in hd.data.polygons]; bpy.data.objects.remove(hd)
up=Z['headRest'][:,1]>7.4
def surf(P,Fc):
    """vertex normals taken from the subdivided surface, on the light mesh"""
    u=np.unique(Fc); r=-np.ones(len(P),int); r[u]=np.arange(len(u)); me=bpy.data.meshes.new('m'); me.from_pydata([(a[0],-a[2],a[1]) for a in P[u]],[],r[Fc].tolist()); o=obj('m',me); m=o.modifiers.new('s','SUBSURF'); m.levels=2; apply_mods(o); k=len(u)
    co=np.array([v.co[:] for v in list(o.data.vertices)[:k]]); no=np.array([v.normal[:] for v in list(o.data.vertices)[:k]]); bpy.data.objects.remove(o); sw=lambda a:np.c_[a[:,0],a[:,2],-a[:,1]]
    return sw(co),sw(no),r[Fc]
data={}
for k in 'ABC':
    off=Z[k+'_body'][np.unique(Z['bodyF'])][:,1].min(); b,bn,bf=surf(Z[k+'_body'],Z['bodyF']); c,cn,cf=surf(Z[k+'_shorts'],Z['shortF'])
    d=Z[k+'_body'][up].mean(0)-P0[up].mean(0); h=hv+d; hm=bpy.data.meshes.new('hh'); hm.from_pydata([(a[0],-a[2],a[1]) for a in h],[],hf); hn=np.array([v.normal[:] for v in hm.vertices]); hn=np.c_[hn[:,0],hn[:,2],-hn[:,1]]
    pos=np.r_[b,h]-[0,off,0]; data[k]=dict(p=pos,n=np.r_[bn,hn],cp=c-[0,off,0],cn=cn,off=off)
tri=lambda F,o=0:[t for f in F for t in ((f[0]+o,f[1]+o,f[2]+o),)+(((f[0]+o,f[2]+o,f[3]+o),) if len(f)==4 else ())]
I=np.array(tri(bf.tolist())+tri(hf,len(b)),np.uint16); IC=np.array(tri(cf.tolist()),np.uint16)
# soft contact shading for the first and last shape
def ao(k):
    d=data[k]; bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); sw=lambda a:[(q[0],-q[2],q[1]) for q in a]
    A=bpy.data.meshes.new('a'); A.from_pydata(sw(d['p']),[],I.tolist()); oa=obj('a',A); C=bpy.data.meshes.new('c'); C.from_pydata(sw(d['cp']),[],IC.tolist()); oc=obj('c',C); bpy.ops.mesh.primitive_plane_add(size=60); out=[]
    s=bpy.context.scene; s.cycles.samples=48; s.render.bake.target='VERTEX_COLORS'
    if s.world is None: s.world=bpy.data.worlds.new('w')
    s.world.light_settings.distance=3.2
    for o in (oa,oc):
        for pl in o.data.polygons: pl.use_smooth=True
        ca=o.data.color_attributes.new('ao','FLOAT_COLOR','POINT'); o.data.materials.append(bpy.data.materials.new('x')); active(o); bpy.ops.object.bake(type='AO'); a=np.empty(len(ca.data)*4,np.float32); ca.data.foreach_get('color',a); out.append(a.reshape(-1,4)[:,0])
    return out
aA=ao('A'); aC=ao('C'); print('ao',aA[0].min(),aA[0].mean(),aC[0].mean())
S=18.; q=lambda a:np.clip(np.round(a/S*32767),-32767,32767).astype('<i2').tobytes(); qn=lambda a:np.c_[np.clip(np.round(a/np.maximum(1e-9,np.linalg.norm(a,axis=1))[:,None]*127),-127,127),np.zeros(len(a))].astype('i1').tobytes()
G=json.load(open('/home/claude/human/grip.json')) if False else __import__('json').load(open('/home/claude/human/grip.json'))
grip={k:{s:[(G[k][s][i]+G[k]['m'+s][i])/2-(data[k]['off'] if i==1 else 0) for i in range(3)] for s in 'LR'} for k in 'ABC'}
chunks=[];head_=dict(scale=S,grip=grip,parts=[])
def part(name,ps,ns,aos,ix):
    head_['parts'].append(dict(name=name,verts=len(ps[0]),index=ix.size))
    for p in ps: chunks.append(q(p))
    for n in ns: chunks.append(qn(n))
    chunks.append(np.c_[aos[0],aos[1],aos[0]*0,aos[0]*0].clip(0,1).__mul__(255).astype('u1').tobytes()); 
    for c in (ix.astype('<u2').tobytes(),): chunks.append(c)
part('skin',[data[k]['p'] for k in 'ABC'],[data[k]['n'] for k in 'ABC'],(aA[0],aC[0]),I); part('cloth',[data[k]['cp'] for k in 'ABC'],[data[k]['cn'] for k in 'ABC'],(aA[1],aC[1]),IC)
H=__import__('json').dumps(head_).encode(); H+=b' '*(-len(H)%4); body=b''
for c in chunks: body+=c+b'\0'*(-len(c)%4)
open('/home/claude/kit/site/public/models/athlete.bin','wb').write(struct.pack('<I',len(H))+H+body); print('BYTES',len(body)//1024,'KB',[(p['name'],p['verts'],p['index']//3) for p in head_['parts']],grip['C'])
