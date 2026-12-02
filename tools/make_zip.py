#!/usr/bin/env python3
"""Собирает архив для флешки Sledopyty-karta.zip из папки karta/ и обновляет ссылку на него на стартовой
странице сайта (index.html): к ссылке добавляется метка содержимого ?v=…, чтобы браузер не отдал старый архив
из кэша. После любой правки в karta/ запустите и закоммитьте архив:

    python3 tools/make_zip.py
"""
import hashlib
import io
import pathlib
import re
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC, ZIP, PAGE = ROOT / "karta", ROOT / "Sledopyty-karta.zip", ROOT / "index.html"
FOLDER = "Sledopyty-Novogo-goda"   # латиницей: русские имена внутри zip на старых Windows превращаются в «кракозябры»
DATE = (2026, 1, 1, 0, 0, 0)   # одна дата у всех файлов — архив не меняется, пока не изменились файлы

buf = io.BytesIO()
with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
    for p in sorted(SRC.rglob("*")):
        if p.is_file():
            info = zipfile.ZipInfo(f"{FOLDER}/{p.relative_to(SRC).as_posix()}", DATE)
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            b = p.read_bytes()
            if p.suffix == ".txt" and not b.startswith(b"\xef\xbb\xbf"):
                b = b"\xef\xbb\xbf" + b   # метка UTF-8: Блокнот Windows точно покажет русский текст
            z.writestr(info, b)
data = buf.getvalue()
ZIP.write_bytes(data)
tag = hashlib.sha256(data).hexdigest()[:8]
html = PAGE.read_text(encoding="utf-8")
html = re.sub(r"Sledopyty-karta\.zip(\?v=[0-9a-f]+)?", f"Sledopyty-karta.zip?v={tag}", html)
html = re.sub(r'<span id="ver">[^<]*</span>', f'<span id="ver">{tag}</span>', html)
PAGE.write_text(html, encoding="utf-8")
# version.json для сайта: по нему карта с флешки узнаёт, что вышла новая версия
import json
vjs = (SRC / "version.js").read_text(encoding="utf-8")
ver = re.search(r"APP_VERSION = '([^']+)'", vjs).group(1)
changes = [{"v": v, "what": w} for v, w in re.findall(r"\{ v: '([^']+)', what: '([^']+)' \}", vjs)]
(ROOT / "version.json").write_text(json.dumps({"version": ver, "changes": changes}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
html = PAGE.read_text(encoding="utf-8")
html = re.sub(r'<span id="appver">[^<]*</span>', f'<span id="appver">{ver}</span>', html)
PAGE.write_text(html, encoding="utf-8")
print(f"Sledopyty-karta.zip: {len(data) / 1e6:.1f} МБ, версия карты {ver}, метка архива {tag}")

# Работа сайта без интернета: список файлов для сервис-воркера (sw.js) и его VERSION.
# Новая VERSION при любой правке — браузеры, где карту уже открывали, заберут обновление сами.
site = ["./", "index.html", "manifest.webmanifest", "karta/"]
site += sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / "icons").glob("*.png"))
site += sorted(p.relative_to(ROOT).as_posix() for p in SRC.rglob("*") if p.is_file() and p.suffix != ".txt")
(ROOT / "files.json").write_text(json.dumps(site, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
h = hashlib.sha256()
for f in site:
    q = ROOT / (f + "index.html" if f.endswith("/") else f)
    if f == "./": q = PAGE
    h.update(f.encode()); h.update(q.read_bytes())
sw = (ROOT / "sw.js").read_text(encoding="utf-8")
sw = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{ver}-{h.hexdigest()[:8]}';", sw)
(ROOT / "sw.js").write_text(sw, encoding="utf-8")
print(f"Без интернета: {len(site)} файлов, sw VERSION {ver}-{h.hexdigest()[:8]}")
