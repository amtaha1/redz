# Renders the Services ring (four thin red R-E-D-Z blocks in a ring) turning one full 360 degrees.
# Brief: services/BLENDER.md. Run headless from the repo root:
#   Blender -b -P services/blender/render_services.py -- [--only v000,v015,v030] [--samples 128] [--out services/frames] [--pct 100]
#
# Units: 100 CSS px = 1 Blender unit. Blender is Y up (the page's y points down), +Z toward the camera.
# The page turns the ring with rotateX(-16deg) rotateY(ry). Here the ring spins about the vertical (ry) and the
# camera takes the fixed tilt (raised 16 degrees, looking down), which is the same view. The lights and the floor
# stay still, so the highlights slide over the faces as the ring turns.
#
# Frame vNNN has the ring at ry = -3 * NNN degrees. Each frame is 1400 x 1400 px, transparent, the ring's centre
# in the middle, covering FIELD x FIELD CSS px at the ring's centre (see services/frames/frames.json).
import bpy, sys, math, os, json, time, argparse
from mathutils import Vector, Matrix

ap = argparse.ArgumentParser()
ap.add_argument('--only', default='')
ap.add_argument('--samples', type=int, default=128)
ap.add_argument('--out', default='')
ap.add_argument('--pct', type=int, default=100)
ap.add_argument('--device', default='GPU')
ap.add_argument('--frames', type=int, default=120)
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(a.out or os.path.join(HERE, '..', 'frames'))
os.makedirs(OUT, exist_ok=True)
SIZE = 1400          # px
FIELD = 720          # CSS px across the frame at the ring's centre
DIST = 12.0          # camera distance: the page's perspective (1500px) over the ring's desktop scale (about 1.25)
TILT = -16.0         # the page's rotateX
RADIUS = 1.5         # translateZ(150px)
DEPTH = 0.8          # .rz-thin: 80 px deep

# letter faces: the clip-path strings of .rz-kr/.rz-ke/.rz-kd/.rz-kz (y down). The back faces on the page
# (.rz-krb etc.) are their mirror images, which is what a letter cut right through looks like from behind.
PATHS = {
    'R': "M0 200L111.21 200L54.71 114.52L67.64 114.52L124.14 200L200 200L200 116.13L161.44 116.13L161.44 105.64L200 105.64L200 0L0 0ZM56.5 58.06L56.5 47.58L153.36 47.58L153.36 58.06Z",
    'E': "M0 200L200 200L200 140.32L54.71 140.32L54.71 129.84L167.71 129.84L167.71 70.16L54.71 70.16L54.71 59.68L200 59.68L200 0L0 0Z",
    'D': "M0 200L145.29 200L200 150.81L200 49.19L145.29 0L0 0ZM91.03 158.06L91.03 41.93L102.69 41.93L102.69 158.06Z",
    'Z': "M0 200L200 200L200 112.5L46.64 163.31L46.64 152.34L200 101.54L200 0L0 0L0 87.5L151.57 36.69L151.57 47.65L0 98.46Z",
}
ORDER = 'REDZ'


def loops(d):
    out, cur = [], []
    for tok in d.replace('M', ' M ').replace('L', ' L ').replace('Z', ' Z ').split():
        if tok in ('M', 'L'):
            continue
        if tok == 'Z':
            out.append(cur); cur = []; continue
        cur.append(float(tok))
    return [[(c[i], c[i + 1]) for i in range(0, len(c), 2)] for c in out]


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
cy = scene.cycles
cy.device = 'CPU'
if a.device == 'GPU':
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL'):
        try:
            prefs.compute_device_type = kind; prefs.get_devices()
            if any(d.type == kind for d in prefs.devices):
                for d in prefs.devices: d.use = d.type == kind
                cy.device = 'GPU'; break
        except Exception:
            pass
print('RENDER DEVICE', cy.device)

# ---------------------------------------------------------------- material: glossy painted #C60000, deeper red slot walls
mat = bpy.data.materials.new('red'); mat.use_nodes = True
nt = mat.node_tree; N = nt.nodes.new; Lk = nt.links.new
for n in list(nt.nodes): nt.nodes.remove(n)
outn = N('ShaderNodeOutputMaterial')
bsdf = N('ShaderNodeBsdfPrincipled')
bsdf.inputs['Roughness'].default_value = 0.3
bsdf.inputs['Coat Weight'].default_value = 0.6; bsdf.inputs['Coat Roughness'].default_value = 0.06
Lk(bsdf.outputs[0], outn.inputs['Surface'])


def M(op, x, y=None):
    n = N('ShaderNodeMath'); n.operation = op
    for k, v in enumerate((x, y)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[k].default_value = v
        else: Lk(v, n.inputs[k])
    return n.outputs[0]


tc = N('ShaderNodeTexCoord')
nsep = N('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Normal'], nsep.inputs[0])          # block-local normal
psep = N('ShaderNodeSeparateXYZ'); Lk(tc.outputs['Object'], psep.inputs[0])          # block-local position
front = M('GREATER_THAN', M('ABSOLUTE', nsep.outputs['Z']), 0.5)
outer = M('GREATER_THAN', M('MAXIMUM', M('ABSOLUTE', psep.outputs['X']), M('ABSOLUTE', psep.outputs['Y'])), 0.985)
slot = M('SUBTRACT', 1.0, M('MAXIMUM', front, outer))                                # 1 on the walls inside the slots
mix = N('ShaderNodeMix'); mix.data_type = 'RGBA'
Lk(slot, mix.inputs['Factor'])
mix.inputs['A'].default_value = lin('#C60000'); mix.inputs['B'].default_value = lin('#5A0000')
Lk(mix.outputs['Result'], bsdf.inputs['Base Color'])

# ---------------------------------------------------------------- the ring
ring = bpy.data.objects.new('ring', None); scene.collection.objects.link(ring)
for i, name in enumerate(ORDER):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = DEPTH / 2
    for lp in loops(PATHS[name]):
        sp = cu.splines.new('POLY'); sp.points.add(len(lp) - 1)
        for j, (x, y) in enumerate(lp):
            sp.points[j].co = ((x - 100) / 100, -(y - 100) / 100, 0, 1)
        sp.use_cyclic_u = True
    co = bpy.data.objects.new(name + '_c', cu); scene.collection.objects.link(co)
    bpy.context.view_layer.objects.active = co; co.select_set(True)
    bpy.ops.object.convert(target='MESH'); ob = bpy.context.view_layer.objects.active; co.select_set(False)
    ob.name = 'block_' + name
    ob.data.materials.append(mat)
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width = 0.01; bv.segments = 3; bv.limit_method = 'ANGLE'
    bv.angle_limit = math.radians(30); bv.harden_normals = True
    ob.parent = ring
    # rotateY(90deg * i) translateZ(150px); CSS rotateY maps to the same Blender Y turn once y is flipped
    ob.matrix_basis = Matrix.Rotation(math.radians(90 * i), 4, 'Y') @ Matrix.Translation((0, 0, RADIUS))

# ---------------------------------------------------------------- floor (shadow only, 150 px below the centre), camera, lights
FLOOR_Y = -1.5
fl = bpy.data.meshes.new('floor'); fl.from_pydata([(-20, FLOOR_Y, -20), (20, FLOOR_Y, -20), (20, FLOOR_Y, 20), (-20, FLOOR_Y, 20)], [], [(0, 3, 2, 1)])
floor = bpy.data.objects.new('floor', fl); scene.collection.objects.link(floor)
floor.is_shadow_catcher = True

cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); scene.collection.objects.link(cam)
scene.camera = cam
cam_d.sensor_fit = 'HORIZONTAL'; cam_d.sensor_width = 36
cam_d.lens = 18 / ((FIELD / 200) / DIST)
cam_d.clip_start = 1; cam_d.clip_end = 100
el = math.radians(-TILT)
cam.location = Vector((0, DIST * math.sin(el), DIST * math.cos(el)))
f = (-cam.location).normalized(); rt = f.cross(Vector((0, 1, 0))).normalized(); up = rt.cross(f)
cam.matrix_world = Matrix.Translation(cam.location) @ Matrix((rt, up, -f)).transposed().to_4x4()   # Y is up here
# shallow focus on the front of the ring: the near blocks sharp, the far side soft
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 0.25
cam_d.dof.focus_distance = (cam.location - Vector((0, 0, RADIUS + DEPTH / 2))).length


def area(name, loc, power, size, color, target=Vector((0, 0, 0))):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = power; L.size = size; L.color = color
    o = bpy.data.objects.new(name, L); scene.collection.objects.link(o)
    o.location = loc; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (target - Vector(loc)).to_track_quat('-Z', 'Y')
    return o


area('key', (-4.3, 9.4, 7.9), 430, 2.5, (1, 0.97, 0.93))      # the page's light direction: high, front, upper left
area('fill', (8, 1, 7), 45, 6.0, (0.9, 0.93, 1.0))           # gentle fill from the right
area('rim', (4, 6, -8), 1000, 3.0, (1, 0.45, 0.3))            # warm rim from behind, top right, where the page's red glow sits
# reflection-only strips: crisp gloss lines on the paint that light nothing else
for k, (loc, ln) in enumerate((((-5, 5, 9), 6), ((6, 7, 6), 5), ((0, 10, 2), 7))):
    s_ = area('strip%d' % k, loc, 260, 1.0, (1, 1, 1)); s_.data.shape = 'RECTANGLE'; s_.data.size = ln; s_.data.size_y = 0.12
    s_.visible_diffuse = False; s_.visible_camera = False; s_.data.use_shadow = False
w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.006, 0.005, 0.005, 1)

# ---------------------------------------------------------------- render settings
r = scene.render
r.resolution_x = r.resolution_y = SIZE; r.resolution_percentage = a.pct
r.film_transparent = True
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
cy.samples = a.samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.01
cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'
if cy.device == 'GPU':
    try: cy.denoising_use_gpu = True
    except Exception: pass
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'

# ---------------------------------------------------------------- frames
names = ['v%03d' % i for i in range(a.frames)]
only = set(x for x in a.only.split(',') if x)
step = 360.0 / a.frames
meta = {'size': SIZE, 'field_css_px': FIELD, 'camera_distance_css_px': DIST * 100, 'rx': TILT,
        'ry_per_frame': -step, 'frames': []}
for i, name in enumerate(names):
    ry = -step * i
    meta['frames'].append({'name': name, 'ry': round(ry, 3)})
    if only and name not in only:
        continue
    t0 = time.time()
    ring.rotation_mode = 'XYZ'; ring.rotation_euler = (0, math.radians(ry), 0)
    # focus on the front face of the block nearest the camera
    fronts = [Matrix.Rotation(math.radians(ry + 90 * k), 3, 'Y') @ Vector((0, 0, RADIUS + DEPTH / 2)) for k in range(4)]
    cam_d.dof.focus_distance = min((cam.location - v).length for v in fronts)
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('FRAME %s ry=%.1f %.1f s' % (name, ry, time.time() - t0), flush=True)

json.dump(meta, open(os.path.join(OUT, 'frames.json'), 'w'), indent=1)
