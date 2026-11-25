"""
Import all posts from https://builtforthefield.blogspot.com into
./src/content/blog-posts/*.md, downloading every image into
./src/content/blog-posts/images/ and writing an index.json with metadata.

Uses the Blogger JSON feed API (/feeds/posts/default?alt=json) rather than
scraping paginated HTML pages - it returns full post HTML (including images),
title, publish date, labels and permalink in one structured response per
post, which is far more reliable than parsing rendered blog pages.
"""

import json
import os
import re
import time
from urllib.parse import urlparse

import requests
from bs4 import BeautifulSoup
from markdownify import markdownify as md

BLOG_URL = "https://builtforthefield.blogspot.com"
FEED_URL = f"{BLOG_URL}/feeds/posts/default"
OUTPUT_DIR = os.path.join("src", "content", "blog-posts")
IMAGES_DIR = os.path.join(OUTPUT_DIR, "images")
AUTHOR = "עודד פרץ"
PAGE_SIZE = 25
REQUEST_DELAY = 1.0
MAX_RETRIES = 3

session = requests.Session()
session.headers.update({"User-Agent": "al-haasfalt-blog-import/1.0"})

_used_filenames = set()


def fetch_with_retry(url, **kwargs):
    last_error = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            resp = session.get(url, timeout=30, **kwargs)
            resp.raise_for_status()
            return resp
        except requests.RequestException as exc:
            last_error = exc
            print(f"  ! request failed (attempt {attempt}/{MAX_RETRIES}): {exc}")
            time.sleep(REQUEST_DELAY * attempt)
    raise RuntimeError(f"giving up on {url}: {last_error}")


def fetch_all_entries():
    entries = []
    start_index = 1
    while True:
        url = f"{FEED_URL}?alt=json&max-results={PAGE_SIZE}&start-index={start_index}"
        print(f"Fetching feed page starting at {start_index} ...")
        resp = fetch_with_retry(url)
        data = resp.json()
        feed = data.get("feed", {})
        page_entries = feed.get("entry", [])
        if not page_entries:
            break
        entries.extend(page_entries)
        total = int(feed.get("openSearch$totalResults", {}).get("$t", len(entries)))
        print(f"  got {len(page_entries)} posts ({len(entries)}/{total} so far)")
        if len(entries) >= total:
            break
        start_index += PAGE_SIZE
        time.sleep(REQUEST_DELAY)
    return entries


def extract_permalink(entry):
    for link in entry.get("link", []):
        if link.get("rel") == "alternate" and link.get("type") == "text/html":
            return link["href"]
    return None


def extract_labels(entry):
    return [cat["term"] for cat in entry.get("category", [])]


def slug_from_permalink(permalink):
    path = urlparse(permalink).path
    filename = path.rsplit("/", 1)[-1]
    slug = re.sub(r"\.html?$", "", filename)
    return slug or "post"


def sanitize_filename(name):
    return re.sub(r'[<>:"/\\|?*]', "-", name)


def upsize_blogger_image_url(url):
    """Blogger embeds inline post images via a size-limited proxy URL, in
    one of two observed forms: .../s320/photo.jpg (or ...=s320) AND
    .../w320-h198/photo.jpg (width+height pair) - both produced the small
    thumbnails currently used as og:image on most synced posts, too small
    for Facebook/LinkedIn/Twitter's large-image share cards. Requesting a
    larger size returns the same source photo at higher resolution -
    verified on live posts: .../s320/... -> .../s1600/... returns
    1120x1120 instead of 320x320, and .../w320-h198/... -> .../s1600/...
    returns 1280x790 instead of 320x198 (Blogger's proxy accepts "sNNN" as
    a replacement for either form, scaling by longest side while keeping
    the original aspect ratio). No new image content - a bigger crop of
    what Blogger already has."""
    url = re.sub(r"/s\d+(-c)?/", "/s1600/", url)
    url = re.sub(r"/w\d+-h\d+(-[a-z0-9]+)*/", "/s1600/", url)
    url = re.sub(r"=s\d+(-c)?(-no)?\b", "=s1600", url)
    return url


def download_image(url, slug, index, downloaded):
    if url in downloaded:
        return downloaded[url]
    fetch_url = upsize_blogger_image_url(url)
    try:
        resp = fetch_with_retry(fetch_url)
    except RuntimeError as exc:
        print(f"    ! could not download image {fetch_url}: {exc}")
        return None

    ext = os.path.splitext(urlparse(fetch_url).path)[1].split("?")[0]
    if not ext or len(ext) > 5:
        content_type = resp.headers.get("Content-Type", "")
        ext = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/gif": ".gif",
            "image/webp": ".webp",
        }.get(content_type.split(";")[0].strip(), ".jpg")

    local_name = f"{slug}-{index}{ext}"
    local_path = os.path.join(IMAGES_DIR, local_name)
    with open(local_path, "wb") as f:
        f.write(resp.content)

    rel_path = f"./images/{local_name}"
    downloaded[url] = rel_path
    time.sleep(0.3)
    return rel_path


def process_post_html(html, slug):
    soup = BeautifulSoup(html, "html.parser")
    downloaded = {}
    images = soup.find_all("img")
    for i, img in enumerate(images, start=1):
        src = img.get("src")
        if not src:
            continue
        local_src = download_image(src, slug, i, downloaded)
        if local_src:
            img["src"] = local_src
            if img.get("srcset"):
                del img["srcset"]
    return str(soup), [v for v in downloaded.values()]


def build_post_file(entry, index, total):
    permalink = extract_permalink(entry)
    slug = slug_from_permalink(permalink) if permalink else f"post-{index}"
    title = entry.get("title", {}).get("$t", "").strip()
    published = entry.get("published", {}).get("$t", "")
    date_str = published[:10] if published else "unknown-date"
    content_html = entry.get("content", {}).get("$t", "")
    labels = extract_labels(entry)

    print(f"[{index}/{total}] {date_str} - {title[:50]}")

    # Two posts can share both the Blogger URL slug (e.g. "blog-post_35") and
    # the same published date - compute the unique file stem up front (before
    # downloading images) so image filenames, which are derived from this
    # stem, can never collide between two different posts either.
    stem = f"{date_str}-{slug}"
    if stem in _used_filenames:
        path_parts = urlparse(permalink).path.strip("/").split("/") if permalink else []
        disambiguator = "-".join(path_parts[:2]) if len(path_parts) >= 2 else str(index)
        stem = f"{date_str}-{disambiguator}-{slug}"
    _used_filenames.add(stem)

    processed_html, images = process_post_html(content_html, stem)
    body_md = md(processed_html, heading_style="ATX")

    front_matter = {
        "title": title,
        "date": date_str,
        "author": AUTHOR,
        "slug": slug,
        "permalink": permalink,
        "labels": labels,
        "images": images,
    }

    fm_lines = ["---"]
    for key, value in front_matter.items():
        fm_lines.append(f"{key}: {json.dumps(value, ensure_ascii=False)}")
    fm_lines.append("---")
    fm_lines.append("")

    filename = sanitize_filename(f"{stem}.md")
    filepath = os.path.join(OUTPUT_DIR, filename)
    with open(filepath, "w", encoding="utf-8") as f:
        f.write("\n".join(fm_lines))
        f.write(body_md.strip() + "\n")

    return {
        "filename": filename,
        "title": title,
        "date": date_str,
        "author": AUTHOR,
        "slug": slug,
        "permalink": permalink,
        "labels": labels,
        "image_count": len(images),
        "cover_image": images[0] if images else None,
    }


def main():
    _used_filenames.clear()
    os.makedirs(IMAGES_DIR, exist_ok=True)

    entries = fetch_all_entries()
    print(f"\nTotal posts found: {len(entries)}\n")

    index_records = []
    errors = []
    for i, entry in enumerate(entries, start=1):
        try:
            record = build_post_file(entry, i, len(entries))
            index_records.append(record)
        except Exception as exc:
            title = entry.get("title", {}).get("$t", "unknown")
            print(f"  ! failed to process post '{title}': {exc}")
            errors.append({"title": title, "error": str(exc)})
        time.sleep(REQUEST_DELAY)

    index_records.sort(key=lambda r: r["date"], reverse=True)
    index_path = os.path.join(OUTPUT_DIR, "index.json")
    with open(index_path, "w", encoding="utf-8") as f:
        json.dump(index_records, f, ensure_ascii=False, indent=2)

    print(f"\nDone. {len(index_records)} posts written to {OUTPUT_DIR}")
    if errors:
        print(f"{len(errors)} posts failed:")
        for err in errors:
            print(f"  - {err['title']}: {err['error']}")


if __name__ == "__main__":
    main()
