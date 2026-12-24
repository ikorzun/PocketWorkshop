# Лист 3×3 шаров для часов → лист маткапов. python3 caps-watch.py sheet.png out.webp
import sys, numpy as np
from PIL import Image, ImageFilter
src = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32); C, N = 3, 256; n = src.shape[0] // C
BLUR = [.7, .7, 3, 2.5, .8, 3.5, .8, 2.5, 2.5]; out = Image.new('RGB', (N * C, N * C))
for i in range(C * C):
    c = src[i // C * n:(i // C + 1) * n, i % C * n:(i % C + 1) * n]; ys, xs = np.nonzero(c[..., 3] > 128)
    cx, cy, rx, ry = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + 1) / 2, (ys.max() - ys.min() + 1) / 2
    S = N * 2; v, u = (np.mgrid[0:S, 0:S] + .5) / S * 2 - 1; r = np.hypot(u, v) / .97; k = np.where(r > 1, 1 / r, 1) / .97 * .965
    X, Y = np.clip(cx + u * k * rx, 0, n - 1.01), np.clip(cy + v * k * ry, 0, n - 1.01); x0, y0 = X.astype(int), Y.astype(int); fx, fy = (X - x0)[..., None], (Y - y0)[..., None]
    q = c[..., :3]; im = (q[y0, x0] * (1 - fx) + q[y0, x0 + 1] * fx) * (1 - fy) + (q[y0 + 1, x0] * (1 - fx) + q[y0 + 1, x0 + 1] * fx) * fy
    print(i + 1, 'центр', im[S // 2, S // 2].astype(int), 'радиус', rx, ry)
    out.paste(Image.fromarray(im.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(BLUR[i] * 2)).resize((N, N), Image.LANCZOS), (i % C * N, i // C * N))
out.save(sys.argv[2], quality=93, method=6)
