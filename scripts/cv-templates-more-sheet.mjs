// Contact sheet of the rendered CV designs: node scripts/cv-templates-more-sheet.mjs <dir> <suffix> <out.png>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
const [dir, suffix, outFile] = process.argv.slice(2);
const ids = ['agency', 'scorecard', 'atelier', 'care', 'route', 'rail'];
const cells = ids.map((id) => `<figure><img src="${pathToFileURL(path.resolve(dir, `${id}-${suffix}.png`)).href}"><figcaption>${id}</figcaption></figure>`).join('');
const html = `<html><body style="margin:0;background:#ddd;font:16px sans-serif"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:12px">${cells}</div><style>figure{margin:0}img{width:100%;display:block;box-shadow:0 2px 8px #0003}figcaption{text-align:center;padding:4px}</style></body></html>`;
const tmp = path.resolve(dir, '_sheet.html');
fs.writeFileSync(tmp, html);
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1500, height: 900 } });
await p.goto(pathToFileURL(tmp).href);
await p.waitForTimeout(300);
await p.screenshot({ path: outFile, fullPage: true });
await b.close();
fs.unlinkSync(tmp);
