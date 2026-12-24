// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import { remarkOmitBrandedBlogPortraits } from './src/lib/blog-covers.ts';
import { remarkAutoInternalLinks } from './src/lib/auto-internal-links.ts';
import { remarkHideMatchLinks } from './src/lib/remark-hide-match.ts';
import { remarkLegalFacts } from './src/lib/remark-legal-facts.ts';
import { remarkHeadingDepth } from './src/lib/remark-heading-depth.ts';
import { sitemapFilterPath } from './src/lib/indexable-site.ts';
import { pageUpdatedFor } from './src/data/page-updated.ts';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import Beasties from 'beasties';
import { fileURLToPath } from 'node:url';
import { wrapEmojiInHtml } from './src/lib/mono-emoji.ts';
import { unifyJsonLdInHtml } from './src/lib/jsonld-graph.ts';

/** After the build: every emoji in page text becomes a one-colour glyph (see src/lib/mono-emoji.ts). */
const monoEmoji = {
    name: 'mono-emoji',
    hooks: {
        /** @param {{ dir: URL }} opts */
        'astro:build:done': ({ dir }) => {
            /** @param {string} d */
            const walk = (d) => {
                for (const e of readdirSync(d, { withFileTypes: true })) {
                    const p = join(d, e.name);
                    if (e.isDirectory()) walk(p);
                    else if (e.name.endsWith('.html')) {
                        const html = readFileSync(p, 'utf8');
                        const next = unifyJsonLdInHtml(wrapEmojiInHtml(html));
                        if (next !== html) writeFileSync(p, next);
                    }
                }
            };
            walk(fileURLToPath(dir));
        },
    },
};

/**
 * One id per build (UTC yyyymmddhhmmss, or AH_BUILD_ID). Every page carries it (<meta name="ah-build">),
 * dist/version.json holds it and dist/sw.js gets it in its cache name, so an open tab can tell it is behind.
 */
const BUILD_ID = process.env.AH_BUILD_ID || new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
const buildId = {
    name: 'build-id',
    hooks: {
        /** @param {{ dir: URL }} opts */
        'astro:build:done': ({ dir }) => {
            const out = fileURLToPath(dir);
            writeFileSync(join(out, 'version.json'), JSON.stringify({ build: BUILD_ID }) + '\n');
            const sw = join(out, 'sw.js');
            if (existsSync(sw)) writeFileSync(sw, readFileSync(sw, 'utf8').replaceAll('__AH_BUILD__', BUILD_ID));
        },
    },
};

/**
 * Critical CSS (LCP, 18.12.2026): on the pages listed here, the CSS rules the page uses are inlined
 * in <head> and the full stylesheets load without blocking the first paint. Other pages are untouched.
 */
const CRITICAL_CSS_PAGES = ['shetach/index.html'];
const criticalCss = {
    name: 'critical-css',
    hooks: {
        /** @param {{ dir: URL }} opts */
        'astro:build:done': async ({ dir }) => {
            const out = fileURLToPath(dir);
            const beasties = new Beasties({
                path: out,
                publicPath: '/',
                preload: 'media',
                pruneSource: false,
                reduceInlineStyles: false,
                inlineFonts: false,
                compress: true,
                logLevel: 'warn',
            });
            for (const rel of CRITICAL_CSS_PAGES) {
                const file = join(out, rel);
                if (!existsSync(file)) continue;
                writeFileSync(file, await beasties.process(readFileSync(file, 'utf8')));
            }
        },
    },
};

/** Paths that public/_redirects sends elsewhere: a sitemap lists final URLs only. */
/** @param {string} p */
const stripSlash = (p) => (p.length > 1 && p.endsWith('/') ? p.slice(0, -1) : p);
const REDIRECTED_PATHS = new Set(
    readFileSync(new URL('./public/_redirects', import.meta.url), 'utf8')
        .split(String.fromCharCode(10))
        .map((line) => line.trim().split(' ')[0] ?? '')
        .filter((from) => from.startsWith('/') && !from.includes('*') && !from.includes(':'))
        .map(stripSlash),
);

/** Blog pagination (/blog/2/) and any other ".../<number>/" listing page. */
const PAGINATION = /^\/blog\/(?:[^/]+\/)*\d+\/?$/;

/**
 * Real lastmod for a sitemap URL that has no date in src/data/page-updated.ts (SEO, 18.12.2026):
 * a blog post: its own `updated` / `date`; the blog hub: its newest post;
 * any other page: the last commit of the file that renders it (git log -1). No date found = no lastmod.
 */
const BLOG_DIR = fileURLToPath(new URL('./src/content/blog-posts/', import.meta.url));
const PAGES_DIR = fileURLToPath(new URL('./src/pages/', import.meta.url));
/** @param {string} file */
const fmDate = (file) => {
    const head = readFileSync(file, 'utf8').slice(0, 1500);
    const m = head.match(/^updated(?:Date)?:\s*["']?(\d{4}-\d{2}-\d{2})/m) || head.match(/^(?:date|pubDate):\s*["']?(\d{4}-\d{2}-\d{2})/m);
    return m ? m[1] : null;
};
/** @type {Map<string, string | null>} */
const gitDates = new Map();
/** @param {string} file */
const gitDate = (file) => {
    if (!gitDates.has(file)) {
        let d = null;
        try {
            d = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
        } catch { d = null; }
        gitDates.set(file, d);
    }
    return gitDates.get(file) ?? null;
};
/** @param {string} path */
const sourceFileFor = (path) => {
    const p = stripSlash(path);
    const rel = p === '/' ? '' : p.slice(1);
    for (const c of [`${rel}/index.astro`, `${rel}.astro`, `${rel}.md`, `${rel}.mdx`, `${rel}/index.md`]) {
        const f = join(PAGES_DIR, c.replace(/^\//, ''));
        if (existsSync(f)) return f;
    }
    // Dynamic route: the nearest [param].astro / [...rest].astro going up the folders.
    const parts = rel.split('/');
    for (let i = parts.length - 1; i >= 0; i--) {
        const dir = join(PAGES_DIR, ...parts.slice(0, i));
        if (!existsSync(dir)) continue;
        const dyn = readdirSync(dir).find((n) => n.startsWith('[') && n.endsWith('.astro'));
        if (dyn) return join(dir, dyn);
    }
    return null;
};
/** @param {string} path */
const lastmodFromSource = (path) => {
    const post = path.match(/^\/blog\/([^/]+)\/?$/);
    if (post && !/^\d+$/.test(post[1])) {
        const f = join(BLOG_DIR, `${decodeURIComponent(post[1])}.md`);
        if (existsSync(f)) return fmDate(f) || gitDate(f);
    }
    if (stripSlash(path) === '/blog') {
        const dates = readdirSync(BLOG_DIR).filter((n) => n.endsWith('.md')).map((n) => fmDate(join(BLOG_DIR, n))).filter(Boolean);
        return dates.sort().at(-1) ?? null;
    }
    const src = sourceFileFor(path);
    return src ? gitDate(src) : null;
};

// https://astro.build/config
export default defineConfig({
    // Keep in sync with src/consts.ts SITE_URL.
    site: 'https://al-haasfalt.com',
    trailingSlash: 'always',
    build: {
        inlineStylesheets: 'auto',
    },
    prefetch: {
        prefetchAll: false,
        defaultStrategy: 'hover',
    },
    image: {
        service: passthroughImageService()
    },
    markdown: {
        remarkPlugins: /** @type {any[]} */ ([remarkOmitBrandedBlogPortraits, remarkAutoInternalLinks, remarkHideMatchLinks, remarkLegalFacts, remarkHeadingDepth]),
    },
    vite: {
        define: { __AH_BUILD__: JSON.stringify(BUILD_ID) },
        plugins: [tailwindcss(), {
            name: 'odeon-dev-api',
            configureServer(server) {
                server.middlewares.use((req, res, next) => {
                    if (req.url && (req.url === '/odeon/api/dashboard-view' || req.url.startsWith('/odeon/api/dashboard-view?') || req.url === '/odeon/dashboard-view.html' || req.url.startsWith('/odeon/dashboard-view.html?'))) {
                        const rawHeader = req.headers['x-odeon-auth'];
                        const headerVal = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
                        const authHeader = String(headerVal || (new URL(req.url, 'http://localhost')).searchParams.get('auth') || '').trim();
                        const isValid = authHeader === '121213' || authHeader === 'Oded2027' || authHeader.toLowerCase() === 'oded2027' || authHeader === 'םגקג2027';
                        if (!isValid) {
                            res.statusCode = 401;
                            res.setHeader('Content-Type', 'application/json; charset=utf-8');
                            res.end(JSON.stringify({ error: 'Unauthorized. Valid password required.' }));
                            return;
                        }
                        const viewPath = join(fileURLToPath(new URL('.', import.meta.url)), 'public/odeon/dashboard-view.html');
                        if (existsSync(viewPath)) {
                            res.statusCode = 200;
                            res.setHeader('Content-Type', 'text/html; charset=utf-8');
                            res.setHeader('Cache-Control', 'private, no-cache, no-store');
                            res.end(readFileSync(viewPath, 'utf8'));
                            return;
                        }
                    }

                    if (req.url && (req.url === '/odeon/data/frozen_predictions.json' || req.url.startsWith('/odeon/data/frozen_predictions.json?'))) {
                        const filePath = join(fileURLToPath(new URL('.', import.meta.url)), 'public/odeon/data/frozen_predictions.json');
                        if (req.method === 'POST') {
                            let body = '';
                            req.on('data', chunk => { body += chunk; });
                            req.on('end', () => {
                                try {
                                    const newRecord = JSON.parse(body);
                                    if (!newRecord || !newRecord.drawId || !newRecord.frozenAt || !newRecord.suits) {
                                        res.statusCode = 400;
                                        res.setHeader('Content-Type', 'application/json; charset=utf-8');
                                        res.end(JSON.stringify({ error: 'Missing required fields: drawId, frozenAt, suits' }));
                                        return;
                                    }
                                    let current = [];
                                    if (existsSync(filePath)) {
                                        try { current = JSON.parse(readFileSync(filePath, 'utf8')); } catch {}
                                    }
                                    if (!Array.isArray(current)) current = [];
                                    const existingIdx = current.findIndex(r => r.drawId === newRecord.drawId);
                                    if (existingIdx !== -1) {
                                        const existing = current[existingIdx];
                                        if (existing.sha256Hash === newRecord.sha256Hash && newRecord.result && !existing.result) {
                                            existing.result = newRecord.result;
                                            existing.hitsTop1 = newRecord.hitsTop1;
                                            existing.hitsTop2 = newRecord.hitsTop2;
                                            existing.status = 'RESOLVED';
                                            writeFileSync(filePath, JSON.stringify(current, null, 2), 'utf8');
                                            res.statusCode = 200;
                                            res.setHeader('Content-Type', 'application/json; charset=utf-8');
                                            res.end(JSON.stringify({ ok: true, reconciled: true, record: existing }));
                                            return;
                                        }
                                        res.statusCode = 409;
                                        res.setHeader('Content-Type', 'application/json; charset=utf-8');
                                        res.end(JSON.stringify({ error: 'Draw is already frozen. Record is immutable.' }));
                                        return;
                                    }
                                    current.push(newRecord);
                                    writeFileSync(filePath, JSON.stringify(current, null, 2), 'utf8');
                                    res.statusCode = 201;
                                    res.setHeader('Content-Type', 'application/json; charset=utf-8');
                                    res.end(JSON.stringify({ ok: true, record: newRecord }));
                                } catch (e) {
                                    res.statusCode = 400;
                                    res.setHeader('Content-Type', 'application/json; charset=utf-8');
                                    res.end(JSON.stringify({ error: String(e) }));
                                }
                            });
                            return;
                        } else if (req.method === 'PUT' || req.method === 'PATCH' || req.method === 'DELETE') {
                            res.statusCode = 405;
                            res.setHeader('Content-Type', 'application/json; charset=utf-8');
                            res.end(JSON.stringify({ error: 'Frozen records are immutable and cannot be edited or deleted.' }));
                            return;
                        }
                    }
                    next();
                });
            }
        }]
    },

    integrations: [
        react(),
        monoEmoji,
        buildId,
        criticalCss,
        sitemap({
            // No pagination pages (/blog/2/ …) in the sitemap (SEO, 18.12.2026).
            filter: (page) => sitemapFilterPath(page) && !REDIRECTED_PATHS.has(stripSlash(new URL(page).pathname)) && !PAGINATION.test(new URL(page).pathname),
            serialize(item) {
                const u = new URL(item.url);
                if (
                    u.pathname === '/faq' ||
                    u.pathname === '/appeal' ||
                    u.pathname === '/ar/documents' ||
                    u.pathname === '/ar/services' ||
                    /^\/services\/labor\/[^/]+$/.test(u.pathname)
                ) {
                    u.pathname += '/';
                    item.url = u.toString();
                }
                const path = u.pathname;
                const dated = path.match(/\/blog\/(\d{4}-\d{2}-\d{2})-/);
                if (dated) item.lastmod = dated[1];
                else {
                    // Use the latest real modification date (real git log overrides frozen November dates in PAGE_UPDATED)
                    const updated = [pageUpdatedFor(path), lastmodFromSource(path)].filter(Boolean).sort().at(-1);
                    if (updated) item.lastmod = updated;
                }
                if (path === '/blog' || path === '/blog/') item.changefreq = /** @type {any} */ ('weekly');
                return item;
            },
        }),
    ],
});
