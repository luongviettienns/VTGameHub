"""Bake daytime skylight and Embree raytraced nighttime architectural GI onto meshes from sculpt.cjs."""
from pathlib import Path
import gzip, base64, json
import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

temp = Path('build/typhu')
groups = json.loads((temp/'meshes.json').read_text())
lights = json.loads((temp/'lights.json').read_text())
rng = np.random.default_rng(29)

def bake_lighting(name, p, n, rgb, em, triangles):
    env = EmbreeScene()
    geometry = TriangleMesh(env, p, triangles.astype('int32'))
    origins = np.ascontiguousarray(p + n * .004, dtype='float32')
    def distances(direction):
        return env.run(origins, np.float32([direction]), query='DISTANCE')
    ao = np.zeros(len(n), dtype='float32')
    sun = np.zeros(len(n), dtype='float32')
    for j in range(52):
        h = (j + .5) / 26 - 1
        a = j * 2.399963
        v = np.float32([np.cos(a) * np.sqrt(1 - h*h), h, np.sin(a) * np.sqrt(1 - h*h)])
        ao += np.maximum(n @ v, 0) * np.maximum(0, 1 - distances(v) / .595) / 13
    for j in range(16):
        v = np.float32([-.58, 1, .45]) + rng.normal(0, .078, 3)
        v /= np.linalg.norm(v)
        sun += np.maximum(n @ v, 0) * (distances(v) > 10) / 16
    hemi = n[:, 1] * .5 + .5
    fill = np.array([.59, .655, .765], dtype='float32') + hemi[:, None] * np.float32([.176, .166, .108])
    day_diff = (1 - np.clip(ao, 0, 1)[:, None] * np.float32([.41, .45, .43])) * fill + sun[:, None] * np.float32([.419, .335, .201])
    day_rgb = np.clip(rgb * day_diff, 0, 255).round().astype('uint8')

    if name.startswith('hero'):
        return day_rgb, None

    # Nighttime cool moonlit GI + Embree raytraced architectural lights
    moon = np.zeros(len(n), dtype='float32')
    for j in range(8):
        v = np.float32([.52, 1.0, -.38]) + rng.normal(0, .085, 3)
        v /= np.linalg.norm(v)
        moon += np.maximum(n @ v, 0) * (distances(v) > 10) / 8
    sky = (1 - np.clip(ao, 0, 1)[:, None] * np.float32([.52, .52, .45])) * (
        np.float32([.18, .22, .41]) + hemi[:, None] * np.float32([.10, .13, .23])
    ) + moon[:, None] * np.float32([.13, .18, .32])

    bounce = np.zeros((len(n), 3), dtype='float32')
    if name == 'city' and lights:
        jitters = np.float32([
            [0.0, 0.0, 0.0],
            [0.038, 0.022, -0.028],
            [-0.036, -0.018, 0.032],
        ])
        for L in lights:
            lx, ly, lz, lr, lg, lb, rad, strength = L[:8]
            is_spot = len(L) > 8
            lpos = np.float32([lx, ly, lz])
            toL = lpos - origins
            dist2 = np.einsum('ij,ij->i', toL, toL)
            mask = (dist2 > 1e-4) & (dist2 < rad * rad)
            idx_m = np.flatnonzero(mask)
            if len(idx_m) == 0:
                continue
            d = np.sqrt(dist2[idx_m])
            dirL = toL[idx_m] / d[:, None]
            if is_spot:
                sdx, sdy, sdz, cos_out, cos_in = L[8:13]
                spot_cos = -(dirL * np.float32([sdx, sdy, sdz])).sum(axis=1)
                t = np.clip((spot_cos - cos_out) / max(cos_in - cos_out, 1e-4), 0.0, 1.0)
                spot_mask = t * t * (3.0 - 2.0 * t)
                wrap = (np.maximum((n[idx_m] * dirL).sum(axis=1) + 0.52, 0.0) / 1.52) * spot_mask
            else:
                wrap = np.maximum((n[idx_m] * dirL).sum(axis=1) + 0.22, 0.0) / 1.22
            sub = wrap > 1e-3
            if not np.any(sub):
                continue
            idx_s = idx_m[sub]
            d_s = d[sub]
            wrap_s = wrap[sub]
            orig_s = np.ascontiguousarray(origins[idx_s], dtype='float32')
            vis = np.zeros(len(idx_s), dtype='float32')
            for joff in jitters:
                vec = (lpos + joff) - orig_s
                dl = np.linalg.norm(vec, axis=1)
                ud = np.ascontiguousarray(vec / np.maximum(dl[:, None], 1e-5), dtype='float32')
                hit = env.run(orig_s, ud, query='DISTANCE')
                vis += (hit >= dl - 0.105)
            vis /= len(jitters)
            u = d_s / rad
            falloff_k = 0.85 if is_spot else 1.45
            att = ((1.0 - u * u) ** 2) / (1.0 + falloff_k * d_s * d_s)
            bounce[idx_s] += (att * vis * wrap_s * strength)[:, None] * np.float32([lr, lg, lb])

    albedo = rgb.astype('float32') / 255.0
    lit = albedo * (sky + bounce)
    lit = lit / (1.0 + 0.24 * np.maximum(0.0, lit - 0.62))

    # Apply crisp emissive windows, silk lanterns, and incandescent bulb cores
    warm_win = (em >= 1) & (em <= 190)
    if np.any(warm_win):
        w = 0.60 + 0.40 * (em[warm_win].astype('float32') / 190.0)
        lit[warm_win] = albedo[warm_win] * 0.14 + w[:, None] * np.float32([1.0, 0.76, 0.36])
    cool_win = (em >= 191) & (em <= 215)
    if np.any(cool_win):
        lit[cool_win] = albedo[cool_win] * 0.15 + np.float32([0.76, 0.90, 1.0]) * 0.90
    lantern = (em >= 216) & (em <= 233)
    if np.any(lantern):
        lit[lantern] = np.clip(albedo[lantern] * 1.15 + np.float32([0.24, 0.13, 0.03]), 0.0, 1.0)
    tail = (em >= 234) & (em <= 240)
    if np.any(tail):
        lit[tail] = np.clip(albedo[tail] * 1.25 + np.float32([0.18, 0.02, 0.02]), 0.0, 1.0)
    bulb = em >= 241
    if np.any(bulb):
        lit[bulb] = np.float32([1.0, 0.95, 0.78])

    night_rgb = np.clip(lit * 255.0, 0, 255).round().astype('uint8')
    return day_rgb, night_rgb

# Quantized XYZ (millimetres) and sRGB. Delta-code indexes to shrink the download.
out = bytearray()
with (temp/'meshes.bin').open('rb') as f:
    for info in groups:
        name, count, nb = info
        p, n = [np.fromfile(f, '<f4', count * 3).reshape(-1, 3) for _ in range(2)]
        rgb = np.fromfile(f, 'u1', count * 3).reshape(-1, 3)
        em = np.fromfile(f, 'u1', count)
        faces = np.fromfile(f, '<u4', nb).reshape(-1, 3)
        day_rgb, night_rgb = bake_lighting(name, p, n, rgb, em, faces)
        xyz = (p * 1000).round().astype('<i2')
        em_flag = (em > 0).astype('<i2')[:, None]
        key = np.column_stack((xyz, day_rgb, em_flag))
        vertices, idx = np.unique(key, axis=0, return_inverse=True)
        remap, first = np.unique(idx.ravel(), return_index=True)
        order = np.argsort(first)
        vertices = vertices[order]
        inv_order = np.argsort(order)
        mapped = inv_order[idx.ravel()]
        i = mapped[faces.ravel()]
        info[1] = len(vertices)
        out.extend(vertices[:, :3].T.astype('<i2').tobytes())
        out.extend(vertices[:, 3:6].T.astype('uint8').tobytes())
        if night_rgb is not None:
            counts = np.bincount(mapped, minlength=len(vertices)).astype('float32')
            n_avg = np.empty((len(vertices), 3), dtype='uint8')
            for ch in range(3):
                n_avg[:, ch] = np.clip(
                    np.bincount(mapped, weights=night_rgb[:, ch], minlength=len(vertices)) / np.maximum(counts, 1.0),
                    0, 255
                ).round().astype('uint8')
            out.extend(n_avg.T.tobytes())
        delta = np.diff(i, prepend=0)
        out.extend(delta.astype('<i4').tobytes())
        print(name, len(vertices), nb // 3)
data = base64.b64encode(gzip.compress(bytes(out), compresslevel=7, mtime=0)).decode('ascii')
Path('games/typhu/city.js').write_text('const townMeshes=' + json.dumps(groups) + '\nconst townBytes="' + data + '"\n')
print('packed bytes', len(data))
