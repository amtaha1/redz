# Renders the hero mark (the four R-E-D-Z blocks) as solid lit blocks, matching the page's motion.
# Brief: hero/BLENDER.md. Run headless from the repo root:
#   Blender -b -P hero/blender/render_hero.py -- [--only h000,h075,h149] [--samples 128] [--out hero/frames] [--pct 100]
#
# Units: 100 CSS px = 1 Blender unit. Blender here is Y up (the page's y points down), +Z toward the camera.
# The page turns the whole mark with rotateX(rx) rotateY(ry). Here the blocks spin about the vertical (ry) on a
# floor that stays put, and the camera takes the rx tilt instead (looking down 24 degrees, levelling to 0), which
# is the same view. The lights are fixed to the floor, so highlights slide over the blocks as they turn.
#
# Each frame is 1400 x 1400 px, transparent, the mark's centre in the middle. The frame covers FIELD x FIELD CSS px
# at the mark's centre plane (see hero/frames/frames.json, written next to the frames).
import bpy, sys, math, os, json, time, argparse
from mathutils import Vector, Matrix, Euler, Quaternion

ap = argparse.ArgumentParser()
ap.add_argument('--only', default='')
ap.add_argument('--samples', type=int, default=128)
ap.add_argument('--out', default='')
ap.add_argument('--pct', type=int, default=100)
ap.add_argument('--device', default='GPU')
ap.add_argument('--frames', type=int, default=300)
ap.add_argument('--check', action='store_true', help='only test every frame for overlaps and the safe area')
a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else [])

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.abspath(a.out or os.path.join(HERE, '..', 'frames'))
os.makedirs(OUT, exist_ok=True)
SIZE = 2000          # px
FIELD = 1300         # CSS px across the frame at the mark's centre plane (room for the scattered start)
DIST = 17.0          # camera distance from the mark's centre (1700 CSS px, as the brief suggests)
P_END = 0.83         # the moment the blocks join and the page switches to the flat red mark

# ---------------------------------------------------------------- the page's motion (_s_hero)
def cl(v, lo, hi): return max(lo, min(hi, v))
def ss(a_, b_, v):
    t = cl((v - a_) / (b_ - a_), 0, 1); return t * t * (3 - 2 * t)
def eio(t): return 4 * t * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2
def lerp(a_, b_, t): return a_ + (b_ - a_) * t

def back(t): return 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2      # the page's overshoot ease


def motion(p):
    """The formation: tilt and turn (camera takes the tilt), closing gap, red blend, shadow fade."""
    b = eio(ss(0.36, 0.72, p))
    rx = lerp(-24, 0, b)
    ry = lerp(-34, 0, b) + 80 * (1 - eio(ss(0, 0.72, p)))       # a slow quarter turn that settles to straight on
    gp = lerp(105.5, 99.6, eio(ss(0.74, 0.83, p)))
    red = eio(ss(0.74, 0.83, p))                                  # satin near-black -> brand red as they close up
    shadow = 1 - ss(0.04, 0.3, p)                                 # the page fades its ground shadow the same way
    return rx, ry, gp, red, shadow, b


# The flight (hero/BLENDER.md, "The motion the user wants" and "Second pass"). CSS px, y down, +z toward the
# camera, relative to the mark's centre. Each block starts apart, in its own lane of height and depth, tumbles in
# along a curve that stays on its own side of the mark, and only in the last part of its window closes into its slot
# from in front and slightly outside, already square, so it never passes through a block that has landed.
# They come one at a time: Z, then R, then E, then D.
ORDER = 'REDZ'
MX = {'R': -1, 'E': 1, 'D': -1, 'Z': 1}; MY = {'R': -1, 'E': -1, 'D': 1, 'Z': 1}
START = {   # start position, start rotation (deg about X, Y, Z), tumble axis, flight window in p
    'Z': ((235, 195, 160), (-32, -138, -16), (-1, 0.5, 0.2), (0.00, 0.30)),    # low-right, near: lands first
    'R': ((-250, -215, -120), (38, -62, 18), (1, 0.4, 0), (0.10, 0.40)),       # up-left, mid
    'E': ((255, -230, -620), (-46, 118, -28), (0.2, 1, 0.3), (0.20, 0.50)),    # up-right, far
    'D': ((-285, 250, -460), (64, 42, 40), (0.6, -0.3, 1), (0.30, 0.60)),      # low-left, far
}
LAND = 0.82          # the share of each window spent flying; the rest closes into the slot
FRONT = 230          # the slot is approached from this far in front (z) ...
SIDE = 45            # ... and this far outside the mark, along the block's own diagonal


def euler_q(d):
    return Euler([math.radians(v) for v in d], 'XYZ').to_quaternion()


def flight(p, nm, gp):
    pos0, rot0, axis, (t0, t1) = START[nm]
    i = ORDER.index(nm)
    u = cl((p - t0) / (t1 - t0), 0, 1)
    drift = Vector((12 * math.sin(p * 11 + i * 1.7), 9 * math.cos(p * 9 + i), 14 * math.sin(p * 7 + i * 2.3)))
    S = Vector(pos0) + drift * (1 - ss(0, 0.3, u))
    H = Vector((MX[nm] * gp, MY[nm] * gp, 0))
    dirv = Vector((MX[nm], MY[nm], 0)).normalized()
    A = H + dirv * SIDE + Vector((0, 0, FRONT))                      # in front of the slot, a little outside it
    if u < LAND:
        w = eio(u / LAND)
        C = (S + A) / 2 + dirv * 90 + Vector((0, 0, 60))            # bow outward on the block's own side
        pos = (1 - w) ** 2 * S + 2 * (1 - w) * w * C + w * w * A
        e = eio(min(1.0, u / (LAND * 0.92)))                          # square before the final approach
        k = 1 - w                                                     # while flying, the start is held in view space
    else:
        v = (u - LAND) / (1 - LAND); b = back(v)                    # settles with a small overshoot, in depth only
        pos = Vector((H.x + dirv.x * SIDE * (1 - min(1, b)), H.y + dirv.y * SIDE * (1 - min(1, b)), FRONT * (1 - b)))
        e = 1.0; k = 0.0
    q = euler_q(rot0).slerp(Quaternion(), e)
    q = Quaternion(Vector(axis).normalized(), math.radians(360 * (1 - e))) @ q
    return pos, q, u, k


def box_overlap(c1, R1, c2, R2, h=0.985):
    """Separating-axis test for two cubes of half-size h (Blender units); True if they intersect."""
    A = [R1.col[k] for k in range(3)]; B = [R2.col[k] for k in range(3)]
    t = c2 - c1
    axes = A + B + [a.cross(b) for a in A for b in B]
    for ax in axes:
        if ax.length < 1e-9:
            continue
        ax = ax.normalized()
        ra = sum(h * abs(a.dot(ax)) for a in A); rb = sum(h * abs(b.dot(ax)) for b in B)
        if abs(t.dot(ax)) > ra + rb:
            return False
    return True

# ---------------------------------------------------------------- letter faces (clip-path strings of .rz-kr/.rz-ke/.rz-kd/.rz-kz)
PATHS = {
    'R': "M0 200L111.21 200L54.71 114.52L67.64 114.52L124.14 200L200 200L200 116.13L161.44 116.13L161.44 105.64L200 105.64L200 0L0 0ZM56.5 58.06L56.5 47.58L153.36 47.58L153.36 58.06Z",
    'E': "M0 200L200 200L200 140.32L54.71 140.32L54.71 129.84L167.71 129.84L167.71 70.16L54.71 70.16L54.71 59.68L200 59.68L200 0L0 0Z",
    'D': "M0 200L145.29 200L200 150.81L200 49.19L145.29 0L0 0ZM91.03 158.06L91.03 41.93L102.69 41.93L102.69 158.06Z",
    'Z': "M0 200L200 200L200 112.5L46.64 163.31L46.64 152.34L200 101.54L200 0L0 0L0 87.5L151.57 36.69L151.57 47.65L0 98.46Z",
}
LAYOUT = {'R': (-1, -1), 'E': (1, -1), 'D': (-1, 1), 'Z': (1, 1)}    # CSS signs: R top-left ... Z bottom-right


def loops(d):
    out, cur = [], []
    for tok in d.replace('M', ' M ').replace('L', ' L ').replace('Z', ' Z ').split():
        if tok in ('M', 'L'):
            continue
        if tok == 'Z':
            out.append(cur); cur = []; continue
        cur.append(float(tok))
    return [[(c[i], c[i + 1]) for i in range(0, len(c), 2)] for c in out]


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


def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1.0,)


# ---------------------------------------------------------------- material: satin charcoal, blending to a flat #C60000
mat = bpy.data.materials.new('block'); mat.use_nodes = True
nt = mat.node_tree; N = nt.nodes.new; Lk = nt.links.new
for n in list(nt.nodes): nt.nodes.remove(n)
outn = N('ShaderNodeOutputMaterial')
dark = N('ShaderNodeBsdfPrincipled')
dark.inputs['Base Color'].default_value = (0.012, 0.012, 0.013, 1)
dark.inputs['Roughness'].default_value = 0.38
dark.inputs['Coat Weight'].default_value = 0.35; dark.inputs['Coat Roughness'].default_value = 0.22
lit_red = N('ShaderNodeBsdfPrincipled')            # the red half-way through, still lit
lit_red.inputs['Base Color'].default_value = lin('#C60000')
lit_red.inputs['Roughness'].default_value = 0.4
# the end: the page's own flat red mark (_light with fx = 0): faces #C60000, the extruded sides in deeper reds set
# by which way they face the page's light, the letter-slot walls deeper still, so the letters stay readable
flat = N('ShaderNodeEmission'); flat.inputs['Strength'].default_value = 1.0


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
dot = N('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
Lk(tc.outputs['Normal'], dot.inputs[0]); dot.inputs[1].default_value = (-0.33, 0.72, 0.61)   # page light B, y flipped
v = dot.outputs['Value']
s_ = M('ADD', 0.66, M('MULTIPLY', v, M('ADD', 0.3, M('MULTIPLY', 0.26, M('GREATER_THAN', v, 0.0)))))
front = M('GREATER_THAN', M('ABSOLUTE', nsep.outputs['Z']), 0.5)
outer = M('GREATER_THAN', M('MAXIMUM', M('ABSOLUTE', psep.outputs['X']), M('ABSOLUTE', psep.outputs['Y'])), 0.985)
n3 = M('MAXIMUM', front, M('ADD', 0.45, M('MULTIPLY', 0.55, outer)))                  # slot walls 0.45, the rest 1
s_ = M('MULTIPLY', s_, n3)
side = M('ADD', 0.56, M('MULTIPLY', 0.44, front))
rr = M('MULTIPLY', M('MINIMUM', 1.0, M('MULTIPLY', s_, 198 / 255)), side)
gg = M('MULTIPLY', M('MULTIPLY', M('MAXIMUM', 0.0, M('SUBTRACT', s_, 1.0)), 150 / 255), side)


def to_lin(c):
    return M('POWER', M('DIVIDE', M('ADD', c, 0.055), 1.055), 2.4)


comb = N('ShaderNodeCombineColor'); Lk(to_lin(rr), comb.inputs[0]); gl = to_lin(gg)
Lk(gl, comb.inputs[1]); Lk(gl, comb.inputs[2]); Lk(comb.outputs[0], flat.inputs['Color'])
m1 = N('ShaderNodeMixShader'); m2 = N('ShaderNodeMixShader')
k1 = N('ShaderNodeValue'); k1.name = 'red'           # 0..1, set per frame
k2 = N('ShaderNodeValue'); k2.name = 'flat'
Lk(k1.outputs[0], m1.inputs[0]); Lk(dark.outputs[0], m1.inputs[1]); Lk(lit_red.outputs[0], m1.inputs[2])
Lk(k2.outputs[0], m2.inputs[0]); Lk(m1.outputs[0], m2.inputs[1]); Lk(flat.outputs[0], m2.inputs[2])
Lk(m2.outputs[0], outn.inputs['Surface'])

# ---------------------------------------------------------------- the four blocks
mark = bpy.data.objects.new('mark', None); scene.collection.objects.link(mark)
blocks = {}
for name, d in PATHS.items():
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = 1.0
    for lp in loops(d):
        sp = cu.splines.new('POLY'); sp.points.add(len(lp) - 1)
        for i, (x, y) in enumerate(lp):
            sp.points[i].co = ((x - 100) / 100, -(y - 100) / 100, 0, 1)
        sp.use_cyclic_u = True
    co = bpy.data.objects.new(name + '_c', cu); scene.collection.objects.link(co)
    bpy.context.view_layer.objects.active = co; co.select_set(True)
    bpy.ops.object.convert(target='MESH'); ob = bpy.context.view_layer.objects.active; co.select_set(False)
    ob.name = 'block_' + name
    ob.data.materials.append(mat)
    bv = ob.modifiers.new('bevel', 'BEVEL'); bv.width = 0.012; bv.segments = 3; bv.limit_method = 'ANGLE'
    bv.angle_limit = math.radians(30); bv.harden_normals = True
    ob.data.shade_smooth() if hasattr(ob.data, 'shade_smooth') else None
    ob.parent = mark; ob.pass_index = 2
    blocks[name] = ob

# ---------------------------------------------------------------- floor (shadow only), camera, lights, world
FLOOR_Y = -3.3
fl = bpy.data.meshes.new('floor'); fl.from_pydata([(-20, FLOOR_Y, -20), (20, FLOOR_Y, -20), (20, FLOOR_Y, 20), (-20, FLOOR_Y, 20)], [], [(0, 3, 2, 1)])
floor = bpy.data.objects.new('floor', fl); scene.collection.objects.link(floor)
floor.is_shadow_catcher = True; floor.pass_index = 1

cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); scene.collection.objects.link(cam)
scene.camera = cam
cam_d.sensor_fit = 'HORIZONTAL'; cam_d.sensor_width = 36
cam_d.lens = 18 / ((FIELD / 200) / DIST)           # FIELD css px across at the centre plane, DIST away
cam_d.clip_start = 1; cam_d.clip_end = 100
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 0.1   # f/1.8 look at this (large) scene scale


def area(name, loc, power, size, color, target=Vector((0, 0, 0))):
    L = bpy.data.lights.new(name, 'AREA'); L.energy = power; L.size = size; L.color = color
    o = bpy.data.objects.new(name, L); scene.collection.objects.link(o)
    o.location = loc; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (target - Vector(loc)).to_track_quat('-Z', 'Y')
    return o


area('key', (-4.3, 9.4, 7.9), 1300, 4.0, (1, 0.97, 0.93))    # the page's own light (B = -0.33, -0.72, 0.61): high, front, upper left
area('fill', (8, 2, 6), 120, 6.0, (0.85, 0.9, 1.0))           # cool low fill from the right
area('rim', (1.5, 7, -8), 2400, 3.0, (1, 0.05, 0.03))         # red rim from behind and above: the page's red glow sits at 72% x, 22% y
area('top', (0, 11, -2), 500, 5.0, (1, 1, 1))                 # a strip from above for the top faces
w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.018, 0.018, 1)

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
scene.view_settings.view_transform = 'Standard'   # so the last frame's red is exactly #C60000
scene.view_settings.look = 'None'

# compositor: fade the ground shadow with the page's curve (the floor has object index 1)
scene.use_nodes = True; tree = scene.node_tree
for n in list(tree.nodes): tree.nodes.remove(n)
vl = scene.view_layers[0]; vl.use_pass_object_index = True
rl = tree.nodes.new('CompositorNodeRLayers'); comp = tree.nodes.new('CompositorNodeComposite')
idm = tree.nodes.new('CompositorNodeIDMask'); idm.index = 1; idm.use_antialiasing = False
tree.links.new(rl.outputs['IndexOB'], idm.inputs[0])
fadev = tree.nodes.new('CompositorNodeValue'); fadev.name = 'shadow'
inv = tree.nodes.new('CompositorNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
# the ground shadow also fades out with the distance from the frame's centre, so the faint shadow-catcher haze
# never reaches the edges as a line
import numpy as np
RES = SIZE * a.pct // 100
_g = (np.arange(RES) + 0.5) / RES - 0.5
_r = np.sqrt(_g[None, :] ** 2 + _g[:, None] ** 2)
_t = np.clip((_r - 0.26) / (0.42 - 0.26), 0, 1); radial_px = 1 - _t * _t * (3 - 2 * _t)
_v = np.clip((0.5 - _g - 0.40) / 0.12, 0, 1)[:, None]     # rows run bottom-up: no floor shadow in the top 40%,
radial_px = (radial_px * _v * _v * (3 - 2 * _v)).astype(np.float32)   # where the floor's far edge would show as a line
radial = bpy.data.images.new('radial', RES, RES, alpha=False, float_buffer=True); radial.colorspace_settings.name = 'Non-Color'
radial.pixels.foreach_set(np.repeat(radial_px.ravel(), 4)); radial.pack()
rin = tree.nodes.new('CompositorNodeImage'); rin.image = radial
shr = tree.nodes.new('CompositorNodeMath'); shr.operation = 'MULTIPLY'
tree.links.new(fadev.outputs[0], shr.inputs[0]); tree.links.new(rin.outputs['Image'], shr.inputs[1])
tree.links.new(shr.outputs[0], inv.inputs[1])                                     # 1 - shadow * radial
mul = tree.nodes.new('CompositorNodeMath'); mul.operation = 'MULTIPLY'
tree.links.new(idm.outputs[0], mul.inputs[0]); tree.links.new(inv.outputs[0], mul.inputs[1])  # floor * (1 - shadow)
keep = tree.nodes.new('CompositorNodeMath'); keep.operation = 'SUBTRACT'; keep.inputs[0].default_value = 1.0
tree.links.new(mul.outputs[0], keep.inputs[1])
sc = tree.nodes.new('CompositorNodeMixRGB'); sc.blend_type = 'MULTIPLY'; sc.inputs[0].default_value = 1.0
# the outer 10% of the image is fully transparent (ramping in over the next 3%), so nothing on the page ends in a
# straight line at the frame's edge: no haze, no shadow, no blur there
ramp = np.clip((np.minimum(np.arange(RES), RES - 1 - np.arange(RES)) / RES - 0.10) / 0.03, 0, 1)
ramp = ramp * ramp * (3 - 2 * ramp)
edge = bpy.data.images.new('edge', RES, RES, alpha=False, float_buffer=True); edge.colorspace_settings.name = 'Non-Color'
m2 = np.outer(ramp, ramp).astype(np.float32)
edge.pixels.foreach_set(np.repeat(m2.ravel(), 4)); edge.pack()
ein = tree.nodes.new('CompositorNodeImage'); ein.image = edge
keep2 = tree.nodes.new('CompositorNodeMath'); keep2.operation = 'MULTIPLY'
tree.links.new(keep.outputs[0], keep2.inputs[0]); tree.links.new(ein.outputs['Image'], keep2.inputs[1])
keep = keep2
# above the floor's far edge only the blocks may show: anything else there (the horizon's speckle) is cleared
vimg = bpy.data.images.new('vmask', RES, RES, alpha=False, float_buffer=True); vimg.colorspace_settings.name = 'Non-Color'
_vm = np.repeat((_v * _v * (3 - 2 * _v)), RES, 1).astype(np.float32)
vimg.pixels.foreach_set(np.repeat(_vm.ravel(), 4)); vimg.pack()
vin = tree.nodes.new('CompositorNodeImage'); vin.image = vimg
idb = tree.nodes.new('CompositorNodeIDMask'); idb.index = 2; idb.use_antialiasing = True
tree.links.new(rl.outputs['IndexOB'], idb.inputs[0])
nb = tree.nodes.new('CompositorNodeMath'); nb.operation = 'SUBTRACT'; nb.inputs[0].default_value = 1.0
dl = tree.nodes.new('CompositorNodeDilateErode'); dl.mode = 'FEATHER'; dl.distance = max(2, 30 * a.pct // 100)
tree.links.new(idb.outputs[0], dl.inputs[0])                                       # grown, so the focus blur stays
tree.links.new(dl.outputs[0], nb.inputs[1])                                         # not a block
nv = tree.nodes.new('CompositorNodeMath'); nv.operation = 'SUBTRACT'; nv.inputs[0].default_value = 1.0
tree.links.new(vin.outputs['Image'], nv.inputs[1])                                  # 1 - vmask
pr = tree.nodes.new('CompositorNodeMath'); pr.operation = 'MULTIPLY'
tree.links.new(nb.outputs[0], pr.inputs[0]); tree.links.new(nv.outputs[0], pr.inputs[1])
k3 = tree.nodes.new('CompositorNodeMath'); k3.operation = 'SUBTRACT'; k3.inputs[0].default_value = 1.0
tree.links.new(pr.outputs[0], k3.inputs[1])
keep4 = tree.nodes.new('CompositorNodeMath'); keep4.operation = 'MULTIPLY'
tree.links.new(keep.outputs[0], keep4.inputs[0]); tree.links.new(k3.outputs[0], keep4.inputs[1])
keep = keep4
tree.links.new(rl.outputs['Image'], sc.inputs[1]); tree.links.new(keep.outputs[0], sc.inputs[2])
sepa = tree.nodes.new('CompositorNodeSeparateColor'); comb = tree.nodes.new('CompositorNodeCombineColor')
tree.links.new(sc.outputs[0], sepa.inputs[0])
for ch in ('Red', 'Green', 'Blue'):
    tree.links.new(sepa.outputs[ch], comb.inputs[ch])
am = tree.nodes.new('CompositorNodeMath'); am.operation = 'MULTIPLY'
tree.links.new(rl.outputs['Alpha'], am.inputs[0]); tree.links.new(keep.outputs[0], am.inputs[1])
tree.links.new(am.outputs[0], comb.inputs['Alpha'])
tree.links.new(comb.outputs[0], comp.inputs['Image'])

# ---------------------------------------------------------------- frames
from bpy_extras.object_utils import world_to_camera_view
CORNERS = [Vector((x, y, z)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
SAFE = (0.13, 0.87)  # every block corner stays inside this part of the image (the central 80%, less a blur margin)


def pose(p):
    rx, ry, gp, red, shadow, b = motion(p)
    mark.rotation_mode = 'XYZ'; mark.rotation_euler = (0, math.radians(ry), 0)
    RY = Matrix.Rotation(math.radians(ry), 3, 'Y')
    left = []
    for nm in ORDER:
        pos, q, u, k = flight(p, nm, gp)
        loc = Vector((pos.x / 100, -pos.y / 100, pos.z / 100))        # CSS -> Blender (y flipped)
        qb = Quaternion((q.w, -q.x, q.y, -q.z))                       # the same turn with y flipped
        # a block still flying ignores the formation's turn (it is placed as seen from the camera) and joins it as it lands
        un = Matrix.Rotation(math.radians(-ry * k), 3, 'Y')
        loc = un @ loc
        blocks[nm].matrix_basis = Matrix.Translation(loc) @ (un @ qb.to_matrix()).to_4x4()
        home = Vector((MX[nm] * gp / 100, -MY[nm] * gp / 100, 0))
        left.append(((loc - home).length, RY @ loc))
    # the page's rotateX(rx) tilts the mark toward the viewer; the camera takes it instead (up |rx|, looking down),
    # with a slight drift while the blocks fly that settles to exactly straight on
    el = math.radians(-rx); dr = 1 - ss(0.5, 0.8, p)
    cam.location = Vector((0.6 * math.sin(p * 6.0) * dr, DIST * math.sin(el), DIST * math.cos(el))).normalized() * DIST
    f = (-cam.location).normalized(); rt = f.cross(Vector((0, 1, 0))).normalized(); up = rt.cross(f)
    cam.matrix_world = Matrix.Translation(cam.location) @ Matrix((rt, up, -f)).transposed().to_4x4()   # Y is up here
    flying = [t for t in left if t[0] > 0.02]
    target = min(flying, key=lambda t: t[0])[1] if flying else Vector((0, 0, 1))
    cam_d.dof.focus_distance = (cam.location - target).length
    bpy.context.view_layer.update()
    return rx, ry, red, shadow


def problems(name):
    out = []
    mw = {nm: blocks[nm].matrix_world for nm in ORDER}
    for i_, a_ in enumerate(ORDER):
        for b_ in ORDER[i_ + 1:]:
            ma, mb = mw[a_], mw[b_]
            if box_overlap(ma.translation, ma.to_3x3().normalized(), mb.translation, mb.to_3x3().normalized()):
                out.append('%s: %s and %s intersect' % (name, a_, b_))
        uv = [world_to_camera_view(scene, cam, mw[a_] @ c) for c in CORNERS]
        lo = min(min(v.x, v.y) for v in uv); hi = max(max(v.x, v.y) for v in uv)
        if lo < SAFE[0] or hi > SAFE[1]:
            out.append('%s: %s leaves the safe area (%.3f .. %.3f)' % (name, a_, lo, hi))
    return out


names = ['h%03d' % i for i in range(a.frames)]
only = set(x for x in a.only.split(',') if x)
meta = {'size': SIZE, 'field_css_px': FIELD, 'camera_distance_css_px': DIST * 100, 'p_end': P_END, 'frames': []}
bad = []
for i, name in enumerate(names):
    p = P_END * i / (a.frames - 1)
    meta['frames'].append({'name': name, 'p': round(p, 5)})
    pose(p); bad += problems(name)
print('CHECK %d frames: %d problems' % (len(names), len(bad)))
for line in bad:
    print('PROBLEM', line)
if a.check:
    raise SystemExit(0)
if bad:
    raise SystemExit('not rendering: fix the problems above first')

edge_bad = []
for i, name in enumerate(names):
    p = P_END * i / (a.frames - 1)
    if only and name not in only:
        continue
    t0 = time.time()
    rx, ry, red, shadow = pose(p)
    k1.outputs[0].default_value = min(1.0, red / 0.6)          # dark -> lit red over the first 60% of the blend
    k2.outputs[0].default_value = ss(0.5, 1.0, red)            # lit red -> flat red, fully flat on the last frame
    fadev.outputs[0].default_value = shadow
    fp = os.path.join(OUT, name + '.png'); scene.render.filepath = fp
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(fp, check_existing=False); w_, h_ = im.size
    px = np.empty(w_ * h_ * 4, np.float32); im.pixels.foreach_get(px); al = px.reshape(h_, w_, 4)[..., 3]
    border = max(al[:4].max(), al[-4:].max(), al[:, :4].max(), al[:, -4:].max()) * 255
    bpy.data.images.remove(im)
    if border > 2:
        edge_bad.append(name)
    print('FRAME %s p=%.4f rx=%.1f ry=%.1f border=%.1f %.1f s' % (name, p, rx, ry, border, time.time() - t0), flush=True)

if edge_bad:
    print('EDGE PROBLEM in', ','.join(edge_bad))
if not only:
    json.dump(meta, open(os.path.join(OUT, 'frames.json'), 'w'), indent=1)
