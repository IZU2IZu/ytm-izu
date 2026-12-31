#!/usr/bin/env python3
"""Builds extension/scripts/*.js from the userscripts in the repository root and zips the extension."""
import re, zipfile, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
ext = root / "extension"; out = ext / "scripts"; out.mkdir(exist_ok=True)
GATE = {"lookup": "", "all": 'if (matchMedia("(pointer:coarse)").matches) return;', "phone": 'if (!matchMedia("(pointer:coarse)").matches) return;'}
FILES = {"lookup": "ytm-izu-lookup.user.js", "all": "ytm-izu-all-in-one.user.js", "phone": "ytm-izu-phone.user.js"}
for key, f in FILES.items():
    src = (root / f).read_text(encoding="utf-8"); ver = re.search(r"@version\s+(\S+)", src).group(1)
    (out / (key + ".js")).write_text("(function (GM_info) {\n" + GATE[key] + "\n" + src + "\n})({ script: { version: \"" + ver + "\" } });\n", encoding="utf-8")
z = root / "ytm-izu-extension.zip"
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
    for p in ["manifest.json", "background.js", "relay.js", "shim.js"]: zf.write(ext / p, p)
    for p in out.glob("*.js"): zf.write(p, "scripts/" + p.name)
print("built", z)
