# Лист шаров из генератора → лист маткапов 4×4. python3 caps.py sheet.png out.webp
import sys, numpy as np
from PIL import Image, ImageFilter
src = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32); n, N = src.shape[0] // 4, 256
BLUR = [.6, 3, .5, 3, .5, 3, 2.5, 2, 5, 2, .8, 5, 5, 2, .6, 2.5]; out = Image.new('RGB', (N * 4, N * 4))
for i in range(16):
    c = src[i // 4 * n:(i // 4 + 1) * n, i % 4 * n:(i % 4 + 1) * n]; ys, xs = np.nonzero(c[..., 3] > 128)
    cx, cy, rx, ry = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + 1) / 2, (ys.max() - ys.min() + 1) / 2
    S = N * 2; v, u = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; r = np.hypot(u, v) / .97; k = np.where(r > 1, 1 / r, 1) / .97 * .965      # за краем шара тянется его кромка
    X, Y = np.clip(cx + u * k * rx, 0, n - 1.01), np.clip(cy + v * k * ry, 0, n - 1.01); x0, y0 = X.astype(int), Y.astype(int); fx, fy = (X - x0)[..., None], (Y - y0)[..., None]
    q = c[..., :3]; im = (q[y0, x0] * (1 - fx) + q[y0, x0 + 1] * fx) * (1 - fy) + (q[y0 + 1, x0] * (1 - fx) + q[y0 + 1, x0 + 1] * fx) * fy
    if i in (2, 4):      # чёрная полоса отражённой камеры: иначе торцы, повёрнутые к игроку, проваливаются в чёрное
        m = (np.clip((.8 - np.hypot(u, v)) / .35, 0, 1) ** .8)[..., None]; low = np.array([112, 114, 118] if i == 2 else [150, 112, 48], np.float32); im = im * (1 - m) + (low + im * (1 - low / 255)) * m
    b = Image.fromarray(im.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(BLUR[i] * 2)).resize((N, N), Image.LANCZOS)
    out.paste(b, (i % 4 * N, i // 4 * N))
out.save(sys.argv[2], quality=93, method=6)
