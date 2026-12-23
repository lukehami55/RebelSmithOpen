# The clothes, shoes, hats and hair the people wear: which open garment each comes from, and its picture made grey so the game can dye it.
import glob, os, site, sys
sys.path.append(site.getusersitepackages())
import cv2
import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from makehuman import HEAD, read_clo, read_obj, triangles
Image.MAX_IMAGE_PIXELS = None

SKIN, CLOTH, HAIR, SHOE, EYE = 0, 1, 2, 3, 4                       # what a vertex is made of
TOP, BOTTOM, SHOES, HAIRS, TONE, COAT, HAT, PLAIN = range(8)       # which of the wearer's colours dyes it
ATLAS = 2048
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


class Garment(dict):
    __getattr__ = dict.get


def big(n): return lambda tris, lo, k: tris >= n


# src: folder; pick: which loose parts of it to keep, by (triangles, lowest point 0..1, number); cell: its picture's size here;
# slot: whose colour dyes it; lift: metres off the body; hang: let it fall loose from the chest; hides: which skin it always covers; tris: triangles near, middle, far.
W = {
    'tee': dict(src='male_casualsuit06', pick=big(3000), cell=(400, 180), slot=TOP, kind='top', marks=[(.04, .08, .8, .55)], tris=(1500, 420, 130)),
    'longsleeve': dict(src='male_casualsuit02', pick=lambda t, lo, k: t > 2000, cell=(380, 380), slot=TOP, kind='top', hides='arm', printed=True, tris=(1600, 460, 150)),
    'shirt': dict(src='male_casualsuit03', pick=big(3000), cell=(400, 400), slot=TOP, kind='top', hides='arm', flat=.55, tris=(1800, 480, 150)),
    'hoodie': dict(src='elvs_hooded_sweat_jacket1', pick=big(200), cell=(360, 360), slot=TOP, kind='top', hides='arm', flat=.6, tris=(2300, 600, 170)),
    'sweater': dict(src='mindfront_knitted_sweater_02', pick=big(1), cell=(320, 320), slot=TOP, kind='top', hides='arm', tris=(1500, 440, 140)),
    'polo': dict(src='namuhekam_male_polo_shirt', pick=big(1), cell=(320, 320), slot=TOP, kind='top', tris=(1600, 440, 140)),
    'jacket': dict(src='male_casualsuit05', pick=lambda t, lo, k: t != 1712, cell=(400, 400), slot=COAT, kind='coat', hides='arm', inner=(616,), tris=(2300, 620, 170)),
    'puffer': dict(src='mindfront_knitted_sweater_01', pick=big(1), cell=(320, 320), slot=COAT, kind='coat', hides='arm', quilt=True, lift=.02, tris=(2300, 620, 180)),
    'coat': dict(src='punkduck_winter_coat', pick=big(300), cell=(320, 320), slot=COAT, kind='coat', hides='arm', wool=True, lift=.005, tris=(2300, 640, 190)),
    'suit': dict(src='toigo_male_suit_3', pick=big(100), cell=(380, 380), slot=TOP, kind='suit', hides='arm,leg', inner=(1392, 1232), tris=(2900, 800, 230)),
    'vest': dict(src='mindfront_knitted_sweater_01', pick=big(1), cell=(240, 240), slot=PLAIN, kind='vest', hivis=True, lift=.012, tris=(700, 260, 90)),
    'wtee': dict(src='female_casualsuit01', pick=lambda t, lo, k: t > 2000, cell=(400, 230), slot=TOP, kind='top', hang=True, printed=True, tris=(1400, 420, 130)),
    'blouse': dict(src='female_elegantsuit01', pick=big(2000), cell=(340, 340), slot=TOP, kind='top', hides='arm', hang=True, flat=.75, tris=(1700, 460, 150)),
    'wsweater': dict(src='mindfront_knitted_sweater_01', pick=big(1), cell=(320, 320), slot=TOP, kind='top', hides='arm', hang=True, tris=(1500, 440, 140)),
    'sundress': dict(src='mindfront_f_dress_02', pick=big(1), cell=(260, 260), slot=TOP, kind='dress', tris=(1500, 440, 150)),
    'dress': dict(src='mindfront_f_dress_11', pick=big(1000), cell=(340, 340), slot=TOP, kind='dress', flat=.5, tris=(1600, 460, 150)),
    'jeans': dict(src='punkduck_male_classic_jeans', pick=big(200), cell=(380, 380), slot=BOTTOM, kind='bottom', hides='leg', denim=True, tris=(1300, 380, 130)),
    'slimjeans': dict(src='punkduck_female_tight_jeans', pick=big(200), cell=(380, 380), slot=BOTTOM, kind='bottom', hides='leg', denim=True, tris=(1300, 380, 130)),
    'trousers': dict(src='toigo_wool_pants', pick=big(1), cell=(260, 260), slot=BOTTOM, kind='bottom', hides='leg', tris=(1200, 360, 130)),
    'leggings': dict(src='female_sportsuit01', pick=lambda t, lo, k: lo < .3, cell=(260, 200), slot=BOTTOM, kind='bottom', hides='leg', flat=.8, tris=(1100, 340, 120)),
    'shorts': dict(src='elvs_male_trouser_short_2', pick=big(2000), cell=(220, 220), slot=BOTTOM, kind='bottom', flat=.5, tris=(800, 260, 90)),
    'wshorts': dict(src='female_casualsuit02', pick=lambda t, lo, k: t > 2000 and k == 0, cell=(260, 220), slot=BOTTOM, kind='bottom', denim=True, tris=(700, 240, 90)),
    'skirt': dict(src='female_elegantsuit01', pick=lambda t, lo, k: t < 2000, cell=(200, 100), slot=BOTTOM, kind='bottom', tris=(500, 180, 70)),
    'runners': dict(src='punkduck_running_shoes_01', pick=big(20), cell=(240, 240), slot=SHOES, kind='shoes', part=SHOE, tris=(1100, 300, 70)),
    'sneakers': dict(src='punkduck_comfortable_sneakers', pick=big(20), cell=(200, 200), slot=SHOES, kind='shoes', part=SHOE, tris=(900, 260, 70)),
    'boots': dict(src='toigo_ankle_boots_male', pick=big(20), cell=(160, 160), slot=SHOES, kind='shoes', part=SHOE, tris=(900, 260, 70)),
    'wboots': dict(src='toigo_ankle_boots_female', pick=big(20), cell=(160, 160), slot=SHOES, kind='shoes', part=SHOE, tris=(900, 260, 70)),
    'oxfords': dict(src='mindfront_shoes_oxford_male', pick=big(20), cell=(220, 220), slot=SHOES, kind='shoes', part=SHOE, tris=(1000, 280, 70)),
    'flats': dict(src='toigo_flats', pick=big(20), cell=(32, 32), slot=SHOES, kind='shoes', part=SHOE, blank=1, tris=(700, 220, 60)),
    'beanie': dict(src='mindfront_knitted_hat_01', pick=big(1), cell=(200, 200), slot=HAT, kind='hat', lift=.004, tris=(440, 180, 60)),
    'cap': dict(src='toigo_maga_hat', pick=big(1), cell=(160, 160), slot=HAT, kind='hat', blank=1, tris=(600, 200, 60)),      # the shape only: its print is never used
    'glasses': dict(src='punkduck_glasses_modern_form', pick=big(60), cell=(16, 16), slot=PLAIN, kind='glasses', blank=.02, tris=(520, 0, 0)),
    # the player's own clothes, on a picture of their own
    'male_casualsuit05': dict(src='male_casualsuit05', pick=big(1), cell=(1024, 1024), slot=PLAIN, kind='suit', solo=True, hides='arm,leg'),
    'shoes02': dict(src='shoes02', pick=big(1), cell=(512, 512), slot=PLAIN, kind='shoes', part=SHOE, solo=True),
}
HAIR_CELL = {'short02': (420, 420), 'short04': (400, 400), 'ponytail01': (340, 340), 'long01': (300, 360),
             'toigo_blunt_bob': (240, 300), 'toigo_curled_under_bob': (240, 300), 'afro01': (260, 260)}
for h, c in HAIR_CELL.items(): W[h] = dict(src=h, pick=big(40) if h == 'long01' else big(1), cell=c, slot=HAIRS, kind='hair', part=HAIR, tris=(1700, 520, 150))
W = {n: Garment(g) for n, g in W.items()}


class Wardrobe:
    def __init__(self, mh, system, packs):
        self.mh, self.roots, self.pieces = mh, (f'{packs}/clothes', f'{packs}/hair', f'{system}/clothes', f'{system}/hair'), {}

    def piece(self, name):
        """One garment's own files, cut to the parts wanted and with the box of its picture they use."""
        if name in self.pieces: return self.pieces[name]
        g = W[name]; d = next(f'{r}/{g.src}' for r in self.roots if os.path.isdir(f'{r}/{g.src}'))
        clo = read_clo(glob.glob(d + '/*.mhclo')[0]); v, vt, F, _ = read_obj(f'{d}/{clo["obj"]}')
        e = np.array([(f[0][0], c[0]) for f in F for c in f[1:]])
        k, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(v),) * 2), directed=False)
        lo, hi = v[:, 1].min(), v[:, 1].max(); tris = np.zeros(k, int); low = np.full(k, np.inf)
        for f in F: tris[lab[f[0][0]]] += len(f) - 2
        np.minimum.at(low, lab, (v[:, 1] - lo) / (hi - lo))
        keep = [bool(tris[c] and g.pick(tris[c], low[c], c)) for c in range(k)]
        corners, idx = triangles([f for f in F if keep[lab[f[0][0]]]])
        uv = vt[corners[:, 1]].copy(); uv[:, 1] = 1 - uv[:, 1]
        out = (uv < -.001) | (uv > 1.001); uv[out] -= np.floor(uv[out])
        box = np.array([*np.maximum(0, uv.min(0) - .006), *np.minimum(1, uv.max(0) + .006)])
        self.pieces[name] = dict(name=name, clo=clo, corners=corners, idx=idx, uv=uv, box=box, dir=d, inner=np.isin(tris[lab[corners[:, 0]]], g.inner or ()))
        return self.pieces[name]

    def material(self, p):
        out = {}
        f = f'{p["dir"]}/{p["clo"]["mat"]}'
        for line in open(f if os.path.isfile(f) else glob.glob(p['dir'] + '/*.mhmat')[0], errors='replace'):
            q = line.split()
            if len(q) > 1 and q[0] in ('diffuseTexture', 'normalmapTexture', 'aomapTexture') and os.path.exists(f'{p["dir"]}/{q[1]}'): out[q[0]] = f'{p["dir"]}/{q[1]}'
        for key, end in (('aomapTexture', 'ao'), ('normalmapTexture', 'normal')):
            f = f'{p["dir"]}/{W[p["name"]].src}_{end}.png'
            if key not in out and os.path.exists(f): out[key] = f
        return out

    def at_rest(self, name):
        """A garment on a plain body, for pictures that follow height and front."""
        p = self.piece(name); v = self.mh.body('male', {'caucasian': 1.}, .5); pos, _, _, _ = self.mh.fitted(v, p['clo'])
        return pos[p['corners'][:, 0]], {b: self.mh.joint(v, HEAD[b]) for b in ('upperarmL', 'handL', 'chest', 'neck')}

    def picture(self, name):
        """A garment's picture made grey (the dye itself is .72, which leaves room for brighter seams), its folds and stitching kept.
        Returns linear colour, opacity and surface normals for its cell."""
        g, p = W[name], self.piece(name); m = self.material(p); w, h = g.cell; x0, y0, x1, y1 = p['box']; hair = g.kind == 'hair'
        def crop(path, mode):
            im = Image.open(path).convert(mode); s = im.size
            im = im.crop((int(x0 * s[0]), int(y0 * s[1]), int(np.ceil(x1 * s[0])), int(np.ceil(y1 * s[1])))).resize((w, h), Image.LANCZOS)
            return np.asarray(im).astype(np.float32) / 255
        a = crop(m['diffuseTexture'], 'RGBA'); rgb, al = a[..., :3], a[..., 3]
        T, B = uv_raster((p['uv'] - [x0, y0]) / [x1 - x0, y1 - y0], p['idx'], w, h); used = T >= 0
        lum = rgb @ np.array([.3, .55, .15], np.float32); L = linear(lum); ok = used & (al > .5) if not hair else al > .6
        inner = p['inner'][p['idx'][:, 0]][np.maximum(T, 0)] & used
        if g.printed:      # the source shirt is blue with an orange print: only the blue is cloth
            bad = cv2.dilate((rgb[..., 2] <= rgb[..., 0] * 1.25).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
            L = bleed(np.where(bad, 0, L), ~bad & used, (2, 4, 8, 16, 32, 64))
        D = L / max(float(np.percentile(L[ok], 72 if hair else 50)), 1e-4)
        if name == 'jacket': D = np.where(inner, np.clip(L / float(np.median(L[inner])), .3, 2.2), L / float(np.median(L[used & ~inner])))
        for (a0, b0, a1, b1) in g.marks or []:      # maker's marks smoothed out
            s = np.s_[int(b0 * h):int(b1 * h), int(a0 * w):int(a1 * w)]; D[s] = cv2.medianBlur(np.clip(D[s] * 100, 0, 255).astype(np.uint8), 31) / 100
        if g.flat: D = 1 + (np.clip(D, .4, 2) - 1) * (1 - g.flat)
        if g.blank: D = np.full_like(D, g.blank)
        if g.denim: D = np.clip(D, .25, 2.4) ** .85
        if 'aomapTexture' in m and not hair: D = D * (.5 + .5 * crop(m['aomapTexture'], 'L'))
        col = np.repeat(np.clip(D * .72, 0, 1)[..., None], 3, -1).astype(np.float32)
        if name == 'suit':      # the shirt stays white and the tie its own colour; jacket and trousers are dyed
            col[inner] = np.clip(linear(rgb[inner]), 0, 1); red = inner & (rgb[..., 0] > rgb[..., 2] * 1.6); col[red] = lum[red][:, None] * np.array([.10, .03, .035])
        if g.solo: col = linear(rgb) * ((.5 + .5 * crop(m['aomapTexture'], 'L'))[..., None] if 'aomapTexture' in m else 1)
        X, j = self.at_rest(name); t = p['idx'][np.maximum(T, 0)]; X = (X[t] * B[..., None]).sum(2)
        if g.hivis: col = hivis(X, used)
        if g.quilt: col = np.repeat(quilt(X, j)[..., None], 3, -1)
        if g.wool: col = np.repeat((.72 * (1 + .05 * np.random.default_rng(5).normal(0, 1, (h, w))) * (.86 + .14 * np.clip(D, .5, 1.1)))[..., None], 3, -1)
        col = bleed(col, al > .35 if hair else used)
        n = np.zeros((h, w, 3), np.float32); n[..., 2] = 1
        if 'normalmapTexture' in m and not (g.blank or g.quilt or g.hivis or g.wool or hair): n = crop(m['normalmapTexture'], 'RGB') * 2 - 1
        return col, al if hair else np.ones((h, w), np.float32), n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)


def linear(c): return np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4).astype(np.float32)
def encoded(c): return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)


def uv_raster(uv, idx, w, h):
    """Which triangle covers each texel (-1 none), and where in it."""
    T = np.full((h, w), -1, int); B = np.zeros((h, w, 3)); q = uv * [w, h]
    for t, (a, b, c) in enumerate(idx):
        A, M, C = q[a], q[b], q[c]; area = (M[0] - A[0]) * (C[1] - A[1]) - (M[1] - A[1]) * (C[0] - A[0])
        if abs(area) < 1e-9: continue
        lo = np.maximum(np.floor(np.minimum(np.minimum(A, M), C) - 1), 0).astype(int); hi = np.minimum(np.ceil(np.maximum(np.maximum(A, M), C) + 1), [w - 1, h - 1]).astype(int)
        X, Y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + .5, np.arange(lo[1], hi[1] + 1) + .5)
        w0 = ((M[0] - X) * (C[1] - Y) - (M[1] - Y) * (C[0] - X)) / area; w1 = ((C[0] - X) * (A[1] - Y) - (C[1] - Y) * (A[0] - X)) / area; w2 = 1 - w0 - w1
        m = (w0 > -.02) & (w1 > -.02) & (w2 > -.02)
        if m.any(): s = np.s_[lo[1]:hi[1] + 1, lo[0]:hi[0] + 1]; T[s][m] = t; B[s][m] = np.stack([w0, w1, w2], -1)[m]
    return T, B


def bleed(rgb, known, r=(1, 2, 4, 8, 16)):
    """Spread colour past the edge of what is drawn, so smaller copies of the picture have no pale or dark seams."""
    rgb = rgb.astype(np.float32).copy(); known = known.astype(bool).copy(); wide = rgb.ndim == 3
    for k in r:
        n = k * 2 + 1; m = known.astype(np.float32); d = cv2.blur(m, (n, n)); c = cv2.blur(rgb * (m[..., None] if wide else m), (n, n))
        new = ~known & (d > 1e-3); rgb[new] = c[new] / (d[new][:, None] if wide else d[new]); known |= new
    return rgb


def quilt(X, j):
    """A padded jacket: soft tubes round the body and sleeves, dark in the stitching, a zip down the front."""
    ax = j['handL'] - j['upperarmL']; ax = ax / np.linalg.norm(ax); Y = np.stack([np.abs(X[..., 0]), X[..., 1], X[..., 2]], -1)
    along = (Y - j['upperarmL']) @ ax; arm = along > .25; s = np.where(arm, along / .62, X[..., 1] / .66); u = np.abs((s - np.floor(s)) - .5) * 2      # 0 on a tube's crown, 1 in the seam
    D = .78 - .16 * u ** 3 - .42 * smooth(.9, 1, u); front = (X[..., 2] > .4) & ~arm
    D = np.where(front, D * (1 - .55 * (1 - smooth(.02, .1, np.abs(X[..., 0])))), D)
    crease = np.sin(X[..., 0] * 9 + 3 * np.sin(X[..., 1] * 5.1)) * np.sin(X[..., 2] * 11 + X[..., 1] * 3)
    return np.clip(D * (1 + .05 * crease), .1, 1).astype(np.float32)


def hivis(X, used):
    """A road worker's vest: lime, with grey reflecting bands edged in orange."""
    y, x = X[..., 1], np.abs(X[..., 0]); lo, hi = y[used].min(), y[used].max(); k = (y - lo) / (hi - lo); col = np.ones((*y.shape, 3), np.float32) * [.62, .84, .04]
    band = lambda t: (np.abs(k - .30) < .045 * t) | ((np.abs(x - .95) < .22 * t) & (k > .30))
    col[band(1.6)] = [.95, .22, .02]; col[band(1)] = [.62, .64, .66]
    return (col * (1 - .6 * (1 - smooth(.02, .06, x)) * (X[..., 2] > .4))[..., None]).astype(np.float32)


def pack_cells(names):
    """Each picture goes as high up as it fits, tallest first: {name: (x, y, w, h)} in pixels."""
    at, top = {}, np.zeros(ATLAS // 4, int)
    for n in sorted(names, key=lambda n: (-W[n].cell[1], -W[n].cell[0], n)):
        w, h = W[n].cell; k = w // 4; y, x = min((top[i:i + k].max(), i) for i in range(len(top) - k + 1))
        if y + h > ATLAS: raise SystemExit(f'wardrobe full at {n}')
        at[n] = (x * 4, y, w, h); top[x:x + k] = y + h
    print('wardrobe rows used', top.max(), 'of', ATLAS)
    return at
