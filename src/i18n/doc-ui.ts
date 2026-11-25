/**
 * Form labels follow the document language (he | ar | bi), on the pages that carry
 * DocumentLanguageSelector. Imported by the selector's bundled <script>.
 *
 * Mirrors CvUiLanguage.astro: the Hebrew text node is the key, switching back restores every
 * original, and a MutationObserver (disconnected while applying) covers text the wizards write later.
 * The document language itself (hidden input, localStorage, event, preview, delivery) is not touched.
 *
 * Never swapped: [data-ui-keep], document sheets / previews, the selector, textarea, script, style,
 * and an <option> without value= (its text is what the server receives).
 */
import { AR, TEXT_ATTRS, applyNodes, asDocLang, buildAr, isolateFlat, isolateSegments, restoreNodes, t, type DocLang, type Plan, type Swapped } from "./index.ts";

/** Sheets and previews hold the document itself, not form labels. The classes cover pages without data-ui-keep. */
const KEEP = [
  "script", "style", "textarea", "[contenteditable]",
  "[data-ui-keep]", "[data-document]", "[data-doc-i18n]", ".doc-lang-selector",
  ".sc-a4-preview", ".contract-a4-preview", ".lt-a4-preview", ".ag-sheet", ".doc-preview",
  "#ag-preview", "#fmt-preview", "#lt-draft-preview", "#sc-document-preview", "#doc-other-explanation",
].join(",");

/** Kept blocks and fields that hold Hebrew the user or the page wrote: tagged lang="he" while the scope is lang="ar". */
const HE_TAG = "[data-ui-keep],[data-document],.sc-a4-preview,.contract-a4-preview,.lt-a4-preview,.ag-sheet,.doc-preview,#ag-preview,#fmt-preview,#lt-draft-preview,#sc-document-preview,#doc-other-explanation,input,textarea,select";

const DIR_INPUTS = 'input[type="tel"],input[type="email"],input[type="number"],input[type="date"]';

interface ScopeState {
  el: HTMLElement;
  texts: Swapped<Text>[];
  attrs: Array<{ el: Element; name: string; orig: string; set: string }>;
  dirEls: Element[];
  langEls: Element[];
  origLang: string | null;
  origDir: string | null;
  touched: boolean;
  observer: MutationObserver | null;
}

let dict: Record<string, string> = AR;
let lang: DocLang = "he";
let scopes: ScopeState[] = [];

function skipText(node: Text): boolean {
  const p = node.parentElement;
  if (!p) return true;
  if (p.closest(KEEP)) return true;
  const opt = p.closest("option");
  return !!opt && !opt.hasAttribute("value");
}

function textNodesIn(root: Node): Text[] {
  if (root.nodeType === 3) return skipText(root as Text) || !(root.nodeValue || "").trim() ? [] : [root as Text];
  if (root.nodeType !== 1) return [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const out: Text[] = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const tn = n as Text;
    if ((tn.nodeValue || "").trim() && !skipText(tn)) out.push(tn);
  }
  return out;
}

function addSegments(parent: Node, text: string): void {
  for (const s of isolateSegments(text)) {
    if (s.iso) {
      const b = document.createElement("bdi");
      b.textContent = s.text;
      parent.appendChild(b);
    } else parent.appendChild(document.createTextNode(s.text));
  }
}

/** Marks the swap: Arabic alone, or Hebrew / Arabic with the Arabic in its own lang="ar" dir="rtl" span. */
function replaceNode(node: Text, plan: Plan): unknown {
  // <option> only holds text: plain string with isolates instead of elements.
  if (node.parentElement?.closest("option")) {
    node.nodeValue = plan.lead + isolateFlat(plan.flat) + plan.trail;
    return node;
  }
  const span = document.createElement("span");
  span.setAttribute("data-doc-i18n", plan.lang);
  span.setAttribute("data-doc-he", plan.he);
  span.appendChild(document.createTextNode(plan.lead));
  if (plan.lang === "ar") {
    span.setAttribute("lang", "ar");
    addSegments(span, plan.ar);
  } else {
    addSegments(span, plan.heBase);
    span.appendChild(document.createTextNode(" / "));
    const a = document.createElement("span");
    a.setAttribute("lang", "ar");
    a.setAttribute("dir", "rtl");
    addSegments(a, plan.arBase);
    span.appendChild(a);
    if (plan.mark) span.appendChild(document.createTextNode(plan.mark));
  }
  span.appendChild(document.createTextNode(plan.trail));
  node.replaceWith(span);
  return span;
}

function undoNode(rec: Swapped<Text>): void {
  const h = rec.handle;
  if (h === rec.node) {
    rec.node.nodeValue = rec.orig;
    return;
  }
  if (h instanceof Element && h.isConnected) h.replaceWith(rec.node);
}

/** Spans that came back through an innerHTML copy (a button that saves and restores its markup). */
function unwrapStray(scope: HTMLElement): void {
  scope.querySelectorAll("[data-doc-i18n]").forEach((s) => {
    const he = s.getAttribute("data-doc-he");
    if (he === null) return;
    const lead = (s.firstChild?.nodeValue || "").match(/^\s*/)?.[0] ?? "";
    const trail = (s.lastChild?.nodeValue || "").match(/\s*$/)?.[0] ?? "";
    s.replaceWith(document.createTextNode(lead + he + trail));
  });
}

function swapAttrs(st: ScopeState, root: Element): void {
  const list: Element[] = [];
  if (root.matches("[placeholder],[aria-label],[title]")) list.push(root);
  root.querySelectorAll("[placeholder],[aria-label],[title]").forEach((e) => list.push(e));
  for (const el of list) {
    if (el.closest(KEEP)) continue;
    for (const name of TEXT_ATTRS) {
      const v = el.getAttribute(name);
      if (v == null) continue;
      const out = t(v, lang, dict);
      if (out === v) continue;
      const set = isolateFlat(out);
      st.attrs.push({ el, name, orig: v, set });
      el.setAttribute(name, set);
    }
  }
}

/** Phone, email, number and date inputs read left to right, so they get dir="auto" while Arabic is on. */
function setDirAuto(st: ScopeState, root: Element): void {
  const list: Element[] = [];
  if (root.matches(DIR_INPUTS)) list.push(root);
  root.querySelectorAll(DIR_INPUTS).forEach((e) => list.push(e));
  for (const el of list) {
    if (el.hasAttribute("dir")) continue; // an input that already has a direction keeps it
    el.setAttribute("dir", "auto");
    st.dirEls.push(el);
  }
}

/** While Arabic is on, kept blocks and form fields without a lang say so: they hold Hebrew. */
function tagHebrew(st: ScopeState, root: Element): void {
  if (lang !== "ar") return;
  const list: Element[] = [];
  if (root.matches(HE_TAG)) list.push(root);
  root.querySelectorAll(HE_TAG).forEach((e) => list.push(e));
  for (const el of list) {
    if (el.hasAttribute("lang")) continue;
    el.setAttribute("lang", "he");
    st.langEls.push(el);
  }
}

function processTree(st: ScopeState, root: Node): void {
  if (root.nodeType === 1) tagHebrew(st, root as Element);
  applyNodes(textNodesIn(root), lang, st.texts, dict, replaceNode);
  if (root.nodeType === 1) {
    swapAttrs(st, root as Element);
    setDirAuto(st, root as Element);
  }
}

function observe(st: ScopeState): void {
  if (st.observer) st.observer.observe(st.el, { childList: true, characterData: true, subtree: true });
}

function restoreScope(st: ScopeState): void {
  st.observer?.disconnect();
  st.observer = null;
  restoreNodes(st.texts, undoNode);
  for (let i = st.attrs.length - 1; i >= 0; i--) {
    const a = st.attrs[i];
    if (a.el.getAttribute(a.name) === a.set) a.el.setAttribute(a.name, a.orig);
  }
  st.attrs = [];
  st.dirEls.forEach((e) => {
    if (e.getAttribute("dir") === "auto") e.removeAttribute("dir");
  });
  st.dirEls = [];
  st.langEls.forEach((e) => {
    if (e.getAttribute("lang") === "he") e.removeAttribute("lang");
  });
  st.langEls = [];
  unwrapStray(st.el);
  if (st.touched) {
    if (st.origLang === null) st.el.removeAttribute("lang");
    else st.el.setAttribute("lang", st.origLang);
    if (st.origDir === null) st.el.removeAttribute("dir");
    else st.el.setAttribute("dir", st.origDir);
    st.touched = false;
  }
}

function applyScope(st: ScopeState): void {
  restoreScope(st);
  if (lang === "he") return;
  st.origLang = st.el.getAttribute("lang");
  st.origDir = st.el.getAttribute("dir");
  st.touched = true;
  st.el.setAttribute("lang", lang === "ar" ? "ar" : "he");
  st.el.setAttribute("dir", "rtl");
  processTree(st, st.el);
  // Text the page writes later (status lines, step titles, summaries) follows the choice.
  st.observer = new MutationObserver((muts) => {
    st.observer?.disconnect();
    for (const m of muts) {
      // Skip what is never swapped before any tree walk: sheets, previews, the selector, our own spans.
      const inKeep = (n: Node | null) => !!n && !!(n.nodeType === 1 ? (n as Element) : n.parentElement)?.closest(KEEP);
      if (m.type === "characterData") {
        if (!inKeep(m.target)) processTree(st, m.target);
      } else {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) tagHebrew(st, n as Element);
          if (!inKeep(n)) processTree(st, n);
        });
      }
    }
    observe(st);
  });
  observe(st);
}

function findScopes(): HTMLElement[] {
  const found = new Set<HTMLElement>();
  document.querySelectorAll<HTMLElement>("[data-doc-ui]").forEach((e) => found.add(e));
  document.querySelectorAll<HTMLElement>(".doc-lang-selector").forEach((sel) => {
    if (sel.hasAttribute("data-doc-ui-off")) return; // CV selector (withEnglish): not this feature
    const s = sel.closest<HTMLElement>("[data-doc-ui]") ?? sel.closest<HTMLElement>("form,[data-wizard]") ?? sel.parentElement;
    if (s) found.add(s);
  });
  const all = [...found];
  return all.filter((e) => !all.some((o) => o !== e && o.contains(e)));
}

function pageKinds(): { agreement?: string; letter?: string; any: boolean } {
  const a = document.querySelector<HTMLElement>("[data-agreement-kind]")?.dataset.agreementKind;
  const l = document.querySelector<HTMLElement>("[data-letter-kind]")?.dataset.letterKind;
  return { agreement: a, letter: l, any: !!(a || l || document.querySelector("[data-format-id]")) };
}

function setLanguage(next: DocLang): void {
  lang = next;
  scopes.forEach(applyScope);
}

let started = false;

export function initDocUi(): void {
  if (started || typeof document === "undefined") return;
  started = true;
  // CvUiLanguage owns the interface language on the CV pages.
  if (document.getElementById("cv-ui-ar-dict")) return;
  scopes = findScopes().map((el) => ({ el, texts: [], attrs: [], dirEls: [], langEls: [], origLang: null, origDir: null, touched: false, observer: null }));
  if (!scopes.length) return;

  const current = (): DocLang => asDocLang((window as unknown as { getDocumentLanguage?: () => string }).getDocumentLanguage?.());
  let ready = false;
  window.addEventListener("doc-lang-change", (e) => {
    if (ready) setLanguage(asDocLang((e as CustomEvent).detail?.lang));
  });

  const done = () => {
    ready = true;
    // The inline restore may have run before this module did: take the language as it is now.
    setLanguage(current());
  };
  const kinds = pageKinds();
  if (!kinds.any) return done();
  import("./doc-forms.ts")
    .then((m) => {
      dict = buildAr([m.formLabelDict(kinds.agreement as never, kinds.letter as never)]);
    })
    .catch(() => {})
    .finally(done);
}
