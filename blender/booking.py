"""Metal for the booking calendar: iron day blocks, weight stack slabs, gold pin, credit plates and bar.
Straight-on renders with clear backgrounds; the page adds the real depth. Run from blender/: python booking.py <out folder>"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
OUTD = sys.argv[1]; os.makedirs(OUTD, exist_ok=True)
def slab(w, h, d, r, mat, off=0, inset=0, hole=0):
    """rounded box facing +Z, front face at z=0. off slides the texture so no two look the same"""
    def ring(g, z):
        W, H, q = w/2-g, h/2-g, max(r-g, .018); return [(cx+q*math.cos(math.radians(a0+k*15))+off, cy+q*math.sin(math.radians(a0+k*15)), z) for cx, cy, a0 in ((W-q, H-q, 0), (q-W, H-q, 90), (q-W, q-H, 180), (W-q, q-H, 270)) for k in range(7)]
    R = [ring(0, -d), ring(0, -.03), ring(.009, -.009), ring(.03, 0)] + ([ring(inset, 0), ring(inset+.012, -.006), ring(inset+.024, -.03)] if inset else [])
    bm = bmesh.new(); V = [[bm.verts.new(p) for p in q] for q in R]; n = len(V[0])
    for A, B in zip(V, V[1:]):
        for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[(i+1) % n], B[i]))
    bm.faces.new(V[-1]); me = bpy.data.meshes.new('slab'); bm.to_mesh(me); bm.free(); o = obj('slab', me, mat); smooth(o, 28); o.location.x = -off; return o
ONLY = sys.argv[2:]
def shoot(name, w, h, px, key=1.0, warm=1.0, sky=.22, look="AgX", samples=64):
    if ONLY and name not in ONLY: return
    s = bpy.context.scene; s.render.film_transparent = True; s.cycles.samples = samples; s.cycles.use_denoising = True
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); co = bpy.data.objects.new('c', c); co.location = (0, 0, 6); bpy.context.collection.objects.link(co); s.camera = co
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.5, .47, .42, 1); W.node_tree.nodes['Background'].inputs[1].default_value = sky
    light((-1.8*w, 2.2, 2.6), (1.6, 1.6), 150*key, (1, .95, .86)); light((1.6*w, -1.4, 1.5), (1.0, 1.0), 70*warm, (1, .66, .2)); light((0, 3.2, .7), (2.4, 2.4), 90*key, (1, .97, .92))
    s.render.resolution_x, s.render.resolution_y = (px, round(px*h/w)); s.view_settings.view_transform = look; s.view_settings.look = 'AgX - Medium High Contrast' if look == 'AgX' else 'None'; s.view_settings.exposure = -.9 if look == 'AgX' else .35
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.filepath = f'{OUTD}/{name}.png'; bpy.ops.render.render(write_still=True); print('DONE', name, flush=True)
for i, n in enumerate(('block-a', 'block-b', 'block-c')): reset(); slab(1, 1, .3, .05, iron(), i*7.3, .07); shoot(n, 1, 1, 360, 1.5)
reset(); slab(1, 1, .3, .05, gold(), 2, .07); shoot('block-on', 1, 1, 360, .8, .5, 1.15, 'Standard')
reset(); slab(6, .62, .3, .05, iron(), 3, .06); shoot('slab', 6, .62, 1200, 5)
reset(); slab(6, .62, .3, .05, gold(), 3, .06); shoot('slab-on', 6, .62, 1200, 2.4, 1, 1.15, 'Standard')
reset(); G = gold(); S = steel()
o = lathe('shaft', [(0, -1.5), (.07, -1.42), (.085, -1.3), (.085, .3), (0, .3)], S); smooth(o)
o = lathe('knob', [(0, .25), (.13, .25), (.15, .28), (.15, .4), (.27, .46), (.31, .52), (.31, 1.0), (.27, 1.06), (.1, 1.1), (0, 1.1)], G); smooth(o); shoot('pin', 2.7, .7, 540, 2)
reset(); R = rubber(0, .2); G = gold()
o = lathe('plate', [(0, -.16), (1.2, -.16), (1.24, -.13), (1.25, -.09), (1.25, .09), (1.24, .13), (1.2, .16), (0, .16)], R); smooth(o)
o = lathe('band', [(1.245, -.035), (1.262, -.03), (1.262, .03), (1.245, .035)], G); smooth(o); shoot('plate-edge', .36, 2.54, 72, .9, .9)
reset(); S = steel(); K = steel(True)
o = lathe('sleeve', [(0, -3), (.1, -3), (.13, -2.97), (.13, 1.7), (0, 1.7)], S); smooth(o)
o = lathe('collar', [(0, 1.6), (.27, 1.6), (.3, 1.63), (.3, 1.8), (.27, 1.83), (0, 1.83)], S); smooth(o)
o = lathe('shaft', [(0, 1.8), (.085, 1.8), (.085, 3), (0, 3)], K); smooth(o); shoot('bar', 6, .62, 1200, 5)
# ---- Lockers for client accounts: a door, and what is behind it. The nameplate stays blank; the page writes the name on it.
LW, LH = 1.3, 2.0
def put(o, x, y, z=0, rx=0, rz=0): o.location = (o.location.x + x, o.location.y + y, z); o.rotation_euler = (math.radians(rx), 0, math.radians(rz)); return o
def rivet(x, y, m, r=.026, z=0): bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=r, location=(x, y, z)); o = bpy.context.object; o.scale.z = .55; o.data.materials.append(m); bpy.ops.object.shade_smooth()
def door(off):
    I = iron(); S = steel(); G = gold(); slab(LW, LH, .2, .045, I, off, .075)
    for k in range(5): put(slab(.66, .085, .03, .02, I, off+k*3.1), 0, .72-k*.105, .045, -38)
    put(slab(1.0, .36, .05, .03, S, 0, .035), 0, -.06, .03)
    for x in (-.45, .45): rivet(x, -.06, G, .02, .035)
    put(slab(.17, .5, .06, .03, S), .45, -.58, .035); put(slab(.1, .36, .07, .03, G), .45, -.58, .1)
    for x in (-.57, .57):
        for y in (-.92, .92): rivet(x, y, S)
    for y in (.6, -.72):
        bpy.ops.mesh.primitive_cylinder_add(radius=.04, depth=.26, location=(-.615, y, .02), rotation=(math.pi/2, 0, 0)); o = bpy.context.object; o.data.materials.append(S); bpy.ops.object.shade_smooth_by_angle(angle=.6)
for n, off in (('locker-a', 0), ('locker-b', 11.7)):
    if not ONLY or n in ONLY: reset(); door(off); shoot(n, LW, LH, 780, 1.7, 1.2, samples=32)
if not ONLY or 'locker-in' in ONLY:
    reset(); I = iron(); S = steel(); G = gold(); R = rubber(0, .3); D = 1.0
    def wall(sx, sy, loc, rot, off): o = slab(sx+.12, sy+.12, .1, .02, I, off); o.location = (o.location.x*0 + loc[0], loc[1], loc[2]); o.rotation_euler = rot; o.data.transform(Matrix.Translation((-off, 0, 0)))
    wall(LW, LH, (0, 0, -D), (0, 0, 0), 5); H = math.pi/2
    wall(D, LH, (-LW/2, 0, -D/2), (0, H, 0), 9); wall(D, LH, (LW/2, 0, -D/2), (0, -H, 0), 14); wall(LW, D, (0, -LH/2, -D/2), (-H, 0, 0), 19); wall(LW, D, (0, LH/2, -D/2), (H, 0, 0), 23); wall(LW, D*.8, (0, .52, -D*.6), (-H, 0, 0), 27)
    m = as_mark('mark', .82, .035, .03, G); m.location = (0, .05, -D+.01)
    for x, r in ((-.17, .34), (.2, .29)):
        o = lathe('pl', [(.05, -.05), (r*.93, -.05), (r, -.03), (r, .03), (r*.93, .05), (.05, .05)], R); smooth(o); o.rotation_euler = (0, -H+.16, .1); o.location = (x, -LH/2+r+.03, -.55 if x < 0 else -.38)
        o = lathe('rg', [(.05, -.056), (.1, -.056), (.1, .056), (.05, .056)], G); smooth(o); o.rotation_euler = (0, -H+.16, .1); o.location = (x, -LH/2+r+.03, -.55 if x < 0 else -.38)
    s = bpy.context.scene; s.cycles.samples = 40; s.cycles.use_denoising = True; c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle = 2*math.atan(LH/2/4.2); co = bpy.data.objects.new('c', c); co.location = (0, 0, 4.2); bpy.context.collection.objects.link(co); s.camera = co
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.5, .42, .3, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .12
    light((0, .44, -.3), (1.0, .4), 34, (1, .76, .38), (0, -.5, -.8)); light((-.9, 1.1, 2.6), (1.4, 1.4), 170, (1, .9, .74), (0, -.2, -.8)); light((0, .93, -.35), (1.0, .4), 9, (1, .76, .38), (0, .5, -.8))
    s.render.resolution_x, s.render.resolution_y = 780, 1200; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{OUTD}/locker-in.png'; bpy.ops.render.render(write_still=True); print('DONE locker-in', flush=True)
# ---- The client's own locker (client home): a rod for their credits, a shelf for the next session, and the inside of the door with a card to stamp
def paper():
    m = M('paper'); fine = m.noise(70, 5, .7); big = m.noise(2.4, 8, .72, .6); ring = m.ramp(m.noise(1.5, 4, .6, 1.4), [(.5, 0), (.53, 1), (.57, 0)]); worn = m.ramp(m.math('MULTIPLY', m.edge(.05), m.math('ADD', m.noise(8, 5), .3)), [(.02, 0), (.12, 1)])
    col = m.mix(m.ramp(big, [(.36, 0), (.66, 1)]), (.43, .32, .18), (.27, .18, .085)); col = m.mix(m.math('MULTIPLY', ring, .09), col, (.22, .13, .05)); col = m.mix(m.math('MULTIPLY', worn, .7), col, (.17, .1, .045)); col = m.mix(m.math('MULTIPLY', fine, .18), col, (.7, .58, .38))
    m.set('Base Color', col); m.set('Metallic', 0.); m.set('Roughness', .92); m.bump(m.math('ADD', fine, big), .3, .01); return m.m
def kettlebell(x, y, z, k, turn):
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kettlebell.py')).read().split("; print('polys'")[0].replace('reset(); ', '') # the same bell as the 3D journey
    g = dict(globals()); exec(src, g); o = g['o']; o.matrix_world = Matrix.Translation((x, y+1.16*k, z)) @ Matrix.Rotation(math.radians(turn), 4, 'Y') @ Matrix.Rotation(-math.pi/2, 4, 'X') @ Matrix.Scale(k, 4)
if not ONLY or 'home-door' in ONLY:
    reset(); I = iron(); S = steel(); G = gold(); slab(LW, LH, .2, .03, I, 33, .05)
    for y in (.86, -.6): put(slab(1.0, .1, .05, .03, I, 3.3+y), 0, y, .05)
    for x in (-.56, .56): put(slab(.085, 1.78, .04, .03, I, 7.7+x), x, 0, .04)
    for k in range(4): put(slab(.66, .085, .03, .02, I, 41+k*3.1), 0, -.71-k*.08, .045, 38)
    put(slab(.88, 1.24, .012, .02, paper(), 0), 0, .13, .055, 0, -.8)
    put(slab(.3, .075, .05, .015, G, 0, .012), 0, .735, .11); put(slab(.13, .06, .03, .02, S), 0, .79, .1)
    for x in (-.56, .56):
        for y in (-.9, .9): rivet(x, y, S, .022, .045)
    shoot('home-door', LW, LH, 780, 1.55, 1.1, samples=48)
if not ONLY or 'home-in' in ONLY:
    reset(); I = iron(); S = steel(); G = gold(); R = rubber(0, .3); D = 1.0; H = math.pi/2
    def wall(sx, sy, loc, rot, off): o = slab(sx+.12, sy+.12, .1, .02, I, off); o.location = loc; o.rotation_euler = rot; o.data.transform(Matrix.Translation((-off, 0, 0)))
    wall(LW, LH, (0, 0, -D), (0, 0, 0), 5); wall(D, LH, (-LW/2, 0, -D/2), (0, H, 0), 9); wall(D, LH, (LW/2, 0, -D/2), (0, -H, 0), 14); wall(LW, D, (0, -LH/2, -D/2), (-H, 0, 0), 19); wall(LW, D, (0, LH/2, -D/2), (H, 0, 0), 23); wall(LW, D*.8, (0, .4, -D*.6), (-H, 0, 0), 27)
    m = as_mark('mark', .66, .03, .03, G); m.location = (0, -.2, -D+.01)
    o = lathe('rod', [(0, -.66), (.026, -.66), (.026, .66), (0, .66)], steel(True)); smooth(o); o.location = (0, .13, -.4)
    for x in (-.64, .64): o = lathe('cup', [(0, -.03), (.07, -.03), (.07, .02), (.045, .035), (0, .035)], G); smooth(o); o.location = (x, .13, -.4)
    r = .3; o = lathe('pl', [(.05, -.05), (r*.93, -.05), (r, -.03), (r, .03), (r*.93, .05), (.05, .05)], R); smooth(o); o.rotation_euler = (0, -H+.2, .13); o.location = (.27, -LH/2+r+.02, -.62)
    o = lathe('rg', [(.05, -.056), (.1, -.056), (.1, .056), (.05, .056)], G); smooth(o); o.rotation_euler = (0, -H+.2, .13); o.location = (.27, -LH/2+r+.02, -.62)
    kettlebell(-.2, -LH/2, -.38, .165, 14)
    s = bpy.context.scene; s.cycles.samples = 56; s.cycles.use_denoising = True; c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.lens_unit = 'FOV'; c.angle = 2*math.atan(LH/2/4.2); co = bpy.data.objects.new('c', c); co.location = (0, 0, 4.2); bpy.context.collection.objects.link(co); s.camera = co
    W = bpy.data.worlds.new('w'); s.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.5, .42, .3, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .14
    light((0, .3, -.62), (1.0, .3), 21, (1, .76, .38), (0, -.6, -.8)); light((-.9, 1.1, 2.6), (1.4, 1.4), 200, (1, .9, .74), (0, -.2, -.8)); light((0, .95, -.3), (1.0, .4), 15, (1, .76, .38), (0, .45, -.85))
    s.render.resolution_x, s.render.resolution_y = 780, 1200; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'PNG'; s.render.filepath = f'{OUTD}/home-in.png'; bpy.ops.render.render(write_still=True); print('DONE home-in', flush=True)
