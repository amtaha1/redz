# Renders the bike frames in Blender (Cycles), matching the three.js cameras in bike.html.
# Run headless from the repo root:
#   Blender -b -P bike/render/blender/render.py -- bike/render/job_full.json --only f025 --samples 128
# Lighting is fixed in the world (sun + procedural studio environment), the headlights are real
# spot lights, and the road is a shadow catcher that keeps the bike's shadow and the headlight light.
import bpy, bmesh, json, sys, math, os, time, argparse
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ap = argparse.ArgumentParser()
ap.add_argument('job')
ap.add_argument('--only', default='', help='comma-separated frame names')
ap.add_argument('--samples', type=int, default=128)
ap.add_argument('--out', default='', help='output folder (default: the job out folder)')
ap.add_argument('--device', default='GPU')
ap.add_argument('--pct', type=int, default=100, help='resolution percentage (tests)')
ap.add_argument('--alpha-only', action='store_true', help='framing test: bike alpha only, few samples')
ap.add_argument('--shift', type=float, default=1.0, help='sign of the lens shift (framing test)')
ap.add_argument('--view', default='Khronos PBR Neutral')
ap.add_argument('--look', default='None')
ap.add_argument('--lamp', default='plain', help='spot lights: catcher (counted as added light) or plain')
ap.add_argument('--glow', type=float, default=5.0)
ap.add_argument('--exposure', type=float, default=0.0)
ap.add_argument('--save-blend', default='')
ap.add_argument('--debug-fade', action='store_true')
ap.add_argument('--spec', type=float, default=1.0, help='strength of the small reflection-only highlight strips (0 = off)')
ap.add_argument('--sun', type=float, default=2.4, help='sun strength (0 = off, to check where shadows come from)')
ap.add_argument('--logo-size', type=float, default=0.10)
ap.add_argument('--logo-tilt', type=float, default=12)
ap.add_argument('--logo-shift', default='')
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

JOB = os.path.abspath(a.job)
ROOT = os.path.dirname(JOB)
job = json.load(open(JOB))
L = job['look']
W, H = job['w'], job['h']
OUT = os.path.abspath(a.out or os.path.join(ROOT, job['out']))
os.makedirs(OUT, exist_ok=True)


def T(p):  # three.js (y up) -> Blender (z up)
    return Vector((p[0], -p[2], p[1]))


def Ti(v):
    return Vector((v.x, v.z, -v.y))


def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ---------------------------------------------------------------- scene
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
cy = scene.cycles
prefs = bpy.context.preferences.addons['cycles'].preferences
if a.device == 'GPU':  # NVIDIA (OptiX, then CUDA) on Colab, AMD (HIP) on Linux/Windows, Metal on a Mac
    cy.device = 'CPU'
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
        except Exception:
            continue
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            cy.device = 'GPU'
            break
    print('DEVICES', [(d.name, d.type, d.use) for d in prefs.devices])
print('RENDER DEVICE', cy.device)

bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, job['m']))
dg = bpy.context.evaluated_depsgraph_get()
meshes = [o for o in scene.objects if o.type == 'MESH']
for o in meshes:  # every mesh its own data, so face edits touch one object only
    if o.data.users > 1:
        o.data = o.data.copy()


def remove(o):
    bpy.data.objects.remove(o, do_unlink=True)


def faces_with(o, names, delete=True):
    """World-space vertices of the faces whose material is in names; optionally delete those faces."""
    idx = [i for i, s in enumerate(o.material_slots) if s.material and s.material.name.split('.')[0] in names]
    if not idx:
        return []
    bm = bmesh.new(); bm.from_mesh(o.data)
    fs = [f for f in bm.faces if f.material_index in idx]
    pts = [o.matrix_world @ v.co for f in fs for v in f.verts]
    if delete:
        bmesh.ops.delete(bm, geom=fs, context='FACES')
        bm.to_mesh(o.data)
    bm.free()
    return pts


# hide: the lettering material, the floor and the beacon
hide = set(L['hide'])
for o in list(meshes):
    if o.name.split('.')[0] in hide:
        remove(o); meshes.remove(o); continue
    faces_with(o, hide)
    if len(o.data.polygons) == 0:
        remove(o); meshes.remove(o)

# fit: same length along three's z, same centre, wheels on the ground
root = bpy.data.objects.new('bike', None); scene.collection.objects.link(root)
for o in scene.objects:
    if o.parent is None and o is not root:
        o.parent = root


def vbox():
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])


F = L['fit']
mn, mx = vbox()
root.scale *= F['len'] / (mx.y - mn.y)
mn, mx = vbox(); c = (mn + mx) / 2
root.location.x += F['cx'] - c.x
root.location.y += -F['cz'] - c.y
root.location.z -= mn.z
bpy.context.view_layer.update()
print('FIT box', [round(v, 4) for v in vbox()[0]], [round(v, 4) for v in vbox()[1]])

# ---------------------------------------------------------------- materials


def principled(m):
    if not m or not m.use_nodes:
        return None
    for n in m.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            return n


def setin(n, name, val):
    s = n.inputs[name]
    for l in list(s.links):
        n.id_data.links.remove(l)
    s.default_value = val


mats = {m.name.split('.')[0]: m for m in bpy.data.materials}
for name in L['paint']:  # red paint with a clear coat
    n = principled(mats.get(name))
    if n:
        setin(n, 'Base Color', lin(L['red'])); setin(n, 'Metallic', 0.15); setin(n, 'Roughness', 0.34)
        setin(n, 'Coat Weight', 0.45); setin(n, 'Coat Roughness', 0.14)
for name in L['dark']:  # steel and chrome turned glossy black
    n = principled(mats.get(name))
    if n:
        setin(n, 'Base Color', lin('#121212')); setin(n, 'Metallic', 0.35); setin(n, 'Roughness', 0.27)

for name, rough in (('tyre', 0.85), ('rubber', 0.85), ('seat', 0.62), ('frame', 0.42), ('Material_1', 0.5), ('Material_2', 0.45)):
    n = principled(mats.get(name))  # matte rubber and leather, satin frame, so the paint and chrome read as the glossy parts
    if n:
        setin(n, 'Roughness', rough)
n = principled(mats.get('white_glass'))  # the windshield: clear glass instead of a grey film
if n:
    setin(n, 'Base Color', (1, 1, 1, 1)); setin(n, 'Alpha', 1.0); setin(n, 'Metallic', 0.0); setin(n, 'Roughness', 0.02)
    setin(n, 'Transmission Weight', 1.0); setin(n, 'IOR', 1.5)

# tank logo: projected onto the paint on both sides, centred where the model's own lettering sat
D = dict(L['decal'])
if a.logo_size: D['size'] = a.logo_size
if a.logo_shift: D['shift'] = [float(x) for x in a.logo_shift.split(',')]
at = []
for o in meshes:
    at += faces_with(o, {D['at']})
paint_objs = [o for o in meshes if any(s.material and s.material.name.split('.')[0] == D['on'] for s in o.material_slots)]
bvh = []
for o in paint_objs:
    bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world)
    bvh.append((o, BVHTree.FromBMesh(bm), bm))

dm = bpy.data.materials.new('redz_logo'); dm.use_nodes = True
nt = dm.node_tree; pb = principled(dm)
img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(os.path.join(ROOT, D['img'])); img.extension = 'CLIP'
tint = nt.nodes.new('ShaderNodeMix'); tint.data_type = 'RGBA'; tint.blend_type = 'MULTIPLY'; tint.inputs['Factor'].default_value = 1
nt.links.new(img.outputs['Color'], tint.inputs['A']); tint.inputs['B'].default_value = lin(D['tint'])
nt.links.new(tint.outputs['Result'], pb.inputs['Base Color']); nt.links.new(img.outputs['Alpha'], pb.inputs['Alpha'])
pb.inputs['Roughness'].default_value = D['rough']; pb.inputs['Coat Weight'].default_value = D['coat']

s = D['size']
for sx in (-1, 1):
    pts = [p for p in at if (p.x < 0) == (sx < 0)]
    if not pts:
        continue
    ctr3 = Ti(sum(pts, Vector()) / len(pts)) + Vector(D['shift'])
    org, dirn = T(ctr3 + Vector((sx * 0.3, 0, 0))), T(Vector((-sx, 0, 0)))
    best = None
    for o, t, bm in bvh:
        loc, nrm, fi, dist = t.ray_cast(org, dirn)
        if loc is not None and (best is None or dist < best[3]):
            best = (o, bm, loc, nrm, fi, dist)
    if not best:
        print('decal: no hit', sx); continue
    o, bm, P, N = best[0], best[1], best[2], best[3]
    if N.dot(dirn) > 0:
        N = -N
    p3, n3 = Ti(P), Ti(N).normalized()  # three's lookAt basis, so the logo sits exactly as before
    xa = Vector((0, 1, 0)).cross(n3).normalized(); ya = n3.cross(xa)
    tl = math.radians(a.logo_tilt) * -sx
    xa, ya = xa * math.cos(tl) + ya * math.sin(tl), -xa * math.sin(tl) + ya * math.cos(tl)
    vs, fs, uvs = [], [], []
    bm.faces.ensure_lookup_table()
    for f in bm.faces:
        loc = [Ti(v.co) - p3 for v in f.verts]
        lp = [(l.dot(xa), l.dot(ya), l.dot(n3)) for l in loc]
        # any face that overlaps the logo square (even a big one whose corners lie outside it), deep enough for the tank's curve
        us, vs_, ws = [x[0] for x in lp], [x[1] for x in lp], [x[2] for x in lp]
        if max(us) < -s / 2 or min(us) > s / 2 or max(vs_) < -s / 2 or min(vs_) > s / 2 or min(abs(w) for w in ws) > 0.6 * s:
            continue
        if f.normal.dot(N) < 0.0:
            continue
        base = len(vs)
        vs += [v.co + f.normal * 0.0004 for v in f.verts]
        fs.append(list(range(base, base + len(f.verts))))
        uvs += [(u / s + 0.5, v / s + 0.5) for u, v, w in lp]
    me = bpy.data.meshes.new('logo'); me.from_pydata(vs, [], fs)
    uv = me.uv_layers.new()
    for i, l in enumerate(me.loops):
        uv.data[i].uv = uvs[l.vertex_index]
    me.materials.append(dm)
    for p in me.polygons:
        p.use_smooth = True
    lo = bpy.data.objects.new('logo_%d' % sx, me); scene.collection.objects.link(lo)
    print('decal', sx, len(fs), 'faces')
for _, _, bm in bvh:
    bm.free()

# headlights: the lens glass glows; each lamp is a real spot light aimed down the road
LP = L['lamp']
lampcol = lin(LP['color'])
gm = bpy.data.materials.new('lamp_glass'); gm.use_nodes = True
gn = gm.node_tree.nodes; gn.remove(principled(gm))
em = gn.new('ShaderNodeEmission'); em.inputs['Color'].default_value = lampcol; em.inputs['Strength'].default_value = a.glow
gm.node_tree.links.new(em.outputs[0], gn['Material Output'].inputs['Surface'])
for o in meshes:
    if o.name.split('.')[0] in LP['glass']:
        o.data.materials.clear(); o.data.materials.append(gm)
        o.visible_shadow = False  # let the spot light out through the lens
d3 = Vector(LP['dir']).normalized()
for i, l in enumerate(LP['lamps']):
    sp = bpy.data.lights.new('lamp%d' % i, 'SPOT')
    main = i == 0
    sp.energy = 420 if main else 200
    sp.color = lampcol[:3]
    sp.spot_size = math.radians(56 if main else 40)
    sp.spot_blend = 0.75
    sp.shadow_soft_size = 0.035
    lo = bpy.data.objects.new('lamp%d' % i, sp); scene.collection.objects.link(lo)
    lo.location = T(Vector(l['pos']) + d3 * 0.05)
    lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = T(d3).to_track_quat('-Z', 'Y')
    lo.is_shadow_catcher = a.lamp == 'catcher'

# ---------------------------------------------------------------- world light (fixed in the world)
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = a.sun; sun.angle = math.radians(5); sun.color = (1.0, 0.97, 0.93)
so = bpy.data.objects.new('sun', sun); scene.collection.objects.link(so)
rel = Vector((-0.70, 0.78, 0.71))  # the main light: front-left of the bike, 38 degrees up, so it casts a bike-shaped shadow
so.rotation_mode = 'QUATERNION'; so.rotation_quaternion = (-T(rel)).to_track_quat('-Z', 'Y')

# small highlight strips: thin soft boxes around and above the bike that show only as reflections
# (glossy rays), so the paint and chrome get crisp highlights without lighting the road or the red
if a.spec > 0:
    C = Vector((0.0, 0.13, 0.75))
    for i, (ang, h, ln) in enumerate([(20, 2.4, 1.4), (80, 3.0, 1.0), (140, 2.2, 1.4), (200, 2.8, 1.2), (260, 2.3, 1.4), (320, 3.1, 1.0)]):
        L = bpy.data.lights.new('spec%d' % i, 'AREA'); L.shape = 'RECTANGLE'; L.size = ln; L.size_y = 0.04
        L.energy = 40 * a.spec; L.color = (1.0, 0.98, 0.95); L.use_shadow = False
        o = bpy.data.objects.new('spec%d' % i, L); scene.collection.objects.link(o)
        r = math.radians(ang)
        o.location = C + Vector((3.2 * math.cos(r), 3.2 * math.sin(r), h))
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (C - o.location).to_track_quat('-Z', 'X')
        o.visible_diffuse = False; o.visible_transmission = False; o.visible_volume_scatter = False; o.visible_camera = False

# a procedural studio: soft sky gradient plus large soft boxes, as an equirectangular HDR
EW, EH = 2048, 1024
u = (np.arange(EW) + 0.5) / EW; v = (np.arange(EH) + 0.5) / EH
lon = (u - 0.5) * 2 * np.pi; lat = (v - 0.5) * np.pi
LON, LAT = np.meshgrid(lon, lat)
dx, dy, dz = np.cos(LAT) * np.cos(LON), np.cos(LAT) * np.sin(LON), np.sin(LAT)  # Blender's equirect mapping
env = np.zeros((EH, EW, 3), np.float32)
sky = np.clip(dz, 0, 1)
base = np.where(dz > 0, 0.10 + 0.08 * sky, 0.10 * np.exp(dz * 6))
env += base[..., None] * np.array([1.0, 0.98, 0.95])


def box(az_deg, el_deg, half_w, half_h, rad, col=(1, 1, 1), soft=0.08):
    az, el = math.radians(az_deg), math.radians(el_deg)
    c = np.array([math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)])
    uax = np.array([-math.sin(az), math.cos(az), 0.0])
    vax = np.cross(c, uax)
    dc = dx * c[0] + dy * c[1] + dz * c[2]
    pu = (dx * uax[0] + dy * uax[1] + dz * uax[2]) / np.maximum(dc, 1e-4)
    pv = (dx * vax[0] + dy * vax[1] + dz * vax[2]) / np.maximum(dc, 1e-4)
    tw, th = math.tan(math.radians(half_w)), math.tan(math.radians(half_h))
    m = (dc > 0) * np.clip((1 - np.abs(pu) / tw) / soft, 0, 1) * np.clip((1 - np.abs(pv) / th) / soft, 0, 1)
    env[...] += (m * rad)[..., None] * np.array(col)


# Blender: -y is three's +z (the bike's front). Azimuth 0 = +x (bike's right), 180 = -x (bike's left).
box(0, 88, 48, 28, 0.6, soft=0.35)             # big overhead soft box
box(205, 22, 9, 28, 2.6, soft=0.3)            # tall strip, front-left
box(150, 18, 8, 26, 1.8, (1.0, 0.97, 0.94), soft=0.3)   # strip, rear-left
box(330, 25, 10, 24, 1.4, soft=0.3)            # strip, front-right
box(75, 30, 24, 14, 0.6, soft=0.35)            # broad fill, rear-right
box(-90, 8, 30, 10, 0.4, soft=0.35)            # low panel ahead of the bike
envimg = bpy.data.images.new('studio', EW, EH, float_buffer=True, alpha=True)
px = np.concatenate([env, np.ones((EH, EW, 1), np.float32)], -1)
envimg.pixels.foreach_set(px.ravel())
world = bpy.data.worlds.new('world'); scene.world = world; world.use_nodes = True
wn = world.node_tree.nodes; bg = wn['Background']
et = wn.new('ShaderNodeTexEnvironment'); et.image = envimg
world.node_tree.links.new(et.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 1.0

# the road: dark asphalt under the bike, fading out softly around it (lit for real by the sun, studio and headlights)
# tyres: the model's are low-poly and flat-shaded, so smooth them and round their outline with one subdivision level
tyres = []
for o in meshes:
    names = {sl.material.name.split('.')[0] for sl in o.material_slots if sl.material}
    if names & {'tyre', 'rubber'}:
        with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o], selected_editable_objects=[o]):
            try:
                bpy.ops.mesh.customdata_custom_splitnormals_clear()
            except Exception as e:
                print('normals clear failed', o.name, e)
        for pl in o.data.polygons:
            pl.use_smooth = True
        sm = o.modifiers.new('round', 'SUBSURF'); sm.levels = sm.render_levels = 2; sm.quality = 3
        if 'tyre' in names:
            tyres.append(o)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
lows = []
for o in tyres:
    ev = o.evaluated_get(dg); me = ev.to_mesh()
    lows.append(min((o.matrix_world @ v.co).z for v in me.vertices)); ev.to_mesh_clear()
# the road meets the tyres (they sat ~4.6 cm above z=0, as the fit used bounding boxes); raising the road instead of
# lowering the bike keeps every camera's framing exactly as before. Both tyres touch: the higher one just meets it.
ROAD_Z = (max(lows) + 0.0015) if lows else 0.049
print('TYRES lowest', [round(x, 4) for x in lows], 'road at', round(ROAD_Z, 4))
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, ROAD_Z))  # far wider than the fade, so its edge never shows
ground = bpy.context.active_object; ground.name = 'road'; ground.pass_index = 1
gmat = bpy.data.materials.new('asphalt'); gmat.use_nodes = True
gt = gmat.node_tree; G = gt.nodes.new; GL = gt.links.new; gp = principled(gmat)
tc = G('ShaderNodeTexCoord')
nz = G('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 140; nz.inputs['Detail'].default_value = 10; nz.inputs['Roughness'].default_value = 0.65
GL(tc.outputs['Object'], nz.inputs['Vector'])
vo = G('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 420; GL(tc.outputs['Object'], vo.inputs['Vector'])
ramp = G('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position = 0.25; ramp.color_ramp.elements[0].color = (0.035, 0.034, 0.034, 1)
ramp.color_ramp.elements[1].position = 0.7; ramp.color_ramp.elements[1].color = (0.10, 0.097, 0.093, 1)
GL(nz.outputs['Fac'], ramp.inputs['Fac'])
stone = G('ShaderNodeMapRange'); stone.inputs['From Min'].default_value = 0.0; stone.inputs['From Max'].default_value = 0.08
stone.inputs['To Min'].default_value = 1.0; stone.inputs['To Max'].default_value = 0.0; GL(vo.outputs['Distance'], stone.inputs['Value'])
mixc = G('ShaderNodeMix'); mixc.data_type = 'RGBA'; mixc.blend_type = 'LIGHTEN'
GL(stone.outputs['Result'], mixc.inputs['Factor']); GL(ramp.outputs['Color'], mixc.inputs['A']); mixc.inputs['B'].default_value = (0.14, 0.135, 0.13, 1)
GL(mixc.outputs['Result'], gp.inputs['Base Color'])
rr = G('ShaderNodeMapRange'); rr.inputs['To Min'].default_value = 0.9; rr.inputs['To Max'].default_value = 1.0
gp.inputs['Specular IOR Level'].default_value = 0.08  # matte: dry asphalt, no wet sheen
GL(nz.outputs['Fac'], rr.inputs['Value']); GL(rr.outputs['Result'], gp.inputs['Roughness'])
bump = G('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.6; bump.inputs['Distance'].default_value = 0.002
GL(nz.outputs['Fac'], bump.inputs['Height']); GL(bump.outputs['Normal'], gp.inputs['Normal'])
# soft elliptical fade around the bike, stretched along its length and a little toward the front (where the headlights land)
sep_ = G('ShaderNodeSeparateXYZ'); GL(tc.outputs['Object'], sep_.inputs['Vector'])
def gm(op, x, y=None):
    n = G('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((x, y)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: GL(v, n.inputs[k])
    return n.outputs[0]
ex = gm('DIVIDE', sep_.outputs['X'], 1.9)
ey = gm('DIVIDE', gm('ADD', sep_.outputs['Y'], 0.95), 3.5)
rad = gm('SQRT', gm('ADD', gm('MULTIPLY', ex, ex), gm('MULTIPLY', ey, ey)))
fadeg = G('ShaderNodeMapRange'); fadeg.interpolation_type = 'SMOOTHSTEP'
fadeg.inputs['From Min'].default_value = 0.45; fadeg.inputs['From Max'].default_value = 1.0
fadeg.inputs['To Min'].default_value = 1.0; fadeg.inputs['To Max'].default_value = 0.0
GL(rad, fadeg.inputs['Value'])
# past the fade the road is simply not there (a hard, noise-free cut), so nothing far off shows through the windshield
inside = gm('LESS_THAN', rad, 1.03)
mixs = G('ShaderNodeMixShader'); tr = G('ShaderNodeBsdfTransparent')
outn = [n for n in gt.nodes if n.type == 'OUTPUT_MATERIAL'][0]
GL(inside, mixs.inputs['Fac']); GL(tr.outputs[0], mixs.inputs[1]); GL(gp.outputs[0], mixs.inputs[2]); GL(mixs.outputs[0], outn.inputs['Surface'])
# the fade itself is applied in the compositor (a clean fade, no transparency noise): gmask = road coverage, gfade = coverage x fade
aov = G('ShaderNodeOutputAOV'); aov.aov_name = 'gfade'; GL(gm('MULTIPLY', fadeg.outputs['Result'], inside), aov.inputs['Value'])
aov2 = G('ShaderNodeOutputAOV'); aov2.aov_name = 'gmask'; GL(inside, aov2.inputs['Value'])
ground.data.materials.append(gmat)

# ---------------------------------------------------------------- render settings
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, a.pct
r.film_transparent = True
cy.film_transparent_glass = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
cy.samples = 6 if a.alpha_only else a.samples
cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.01
cy.use_denoising = not a.alpha_only
cy.denoiser = 'OPENIMAGEDENOISE'
if cy.device == 'GPU':  # keep the denoiser and the compositor on the GPU too, so it never waits on the CPU
    for obj, attr in ((cy, 'denoising_use_gpu'), (scene.render, 'compositor_device')):
        try:
            setattr(obj, attr, True if attr == 'denoising_use_gpu' else 'GPU')
        except Exception as e:
            print('could not set', attr, e)
cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces, cy.transmission_bounces = 10, 3, 4, 8
cy.transparent_max_bounces = 8
cy.caustics_reflective = cy.caustics_refractive = False
cy.blur_glossy = 0.5
scene.view_settings.view_transform = a.view
try:
    scene.view_settings.look = a.look
except Exception:
    scene.view_settings.look = 'None'
scene.view_settings.exposure = a.exposure

vl = scene.view_layers[0]
vl.use_pass_object_index = True
for nm in ('gfade', 'gmask'):
    av = vl.aovs.add(); av.name = nm; av.type = 'VALUE'

# compositor: headlight glow, the road faded toward the frame edges, and alpha that keeps the glow
scene.use_nodes = True
tree = scene.node_tree
for n in list(tree.nodes):
    tree.nodes.remove(n)
N_ = tree.nodes.new; Lk = tree.links.new
rl = N_('CompositorNodeRLayers')
comp = N_('CompositorNodeComposite')


def mnode(op, x, y=None, clamp=False):
    n = N_('CompositorNodeMath'); n.operation = op; n.use_clamp = clamp
    for k, val in enumerate((x, y)):
        if val is None:
            continue
        if isinstance(val, (int, float)):
            n.inputs[k].default_value = val
        else:
            Lk(val, n.inputs[k])
    return n.outputs[0]


if a.alpha_only:
    Lk(rl.outputs['Image'], comp.inputs['Image'])
else:
    gl = N_('CompositorNodeGlare'); Lk(rl.outputs['Image'], gl.inputs['Image'])
    gl.glare_type = 'FOG_GLOW'
    for k, v in (('threshold', 1.5), ('mix', -0.2), ('size', 8), ('quality', 'HIGH')):
        try: setattr(gl, k, v)
        except Exception: pass
    for k, v in (('Highlights Threshold', 1.5), ('Threshold', 1.5), ('Strength', 0.9), ('Size', 0.7)):
        if k in gl.inputs: gl.inputs[k].default_value = v
    # where the road is seen, fade it near the frame edges so it never ends in a hard line
    bm_ = N_('CompositorNodeBoxMask')
    if 'Size' in bm_.inputs:
        bm_.inputs['Size'].default_value = (0.84, 0.74 * H / W)  # y is measured in widths
        bm_.inputs['Position'].default_value = (0.5, 0.5)
    else:
        bm_.width, bm_.height = 0.84, 0.74
    bl_ = N_('CompositorNodeBlur'); bl_.filter_type = 'GAUSS'
    px_ = 0.12 * W * a.pct / 100
    if 'Size' in bl_.inputs and bl_.inputs['Size'].type == 'VECTOR':
        bl_.inputs['Size'].default_value = (px_, px_)
    else:
        bl_.use_relative = True; bl_.factor_x = bl_.factor_y = 12
    Lk(bm_.outputs['Mask'], bl_.inputs['Image'])
    fade = bl_.outputs['Image']
    idm = N_('CompositorNodeIDMask'); idm.index = 1; idm.use_antialiasing = True
    if 'Index' in idm.inputs: idm.inputs['Index'].default_value = 1
    if 'Anti-Alias' in idm.inputs: idm.inputs['Anti-Alias'].default_value = True
    Lk(rl.outputs['IndexOB'], idm.inputs[0])
    # only the road's share of each pixel is faded: g = the road's own fade (AOV divided by its coverage),
    # keep = 1 - coverage * (1 - g) / alpha. No pale outline round the bike, no line where the road plane ends.
    cov = rl.outputs['gmask']
    g = mnode('MULTIPLY', mnode('MINIMUM', mnode('DIVIDE', rl.outputs['gfade'], mnode('MAXIMUM', cov, 0.0001)), 1.0), fade)
    keep = mnode('SUBTRACT', 1.0, mnode('DIVIDE', mnode('MULTIPLY', cov, mnode('SUBTRACT', 1.0, g)), mnode('MAXIMUM', rl.outputs['Alpha'], 0.0001)), clamp=True)
    sc = N_('CompositorNodeSeparateColor'); Lk(gl.outputs['Image'], sc.inputs['Image'])
    ch = [mnode('MULTIPLY', sc.outputs[k], keep) for k in ('Red', 'Green', 'Blue', 'Alpha')]
    amax = mnode('MINIMUM', mnode('MAXIMUM', mnode('MAXIMUM', ch[0], ch[1]), mnode('MAXIMUM', ch[2], ch[3])), 1.0)
    # Blender colour-manages premultiplied pixels, which brightens anything half transparent. So the colour is saved
    # straight (un-premultiplied) and opaque through the view transform, the alpha is saved raw, and the two are merged.
    den = mnode('MAXIMUM', amax, 0.0001)
    c2 = N_('CompositorNodeCombineColor')
    for k in range(3):
        Lk(mnode('MINIMUM', mnode('DIVIDE', ch[k], den), 64.0), c2.inputs[k])
    c2.inputs[3].default_value = 1.0
    Lk(c2.outputs[0], comp.inputs['Image'])
    fo = N_('CompositorNodeOutputFile'); fo.base_path = os.path.join(OUT, '_alpha')
    fo.format.file_format = 'PNG'; fo.format.color_mode = 'BW'; fo.format.color_depth = '8'
    fo.format.color_management = 'OVERRIDE'
    fo.format.view_settings.view_transform = 'Raw' if 'Raw' in [i.identifier for i in fo.format.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    fo.file_slots[0].path = 'a_'
    Lk(amax, fo.inputs[0])
    if a.debug_fade:
        Lk(keep, comp.inputs['Image'])


def merge(name):
    """Straight colour from the view-transformed render, alpha from the raw alpha pass."""
    import glob
    cp = os.path.join(OUT, '_alpha', '_c.png')
    ap_ = sorted(glob.glob(os.path.join(OUT, '_alpha', 'a_*.png')))[-1]
    ci, ai = bpy.data.images.load(cp), bpy.data.images.load(ap_)
    w_, h_ = ci.size
    c = np.empty(w_ * h_ * 4, np.float32); ci.pixels.foreach_get(c); c = c.reshape(-1, 4)
    al = np.empty(w_ * h_ * 4, np.float32); ai.pixels.foreach_get(al); al = al.reshape(-1, 4)
    c[:, 3] = al[:, 0]
    out = bpy.data.images.new('out_' + name, w_, h_, alpha=True)
    out.pixels.foreach_set(c.ravel())
    out.filepath_raw = os.path.join(OUT, name + '.png'); out.file_format = 'PNG'; out.save()
    for im in (ci, ai, out):
        bpy.data.images.remove(im)
    os.remove(cp); os.remove(ap_)


# ---------------------------------------------------------------- cameras
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); scene.collection.objects.link(co); scene.camera = co
cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; cam.clip_start = 0.05; cam.clip_end = 100
if a.save_blend:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.save_blend))

only = set(x for x in a.only.split(',') if x)
for f in job['frames']:
    if only and f['name'] not in only:
        continue
    t0 = time.time()
    az, el = math.radians(f['az']), math.radians(f['el'])
    t3 = Vector((f['tx'], f['ty'], f['tz'])); d = f['dist']
    p3 = Vector((t3.x - d * math.cos(el) * math.cos(az), t3.y + d * math.sin(el), t3.z + d * math.cos(el) * math.sin(az)))
    co.location = T(p3)
    co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = (T(t3) - T(p3)).to_track_quat('-Z', 'Y')
    aspect = W / H
    cr = f.get('crop')
    vfov = math.radians(f['fov'])
    hfov = 2 * math.atan(math.tan(vfov / 2) * aspect)
    ox, oy = f.get('ox', 0), f.get('oy', 0)
    if cr:  # a W x H window of the 1600 x 1068 frame rendered cr.s times larger
        s_ = cr['s']; FW, FH = 1600 * s_, 1068 * s_
        hfov = 2 * math.atan(math.tan(vfov / 2) * 1600 / 1068 * W / FW)
        x0, y0 = -ox * FW + cr['x'] * s_, -oy * FH + cr['y'] * s_
        cam.shift_x = a.shift * (x0 + W / 2 - FW / 2) / W
        cam.shift_y = -a.shift * (y0 + H / 2 - FH / 2) / W
    else:
        cam.shift_x = -a.shift * ox
        cam.shift_y = a.shift * oy * (H / W)
    cam.lens = 18 / math.tan(hfov / 2)
    if a.alpha_only:
        r.filepath = os.path.join(OUT, f['name'] + '.png')
        bpy.ops.render.render(write_still=True)
    else:
        r.filepath = os.path.join(OUT, '_alpha', '_c.png'); r.image_settings.color_mode = 'RGB'
        bpy.ops.render.render(write_still=True)
        merge(f['name'])
    print('FRAME', f['name'], '%.1f s' % (time.time() - t0), flush=True)
