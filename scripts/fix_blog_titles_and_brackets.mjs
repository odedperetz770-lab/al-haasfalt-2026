#!/usr/bin/env node
// Blog cleanup: (a) remove duplicate title lines at the start of a post body,
// (b) remove orphan "[" left from stripped links, and ChatGPT "+N" citation leftovers.
// Dry-run by default; pass --write to apply. Idempotent. Never touches frontmatter.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content', 'blog-posts');
const WRITE = process.argv.includes('--write');
const SKIP = new Set(['winter-headlights-law.md', 'admin-traffic-violations-law-guide.md']);
const THRESHOLD = 0.8;
const MAX_REMOVE = 5;

function normalize(s) {
    return s
        .replace(/<[^>]*>/g, ' ')
        .replace(/[*#_`>\[\]]/g, ' ')
        .replace(/["“”'‘’׳״]/g, '')
        .replace(/[‐-―־-]/g, ' ')
        .replace(/[()?!.,:;|]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function words(s) {
    return new Set(normalize(s).split(' ').filter((w) => w.length > 1));
}
function overlap(a, b) {
    if (a.size < 2 || b.size < 2) return 0;
    let shared = 0;
    for (const w of a) if (b.has(w)) shared++;
    return shared / Math.max(a.size, b.size);
}
function getTitle(fm) {
    const m = fm.match(/^title:\s*(.*)$/m);
    if (!m) return '';
    let t = m[1].trim();
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
        t = t.slice(1, -1).replace(/\\"/g, '"');
    }
    return t.replace(/\s*\(עותק[^)]*\)\s*$/, '');
}
const isSkippable = (l) => /^\s*(!\[|\[!\[|<img|<div|<\/div|<br)/i.test(l);

function isCand(l, tw) {
    const t = l.trim();
    if (!t || isSkippable(t)) return false;
    const isHead = /^#{1,6}\s/.test(t);
    const isBold = /^\*\*.+\*\*$/.test(t);
    if (!isHead && !isBold && t.length >= 300) return false;
    return overlap(words(t), tw) >= THRESHOLD;
}

function fixTitle(body, title) {
    const tw = words(title);
    if (tw.size < 2) return { body, removed: [] };
    const lines = body.split('\n');
    const out = [];
    const removed = [];
    let i = 0;
    // leading blanks and image lines are kept
    while (i < lines.length && (lines[i].trim() === '' || isSkippable(lines[i]))) out.push(lines[i++]);
    let justRemoved = false;
    while (i < lines.length && removed.length < MAX_REMOVE) {
        const l = lines[i];
        if (l.trim() === '') {
            if (justRemoved) { i++; continue; } // drop blank after a removed line
            let j = i;
            while (j < lines.length && lines[j].trim() === '') j++;
            if (j < lines.length && removed.length && isCand(lines[j], tw)) { i = j; continue; }
            break;
        }
        if (!isCand(l, tw)) break;
        removed.push(l);
        justRemoved = true;
        i++;
    }
    while (i < lines.length) out.push(lines[i++]);
    return { body: out.join('\n'), removed };
}

// protected ranges: fenced code, inline code, html tags
function protectedMask(body) {
    const mask = new Uint8Array(body.length);
    const mark = (a, b) => { for (let k = a; k < b; k++) mask[k] = 1; };
    let pos = 0, inFence = false, fenceStart = 0, fenceCh = '';
    for (const line of body.split('\n')) {
        const m = line.match(/^\s*(```+|~~~+)/);
        if (m) {
            if (!inFence) { inFence = true; fenceStart = pos; fenceCh = m[1][0]; }
            else if (m[1][0] === fenceCh) { inFence = false; mark(fenceStart, pos + line.length); }
        }
        pos += line.length + 1;
    }
    if (inFence) mark(fenceStart, body.length);
    for (const m of body.matchAll(/(`+)[^`]*?\1/g)) mark(m.index, m.index + m[0].length);
    for (const m of body.matchAll(/<\/?[a-zA-Z][^<>]*>/g)) mark(m.index, m.index + m[0].length);
    return mask;
}
const LINK = /\[(?:[^\[\]]|\[[^\[\]]*\])*\]\((?:[^()\s]|\([^)]*\))*(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/y;
const LINK_ANGLE = /\[(?:[^\[\]]|\[[^\[\]]*\])*\]\(\s*<[^>]*>\s*\)/y;
const REFLINK = /\[(?:[^\[\]]|\[[^\[\]]*\])*\]\[[^\[\]]*\]/y;
const TASK = /\[[ xX]\]/y;
const FOOT = /\[\^[^\]\s]+\]/y;
const REFDEF = /\[[^\]\n]+\]:\s*\S+/y;
function validAt(body, idx) {
    for (const re of [LINK, LINK_ANGLE, REFLINK, TASK, FOOT]) { re.lastIndex = idx; if (re.test(body)) return true; }
    if (idx === 0 || body[idx - 1] === '\n') { REFDEF.lastIndex = idx; if (REFDEF.test(body)) return true; }
    return false;
}
function ctx(body, idx, w = 30) {
    return body.slice(Math.max(0, idx - w), idx).replace(/\n/g, ' / ') + '<<[>>' + body.slice(idx + 1, idx + w).replace(/\n/g, ' / ');
}
function fixBrackets(body) {
    const cites = [];
    let mask = protectedMask(body);
    const src = body;
    body = body.replace(/\[[^\[\]\n]*\+\d+(?!\d)/g, (m, off) => {
        if (mask[off] || validAt(src, off)) return m;
        cites.push(m);
        return '';
    });
    if (cites.length) {
        // same files: bare source-name leftovers at end of line, e.g. "[www.elsevier.com"
        mask = protectedMask(body);
        const src2 = body;
        body = body.replace(/[ \t]*\[[^\[\]\n]{1,60}$/gm, (m, off) => {
            const at = off + m.indexOf("[");
            if (mask[at] || validAt(src2, at)) return m;
            cites.push(m.trim());
            return "";
        });
    }
    mask = protectedMask(body);
    const orphans = [];
    let out = '';
    for (let i = 0; i < body.length; i++) {
        if (body[i] === '[' && !mask[i] && !validAt(body, i)) {
            orphans.push(ctx(body, i));
            continue;
        }
        out += body[i];
    }
    return { body: out, orphans, cites };
}

const files = readdirSync(ROOT).filter((f) => f.endsWith('.md') && !SKIP.has(f)).sort();
const rep = { title: [], brackets: [], cites: [] };
let removedTitleLines = 0, multi = 0, orphanTotal = 0;
for (const f of files) {
    const path = join(ROOT, f);
    const raw = readFileSync(path, 'utf8');
    const crlf = raw.includes('\r\n');
    const text = raw.replace(/\r\n/g, '\n');
    const m = text.match(/^---\n[\s\S]*?\n---\n/);
    if (!m) continue;
    const fm = m[0];
    let body = text.slice(fm.length);
    const a = fixTitle(body, getTitle(fm));
    body = a.body;
    const b = fixBrackets(body);
    body = b.body;
    if (a.removed.length) { rep.title.push({ f, removed: a.removed }); removedTitleLines += a.removed.length; if (a.removed.length > 1) multi++; }
    if (b.orphans.length) { rep.brackets.push({ f, items: b.orphans }); orphanTotal += b.orphans.length; }
    if (b.cites.length) rep.cites.push({ f, items: b.cites });
    const next = fm + body;
    if (next !== text && WRITE) writeFileSync(path, crlf ? next.replace(/\n/g, '\r\n') : next);
}
const sample = (arr, n, fmt) => {
    const step = Math.max(1, Math.floor(arr.length / n));
    const out = [];
    for (let i = 0; i < arr.length && out.length < n; i += step) out.push(fmt(arr[i]));
    return out.join('\n');
};
console.log(`Mode: ${WRITE ? 'WRITE' : 'DRY-RUN'}   files scanned: ${files.length}`);
console.log(`\n== Fix A: duplicate title lines ==`);
console.log(`files changed: ${rep.title.length}, lines removed: ${removedTitleLines}, files with 2+ removed: ${multi}`);
console.log(sample(rep.title, 5, (x) => `- ${x.f}\n    removed: ${x.removed.map((l) => JSON.stringify(l.slice(0, 120))).join(' | ')}`));
console.log(`\n== Fix B: orphan "[" ==`);
console.log(`files changed: ${rep.brackets.length}, orphans removed: ${orphanTotal}`);
console.log(sample(rep.brackets, 5, (x) => `- ${x.f}\n    ${x.items[0]}`));
console.log(`\n== Fix B2: citation leftovers ([name+N) ==`);
console.log(`files: ${rep.cites.length}`);
for (const x of rep.cites) console.log(`- ${x.f}: ${x.items.map((s) => JSON.stringify(s)).join(', ')}`);
if (process.argv.includes('--list-all')) {
    console.log('\n== all title removals ==');
    for (const x of rep.title) console.log(`- ${x.f}: ${x.removed.map((l) => JSON.stringify(l.slice(0, 90))).join(' | ')}`);
    console.log('\n== all orphan contexts ==');
    for (const x of rep.brackets) for (const it of x.items) console.log(`- ${x.f}: ${it}`);
}
