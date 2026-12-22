import sys, numpy as np
from PIL import Image
def darken(im, k):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    mx, mn = rgb.max(-1), rgb.min(-1); d = mx - mn + 1e-6
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6
    hd = np.minimum(h, 1 - h)                      # distance from pure red on the hue circle
    sat = d / (mx + 1e-6)
    ss = lambda e0, e1, x: np.clip((x - e0) / (e1 - e0), 0, 1) ** 2 * (3 - 2 * np.clip((x - e0) / (e1 - e0), 0, 1))
    w = (1 - ss(0.04, 0.08, hd)) * ss(0.35, 0.6, sat) * ss(0.05, 0.15, mx)   # the red paint, not chrome, black or highlights
    f = 1 - k * w[..., None]
    out = rgb * f
    out = np.concatenate([np.clip(out, 0, 1), al], -1)
    return Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA')
if __name__ == '__main__':
    k = float(sys.argv[1])
    for src, dst in zip(sys.argv[2::2], sys.argv[3::2]):
        darken(Image.open(src), k).save(dst, 'WEBP', quality=92, method=6)
