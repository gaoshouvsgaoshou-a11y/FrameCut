"""Create an original animated sunset clip used to exercise FrameCut's engine.

Usage: python scripts/make-demo-clip.py [output.mp4]
Requires Pillow + numpy; encoding uses the bundled FFmpeg build.
"""

from __future__ import annotations

import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw


ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "vendor", "ffmpeg", "ffmpeg.exe")
OUTPUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "tests", "fixtures", "golden-hour.mp4")

W, H = 1280, 720
S = 2
FPS = 30
DURATION = 8.0
FRAMES = int(FPS * DURATION)
HORIZON = 500
TAU = math.tau


def gradient_stops(t, stops):
    positions = [stop[0] for stop in stops]
    colors = [stop[1] for stop in stops]
    channels = [np.interp(t, positions, [color[c] for color in colors]) for c in range(3)]
    return np.stack(channels, axis=-1)


def build_sky():
    y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
    column = gradient_stops(
        y,
        [
            (0.0, (15, 38, 61)),
            (0.24, (25, 61, 82)),
            (0.46, (54, 93, 107)),
            (0.60, (157, 122, 113)),
            (0.71, (239, 145, 107)),
            (0.80, (252, 188, 112)),
            (1.0, (255, 214, 143)),
        ],
    )
    return np.repeat(column, W, axis=1).astype(np.float32)


BASE_SKY = build_sky()
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)

ocean_y = np.clip((np.arange(H, dtype=np.float32) - HORIZON) / (H - HORIZON), 0, 1)[:, None]
ocean_col = gradient_stops(
    ocean_y,
    [
        (0.0, (37, 111, 126)),
        (0.20, (28, 97, 115)),
        (0.58, (17, 73, 96)),
        (1.0, (8, 38, 57)),
    ],
)
OCEAN = np.repeat(ocean_col, W, axis=1).astype(np.float32)[HORIZON:]


def scaled_points(points):
    return [(int(round(x * S)), int(round(y * S))) for x, y in points]


def line_round(draw, points, fill, width):
    p = scaled_points(points)
    w = max(1, int(round(width * S)))
    draw.line(p, fill=fill, width=w, joint="curve")
    r = w / 2
    for x, y in (p[0], p[-1]):
        draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def draw_rays(draw, theta, sun_x, sun_y, radius):
    for index in range(16):
        angle = theta + index * TAU / 16
        inner = radius + 46 + (8 if index % 2 else 0)
        outer = inner + (150 if index % 2 == 0 else 68)
        dx, dy = math.cos(angle), math.sin(angle)
        p0 = (sun_x + dx * inner, sun_y + dy * inner)
        p1 = (sun_x + dx * outer, sun_y + dy * outer)
        alpha = 56 if index % 2 == 0 else 42
        line_round(draw, [p0, p1], (255, 235, 185, alpha), 3.0 if index % 2 == 0 else 2.0)
    # Fine concentric ripples that slowly breathe around the sun.
    for index, ring_radius in enumerate((radius + 112, radius + 155, radius + 194)):
        pulse = 0.5 + 0.5 * math.sin(theta * 2 + index * 1.3)
        alpha = int(18 + 26 * pulse)
        box = ((sun_x - ring_radius) * S, (sun_y - ring_radius) * S, (sun_x + ring_radius) * S, (sun_y + ring_radius) * S)
        draw.arc(box, start=index * 31 + theta * 24, end=index * 31 + theta * 24 + 220, fill=(255, 232, 190, alpha), width=int(2.2 * S))


def draw_clouds(draw, theta):
    clouds = [
        (110 + 11 * math.sin(theta), 172, 194, (255, 196, 150, 46)),
        (930 - 13 * math.sin(theta), 212, 150, (255, 211, 171, 40)),
        (345 + 9 * math.sin(theta + 0.7), 298, 235, (255, 213, 170, 32)),
        (1040 + 10 * math.sin(theta + 1.1), 340, 116, (255, 216, 164, 42)),
    ]
    for x, y, width, color in clouds:
        height = max(3.0, width * 0.035)
        draw.rounded_rectangle(((x - width / 2) * S, (y - height) * S, (x + width / 2) * S, (y + height) * S), radius=int(height * S), fill=color)
        draw.rounded_rectangle(((x - width * 0.25) * S, (y - height * 2.6) * S, (x + width * 0.25) * S, (y - height * 0.2) * S), radius=int(height * S), fill=color)


def draw_gull(draw, x, y, size, flap, color):
    tip_y = y - size * (0.28 + 0.35 * flap)
    points = [
        (x - size, y - 1),
        (x - size * 0.62, tip_y + size * 0.14),
        (x - size * 0.25, tip_y + size * 0.30),
        (x, y),
        (x + size * 0.25, tip_y + size * 0.28),
        (x + size * 0.64, tip_y + size * 0.12),
        (x + size, y - 3),
    ]
    draw.line(scaled_points(points), fill=color, width=max(2, int(round(size * 0.105 * S))), joint="curve")
    for px, py in points:
        r = max(1.1, size * 0.052) * S
        draw.ellipse((px * S - r, py * S - r, px * S + r, py * S + r), fill=color)


def draw_tail(draw, x, y, theta, phase, color):
    sway = 8 * math.sin(theta * 2 + phase)
    pts = []
    for i in range(18):
        t = i / 17
        px = x + sway * t * t + math.sin(t * 2.4 + phase) * 12 * t
        py = y - 150 * t
        pts.append((px, py))
    draw.line(scaled_points(pts), fill=color, width=int(4.2 * S), joint="curve")
    r = 10 * S
    ex, ey = pts[-1]
    draw.ellipse((ex * S - r * 0.72, ey * S - r * 1.65, ex * S + r * 0.72, ey * S + r * 1.05), fill=color)
    return pts


def draw_botanical_foreground(draw, theta):
    # Dark, gently bending dune at the bottom.
    pts = [(0, H)]
    for i in range(0, 61):
        x = i * (W / 60)
        y = 664 + 12 * math.sin(x / 145 + theta * 0.8) + x * 0.035
        pts.append((x, y))
    pts.append((W, H))
    draw.polygon(scaled_points(pts), fill=(8, 33, 45, 255))
    ridge = pts[1:-1]
    draw.line(scaled_points(ridge), fill=(30, 82, 88, 150), width=int(2.2 * S), joint="curve")

    navy = (7, 28, 39, 255)
    deep = (11, 42, 53, 255)
    # Reeds along the left foreground.
    for index, (base_x, height, phase) in enumerate(((42, 206, 0.1), (78, 288, 0.7), (118, 246, 1.9), (154, 308, 2.4), (198, 178, 3.1), (232, 130, 1.4))):
        base_y = 682 + index * 1.2
        stem = []
        sway = 13 * math.sin(theta + phase)
        for step in range(14):
            t = step / 13
            px = base_x + sway * t * t + math.sin(t * 1.8 + phase) * 14 * t
            py = base_y - height * t
            stem.append((px, py))
        draw.line(scaled_points(stem), fill=navy if index % 2 == 0 else deep, width=int((5.5 - index * 0.35) * S), joint="curve")
        ex, ey = stem[-1]
        # Cattail heads.
        if index in (1, 3, 4):
            rr = (12, 38) if index == 3 else (10, 32)
            draw.rounded_rectangle(((ex - rr[0]) * S, (ey - 4) * S, (ex + rr[0]) * S, (ey + rr[1] + 38) * S), radius=int(rr[0] * S), fill=navy)
        # Narrow leaves arcing away from stems.
        for leaf in range(2):
            direction = -1 if (index + leaf) % 2 == 0 else 1
            t0 = 0.30 + leaf * 0.19
            start_x = base_x + sway * t0 * t0
            start_y = base_y - height * t0
            tip_x = start_x + direction * (52 + index * 4 + leaf * 15) + 8 * math.sin(theta + phase + leaf)
            tip_y = start_y - 46 + leaf * 16
            ctrl_x = start_x + direction * 26
            ctrl_y = start_y - 58
            poly = []
            for j in range(10):
                t = j / 9
                px = (1 - t) ** 2 * start_x + 2 * (1 - t) * t * ctrl_x + t ** 2 * tip_x
                py = (1 - t) ** 2 * start_y + 2 * (1 - t) * t * ctrl_y + t ** 2 * tip_y
                poly.append((px, py))
            draw.line(scaled_points(poly), fill=deep if leaf else navy, width=int((8.5 - leaf * 1.5) * S), joint="curve")
    # A few long leaves on the right corner balance the composition.
    for index, (base_x, tip_x, tip_y, phase) in enumerate(((W - 26, W - 128, 590, 0.4), (W - 48, W - 206, 636, 1.8), (W - 38, W - 36, 560, 2.7), (W - 72, W - 180, 678, 3.3))):
        sway = 10 * math.sin(theta + phase)
        start_x, start_y = base_x, H - 45
        ctrl_x = (start_x + tip_x) / 2 + 22
        ctrl_y = min(start_y, tip_y) - 26
        poly = []
        for j in range(16):
            t = j / 15
            px = (1 - t) ** 2 * start_x + 2 * (1 - t) * t * (ctrl_x + sway) + t ** 2 * tip_x
            py = (1 - t) ** 2 * start_y + 2 * (1 - t) * t * ctrl_y + t ** 2 * tip_y
            poly.append((px, py))
        draw.line(scaled_points(poly), fill=navy if index % 2 == 0 else deep, width=int((9 - index * 1.3) * S), joint="curve")


def draw_scene(frame_index):
    t = frame_index / FPS
    theta = TAU * t / DURATION

    sun_x = W * 0.5 + 28 * math.sin(theta)
    sun_y = 453 + 15 * math.sin(theta)
    sun_r = 126 + 4 * math.sin(theta + 0.4)

    dist = np.sqrt((XX - sun_x) ** 2 + (YY - sun_y) ** 2)
    glow = np.exp(-((dist / (sun_r * 3.2)) ** 2))
    sky = BASE_SKY + glow[:, :, None] * np.array([255, 155, 92], dtype=np.float32) * 0.37
    sky = np.clip(sky, 0, 255).astype(np.uint8)
    base = Image.fromarray(sky, "RGB").convert("RGBA")

    # Rays and soft clouds behind the sun.
    behind = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(behind)
    draw_clouds(bdraw, theta)
    draw_rays(bdraw, theta, sun_x, sun_y, sun_r)
    behind_small = behind.resize((W, H), Image.Resampling.LANCZOS)
    base = Image.alpha_composite(base, behind_small)

    # The sun itself, rendered analytically for smooth banding-free gradients.
    d = np.clip(dist / sun_r, 0, 1.2)
    colors = gradient_stops(
        d.ravel(),
        [
            (0.0, (255, 245, 181)),
            (0.40, (255, 221, 121)),
            (0.74, (255, 157, 85)),
            (0.94, (246, 101, 67)),
            (1.0, (239, 88, 61)),
            (1.02, (239, 88, 61)),
            (1.2, (239, 88, 61)),
        ],
    ).reshape(H, W, 3)
    alpha = np.clip((sun_r - dist) / 1.6, 0, 1)[:, :, None]
    base_arr = np.asarray(base).astype(np.float32)
    base_arr[:, :, :3] = np.where(alpha > 0, base_arr[:, :, :3] * (1 - alpha) + colors * alpha, base_arr[:, :, :3])
    # Ocean sits in front of the setting sun.
    base_arr[HORIZON:, :, :3] = OCEAN
    base_arr[HORIZON:, :, 3] = 255
    frame = Image.fromarray(np.clip(base_arr, 0, 255).astype(np.uint8), "RGBA")

    # Foreground vector layer, drawn supersampled for clean edges.
    layer = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)

    # Sun shimmer on the water.
    for j in range(19):
        fy = j / 18
        gy = HORIZON + 10 + (fy ** 1.12) * (H - HORIZON - 42)
        shimmer = 0.54 + 0.46 * abs(math.sin(theta * 3 + j * 0.82))
        width = (38 + fy * 228) * (0.32 + 0.68 * shimmer)
        wiggle = math.sin(theta * 2 + j * 0.77) * (6 + fy * 20)
        gx = sun_x + wiggle * 1.15
        height = max(2.2, (5.4 - fy * 3.0) * (0.72 + 0.28 * shimmer))
        g = int(255 - fy * 64)
        b = int(165 - fy * 65)
        a = int((182 - fy * 114) * (0.52 + 0.48 * shimmer))
        draw.ellipse(((gx - width / 2) * S, (gy - height / 2) * S, (gx + width / 2) * S, (gy + height / 2) * S), fill=(255, g, b, max(14, a)))

    # Thin wavelets.
    for k in range(11):
        wy = HORIZON + 24 + k * 19 + k * k * 0.45
        points = []
        amp = 2.2 + k * 0.16
        phase = theta * (1.5 + k * 0.13) + k * 1.4
        for step in range(37):
            wx = step * (W / 36)
            px = wx + 14 * math.sin(theta + k)
            py = wy + amp * math.sin(step * 0.51 + phase)
            points.append((px, py))
        draw.line(scaled_points(points), fill=(169, 223, 219, 21 + k), width=int((1.15 + k * 0.045) * S), joint="curve")

    # Distant headlands.
    draw.polygon(scaled_points([(-10, HORIZON + 2), (-10, 468), (74, 462), (142, 474), (220, 482), (281, 493), (328, HORIZON + 2)]), fill=(24, 69, 83, 255))
    draw.polygon(scaled_points([(980, HORIZON + 2), (1048, 489), (1110, 478), (1170, 485), (1237, 469), (1290, 475), (1290, HORIZON + 2)]), fill=(22, 65, 79, 255))
    # A couple of small islands on the horizon.
    draw.polygon(scaled_points([(377, HORIZON + 2), (414, 486), (446, 481), (478, 492), (514, HORIZON + 2)]), fill=(24, 69, 83, 230))
    draw.polygon(scaled_points([(854, HORIZON + 2), (888, 489), (915, 493), (940, HORIZON + 2)]), fill=(24, 69, 83, 205))

    # The sailboat drifting through golden hour.
    bx = 965 + 24 * math.sin(theta)
    by = HORIZON + 21 + 3.5 * math.sin(theta * 2 + 0.6)
    tilt = math.sin(theta * 2) * 0.045

    def boat(points):
        result = []
        for x, y in points:
            rx = x * math.cos(tilt) - y * math.sin(tilt)
            ry = x * math.sin(tilt) + y * math.cos(tilt)
            result.append((bx + rx, by + ry))
        return result

    # Reflection.
    for i, (ww, aa) in enumerate(((52, 58), (36, 48), (21, 40))):
        wy = by + 17 + i * 7
        draw.ellipse(((bx - ww + i * 4 + 5 * math.sin(theta * 2 + i)) * S, (wy - 2) * S, (bx + ww + i * 4) * S, (wy + 2) * S), fill=(10, 43, 58, aa))
    # Sails, mast, hull.
    draw.polygon(scaled_points(boat([(4, -14), (4, -93), (48, -18)])), fill=(25, 62, 75, 244))
    draw.polygon(scaled_points(boat([(-4, -20), (-4, -78), (-37, -20)])), fill=(32, 77, 88, 238))
    draw.polygon(scaled_points(boat([(4, -14), (4, -93), (12, -34)])), fill=(255, 215, 158, 92))
    line_round(draw, boat([(3, 3), (3, -102)]), (10, 38, 52, 255), 2.6)
    draw.polygon(scaled_points(boat([(4, -101), (24, -94), (4, -88)])), fill=(241, 90, 56, 245))
    draw.polygon(scaled_points(boat([(-49, -2), (46, -2), (27, 16), (-28, 16)])), fill=(8, 34, 47, 255))
    draw.line(scaled_points(boat([(-42, 1), (39, 1)])), fill=(245, 151, 94, 160), width=int(1.8 * S))

    # Gulls gliding over the horizon.
    for i, (gx, gy, gs) in enumerate(((245, 165, 13), (299, 187, 9), (885, 202, 11), (924, 175, 8), (1132, 250, 10), (380, 238, 8))):
        drift = 24 * math.sin(theta + i * 1.1)
        bob = 8 * math.sin(theta * 2 + i * 0.8)
        flap = math.sin(theta * 6 + i * 1.37)
        draw_gull(draw, gx + drift, gy + bob, gs + 3 * math.sin(theta + i), flap, (22, 54, 67, 220))

    # Floating golden motes.
    for i in range(18):
        phase = i * 1.873
        mx = 90 + (i * 173.3) % (W - 170) + 22 * math.sin(theta + phase)
        my = 350 + (i * 67.1) % 256 + 15 * math.sin(theta * 2 + phase * 1.7)
        twinkle = 0.5 + 0.5 * math.sin(theta * 4 + phase * 3)
        rr = 1.4 + (i % 4) * 0.65 + twinkle * 1.0
        alpha = int(35 + 105 * twinkle)
        draw.ellipse(((mx - rr) * S, (my - rr) * S, (mx + rr) * S, (my + rr) * S), fill=(255, 225, 155, alpha))

    draw_botanical_foreground(draw, theta)
    layer_small = layer.resize((W, H), Image.Resampling.LANCZOS)
    frame = Image.alpha_composite(frame, layer_small).convert("RGB")
    return frame


def main():
    os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
    cmd = [
        FFMPEG, "-hide_banner", "-loglevel", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-an", OUTPUT,
    ]
    process = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for index in range(FRAMES):
        frame = draw_scene(index)
        process.stdin.write(frame.tobytes())
        if index % 30 == 0:
            print(f"rendered {index}/{FRAMES}", flush=True)
    process.stdin.close()
    code = process.wait()
    if code != 0:
        raise SystemExit(f"ffmpeg exited with {code}")
    print(f"Wrote {OUTPUT} ({os.path.getsize(OUTPUT) / 1024 / 1024:.2f} MB)")


if __name__ == "__main__":
    main()
