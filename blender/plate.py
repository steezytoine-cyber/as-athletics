import sys; sys.path.insert(0,'/home/claude/blend')
from kit import *
fast='fast' in sys.argv
reset(); R=rubber(chalk=.75); S=steel(); G=gold(); parts=[]
# competition bumper: lathe profile closed loop (r,x)
hub=.30
prof=[(.52,-.17),(.60,-.17),(.66,-.115),(1.22,-.115),(1.30,-.17),(1.36,-.235),(1.70,-.235),(1.76,-.215),(1.79,-.16),(1.79,.16),(1.76,.215),(1.70,.235),(1.36,.235),(1.30,.17),(1.22,.115),(.66,.115),(.60,.17),(.52,.17)]
p=lathe('plate',prof+[prof[0]],R,160); bevel(p,.018,3,25); apply_mods(p); smooth(p,35); parts.append(p)
for d in (1,-1):
    h=lathe('hub',[(hub,0),(hub,.255*1),(hub+.03,.275),(.47,.275),(.52,.24),(.54,.165),(.54,0)],S,128); smooth(h,30)
    r=lathe('ring',[(1.655,.225),(1.655,.256),(1.635,.262),(1.625,.262),(1.605,.256),(1.605,.225)],G,160); smooth(r,40)
    g=[h,r]
    for k in range(6):   # hub bolts
        b=lathe('bolt',[(0,.30),(.022,.30),(.028,.292),(.028,.25)],S,6); a=k*math.pi/3; b.location=(0,.405*math.cos(a),.405*math.sin(a)); g.append(b)
    m=as_mark('as',.80,.036,.045,G,8,.007); m.matrix_world=Matrix.Translation((.108,0,.94))@Matrix.Rotation(math.pi/2,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'); g.append(m)
    # raised lettering round the lower half: ALWAYS STRIVING
    txt='ALWAYS STRIVING'; 
    for i,ch in enumerate(txt):
        if ch==' ': continue
        cu=bpy.data.curves.new('t','FONT'); cu.body=ch; cu.size=.27; cu.extrude=.022; cu.bevel_depth=.005; cu.bevel_resolution=1; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=5
        fp='/home/claude/blend/BarlowCondensed-ExtraBold.ttf'
        if os.path.exists(fp): cu.font=bpy.data.fonts.load(fp,check_existing=True)
        t=bpy.data.objects.new('t',cu); bpy.context.collection.objects.link(t); active(t); bpy.ops.object.convert(target='MESH'); t=bpy.context.object; t.data.materials.clear(); t.data.materials.append(G)
        a=(i-(len(txt)-1)/2)*math.radians(10.6); rad=.945  # angle from bottom, reading left to right
        t.matrix_world=Matrix.Rotation(a,4,'X')@Matrix.Translation((.125,0,-rad))@Matrix.Rotation(math.pi/2,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'); g.append(t)
    for x in g:
        active(x); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        if d<0: x.matrix_world=Matrix.Rotation(math.pi,4,'Z'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    parts+=g
o=join(parts,'plate'); print('polys',len(o.data.polygons))
cam=((5.2,-3.6,1.2),(0,0,-.05))
if fast: studio(*cam,OUT+'/plate_test.png',(900,700),32,58,floor=-1.8)
else: bake(o,'plate'); export(o,'plate'); studio(*cam,OUT+'/plate_baked.png',(900,700),32,58,floor=-1.8)
