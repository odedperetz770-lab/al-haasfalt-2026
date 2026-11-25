import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve('dist');

function getAllHtmlFiles(dir, fileList = []) {
  if (!fs.existsSync(dir)) return fileList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      getAllHtmlFiles(fullPath, fileList);
    } else if (file.endsWith('.html')) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

const htmlFiles = getAllHtmlFiles(DIST_DIR);
console.log(`Found ${htmlFiles.length} HTML pages in dist/`);

// Build a set of all valid route paths
const validRoutes = new Set();
// Also map HTML file path -> Set of DOM element IDs (for hash anchor validation)
const pageAnchors = new Map();

for (const filePath of htmlFiles) {
  const relative = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  let route = '/' + relative;
  if (route.endsWith('/index.html')) {
    route = route.slice(0, -'index.html'.length);
  } else if (route === '/index.html') {
    route = '/';
  }
  validRoutes.add(route);
  if (route.endsWith('/')) {
    validRoutes.add(route.slice(0, -1)); // without trailing slash
  } else {
    validRoutes.add(route + '/'); // with trailing slash
  }

  // Extract IDs from this HTML file
  const content = fs.readFileSync(filePath, 'utf-8');
  const ids = new Set();
  const idRegex = /\bid=["']([^"']+)["']/g;
  let match;
  while ((match = idRegex.exec(content)) !== null) {
    ids.add(match[1]);
  }
  pageAnchors.set(route, ids);
}

// Also add static assets (images, pdfs, redirects) to valid routes
const publicDir = path.resolve('public');
function addStaticFiles(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      addStaticFiles(fullPath);
    } else {
      const rel = '/' + path.relative(publicDir, fullPath).replace(/\\/g, '/');
      validRoutes.add(rel);
    }
  }
}
addStaticFiles(publicDir);

// Known API and external routes handled by Worker runtime
const workerRuntimeRoutes = [
  '/api/',
  '/cv-polish/portal/',
  '/admin',
  '/order/',
  '/revise/',
  '/follow-up/',
  '/screening/',
  '/match/status/',
  '/match/connect/',
  '/driver-shield/letter/',
  '/right-timing/view/',
  '/contract-generation/view/',
  '/small-claim-filing/report/',
  '/statement-of-defense/report/'
];

const brokenLinks = [];
const hashErrors = [];
const totalLinksChecked = { count: 0 };

for (const filePath of htmlFiles) {
  const relative = path.relative(DIST_DIR, filePath).replace(/\\/g, '/');
  let currentRoute = '/' + relative;
  if (currentRoute.endsWith('/index.html')) currentRoute = currentRoute.slice(0, -'index.html'.length);
  else if (currentRoute === '/index.html') currentRoute = '/';

  const content = fs.readFileSync(filePath, 'utf-8');

  // Check hrefs
  const hrefRegex = /<a\s+[^>]*\bhref=["']([^"']*)["'][^>]*>/gi;
  let match;
  while ((match = hrefRegex.exec(content)) !== null) {
    const href = match[1].trim();
    totalLinksChecked.count++;

    if (!href || href === '#' || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      continue;
    }

    if (href.startsWith('http://') || href.startsWith('https://')) {
      // Check if it's an internal absolute URL
      if (href.startsWith('https://al-haasfalt.com') || href.startsWith('http://al-haasfalt.com')) {
        const urlObj = new URL(href);
        checkInternalLink(urlObj.pathname, urlObj.hash, currentRoute, relative, match[0]);
      }
      continue;
    }

    // Relative or root-relative link
    let [targetPath, hash] = href.split('#');
    if (!targetPath && hash) {
      // Same-page anchor
      const pageIds = pageAnchors.get(currentRoute) || new Set();
      if (!pageIds.has(hash)) {
        hashErrors.push({
          sourceFile: relative,
          sourceRoute: currentRoute,
          href,
          tag: match[0].slice(0, 100),
          reason: `Anchor #${hash} does not exist on page ${currentRoute}`
        });
      }
    } else {
      checkInternalLink(targetPath, hash, currentRoute, relative, match[0]);
    }
  }
}

function checkInternalLink(targetPath, hash, currentRoute, sourceFile, tag) {
  if (!targetPath) return;

  // Resolve target path if relative
  let resolvedPath = targetPath;
  if (!resolvedPath.startsWith('/')) {
    resolvedPath = path.posix.join(currentRoute, resolvedPath);
  }

  // Check against worker routes
  for (const wr of workerRuntimeRoutes) {
    if (resolvedPath.startsWith(wr)) return;
  }

  // Check against validRoutes
  const cleanPath = resolvedPath.split('?')[0];
  const isValid = validRoutes.has(cleanPath) ||
                  validRoutes.has(cleanPath + '/') ||
                  (cleanPath.endsWith('/') && validRoutes.has(cleanPath.slice(0, -1)));

  if (!isValid) {
    brokenLinks.push({
      sourceFile,
      sourceRoute: currentRoute,
      targetPath,
      resolvedPath,
      tag: tag.slice(0, 120),
      reason: 'Target page/route not found in dist/'
    });
  } else if (hash) {
    // Check hash anchor on target page
    const targetRoute = cleanPath.endsWith('/') ? cleanPath : cleanPath + '/';
    const targetIds = pageAnchors.get(targetRoute) || pageAnchors.get(cleanPath) || new Set();
    if (targetIds.size > 0 && !targetIds.has(hash)) {
      hashErrors.push({
        sourceFile,
        sourceRoute: currentRoute,
        href: targetPath + '#' + hash,
        tag: tag.slice(0, 120),
        reason: `Anchor #${hash} does not exist on target page ${targetRoute}`
      });
    }
  }
}

console.log(`\n================ AUDIT SUMMARY ================`);
console.log(`Total HTML pages scanned: ${htmlFiles.length}`);
console.log(`Total links checked: ${totalLinksChecked.count}`);
console.log(`Broken links found: ${brokenLinks.length}`);
console.log(`Anchor hash errors found: ${hashErrors.length}`);

if (brokenLinks.length > 0) {
  console.log(`\n--- BROKEN LINKS ---`);
  console.log(JSON.stringify(brokenLinks.slice(0, 50), null, 2));
}

if (hashErrors.length > 0) {
  console.log(`\n--- HASH ANCHOR ERRORS ---`);
  console.log(JSON.stringify(hashErrors.slice(0, 50), null, 2));
}

fs.writeFileSync('scripts/audit_report.json', JSON.stringify({ brokenLinks, hashErrors }, null, 2));
