"""Builds the faceless athlete statue in three shapes that share one mesh. Source body: MakeHuman / MPFB2 base mesh and targets (CC0)."""
import gzip,json,math,sys,re,numpy as np
D='/home/claude/human/mpfb2/src/mpfb/data/'
V=[];F=[];grp=None;FG=[]
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): grp=l.split()[1]
    elif l.startswith('f '): F.append([int(x.split('/')[0])-1 for x in l.split()[1:]]); FG.append(grp)
V=np.array(V); J=json.load(open(D+'mesh_metadata/basemesh_vertex_groups.json')); RIG=json.load(open(D+'rigs/standard/rig.default.json')); W=json.load(open(D+'rigs/standard/weights.default.json'))['weights']
def tgt(name,w=1.):
    o=np.zeros_like(V)
    for l in gzip.open(D+'targets/'+name+'.target.gz','rt'):
        if l[0]=='#' or not l.strip(): continue
        a=l.split(); o[int(a[0])]=[float(x) for x in a[1:4]]
    return o*w
race=sum(tgt(f'macrodetails/{r}-male-young',1/3) for r in('african','asian','caucasian'))
U=lambda m,w,k=1.:tgt(f'macrodetails/universal-male-young-{m}muscle-{w}weight',k)
def both(n,k): return tgt(f'arms/l-{n}.target'.replace('.target',''),k)+tgt(f'arms/r-{n}',k)
SHAPES={'A':V+race+U('min','max',.30)+U('average','max',.62)+U('average','average',.08),
        'B':V+race+U('average','average',.65)+U('max','average',.35),
        'C':V+race+U('max','average',.95)+U('max','min',.22)+both('upperarm-shoulder-muscle-incr',.55)+both('upperarm-muscle-incr',.5)+both('lowerarm-muscle-incr',.45)}
import os
for n,k in(('torso/torso-vshape-incr',.65),('torso/torso-muscle-pectoral-incr',.75),('torso/torso-muscle-dorsi-incr',.6),('stomach/stomach-tone-incr',.8)):
    if os.path.exists(D+f'targets/{n}.target.gz'): SHAPES['C']=SHAPES['C']+tgt(n,k); print('+',n)
def idx(g): return np.concatenate([np.arange(a,b+1) for a,b in J[g]])
def joint(P,h):
    if h['strategy']=='CUBE': return P[idx(h['cube_name'])].mean(0)
    if 'vertex_indices' in h: return P[h['vertex_indices']].mean(0)
    return P[h['vertex_index']]
def align(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def rot(ax,deg):
    ax=ax/np.linalg.norm(ax);t=math.radians(deg);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
order=[];
def add(b):
    if b in order or b not in RIG: return
    p=RIG[b]['parent']
    if p: add(p)
    order.append(b)
for b in RIG: add(b)
def pose(P,wide):
    G={};GRIP={}
    for b in order:
        r=RIG[b];p=r['parent'];Rp,tp=G[p] if p else(np.eye(3),np.zeros(3));h=joint(P,r['head']);t=joint(P,r['tail']);d=Rp@(t-h);R=np.eye(3)
        s=1 if b.endswith('.L') else -1; n=b[:-2]
        if n=='clavicle': R=rot(np.array([0,0,1.]),-4*s)
        if n=='upperarm01': R=align(d,np.array([s*wide,-1,-.03]))
        if n=='lowerarm01': R=align(d,np.array([s*.10,-1,.26]))
        if n=='wrist': R=align(d,np.array([s*.02,-1,.10]))
        if n.startswith('finger') or n=='wrist':
            a=joint(P,RIG['finger2-1'+b[-2:]]['head']);c=joint(P,RIG['finger5-1'+b[-2:]]['head']);w=joint(P,RIG['wrist'+b[-2:]]['head']);
        if n=='wrist':   # turn the palm in towards the body
            A=R@Rp@(a-c); A[1]=0; R=align(A,np.array([0,0,1.]))@R
        if n.startswith('finger') and n[6]!='1':
            Rw=G['wrist'+b[-2:]][0]; across=Rw@(a-c); R=rot(across,-s*[0,62,86,50][int(n[-1])]*1)
        if n.startswith('finger1'):
            Rw=G['wrist'+b[-2:]][0]; R=rot(Rw@(w-(a+c)/2),s*(30 if n[-1]=='1' else 0))@rot(Rw@(a-c),-s*[0,14,26,34][int(n[-1])])
        if n=='upperleg01': R=rot(np.array([0,0,1.]),-6.5*s)
        if n=='foot': R=rot(np.array([0,0,1.]),6.5*s)
        Rg=R@Rp; hw=Rp@h+tp; G[b]=(Rg,hw-Rg@h)
        if n=='finger3-1': GRIP[b[-1]]=(Rg@((h+t)/2)+G[b][1])
        if n=='wrist': GRIP['w'+b[-1]]=hw
        if n=='finger3-2': GRIP['m'+b[-1]]=Rg@t+G[b][1]
    out=np.zeros_like(P);tot=np.zeros(len(P))
    for b,ws in W.items():
        if b not in G or not ws: continue
        i=np.array([int(a[0]) for a in ws]);k=np.array([a[1] for a in ws]);R,t=G[b];np.add.at(out,i,((P[i]@R.T)+t)*k[:,None]);np.add.at(tot,i,k)
    m=tot>1e-4;out[m]/=tot[m][:,None];out[~m]=P[~m];return out,GRIP
body=np.array([f for f,g in zip(F,FG) if g=='body' and len(f)==4]); used=np.unique(body); remap=-np.ones(len(V),int); remap[used]=np.arange(len(used)); Q=remap[body]
rest=SHAPES['B'][used]; N=len(used)
E=np.unique(np.sort(np.concatenate([Q[:,[0,1]],Q[:,[1,2]],Q[:,[2,3]],Q[:,[3,0]]]),1),axis=0)
import scipy.sparse as sp
def adj(E,N): A=sp.coo_matrix((np.ones(len(E)*2),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(N,N)).tocsr(); return sp.diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
L=adj(E,N)
neck=joint(SHAPES['B'],RIG['neck01']['head'])[1]; headj=joint(SHAPES['B'],RIG['head']['head'])[1]; chin=rest[np.argmin(np.where((rest[:,2]>rest[:,2].max()*.0+.9)&(rest[:,1]>neck+.4),rest[:,1],99)),1]; print('neck',neck,'headj',headj,'chin',chin,'top',rest[:,1].max()); 
def step(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
top=rest[:,1].max(); face=step(neck+.55,neck+1.05,rest[:,1]+.35*np.clip(rest[:,2]-.2,-1,1))[:,None]
hip=joint(SHAPES['B'],RIG['upperleg01.L']['head']); knee=joint(SHAPES['B'],RIG['lowerleg01.L']['head']); y0=hip[1]-.60*(hip[1]-knee[1]); y1=hip[1]+.95; handless=np.abs(rest[:,0])<2.3
inS=(rest[:,1]>y0)&(rest[:,1]<y1)&handless; sf=inS[Q].all(1); inner=(rest[:,1]>y0+1.0)&(rest[:,1]<y1-.75)&handless; cutY=neck+.36; bodyF=Q[~inner[Q].all(1)&~((rest[Q][:,:,1]>cutY).all(1))]; headF=Q[(rest[Q][:,:,1]>neck-.05).all(1)]; shortF=Q[sf]
def norms(P,Q):
    n=np.cross(P[Q[:,2]]-P[Q[:,0]],P[Q[:,3]]-P[Q[:,1]]);o=np.zeros_like(P)
    for k in range(4): np.add.at(o,Q[:,k],n)
    return o/np.maximum(1e-9,np.linalg.norm(o,axis=1))[:,None]
OUT={}; HEADS={}
for k,wide in(('A',.34),('B',.24),('C',.30)):
    P,g=pose(SHAPES[k],wide); P=P[used]
    HEADS[k]=P.copy()
    det={'A':0.,'B':.55,'C':1.7}[k]
    if det:
        M1=P.copy()
        for i in range(9): M1=M1+(L@M1-M1)*.7
        hands=(np.abs(P[:,0])>2.0)&(P[:,1]<rest[:,1].max()-9.3)|(P[:,1]<P[:,1].min()+1.2)|(np.abs(rest[:,1]-knee[1])<1.0); dd=(P-M1); ln=np.linalg.norm(dd,axis=1)[:,None]; dd=dd*np.minimum(1,.11/np.maximum(1e-6,ln)); P=P+dd*det*(1-face)*(~hands)[:,None]
    n=norms(P,Q); T=P.copy(); m=sf_v=np.zeros(N,bool); m[np.unique(shortF)]=True
    for i in range(70): T[m]=(T+(L@T-T)*.55)[m]
    nn=norms(T,Q); gap=np.einsum('ij,ij->i',P-T,nn); gap=np.maximum(gap,0); 
    for i in range(5): gap=np.maximum(gap,L@gap)
    T=T+nn*gap[:,None]*m[:,None]+nn*(.11+.13*step(hip[1]-.3,y0,rest[:,1])+.05*step(hip[1]+.3,y1,rest[:,1]))[:,None]
    be=np.sort(np.concatenate([shortF[:,[0,1]],shortF[:,[1,2]],shortF[:,[2,3]],shortF[:,[3,0]]]),1); ue,ct=np.unique(be,axis=0,return_counts=True); bv=np.unique(ue[ct==1]); up=rest[bv,1]>hip[1]; hy=T[bv[~up],1].mean()-.12; wy=T[bv[up],1].mean()+.02
    T[bv[~up],1]=hy; T[bv[up],1]=wy
    OUT[k]=dict(body=P,shorts=T,grip={a:b.tolist() for a,b in g.items()})
    print(k,'height',np.ptp(P[:,1]),'width',np.ptp(P[:,0]),'floor',P[:,1].min())
np.savez('/home/claude/human/shapes.npz',bodyF=bodyF,shortF=shortF,headF=headF,headRest=rest,**{f'{k}_{p}':OUT[k][p] for k in OUT for p in('body','shorts')}); json.dump({k:OUT[k]['grip'] for k in OUT},open('/home/claude/human/grip.json','w'))
