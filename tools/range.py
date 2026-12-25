# Утреннее стрельбище для прицела: холмы, лес, вал, луг. python3 tools/range.py → img/range.webp. Метры на ста шагах: x −3.2…4.8, y −3…3.6
import numpy as np
from PIL import Image, ImageFilter
R = np.random.default_rng(7); W, H = 1600, 1320; X0, X1, Y0, Y1 = -3.2, 4.8, -3.0, 3.6; S = W / (X1 - X0)
x = np.linspace(X0, X1, W)[None, :].repeat(H, 0); y = np.linspace(Y1, Y0, H)[:, None].repeat(W, 1)
def noise(cx, cy, seed=0):      # гладкий шум с ячейкой cx×cy пикселей
    r = np.random.default_rng(seed); a = r.random((int(H / cy) + 4, int(W / cx) + 4)).astype('float32'); im = Image.fromarray(a, 'F').resize((int(a.shape[1] * cx), int(a.shape[0] * cy)), Image.BICUBIC); return np.asarray(im)[:H, :W]
def fbm(cx, cy, seed, n=4): return sum(noise(max(1.01, cx / 2 ** i), max(1.01, cy / 2 ** i), seed * 31 + i) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))
def line(amp, scale, seed, base):      # линия гребня
    r = np.random.default_rng(seed); t = np.linspace(X0, X1, W); v = np.zeros(W)
    for i in range(6): v += np.sin(t * scale * 1.9 ** i + r.random() * 7) * .55 ** i
    return base + v * amp
C = lambda *c: np.array(c, 'float32')
def mix(a, b, k): k = np.clip(k, 0, 1)[..., None]; return a * (1 - k) + b * k
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
img = mix(C(252, 232, 203)[None, None].repeat(H, 0).repeat(W, 1), C(150, 190, 224), smooth(1.7, 3.7, y + (fbm(700, 90, 3) - .5) * .5))
img = mix(img, C(255, 246, 232), smooth(.52, .75, fbm(520, 60, 5)) * smooth(1.9, 2.6, y) * .75)      # перистые облака
img = mix(img, C(255, 244, 214), np.exp(-((x - 3.6) ** 2 + (y - 2.4) ** 2) / 1.6) * .8)
def hill(top, body, seed, rough, haze, k):
    global img; n = fbm(60 * rough, 24 * rough, seed); lit = smooth(.35, .7, fbm(210 * rough, 60 * rough, seed + 1)); c = mix(body[0][None, None].repeat(H, 0).repeat(W, 1), body[1], n * .7 + lit * .5); c = mix(c, haze, k + smooth(.5, 0, top[None] - y) * -.0 + (1 - smooth(0, .55, top[None] - y)) * .0 + smooth(.1, .8, top[None] - y) * .35); img = mix(img, c, smooth(-.006, .006, top[None] - y))
HAZE = C(233, 224, 214)
hill(line(.10, .8, 11, 2.02), (C(120, 146, 176), C(150, 170, 190)), 12, 3, HAZE, .45)
hill(line(.09, 1.1, 21, 1.70), (C(96, 126, 142), C(134, 156, 150)), 22, 2, HAZE, .34)
# лес: много маленьких крон, свет справа
def wood(top, n, size, dark, light, haze, k, seed, conif=.5):
    global img; r = np.random.default_rng(seed); q = 2; cov = np.zeros((H, W), 'float32'); col = img.copy(); order = []
    for i in range(n): px = r.random() * W; order.append((r.random(), px))
    for d, px in sorted(order, key=lambda o: o[0]):
        i = int(min(W - 1, px)); base = (Y1 - top[i]) * S + size * (.2 + d * 1.5); s = size * (.6 + r.random() * .75); con = r.random() < conif; h = s * (1.9 if con else 1.25); w = s * (.42 if con else .72)
        x0, x1, y0, y1 = int(px - w * 1.3), int(px + w * 1.3) + 1, int(base - h * 1.1), int(base + s * .5); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(W, x1), min(H, y1)
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        xx, yy = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); u = (xx - px) / w; t = (base - yy) / h; jag = r.random((y1 - y0, 1)) * .22 + r.random((y1 - y0, x1 - x0)) * .3
        inside = (np.abs(u) < (1.02 - t) * .95 - jag * .8 * (1 - t) + .04) if con else (u * u + ((t - .5) * 1.95) ** 2 < 1 - jag * 1.1); inside &= t < 1.02
        shade = np.clip(.45 + u * .42 + (t - .4) * .35 + (r.random(u.shape) - .5) * .6, 0, 1); tone = .82 + r.random() * .36; c = (dark * (1 - shade[..., None]) + light * shade[..., None]) * tone; c = c * (1 - k) + haze * k; sub = col[y0:y1, x0:x1]; sub[inside] = c[inside]; cov[y0:y1, x0:x1][inside] = 1
    img = col
wood(line(.06, 1.7, 31, 1.40), 2600, 15, C(58, 82, 74), C(128, 146, 108), HAZE, .42, 32, .65)
wood(line(.05, 1.5, 36, 1.24), 1800, 18, C(50, 74, 62), C(134, 150, 98), HAZE, .32, 37, .55)
wood(line(.05, 1.3, 41, 1.12), 1700, 22, C(44, 66, 50), C(140, 152, 88), HAZE, .22, 42, .45)
# луг: чем ближе, тем крупнее трава
def ground(top, near, far, seed):
    global img; g0 = smooth(-.012, .012, top[None] - y); depth = np.clip((1.05 - y) / 4.05, 0, 1); parts = []; edges = [0, .12, .25, .42, .65, 1.01]
    c = mix(far[0][None, None].repeat(H, 0).repeat(W, 1), near[0], smooth(0, .75, depth)); l = mix(far[1][None, None].repeat(H, 0).repeat(W, 1), near[1], smooth(0, .75, depth)); tex = np.zeros((H, W), 'float32'); wsum = np.zeros((H, W), 'float32')
    for i, (cx, cy) in enumerate([(26, 2.2), (22, 3.2), (13, 6), (9, 15), (12, 34)]):
        mid = [.03, .16, .33, .55, .9][i]; w = np.exp(-((depth - mid) / [.08, .09, .12, .16, .25][i]) ** 2) + 1e-4; tex += fbm(cx, cy, seed + i, 3) * w; wsum += w
    tex = tex / wsum; patch = fbm(330, 46, seed + 9); k = np.clip((tex - .28) * 2.0 + (patch - .5) * .9, 0, 1); c = mix(c, l, k); c = mix(c, C(214, 190, 128), smooth(.55, .8, fbm(240, 30, seed + 10)) * .5 * smooth(.62, .3, depth)); img = mix(img, c, g0)
ground(line(.02, 1.2, 51, 1.02), (C(62, 88, 38), C(168, 178, 84)), (C(150, 160, 104), C(204, 196, 138)), 60)
# земляной вал за дальней мишенью
top = .92 - .42 * smooth(0, 1, np.abs(np.linspace(X0, X1, W) - 1.3) - 1.1) + line(.012, 6, 71, 0); foot = .40 + line(.01, 5, 72, 0); band = smooth(1.85, 1.6, np.abs(x - 1.3)) * smooth(-.01, .01, top[None] - y) * smooth(-.02, .02, y - foot[None]); t = np.clip((y - foot[None]) / .5, 0, 1); soil = fbm(18, 9, 73, 4)
earth = mix(C(120, 88, 60)[None, None].repeat(H, 0).repeat(W, 1), C(214, 176, 128), np.clip(t * .55 + (soil - .4) * 1.3, 0, 1)); img = mix(img, earth, band * .96); img = mix(img, C(120, 138, 66), band * smooth(.80, .98, t + (soil - .5) * .4) * .8)
img = mix(img, C(70, 78, 40), smooth(.035, 0, np.abs(y - foot[None] + .01)) * smooth(1.6, 1.3, np.abs(x - 1.3)) * .55)
# вал пониже и поближе, справа от листа, столбики ограды
for i in range(13):
    px = -3 + i * .62; b = .16 - .02 * i % .05; m = (np.abs(x - px) < .014) * (y > b) * (y < b + .2); img = mix(img, C(106, 88, 68), m * .85); m = (np.abs(x - px - .012) < .005) * (y > b) * (y < b + .2); img = mix(img, C(222, 202, 168), m * .7)
for k in (.17, .1): m = np.abs(y - (.16 + k - .02) - .006 * np.sin(x * 10)) < .0035; img = mix(img, C(120, 104, 84), m * .7)
# туман в низине и утренний свет
mist = np.exp(-((y - .30 + (fbm(420, 60, 81) - .5) * .3) / .16) ** 2) * (.35 + .5 * fbm(500, 80, 82)); img = mix(img, C(250, 241, 226), mist * .62)
im = Image.fromarray(np.clip(img, 0, 255).astype('uint8')); soft = np.asarray(im.filter(ImageFilter.GaussianBlur(4))).astype('float32'); im1 = np.asarray(im.filter(ImageFilter.GaussianBlur(.8))).astype('float32')
near = smooth(-1.7, -3.0, y); img = mix(im1, soft, near)      # самая ближняя трава не в резкости
# высокая берёза слева и ветка сверху, размытые
img = mix(img, C(255, 236, 200), np.clip((x + 3.2) / 8, 0, 1) * .10)
Image.fromarray(np.clip(img, 0, 255).astype('uint8')).save('img/range.webp', quality=80, method=6); Image.fromarray(np.clip(img, 0, 255).astype('uint8')).save('../shots_pad_scope/range.png')
