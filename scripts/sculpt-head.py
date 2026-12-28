"""Sculpts Christian's memoji head. Units: 1 = 100 px of the memoji, eye line y=0, eyes at x=+-0.46, he faces +z.

Run it with: python scripts/sculpt-head.py public/desk/head.glb"""
import json
import struct
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

F = np.float32


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def ellipsoid(p, c, r):
    q = p - np.array(c, F)
    r = np.array(r, F)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1) / np.maximum(k1, 1e-6)


def box(p, c, half, round_):
    q = np.abs(p - np.array(c, F)) - np.array(half, F) + round_
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - round_


def rotate(p, c, axis, degrees):
    a = np.radians(degrees)
    i, j = [(1, 2), (2, 0), (0, 1)][axis]
    q = p - np.array(c, F)
    out = q.copy()
    out[:, i] = np.cos(a) * q[:, i] + np.sin(a) * q[:, j]
    out[:, j] = -np.sin(a) * q[:, i] + np.cos(a) * q[:, j]
    return out


def spline(points, n):
    """Catmull-Rom through rows of (x, y, z, radius)."""
    pts = np.array(points, F)
    pts = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    spans = len(pts) - 3
    out = []
    for t in np.linspace(0, spans, n):
        i = min(int(t), spans - 1)
        u = t - i
        a, b, c, d = pts[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out, F)


def tube(p, points, n=14):
    """A tapered lock, limb or line."""
    s = spline(points, n)
    best = np.full(len(p), 1e9, F)
    for a, b in zip(s[:-1], s[1:]):
        ab = b[:3] - a[:3]
        t = np.clip(((p - a[:3]) @ ab) / max(ab @ ab, 1e-9), 0, 1)
        best = np.minimum(best, np.linalg.norm(p - a[:3] - t[:, None] * ab, axis=1) - a[3] - t * (b[3] - a[3]))
    return best


def both(p):
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    return q


# ---------------------------------------------------------------- meshing

def gradient(f, p, e=0.006):
    g = np.stack([f(p + np.eye(3, dtype=F)[i] * e) - f(p - np.eye(3, dtype=F)[i] * e) for i in range(3)], 1)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)


def mesh(f, lo, hi, h):
    """Naive surface nets. Only the blocks near the surface are sampled finely."""
    lo = np.array(lo, F)
    B = 4
    blocks = np.ceil((np.array(hi) - lo) / (h * B)).astype(int)
    centre = np.stack(np.meshgrid(*[np.arange(n) for n in blocks], indexing="ij"), -1).reshape(-1, 3)
    d = f((lo + (centre + 0.5) * h * B).astype(F))
    size = blocks * B
    field = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(blocks), B, 0), B, 1), B, 2).astype(F)
    active = centre[np.abs(d) < h * B * 1.5 + 0.04]
    local = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing="ij"), -1).reshape(-1, 3)
    ids = (active[:, None] * B + local[None]).reshape(-1, 3)
    values = np.concatenate([f((lo + part * h).astype(F)) for part in np.array_split(ids, max(1, len(ids) // 300000))])
    field[ids[:, 0], ids[:, 1], ids[:, 2]] = values
    inside = field < 0
    corners = np.array([[i, j, k] for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    cut = lambda c: tuple(slice(c[a], size[a] - 1 + c[a]) for a in range(3))
    count = sum(inside[cut(c)].astype(int) for c in corners)
    cells = np.argwhere((count > 0) & (count < 8))
    index = np.full(size, -1)
    index[tuple(cells.T)] = np.arange(len(cells))
    total, hits = np.zeros((len(cells), 3), F), np.zeros((len(cells), 1), F)
    for a in corners:
        for axis in range(3):
            if a[axis]:
                continue
            b = a.copy()
            b[axis] = 1
            va, vb = field[tuple((cells + a).T)], field[tuple((cells + b).T)]
            crosses = (va < 0) != (vb < 0)
            t = np.where(crosses, va / np.where(crosses, va - vb, 1), 0)
            total += np.where(crosses[:, None], a + (b - a) * t[:, None], 0).astype(F)
            hits += crosses[:, None]
    v = (lo + (cells + total / hits) * h).astype(F)
    for _ in range(2):
        v = v - np.clip(f(v), -h / 2, h / 2)[:, None] * gradient(f, v)
    faces = []
    for axis in range(3):
        a, b = (axis + 1) % 3, (axis + 2) % 3
        head = [slice(1, None)] * 3
        head[axis] = slice(0, -1)
        tail = list(head)
        tail[axis] = slice(1, None)
        s0, s1 = inside[tuple(head)], inside[tuple(tail)]
        edge = np.argwhere(s0 != s1)
        flip = s0[tuple(edge.T)]
        offset = np.ones(3, int)
        offset[axis] = 0
        e = edge + offset
        da, db = np.eye(3, dtype=int)[a], np.eye(3, dtype=int)[b]
        q = np.stack([index[tuple((e - o).T)] for o in (da + db, db, 0 * da, da)], 1)
        q[~flip] = q[~flip][:, ::-1]
        faces += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    faces = np.concatenate(faces)
    # Shapes that run out of their box are left open there.
    return v, faces[(faces >= 0).all(1)]


def shade(world, v, n, strength):
    """Soft contact shadow, read straight off the shapes."""
    dark = np.zeros(len(v), F)
    for step, weight in ((0.05, 0.9), (0.12, 0.6), (0.26, 0.4), (0.5, 0.2)):
        dark += weight * np.clip(step - world(v + n * step), 0, None) / step
    return np.clip(1 - strength * dark, 0.25, 1)


SPAN = 4


def step(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


# his outline from the side, forehead to chin to nape to crown: (z, y)
SIDE = [(0.9, 0.0), (0.945, 0.28), (0.94, 0.58), (0.85, 0.93), (0.61, 1.25), (0.22, 1.45), (-0.22, 1.5), (-0.68, 1.4), (-1.05, 1.13), (-1.27, 0.75), (-1.31, 0.34), (-1.2, -0.08), (-0.97, -0.47),
        (-0.67, -0.82), (-0.28, -1.07), (0.12, -1.185), (0.42, -1.215), (0.665, -1.165), (0.8, -0.99), (0.885, -0.74), (0.905, -0.4), (0.893, -0.18)]


def egg(p):
    """The head: `SIDE` seen from the side, and from the front the outline of the memoji, one curve from temple to chin."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    n = 2.12 + 0.38 * step(y, -0.5, 0.7) + 0.26 * step(-y, 0.3, 1.1)  # fuller again at the jaw
    yz = np.hypot(y, z) / np.interp(np.arctan2(y, z), *ROUND)
    return (np.abs(x / 0.92) ** n + yz ** n) ** (1 / n) - 1


def face(p):
    # divided by its slope, so it is a distance close to the surface
    e = 0.004
    v = egg(p)
    g = np.stack([egg(p + np.eye(3, dtype=F)[i] * e) - egg(p - np.eye(3, dtype=F)[i] * e) for i in range(3)], 1) / (2 * e)
    return (v / np.maximum(np.linalg.norm(g, axis=1), 0.35)).astype(F)


def smooth(points, n=60, closed=False):
    pts = np.array(points, F)
    if closed:
        pts = np.vstack([pts[-1], pts, pts[:2]])
    else:
        pts = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    spans = len(pts) - 3
    out = []
    for t in np.linspace(0, spans, n, endpoint=not closed):
        i = min(int(t), spans - 1); u = t - i
        a, b, c, d = pts[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out, F)


def polar(points):
    q = smooth(points, 720, True)
    angle = np.arctan2(q[:, 1], q[:, 0]); order = np.argsort(angle)
    angle, far = angle[order], np.linalg.norm(q, axis=1)[order]
    return np.concatenate([angle - 2 * np.pi, angle, angle + 2 * np.pi]), np.tile(far, 3)


ROUND = polar(SIDE)


def flat(p, poly):
    """Distance to a drawn outline, seen from the front."""
    q = p[:, :2]
    d = np.full(len(q), 1e9, F)
    inside = np.zeros(len(q), bool)
    for a, b in zip(poly, np.roll(poly, -1, 0)):
        ab = b - a
        t = np.clip(((q - a) @ ab) / max(ab @ ab, 1e-9), 0, 1)
        d = np.minimum(d, np.linalg.norm(q - a - t[:, None] * ab, axis=1))
        inside ^= ((a[1] > q[:, 1]) != (b[1] > q[:, 1])) & (q[:, 0] < (b[0] - a[0]) * (q[:, 1] - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    return np.where(inside, -d, d)


# ---- eyes, brows, mouth: outlines traced off the memoji
EYE = 0.46
OPEN = smooth([(0.205, -0.03), (0.25, 0.09), (0.35, 0.165), (0.46, 0.182), (0.58, 0.16), (0.68, 0.08), (0.715, 0.0), (0.68, -0.09), (0.59, -0.165), (0.46, -0.19), (0.33, -0.165), (0.24, -0.105)], 72, True)
BROW = np.vstack([smooth([(0.222, 0.305), (0.255, 0.355), (0.34, 0.412), (0.46, 0.438), (0.58, 0.405), (0.68, 0.32), (0.73, 0.232)], 30),
                  smooth([(0.722, 0.23), (0.61, 0.292), (0.47, 0.314), (0.35, 0.306), (0.25, 0.28)], 24)])
LASH = smooth([(0.207, 0.0), (0.255, 0.095), (0.35, 0.168), (0.46, 0.186), (0.58, 0.165), (0.68, 0.088), (0.732, 0.0)], 22)
LINE = np.array([(-0.285, -0.685), (-0.16, -0.735), (0, -0.752), (0.16, -0.735), (0.285, -0.685)], F)
LINE_AT = smooth(LINE, 24)


def front(x, y):
    z = np.linspace(0.0, 1.4, 1400, dtype=F)
    p = np.stack([np.full_like(z, x), np.full_like(z, y), z], 1)
    return float(z[np.where(bare(p) < 0)[0].max()])


# the edge of his jaw from the side, below the ear to the chin: z and y
JAW = [-0.6, -0.15, 0.7], [-0.86, -0.93, -1.27]


def bare(p):
    """Skin without holes."""
    m = both(p)
    d = face(p)
    d = smin(d, ellipsoid(m, (0.46, -0.4, 0.46), (0.33, 0.3, 0.33)), 0.3)  # cheeks
    d = smin(d, tube(p, [(0, 0.1, 0.78, 0.07), (0, -0.15, 0.82, 0.085), (0, -0.33, 0.87, 0.11)], 8), 0.22)  # bridge
    d = smin(d, ellipsoid(p, (0, -0.405, 0.965), (0.175, 0.13, 0.165)), 0.1)
    d = smin(d, ellipsoid(p, (0, -1.09, 0.7), (0.25, 0.15, 0.155)), 0.18)  # chin
    d = smax(d, (np.interp(p[:, 2], *JAW) - p[:, 1]) * 0.92, 0.1)  # flat below the jaw, so that it has an edge
    d = smin(d, ellipsoid(m, (0.12, -0.42, 0.905), (0.085, 0.075, 0.1)), 0.07)
    return d


# How thick his neck is, each 15 degrees from front to back round (0, -0.28), from its top down into the collar of his T-shirt.
NECK_AT = [-2.2, -2.05, -1.75, -1.6, -1.45, -1.3, -0.8]
NECK = np.array([
    [0.53, 0.57, 0.62, 0.64, 0.65, 0.65, 0.62, 0.58, 0.54, 0.5, 0.47, 0.45, 0.44],
    [0.555, 0.59, 0.625, 0.64, 0.65, 0.64, 0.6, 0.56, 0.52, 0.48, 0.45, 0.43, 0.42],
    [0.57, 0.58, 0.58, 0.57, 0.57, 0.55, 0.53, 0.49, 0.45, 0.42, 0.395, 0.38, 0.375],
    [0.56, 0.56, 0.55, 0.535, 0.521, 0.5, 0.475, 0.44, 0.405, 0.375, 0.35, 0.335, 0.33],
    [0.54, 0.535, 0.525, 0.505, 0.485, 0.47, 0.44, 0.405, 0.375, 0.35, 0.325, 0.312, 0.306],
    [0.52, 0.515, 0.505, 0.49, 0.47, 0.456, 0.427, 0.391, 0.365, 0.341, 0.314, 0.295, 0.287],
    [0.5, 0.495, 0.485, 0.465, 0.44, 0.423, 0.391, 0.354, 0.328, 0.303, 0.276, 0.259, 0.252]], F)


def round_neck():
    """The table as a few smooth waves, round and down, so that the neck has no ridges."""
    y, a = np.meshgrid(NECK_AT, np.radians(np.arange(0, 181, 15)), indexing="ij")
    waves = [y.ravel() ** k * np.cos(n * a.ravel()) for k in range(3) for n in range(5)]
    return np.linalg.lstsq(np.stack(waves, 1), NECK.ravel().astype(float), rcond=None)[0]


NECK_WAVES = round_neck()


def neck(p):
    z = p[:, 2] + 0.28
    a = np.arctan2(p[:, 0], z)
    y = np.clip(p[:, 1], NECK_AT[0], NECK_AT[-1])
    thick = sum(w * y ** (i // 5) * np.cos(i % 5 * a) for i, w in enumerate(NECK_WAVES))
    return smax((np.hypot(p[:, 0], z) - thick).astype(F), p[:, 1] + 0.5, 0.1)


def soft(p):
    """How round the corner between head and neck is: tight under his chin and jaw, wide at the nape, gone where the collar begins."""
    slant = p[:, 1] + 0.45 * p[:, 2]
    return (0.02 + (0.62 - 0.5 * step(p[:, 2], -0.55, -0.05)) * step(slant, -1.75, -1.05)).astype(F)


def skin(p):
    m = both(p)
    d = smin(bare(p), neck(p), soft(p))
    d = smin(d, tube(p, [(x, y, front(x, y) - 0.025, r) for x, y, r in ((-0.17, -0.67, 0.025), (0, -0.69, 0.052), (0.17, -0.67, 0.025))], 10), 0.07)  # upper lip
    d = smin(d, tube(p, [(x, y, front(x, y) - 0.035, r) for x, y, r in ((-0.15, -0.785, 0.028), (0, -0.815, 0.05), (0.15, -0.785, 0.028))], 10), 0.06)  # lower lip
    ear = rotate(rotate(m, (0.965, -0.2, -0.12), 1, -32), (0, 0, 0), 2, -8)
    e = ellipsoid(ear, (0, 0, 0), (0.15, 0.345, 0.2))
    e = smax(e, -ellipsoid(ear, (0.14, 0.03, 0.09), (0.1, 0.235, 0.13)), 0.05)
    e = smin(e, ellipsoid(ear, (0.075, -0.06, 0.17), (0.04, 0.07, 0.05)), 0.05)
    d = smin(d, e, 0.07)
    return smax(d, -np.maximum(flat(m, OPEN), 0.3 - p[:, 2]), 0.025)


def on_skin(p, outline, thick):
    """A thin drawn layer on the face."""
    return smax(flat(both(p), outline), np.abs(bare(p)) - thick, 0.012)


def brows(p):
    return on_skin(p, BROW, 0.03)


def lashes(p):
    n = len(LASH)
    pts = [(x, y, front(x, y) + 0.004, 0.006 + 0.017 * np.sin(np.pi * min(1, (i + 2) / (n + 1))) ** 0.7) for i, (x, y) in enumerate(LASH)]
    return tube(both(p), pts, 40)


def mouth(p):
    n = len(LINE_AT)
    return tube(p, [(x, y, front(x, y) + 0.0, 0.007 + 0.013 * np.sin(np.pi * i / (n - 1))) for i, (x, y) in enumerate(LINE_AT)], 40)


def chin_line():
    """The lower edge of his chin and jaw as you see it from the front, from the middle to one side: where the beard grows. With how far round each point is, in degrees."""
    round_, far, z = np.arange(0, 51, 5), np.linspace(0.3, 1.1, 200), np.linspace(0.3, 1.05, 80)
    a, r, z = np.meshgrid(np.radians(round_), far, z, indexing="ij")
    inside = bare(np.stack([np.sin(a) * r, -0.45 - np.cos(a) * r, z], -1).reshape(-1, 3).astype(F)).reshape(a.shape) < 0
    edge = far[len(far) - 1 - np.argmax(inside.any(2)[:, ::-1], 1)]
    edge = np.polyval(np.polyfit(round_, edge, 3), round_) - 0.045  # smooth, and a little up the front so that it shows
    return [(d, x, y, front(x, y)) for d, x, y in zip(round_, np.sin(np.radians(round_)) * edge, -0.45 - np.cos(np.radians(round_)) * edge)]


CHIN = [(x, y, z, 0.125 * max(0.1, 1 - (d / 50) ** 2.6)) for d, x, y, z in chin_line()]
MUSTACHE = [(0, -0.626, 0, 0.04), (0.07, -0.626, 0, 0.049), (0.15, -0.627, 0, 0.052), (0.24, -0.635, 0, 0.049), (0.32, -0.655, 0, 0.054), (0.37, -0.692, 0, 0.036), (0.395, -0.72, 0, 0.013)]


def whiskers(p):
    """How far outside his mustache, and outside his beard."""
    q = both(p)
    return tube(q * np.array([1, 1, 0], F), MUSTACHE, 30), tube(q, CHIN, 40)


def beard(p):
    """Mustache and beard: a thin layer that rises out of the skin, so that no edge shows."""
    d, on = np.minimum(*whiskers(p)), skin(p)
    return np.maximum(np.maximum(d, -on - 0.03), on + 0.004 - 0.022 * step(-d, 0.002, 0.04))


# ---- hair
def unroll(p):
    """The head as a flat map: how far round from the nose, and how high."""
    return np.stack([np.arctan2(p[:, 0], p[:, 2]) * 0.9, p[:, 1]], 1)


HAIRLINE = [(0.3, 0.925), (0.5, 0.94), (0.7, 0.85), (0.83, 0.6)]  # traced from the front, then down the temple on the map
TOP = [(np.arctan2(x, front(x, y)) * 0.9, y) for x, y in HAIRLINE]
TEMPLE = [(1.09, 0.34), (1.14, 0.16), (1.2, 0.0), (1.27, -0.2), (1.3, -0.4)]
OPENING = np.vstack([smooth([(-u, y) for u, y in reversed(TOP + TEMPLE)] + [(0, 0.915)] + TOP + TEMPLE, 90), [(1.3, -2), (-1.3, -2)]]).astype(F)

FRONT_LOCKS = [
    # his left: the big smooth roll and the wave over it, combed back
    ([(0.2, 1.0, 0.68, 0.1), (0.42, 1.17, 0.66, 0.26), (0.7, 1.2, 0.48, 0.3), (0.93, 1.02, 0.1, 0.27), (0.94, 0.8, -0.4, 0.2), (0.8, 0.6, -0.75, 0.1)]),
    ([(0.05, 0.98, 0.76, 0.07), (0.1, 1.3, 0.8, 0.16), (0.28, 1.54, 0.66, 0.23), (0.55, 1.56, 0.42, 0.22), (0.76, 1.46, 0.1, 0.16), (0.82, 1.3, -0.25, 0.1)]),
    ([(0.35, 1.5, 0.4, 0.2), (0.55, 1.5, 0.05, 0.24), (0.68, 1.3, -0.4, 0.22), (0.68, 1.0, -0.75, 0.12)]),
    # the middle: up to the peak
    ([(-0.1, 0.97, 0.76, 0.1), (-0.13, 1.28, 0.84, 0.2), (-0.06, 1.6, 0.66, 0.24), (0.06, 1.74, 0.3, 0.2), (0.16, 1.66, -0.15, 0.16), (0.2, 1.4, -0.55, 0.1)]),
    # his right: flat locks side by side, up and back
    ([(-0.27, 0.98, 0.74, 0.09), (-0.33, 1.24, 0.79, 0.19), (-0.46, 1.44, 0.55, 0.23), (-0.5, 1.5, 0.15, 0.22), (-0.42, 1.44, -0.3, 0.17), (-0.34, 1.2, -0.7, 0.1)]),
    ([(-0.45, 0.97, 0.67, 0.09), (-0.55, 1.14, 0.66, 0.18), (-0.71, 1.26, 0.38, 0.21), (-0.76, 1.24, 0.0, 0.2), (-0.7, 1.12, -0.42, 0.16), (-0.6, 0.9, -0.75, 0.08)]),
    ([(-0.61, 0.9, 0.56, 0.08), (-0.73, 1.01, 0.5, 0.15), (-0.86, 1.05, 0.2, 0.18), (-0.88, 0.98, -0.15, 0.17), (-0.83, 0.84, -0.5, 0.13), (-0.7, 0.6, -0.8, 0.06)]),
    ([(-0.76, 0.76, 0.42, 0.06), (-0.85, 0.8, 0.32, 0.11), (-0.93, 0.78, 0.03, 0.13), (-0.93, 0.68, -0.3, 0.12), (-0.86, 0.5, -0.62, 0.07)]),
]


def nape(p):
    """The end of his hair behind the ears: down along them to a soft V on his neck. y, by how far round from the back."""
    return np.interp(np.arctan2(np.abs(p[:, 0]), -p[:, 2]), np.radians([0, 14, 38, 58, 72, 84, 96]), [-1.12, -1.06, -0.9, -0.68, -0.46, -0.1, 0.2]).astype(F)


def mass(p):
    """His hair without the locks of the back: short below, full from the ears up and at the crown."""
    round_ = ellipsoid(p, (0, 0.86, -0.3), (1.05, 0.94, 1.14))
    return smin(round_, face(p) - (0.01 + 0.12 * step(p[:, 1], -0.6, 0.6)), 0.2)


def lay(d, p, locks, steps, blend):
    """Adds locks to a shape."""
    cell, inside = np.unique(np.floor(p * 5).astype(int) @ np.array([1, 100, 10000]), return_index=True, return_inverse=True)[1:]
    cell = np.floor(p[cell] * 5) / 5
    order = np.argsort(inside, kind="stable")
    start = np.append(np.searchsorted(inside[order], np.arange(len(cell))), len(p))
    for lock in locks:
        q = np.array(lock, F)
        lo, hi = (q[:, :3] - q[:, 3:]).min(0) - 0.2, (q[:, :3] + q[:, 3:]).max(0) + 0.2
        cells = np.where(((cell + 0.2 > lo) & (cell < hi)).all(1))[0]  # only the points round this lock
        if len(cells):
            near = np.concatenate([order[start[k]:start[k + 1]] for k in cells])
            d[near] = smin(d[near], tube(p[near], lock, steps), blend)
    return d


def body(p):
    """All his hair as one smooth shape, from the quiff over the crown to the nape. The long locks follow it."""
    d = smin(ellipsoid(p, (0, 0.8, -0.22), (1.05, 0.97, 1.12)), mass(p) - 0.03 + 0.5 * step(p[:, 2], -0.1, 0.5), 0.05)
    return lay(d, p, FRONT_LOCKS, 40, 0.16)


def long_locks():
    """Straight locks that rise out of the quiff and run back along the sides and over the crown, then down to the nape, in layers."""
    dice = np.random.default_rng(4)
    n = 135
    up = 1 - 1.6 * (np.arange(n) + 0.5) / n
    turn = np.arange(n) * 2.39996 + dice.normal(0, 0.1, n)
    way = np.stack([np.sqrt(1 - up * up) * np.sin(turn), up, np.sqrt(1 - up * up) * np.cos(turn)], 1)
    far = np.linspace(0.5, 1.9, 300)
    ray = (np.array([0, 0.45, -0.15]) + far[None, :, None] * way[:, None]).astype(F)
    hit = 299 - np.argmax(body(ray.reshape(-1, 3)).reshape(n, -1)[:, ::-1] < 0, 1)
    at = ray[np.arange(n), hit]
    x, y, z = at.T
    keep = (z < 0.5 - 0.25 * step(np.abs(x), 0.5, 0.9)) & (y > nape(at) + 0.5) & ((z < -0.12) | (y > 0.75))
    at, y = at[keep], y[keep]
    n = len(at)
    lean, bend = dice.normal(0, 0.09, n), dice.normal(0, 0.1, n)
    wide, lift = dice.uniform(0.11, 0.16, n), dice.uniform(0.1, 0.22, n)
    long = dice.uniform(1.0, 1.4, n) * (0.5 + 0.5 * step(y, -0.3, 0.9))
    strands = []
    for t in np.linspace(0, 1, 9):
        out = gradient(body, at)
        back = 0.9 * step(at[:, 2], -1.05, 0.0)
        way = np.stack([0 * back, back - 1, -back], 1)
        way -= out * (way * out).sum(1, keepdims=True)
        way /= np.linalg.norm(way, axis=1, keepdims=True) + 1e-6
        side = np.cross(out, way)
        close = 0.3 + 0.7 * step(at[:, 1] - nape(at), 0.3, 1.0)  # the last ones lie flat, into the clipped hair
        thick = np.sin(np.pi * (0.1 + 0.9 * t)) ** 0.6
        for k in (-1, 0, 1):  # three side by side, that come together in the tip
            spot = at + side * (k * wide * thick * 0.95)[:, None] + out * (close * (lift * min(t, 1.9 - 1.6 * t) - 0.03 + 0.03 * (k == 0)))[:, None]
            strands.append(np.column_stack([spot, 0.028 + 0.05 * thick * (0.6 + 0.4 * close)]))
        angle = lean + bend * t
        at = at + (way * np.cos(angle)[:, None] + side * np.sin(angle)[:, None]) * (long / 8)[:, None]
        at = (at - gradient(body, at) * body(at)[:, None]).astype(F)
    locks = np.array(strands, F).reshape(9, 3, n, 4).transpose(2, 1, 0, 3)
    ear = (np.abs(locks[..., 0]) > 0.7) & (locks[..., 1] < 0.36) & (locks[..., 2] > -0.4)
    return locks[~ear.any((1, 2))].reshape(-1, 9, 4)  # his ears stay free


def crest(p):
    """How far up a lock: 0 in the gaps between them, 1 on top."""
    return step(body(p), 0.0, 0.18)


def low_edge(p):
    """How low his hair stands off the head: sideburns, round the ear, then down to the nape, where the last of it is painted on the skin."""
    at = np.linspace(-1.2, 0.4, 161)
    low = np.interp(at, [-0.5, -0.36, -0.2, -0.08, 0.02, 0.2], [-0.3, 0.0, 0.22, 0.14, -0.24, -0.3])
    low = np.convolve(np.pad(low, 6, "edge"), np.hanning(15)[1:-1] / np.hanning(15).sum(), "valid")
    side = np.interp(p[:, 2], at, low)
    back = np.maximum(nape(p) + 0.12, -0.8)
    return (side + (back - side) * step(-p[:, 2], 0.2, 0.42)).astype(F)


LONG_LOCKS = long_locks()


def hair(p):
    bone = face(p)
    edge = np.minimum(flat(unroll(p), OPENING), p[:, 1] - low_edge(p))  # how far inside the hairline
    d = bone - np.minimum(0.03 + 0.09 * step(p[:, 1], 0.1, 0.9), 1.4 * edge)
    d = lay(smin(d, body(p), 0.05), p, LONG_LOCKS, 18, 0.036)
    steep = 2.2 - 1.7 * step(-p[:, 2], 0.2, 0.5)  # tapered at the back
    d = smax(d, (bone - steep * edge) / np.sqrt(1 + steep ** 2), 0.04)
    return smax(d, -(bone + 0.05), 0.02)


def head_world(p):
    return np.minimum(skin(p), hair(p))


def rgb(h):
    return (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], F) / 255) ** 2.2


SKIN, HAIR = rgb("#e9ab86"), rgb("#2a2422")
PARTS = {
    "skin": (skin, (-1.3, -2.15, -1.45), (1.3, 1.6, 1.3), 0.031, SKIN),
    "hair": (hair, (-1.45, -1.0, -1.95), (1.45, 2.15, 1.3), 0.031, HAIR),
    "brows": (brows, (-0.85, 0.15, 0.4), (0.85, 0.52, 1.1), 0.0125, rgb("#43332a")),
    "lashes": (lashes, (-0.8, -0.06, 0.4), (0.8, 0.26, 1.1), 0.0125, rgb("#1d1512")),
    "beard": (beard, (-0.85, -1.45, 0.15), (0.85, -0.5, 1.15), 0.0125, rgb("#261d19")),
    "mouth": (mouth, (-0.34, -0.8, 0.5), (0.34, -0.64, 1.1), 0.009, rgb("#3f1f19")),
}


def bump(v, x, y, rx, ry):
    return np.exp(-((np.abs(v[:, 0]) - x) / rx) ** 2 - ((v[:, 1] - y) / ry) ** 2) * (v[:, 2] > 0)


def relax(v, faces, rounds=14):
    """Irons out the ripples of the locks without shrinking them."""
    edges = np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]); edges = np.vstack([edges, edges[:, ::-1]])
    count = np.bincount(edges[:, 0], minlength=len(v))[:, None]
    for i in range(rounds * 2):
        mean = np.stack([np.bincount(edges[:, 0], v[edges[:, 1], a], len(v)) for a in range(3)], 1) / count
        v = v + (mean - v) * (0.6 if i % 2 == 0 else -0.62)
    flat_n = np.cross(v[faces[:, 1]] - v[faces[:, 0]], v[faces[:, 2]] - v[faces[:, 0]])
    n = np.stack([sum(np.bincount(faces[:, k], flat_n[:, a], len(v)) for k in range(3)) for a in range(3)], 1)
    return v.astype(F), (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)).astype(F)


def complexion(v, n):
    """The colour of his skin, with its shadows, blush and lips."""
    c = np.repeat(SKIN[None], len(v), 0)
    light = shade(head_world, v, n, 0.3)
    c = c * light[:, None] ** np.array([0.6, 1.0, 1.3], F)
    warm = 0.5 * bump(v, 0.25, 0.14, 0.14, 0.15) + 0.28 * bump(v, 0.46, 0.24, 0.26, 0.09)  # between brow, eye and nose
    warm += 0.28 * np.exp(-((v[:, 1] + 0.585) / 0.06) ** 2 - (v[:, 0] / 0.17) ** 2) * (v[:, 2] > 0)  # under the nose
    warm += 0.4 * np.clip(-n[:, 1] - 0.25, 0, 1) * step(-v[:, 1], 0.55, 1.0) * step(v[:, 1], -1.5, -1.1)  # under the chin
    warm += 0.34 * np.clip(1 - n[:, 2], 0, 1) ** 2 * step(v[:, 2], -0.25, 0.1) * (np.abs(v[:, 0]) < 0.94)  # round the edge of the face
    c = c * (1 - np.clip(warm, 0, 0.8)[:, None] * np.array([0.36, 0.56, 0.72], F))
    blush = 0.1 * bump(v, 0.56, -0.36, 0.2, 0.15)
    x = np.clip(np.abs(v[:, 0]) / 0.215, 0, 1)
    mid = np.interp(v[:, 0], LINE_AT[:, 0], LINE_AT[:, 1])
    low = mid - 0.128 * np.sqrt(1 - x ** 2) * 1.0
    high = mid + 0.045 * np.sqrt(np.clip(1 - x ** 2, 0, 1))
    lip = np.clip((v[:, 1] - low) / 0.03, 0, 1) * np.clip((high - v[:, 1]) / 0.03, 0, 1) * (v[:, 2] > 0.4) * (x < 1)
    c = c * (1 - blush[:, None] * np.array([0.0, 0.5, 0.5], F))
    short = step(v[:, 1] - nape(v), 0, 0.34) * step(-v[:, 2], 0.05, 0.3) * step(0.3 - v[:, 1], -0.3, 0) * (np.abs(v[:, 0]) < 0.9)  # clipped hair on his neck
    c = c ** (1 - short[:, None]) * (HAIR * light[:, None]) ** short[:, None]
    c = c * (1 - lip[:, None]) + (c * np.array([0.8, 0.5, 0.5], F)) * lip[:, None]
    return c


def build(name):
    f, lo, hi, h, color = PARTS[name]
    v, faces = mesh(f, lo, hi, h)
    n = gradient(f, v)
    if name == "hair":
        faces = faces[(face(v)[faces] > -0.02).any(1)]  # nobody sees the inside
        used, faces = np.unique(faces, return_inverse=True)
        v, faces = v[used], faces.reshape(-1, 3)
        v, n = relax(v, faces, 3)
        n += (0.3 + 1.5 * (1 - crest(v - n * 0.03))[:, None]) * gradient(body, v) * step(-v[:, 2], -0.8, 0.3)[:, None]  # softer light in the gaps between the locks: no bright lines there
        n /= np.linalg.norm(n, axis=1, keepdims=True)
    c = np.repeat(color[None], len(v), 0)
    if name == "skin":
        c = complexion(v, n)
    elif name == "beard":
        lip, chin = whiskers(v)
        full = np.maximum(step(-lip, 0.007, 0.026), step(-chin, 0.004, 0.0273) * (0.7 + 0.3 * step(-chin, 0.02, 0.06)))  # fades into the skin
        along = np.where(lip < chin, (v[:, 1] * 0.8 + np.abs(v[:, 0]) * 0.75) * 190, v[:, 0] * 150)
        full = np.clip(full * (0.92 + 0.08 * np.sin(along + 2.3 * np.sin(along * 0.37))), 0, 1)[:, None]  # fine hairs
        c = complexion(v, gradient(skin, v)) ** (1 - full) * c ** full
    elif name == "hair":
        light = shade(hair, v, n, 0.95)
        c = c * light[:, None] ** 1.7 * 1.25
        c = c * (1 + step(-v[:, 2], -0.8, 0.4) * step(v[:, 1] - nape(v), 0.3, 0.8) * (1.5 * crest(v) - 0.7))[:, None]  # deep between the locks, light on top of them
        root = (1 - step(v[:, 1], 0.88, 1.35)) * step(v[:, 2], -0.3, 0.5)
        c = c * (1 - 0.55 * root)[:, None] * (0.85 + 0.45 * np.clip(n[:, 1], 0, 1))[:, None]
    return name, v, n, c, faces


def write(parts, out):
    blob, views, accessors, meshes, nodes = b"", [], [], [], []

    def add(data, component, kind, target, **extra):
        nonlocal blob
        views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": data.nbytes, "target": target})
        if target == 34962:
            views[-1]["byteStride"] = data.nbytes // len(data)
        blob += data.tobytes()
        blob += b"\0" * (-len(blob) % 4)
        accessors.append({"bufferView": len(views) - 1, "componentType": component, "type": kind, "count": len(data), **extra})
        return len(accessors) - 1

    for name, v, n, c, faces in parts:
        normals = np.zeros((len(v), 4), np.int8); normals[:, :3] = np.round(n * 127)
        colors = np.full((len(v), 4), 65535, np.uint16); colors[:, :3] = np.clip(c, 0, 1) * 65535
        places = np.zeros((len(v), 4), np.int16); places[:, :3] = np.round(v / SPAN * 32767)
        big = len(v) > 65535
        meshes.append({"name": name, "primitives": [{"attributes": {
            "POSITION": add(places, 5122, "VEC3", 34962, normalized=True, min=places[:, :3].min(0).tolist(), max=places[:, :3].max(0).tolist()),
            "NORMAL": add(normals, 5120, "VEC3", 34962, normalized=True),
            "COLOR_0": add(colors, 5123, "VEC4", 34962, normalized=True)},
            "indices": add(faces.astype(np.uint32 if big else np.uint16).reshape(-1), 5125 if big else 5123, "SCALAR", 34963)}]})
        nodes.append({"name": name, "mesh": len(meshes) - 1, "scale": [SPAN] * 3})
        print(f"{name:10} {len(v):6} points")
    header = json.dumps({"asset": {"version": "2.0", "generator": "sculpt-head.py"}, "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}], "nodes": nodes, "meshes": meshes, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}]}).encode()
    header += b" " * (-len(header) % 4)
    Path(out).write_bytes(struct.pack("<III", 0x46546C67, 2, 28 + len(header) + len(blob)) + struct.pack("<II", len(header), 0x4E4F534A) + header + struct.pack("<II", len(blob), 0x004E4942) + blob)
    print(out, round(Path(out).stat().st_size / 1e6, 2), "MB")


if __name__ == "__main__":
    with ProcessPoolExecutor(5) as pool:
        write(list(pool.map(build, PARTS)), sys.argv[1])
