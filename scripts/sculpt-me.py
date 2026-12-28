"""Sculpts the 3D memoji of Christian and writes archive/old-3d/me.glb.

Run: python scripts/sculpt-me.py   (needs numpy)
Units: 1 = 100px of head.webp. The eye line is y=0, x=0 is the middle of the face, z points at the viewer.
"""
import json
import struct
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


# ---------------------------------------------------------------- head

EYE = (0.46, 0.0)


def skull(p):
    """A square jaw under a rounded head."""
    d = ellipsoid(p, (0, 0.38, -0.12), (0.97, 1.08, 1.05))
    d = smin(d, ellipsoid(p, (0, -0.3, 0.02), (0.87, 0.72, 0.86)), 0.3)
    m = both(p)
    d = smin(d, tube(m, [(0.7, -0.36, -0.1, 0.18), (0.65, -0.77, 0.04, 0.2), (0.35, -1.0, 0.42, 0.19), (0, -1.07, 0.6, 0.2)], 12), 0.26)
    d = smin(d, ellipsoid(p, (0, -0.76, 0.2), (0.58, 0.38, 0.55)), 0.25)
    return smin(d, ellipsoid(p, (0, -0.62, -0.42), (0.6, 0.5, 0.5)), 0.3)  # nape, so the neck does not stick out behind


def face(p):
    """The skull with cheekbones and a brow ridge."""
    m = both(p)
    d = smin(skull(p), ellipsoid(m, (0.42, -0.36, 0.42), (0.37, 0.32, 0.38)), 0.3)
    return smin(d, tube(m, [(0.12, 0.25, 0.84, 0.06), (0.45, 0.31, 0.78, 0.08), (0.7, 0.2, 0.54, 0.05)], 8), 0.16)


def skin(p):
    m = both(p)
    d = face(p)
    d = smin(d, tube(p, [(0, 0.12, 0.84, 0.06), (0, -0.12, 0.92, 0.075), (0, -0.25, 0.98, 0.1)], 8), 0.17)
    d = smin(d, ellipsoid(p, (0, -0.28, 1.0), (0.135, 0.11, 0.12)), 0.1)
    d = smin(d, ellipsoid(m, (0.13, -0.32, 0.91), (0.085, 0.07, 0.1)), 0.09)
    d = smin(d, tube(p, LOWER_LIP, 14), 0.05)
    d = smin(d, tube(p, UPPER_LIP, 14), 0.05)
    ear = rotate(m, (1.0, -0.2, -0.08), 1, -28)
    ear = rotate(ear, (0, 0, 0), 2, -9)
    e = ellipsoid(ear, (0, 0, 0), (0.15, 0.31, 0.19))
    e = smax(e, -ellipsoid(ear, (0.08, 0.02, 0.2), (0.11, 0.2, 0.13)), 0.07)
    d = smin(d, e, 0.09)
    d = smin(d, ellipsoid(m, (0.46, 0, 0.5), (0.375, 0.35, 0.38)), 0.12)  # eyelids, wrapped around the eyeball
    return smax(d, -np.maximum(eye_opening(p), 0.35 - p[:, 2]), 0.05)


def eye_opening(p):
    """Wide almonds, cut straight in from the front."""
    x, y = np.abs(p[:, 0]) - EYE[0], p[:, 1] - EYE[1]
    return (np.sqrt((x / 0.24) ** 2 + (y / np.where(y > 0, 0.15, 0.13)) ** 2) - 1) * 0.14


CAP = np.array([(0, 0.42, -0.14), (0.99, 1.13, 1.08)], F)


def on_cap(x, turn, lift):
    """A point above the hair cap. `turn` runs from the forehead (0.4) over the top to the back of the head (3)."""
    ring = np.sqrt(1 - x * x)
    return CAP[0] + CAP[1] * np.array([x, ring * np.sin(turn), ring * np.cos(turn)]) * (1 + lift)


def make_locks():
    """Rows of short pointed tufts, each a bit different so it reads as messy hair. They part at the crown: forward in front, down behind."""
    dice = np.random.default_rng(7)
    locks = []
    for row, (turn, reach, lift, count) in enumerate(((2.35, 0.6, 0.02, 5), (1.9, 0.6, 0.05, 6), (1.95, -0.7, 0.09, 5), (1.4, -0.6, 0.11, 6), (1.05, -0.62, 0.12, 6))):
        for x in np.linspace(-0.76, 0.6, count) + (0.06 if row % 2 else 0):
            x += dice.uniform(-0.05, 0.05)
            high = lift * dice.uniform(0.85, 1.25) * (1 - 0.5 * x * x)
            long, side = reach * dice.uniform(0.85, 1.12), dice.uniform(0.1, 0.36)
            steps = ((0, 0, -0.1, 0.1), (0.3, 0.12, high, 0.17), (0.65, 0.5, high + 0.02, 0.13), (1, 1, high + dice.uniform(0, 0.07), 0.012))
            locks.append([(*on_cap(np.clip(x + side * across, -0.8, 0.8), turn + long * t, up), r) for t, across, up, r in steps])
    return locks


LOCKS = make_locks()


def forehead(p):
    """Below 0 where the face is free of hair."""
    return box(p, (0, -0.55, 0.95), (0.88, 1.44, 0.8), 0.42)


def clip_line(p):
    """Height where the long hair ends: level at the sides, lower behind."""
    return 0.6 - 0.75 * np.clip(-p[:, 2] - 0.3, 0, 1)


def hair(p):
    """The long top. The clipped sides are painted on the skin."""
    bone = skull(p)
    # It gets thicker from the edge up, so there is no step where it meets the skin.
    thick = np.minimum(0.4 * (p[:, 1] - clip_line(p)), 0.9 * forehead(p))
    d = smax(smin(bone - 0.03, ellipsoid(p, *CAP), 0.1), bone - thick, 0.03)
    for points in LOCKS:
        d = smin(d, tube(p, points, 22), 0.04)
    return d


def clipped(p):
    """How much of the clipped hair covers the skin, 0 to 1. Longer at the back of the neck."""
    low = -0.05 - 0.45 * np.clip(-p[:, 2] - 0.3, 0, 0.6) / 0.6
    fade = np.clip((p[:, 1] - low) / (clip_line(p) - low), 0, 1)
    return fade ** 0.75 * np.clip(forehead(p) / 0.07 + 0.3, 0, 1)


def front(x, y):
    """z of the face surface at (x, y)."""
    z = np.linspace(0.2, 1.4, 1200, dtype=F)
    p = np.stack([np.full_like(z, x), np.full_like(z, y), z], 1)
    return float(z[np.where(face(p) < 0)[0].max()])


def on_face(points, lift):
    return [(x, y, front(x, y) + lift, r) for x, y, r in points]


BROW = on_face([(0.17, 0.32, 0.052), (0.33, 0.35, 0.066), (0.5, 0.368, 0.062), (0.66, 0.34, 0.045), (0.78, 0.275, 0.02)], 0.005)
# A half smile, a little higher on one side.
MOUTH = on_face([(-0.28, -0.63, 0.01)], 0.01) + on_face([(-0.16, -0.685, 0.016), (0, -0.692, 0.018), (0.17, -0.672, 0.016)], 0.032) + on_face([(0.31, -0.595, 0.01)], 0.01)
UPPER_LIP = on_face([(-0.24, -0.655, 0.015), (-0.07, -0.64, 0.045), (0.07, -0.636, 0.045), (0.26, -0.62, 0.015)], -0.005)
LOWER_LIP = on_face([(-0.2, -0.715, 0.02), (0, -0.752, 0.055), (0.22, -0.7, 0.02)], -0.005)


def brow(p):
    return tube(p, BROW, 20)


def brow_left(p):
    return brow(p * np.array([-1, 1, 1], F))


def mouth(p):
    return tube(p, MOUTH, 24)


# ---------------------------------------------------------------- body

def neck(p):
    return tube(p, [(0, -0.8, -0.2, 0.53), (0, -1.3, -0.26, 0.54), (0, -1.8, -0.3, 0.5)], 6)


def top(p):
    """A fitted shirt over a broad chest. Without the sleeves: buildMe.ts draws the arms, because they move."""
    m = both(p)
    d = ellipsoid(p, (0, -3.05, -0.3), (0.98, 1.1, 0.6))  # waist
    d = smin(d, ellipsoid(p, (0, -2.25, -0.36), (1.25, 0.8, 0.62)), 0.35)  # ribs
    d = smin(d, ellipsoid(m, (0.95, -2.25, -0.46), (0.56, 0.78, 0.42)), 0.25)  # lats
    d = smin(d, tube(m, [(0.25, -1.45, -0.4, 0.36), (0.75, -1.64, -0.38, 0.38), (1.32, -1.92, -0.3, 0.46)], 20), 0.25)  # neck to shoulder
    d = smin(d, ellipsoid(p, (0, -1.95, 0.02), (0.6, 0.42, 0.32)), 0.25)  # breastbone, so the collar lies flat
    pec = rotate(m, (0.62, -2.06, 0.1), 2, -8)
    d = smin(d, box(rotate(pec, (0, 0, 0), 0, -10), (0, 0, 0), (0.6, 0.36, 0.22), 0.21), 0.24)
    d = smax(d, -tube(p, [(0, -1.9, -1.08, 0.1), (0, -2.5, -1.1, 0.12), (0, -3.2, -1.02, 0.1)], 6), 0.3)  # the line down his back
    # Around the neck, cut off at a slant: high at the back, low at the front.
    q = p - np.array([0, -1.52, -0.26], F)
    slant = q[:, 1] + 0.34 * q[:, 2]
    around = np.hypot(q[:, 0], q[:, 2]) - 0.6
    d = smin(d, smax(smax(around, slant, 0.05), -q[:, 1] - 0.7, 0.05), 0.2)
    return smin(d, np.hypot(around, slant) - 0.055, 0.03)  # collar


WRIST = np.array([1.44, -2.72, 0.68], F)
FINGERS = [(-0.2, 0.4), (-0.068, 0.46), (0.066, 0.42), (0.19, 0.32)]  # place across the palm, length


def palm(q):
    """Fingers point up, the palm faces +z and the thumb is at -x."""
    d = box(q, (0, 0.32, -0.005), (0.275, 0.27, 0.112), 0.11)
    d = smin(d, tube(q, [(0, -0.1, 0, 0.175), (0, 0.12, 0, 0.178)], 3), 0.16)  # short, so the wrist can bend
    d = smin(d, ellipsoid(q, (0.17, 0.2, 0.05), (0.11, 0.18, 0.1)), 0.08)
    return smin(d, ellipsoid(q, (-0.17, 0.21, 0.07), (0.14, 0.2, 0.12)), 0.08)


def with_fingers(q, finger, thumb):
    fingers = np.full(len(q), 1e9, F)
    for x, long in FINGERS:
        fingers = smin(fingers, tube(q, finger(x, long), 14), 0.035)
    return smin(smin(palm(q), fingers, 0.09), tube(q, thumb, 12), 0.07)


def hand(p):
    """Open and relaxed."""
    return with_fingers(
        p - WRIST,
        lambda x, l: [(x, 0.46, -0.01, 0.088), (x * 1.12, 0.58 + l * 0.4, 0.015, 0.086), (x * 1.18, 0.58 + l * 0.78, 0.075, 0.08), (x * 1.18, 0.58 + l * 0.98, 0.16, 0.07)],
        [(-0.17, 0.12, 0.05, 0.115), (-0.33, 0.32, 0.11, 0.1), (-0.39, 0.48, 0.17, 0.092), (-0.39, 0.6, 0.22, 0.076)],
    )


def grip(p):
    """Around a cup."""
    return with_fingers(
        p - WRIST,
        lambda x, l: [(x, 0.46, -0.01, 0.09), (x, 0.73, 0.08, 0.09), (x, 0.84, 0.32, 0.083), (x, 0.76, 0.5 + l * 0.1, 0.073)],
        [(-0.17, 0.12, 0.05, 0.115), (-0.25, 0.13, 0.3, 0.1), (-0.25, 0.24, 0.52, 0.092), (-0.22, 0.38, 0.62, 0.078)],
    )


def fist(p):
    q = p - WRIST
    d = with_fingers(
        q,
        lambda x, l: [(x, 0.44, 0, 0.098), (x, 0.62, 0.05, 0.105), (x, 0.61, 0.25, 0.1), (x, 0.42, 0.3, 0.098), (x, 0.31, 0.2, 0.09)],
        [(-0.19, 0.12, 0.07, 0.115), (-0.31, 0.3, 0.2, 0.105), (-0.22, 0.43, 0.37, 0.1), (-0.04, 0.46, 0.42, 0.082)],
    )
    return smin(d, tube(q, [(-0.15, 0.46, 0.16, 0.145), (0.14, 0.46, 0.16, 0.145)], 3), 0.05)  # no hole through the curled fingers


FLIP = np.array([-1, 1, 1], F)


def hand_left(p):
    return hand(p * FLIP)


def grip_left(p):
    return grip(p * FLIP)


def fist_left(p):
    return fist(p * FLIP)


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


def head_world(p):
    return np.minimum(skin(p), hair(p))


def body_world(p):
    return np.minimum(np.minimum(top(p), neck(p)), skull(p))


def neck_world(p):
    """Without the head: its shadow would show as a dark band when he tilts it."""
    return np.minimum(top(p), neck(p))


SKIN, HAIR, BROW_COLOR = (0xD2, 0x97, 0x6B), (0x22, 0x1C, 0x1B), (0x2C, 0x22, 0x1E)
SPAN = 4  # positions are stored as fractions of this
PARTS = {
    "skin": (skin, (-1.35, -1.4, -1.35), (1.35, 1.75, 1.35), 0.032, SKIN, head_world, 0.32),
    "hair": (hair, (-1.35, -1.0, -1.45), (1.35, 2.2, 1.35), 0.029, HAIR, hair, 1.0),
    "browRight": (brow, (0.05, 0.1, 0.4), (0.9, 0.65, 1.2), 0.02, BROW_COLOR, None, 0),
    "browLeft": (brow_left, (-0.9, 0.1, 0.4), (-0.05, 0.65, 1.2), 0.02, BROW_COLOR, None, 0),
    "mouth": (mouth, (-0.42, -0.85, 0.6), (0.42, -0.5, 1.2), 0.014, (0x7C, 0x3A, 0x30), None, 0),
    "neck": (neck, (-0.8, -2.1, -1.05), (0.8, -0.3, 0.5), 0.05, SKIN, neck_world, 0.6),
    "top": (top, (-2.15, -3.4, -1.2), (2.15, -1.05, 1.05), 0.05, (0x2B, 0x2C, 0x31), body_world, 0.45),
    **{
        f"{name}{side}": (shape, (min(a, b), -3.0, 0.4), (max(a, b), -1.55, 1.4), 0.03, SKIN, shape, 0.4)
        for side, a, b, shapes in (("Right", 0.95, 1.85, (hand, grip, fist)), ("Left", -0.95, -1.85, (hand_left, grip_left, fist_left)))
        for name, shape in zip(("hand", "grip", "fist"), shapes)
    },
}


def build(name):
    f, lo, hi, h, color, world, strength = PARTS[name]
    v, faces = mesh(f, lo, hi, h)
    n = gradient(f, v)
    light = shade(world, v, n, strength) if world else np.ones(len(v), F)
    linear = (np.array(color, F) / 255) ** 2.2
    rgb = np.repeat(linear[None], len(v), 0)
    if color == SKIN:
        # Shadows on skin go warm, not grey.
        rgb = rgb * light[:, None] ** np.array([0.75, 1.15, 1.35], F)
        if name == "skin":
            blush = np.exp(-(((np.abs(v[:, 0]) - 0.56) / 0.2) ** 2 + ((v[:, 1] + 0.38) / 0.15) ** 2)) * (v[:, 2] > 0) * 0.14
            lips = np.clip(1 - np.minimum(tube(v, UPPER_LIP, 14), tube(v, LOWER_LIP, 14)) / 0.02, 0, 1) * 0.65
            rgb = rgb * (1 - (blush + lips)[:, None] * np.array([0.1, 0.5, 0.5], F))
            cover = clipped(v)[:, None]
            rgb = rgb * (1 - cover) + (np.array(HAIR, F) / 255) ** 2.2 * cover
    else:
        rgb = rgb * light[:, None]
    return name, v, n, rgb, faces


def main():
    with ProcessPoolExecutor(8) as pool:
        parts = list(pool.map(build, PARTS))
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

    for name, v, n, rgb, faces in parts:
        normals = np.zeros((len(v), 4), np.int8)
        normals[:, :3] = np.round(n * 127)
        colors = np.full((len(v), 4), 65535, np.uint16)
        colors[:, :3] = np.clip(rgb, 0, 1) * 65535
        places = np.zeros((len(v), 4), np.int16)
        places[:, :3] = np.round(v / SPAN * 32767)
        assert faces.min() >= 0 and faces.max() < len(v), name  # a stray index shreds every shape after it
        big = len(v) > 65535
        meshes.append({"primitives": [{
            "attributes": {
                "POSITION": add(places, 5122, "VEC3", 34962, normalized=True, min=places[:, :3].min(0).tolist(), max=places[:, :3].max(0).tolist()),
                "NORMAL": add(normals, 5120, "VEC3", 34962, normalized=True),
                "COLOR_0": add(colors, 5123, "VEC4", 34962, normalized=True),
            },
            "indices": add(faces.astype(np.uint32 if big else np.uint16).reshape(-1), 5125 if big else 5123, "SCALAR", 34963),
        }]})
        nodes.append({"name": name, "mesh": len(meshes) - 1, "scale": [SPAN] * 3})
        print(f"{name:10} {len(v):6} points")
    header = json.dumps({
        "asset": {"version": "2.0", "generator": "scripts/sculpt-me.py"},
        "extensionsUsed": ["KHR_mesh_quantization"], "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes, "meshes": meshes, "accessors": accessors, "bufferViews": views, "buffers": [{"byteLength": len(blob)}],
    }).encode()
    header += b" " * (-len(header) % 4)
    out = Path(__file__).parent.parent / "archive" / "old-3d" / "me.glb"
    out.write_bytes(
        struct.pack("<III", 0x46546C67, 2, 28 + len(header) + len(blob))
        + struct.pack("<II", len(header), 0x4E4F534A) + header
        + struct.pack("<II", len(blob), 0x004E4942) + blob
    )
    print(f"{out} {out.stat().st_size / 1e6:.2f} MB")


if __name__ == "__main__":
    main()
