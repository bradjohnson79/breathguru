# Builds the app icon, Android adaptive icon layers, splash image and favicon from the
# transparent artwork rendered by scripts/bake/bake-icon.mjs. Usage: python3 scripts/bake/make-icons.py <art.png>
import sys, os, math, random
import numpy as np
from PIL import Image, ImageFilter
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
art = Image.open(sys.argv[1]).convert('RGBA')
S = art.size[0]

def background(n):
    y, x = np.mgrid[0:n, 0:n] / n
    # deep indigo, lifting to violet, with a warm glow where the orb sits
    top = np.array([16, 10, 40.]); mid = np.array([52, 26, 98.]); 
    t = np.clip(y * 1.1, 0, 1)[..., None]
    c = top * (1 - t) + mid * t
    d = np.sqrt((x - 0.5) ** 2 + (y - 0.47) ** 2)
    glow = np.exp(-(d / 0.20) ** 2)[..., None]
    c = c + glow * np.array([255, 170, 80.]) * 0.55
    halo = np.exp(-(d / 0.36) ** 2)[..., None]
    c = c + halo * np.array([180, 90, 200.]) * 0.18
    img = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')
    rnd = random.Random(7)
    px = img.load()
    for _ in range(int(n * 0.12)):
        sx, sy = rnd.random(), rnd.random() * 0.55
        if math.hypot(sx - 0.5, sy - 0.47) < 0.3: continue
        r = max(1, int(n * 0.0025 * (0.5 + rnd.random())))
        a = 120 + int(rnd.random() * 120)
        for dx in range(-r, r + 1):
            for dy in range(-r, r + 1):
                X, Y = int(sx * n) + dx, int(sy * n) + dy
                if 0 <= X < n and 0 <= Y < n and dx * dx + dy * dy <= r * r:
                    p = px[X, Y]; px[X, Y] = tuple(min(255, p[k] + a) for k in range(3)) + (255,)
    return img

def place(base, scale, dy=0.0):
    n = base.size[0]
    a = art.resize((int(n * scale), int(n * scale)), Image.LANCZOS)
    out = base.copy()
    out.alpha_composite(a, ((n - a.size[0]) // 2, int((n - a.size[1]) / 2 + dy * n)))
    return out

A = lambda p: os.path.join(root, 'assets', p)
bg = background(1024)
icon = place(bg, 1.05, 0.10)
icon.convert('RGB').save(A('icon.png'))
# Android adaptive icon: art inside the 66% safe zone on a transparent foreground
fg = place(Image.new("RGBA", (512, 512), (0, 0, 0, 0)), 0.74, 0.07)
fg.save(A('android-icon-foreground.png'))
background(512).convert('RGB').convert('RGBA').save(A('android-icon-background.png'))
mono = fg.split()[3].point(lambda v: 255 if v > 40 else 0)
Image.merge('RGBA', (mono, mono, mono, mono)).save(A('android-icon-monochrome.png'))
# Splash: the art alone, on the app's dark background colour (set in app.json)
place(Image.new("RGBA", (1024, 1024), (0, 0, 0, 0)), 0.9, 0.08).save(A('splash-icon.png'))
icon.convert('RGB').resize((48, 48), Image.LANCZOS).save(A('favicon.png'))
icon.convert('RGB').resize((512, 512), Image.LANCZOS).save('/tmp/icon-preview.png')
print('icons written')
