#!/usr/bin/env python3
"""<summary>
[Tools] Encrypt a protected image (avatar, hero artwork) for the site.

Usage:
  python3 tools/encrypt_image.py <original image> <output .bin> [--max-width 1100]

The image is resized to a web-sized copy, re-encoded as WebP and encrypted
with AES-256-GCM. The key is read from assets/js/_protect.js (IMG_KEY), so the
browser can decrypt it and draw it on a canvas. Output format: 12-byte IV +
ciphertext (with GCM tag). Keep the full-resolution original OUT of the repo.

Needs: pip install pillow cryptography
</summary>
"""
import argparse, base64, io, os, re, sys
from pathlib import Path
from PIL import Image
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# region [Config]
ROOT = Path(__file__).resolve().parent.parent

def read_key():
    """<summary>Read IMG_KEY from assets/js/_protect.js.</summary>"""
    js = (ROOT / "assets/js/_protect.js").read_text(encoding="utf-8")
    m = re.search(r"IMG_KEY\s*=\s*'([A-Za-z0-9+/=]+)'", js)
    if not m:
        sys.exit("IMG_KEY not found in assets/js/_protect.js")
    return base64.b64decode(m.group(1))
# endregion

# region [Encrypt]
def main():
    """<summary>Resize, re-encode as WebP and encrypt one image.</summary>"""
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--max-width", type=int, default=1100)
    a = ap.parse_args()
    im = Image.open(a.src).convert("RGB")
    if im.width > a.max_width:
        im = im.resize((a.max_width, round(im.height * a.max_width / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, "WEBP", quality=82)
    iv = os.urandom(12)
    data = iv + AESGCM(read_key()).encrypt(iv, buf.getvalue(), None)
    Path(a.dst).write_bytes(data)
    print(f"{a.dst}: {im.width}x{im.height}, {len(data)} bytes")
# endregion

if __name__ == "__main__":
    main()
