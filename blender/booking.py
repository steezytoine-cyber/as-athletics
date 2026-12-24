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
def shoot(name, w, h, px, key=1.0, warm=1.0, sky=.22, look='AgX'):
    if ONLY and name not in ONLY: return
    s = bpy.context.scene; s.render.film_transparent = True; s.cycles.samples = 64; s.cycles.use_denoising = True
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
