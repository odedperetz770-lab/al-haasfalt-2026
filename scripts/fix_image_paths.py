"""One-off fixup: rewrite './images/xxx' references (written by import_blog.py
into markdown front matter, markdown body, and index.json) to '/images/blog/xxx'
now that the images live in public/images/blog for static serving."""

import glob
import json
import os
import re

ROOT = os.path.join("src", "content", "blog-posts")

for path in glob.glob(os.path.join(ROOT, "*.md")):
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()
    updated = content.replace("./images/", "/images/blog/")
    if updated != content:
        with open(path, "w", encoding="utf-8") as f:
            f.write(updated)

index_path = os.path.join(ROOT, "index.json")
with open(index_path, "r", encoding="utf-8") as f:
    records = json.load(f)

for record in records:
    if record.get("cover_image"):
        record["cover_image"] = record["cover_image"].replace("./images/", "/images/blog/")

with open(index_path, "w", encoding="utf-8") as f:
    json.dump(records, f, ensure_ascii=False, indent=2)

print(f"Rewrote image paths in {len(glob.glob(os.path.join(ROOT, '*.md')))} posts + index.json")
