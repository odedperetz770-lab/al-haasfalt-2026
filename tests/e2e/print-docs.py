# Prints every tests/e2e/artifacts/docs/*.html to A4 PDF in Chrome (as production) + 390/1280 screenshots of the claim form.
# Usage: python3 tests/e2e/print-docs.py tests/e2e/artifacts/docs
import sys, glob, os
from playwright.sync_api import sync_playwright
d = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"))
    pg = b.new_page()
    for f in sorted(glob.glob(os.path.join(d, "*.html"))):
        pg.goto("file://" + os.path.abspath(f)); pg.wait_for_timeout(500)
        out = f[:-5] + ".pdf"
        pg.pdf(path=out, format="A4", print_background=True, margin={"top": "14mm", "bottom": "14mm", "left": "12mm", "right": "12mm"})
        print("pdf", os.path.basename(out), os.path.getsize(out))
    for w, tag in [(390, "390"), (1280, "1280")]:
        pg2 = b.new_page(viewport={"width": w, "height": 900})
        pg2.goto("file://" + os.path.abspath(os.path.join(d, "small-claim.html"))); pg2.wait_for_timeout(300)
        pg2.locator(".sa-form").scroll_into_view_if_needed(); pg2.wait_for_timeout(200)
        pg2.screenshot(path=os.path.join(d, f"small-claim-form-{tag}.png"))
    b.close()
