#!/usr/bin/env python3
"""
Generate the AVIF / WebP responsive derivatives the site serves through
<picture> / srcset. The original JPEG/PNG files are never modified — they
stay in place as the fallback source and are the only files you need to
drop in when adding new work.

    python3 tools/optimize-images.py            # build what's missing / stale
    python3 tools/optimize-images.py --force    # rebuild everything

Requires Pillow plus the AVIF plugin:  pip install pillow pillow-avif-plugin

Each source at <dir>/<name>.<ext> gets <dir>/optimized/<name>-<w>.avif and
.webp at every width in LADDER that is comfortably below the original's
width, plus the original width itself (never upscaled). Widths are what
script.js / index.html list in their srcset attributes, so keep them in sync
if you change LADDER.
"""
import argparse
import glob
import os
import sys

from PIL import Image, ImageOps

try:
    import pillow_avif  # noqa: F401  (registers the AVIF encoder)
except ImportError:
    sys.exit("pillow-avif-plugin is missing:  pip install pillow pillow-avif-plugin")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LADDER = (800, 1200, 1626)
AVIF = dict(quality=62, speed=6)
WEBP = dict(quality=80, method=6)

# (glob relative to the project root, output folder relative to the project root)
SOURCES = [
    ('Nawara/[0-9]*.jpg',                      'Nawara/optimized'),
    ('Nawara/back.png',                        'Nawara/optimized'),
    ('nawaracover.jpg',                        'Nawara/optimized'),
    ('assets/projects/butterflackes/*.jpg',    'assets/projects/butterflackes/optimized'),
    ('assets/portfolio/*.jpg',                 'assets/portfolio/optimized'),
    ('assets/contact-bg.jpg',                  'assets/optimized'),
]


def widths_for(native):
    rungs = [w for w in LADDER if w <= native * 0.9]
    return rungs + [native]


def load(path):
    im = ImageOps.exif_transpose(Image.open(path))
    if im.mode == 'RGBA' and im.getchannel('A').getextrema() == (255, 255):
        im = im.convert('RGB')          # opaque PNG: no point keeping an alpha plane
    elif im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGB')
    return im


def build(src, out_dir, force):
    stem = os.path.splitext(os.path.basename(src))[0]
    os.makedirs(out_dir, exist_ok=True)
    im = None
    written = 0
    for w in widths_for(Image.open(src).width):
        for ext, opts in (('avif', AVIF), ('webp', WEBP)):
            dst = os.path.join(out_dir, f'{stem}-{w}.{ext}')
            if not force and os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
                continue
            if im is None:
                im = load(src)
            h = round(im.height * w / im.width)
            scaled = im if w == im.width else im.resize((w, h), Image.Resampling.LANCZOS)
            scaled.save(dst, **opts)
            written += 1
    return written


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true', help='rebuild even if outputs look current')
    args = ap.parse_args()
    total = 0
    for pattern, out in SOURCES:
        for src in sorted(glob.glob(os.path.join(ROOT, pattern))):
            n = build(src, os.path.join(ROOT, out), args.force)
            total += n
            print(f'{os.path.relpath(src, ROOT):45s} {n:2d} file(s)')
    print(f'done — {total} file(s) written')


if __name__ == '__main__':
    main()
