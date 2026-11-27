/**
 * Runtime for the "?" help tips. Initialised ONCE per page (one delegated click/keydown listener,
 * not one per tip). Also adds tips next to the fields listed in data/field-help.ts (by id) or
 * marked with data-help="<key>", including fields that appear later (forms built in JS).
 */
import { FIELD_HELP, HELP_ID_TO_KEY, isHelpKey, type HelpLang } from "../data/field-help";
import { helpTipHtml, placeBubble } from "./help-tip";

const owners = new WeakMap<HTMLElement, HTMLElement>(); // bubble -> its wrapper
let openWrap: HTMLElement | null = null;
let bound = false;
let uid = 0;

function pageLang(el: Element): HelpLang {
  const l = (el.closest("[lang]")?.getAttribute("lang") || document.documentElement.lang || "he").toLowerCase();
  return l.startsWith("ar") ? "ar" : l.startsWith("en") ? "en" : "he";
}

function bubbleOf(wrap: HTMLElement): HTMLElement | null {
  const btn = wrap.querySelector<HTMLElement>(".ht-btn");
  const id = btn?.getAttribute("aria-controls");
  return (id && document.getElementById(id)) || null;
}

function place(wrap: HTMLElement, bubble: HTMLElement) {
  const btn = wrap.querySelector<HTMLElement>(".ht-btn")!;
  const dot = (btn.querySelector(".ht-dot") as HTMLElement | null) || btn;
  const r = dot.getBoundingClientRect();
  bubble.style.left = "0px";
  bubble.style.top = "0px";
  const p = placeBubble({
    centerX: r.left + r.width / 2,
    dotTop: r.top,
    dotBottom: r.bottom,
    width: bubble.offsetWidth,
    height: bubble.offsetHeight,
    viewportWidth: document.documentElement.clientWidth,
    viewportHeight: window.innerHeight,
  });
  bubble.style.left = `${Math.round(p.left)}px`;
  bubble.style.top = `${Math.round(p.top)}px`;
  bubble.style.setProperty("--ht-ax", `${Math.round(p.arrowX)}px`);
  bubble.dataset.side = p.side;
}

function close(restoreFocus = false) {
  if (!openWrap) return;
  const wrap = openWrap;
  openWrap = null;
  const btn = wrap.querySelector<HTMLElement>(".ht-btn");
  const bubble = bubbleOf(wrap);
  btn?.setAttribute("aria-expanded", "false");
  if (bubble) bubble.hidden = true;
  if (restoreFocus) btn?.focus();
}

function purgeDetached() {
  document.querySelectorAll<HTMLElement>(".ht-bubble[data-ht-moved]").forEach((b) => {
    const owner = owners.get(b);
    if (owner && !owner.isConnected) b.remove();
  });
}

function open(wrap: HTMLElement) {
  if (openWrap && openWrap !== wrap) close(); // another tip opens: close the previous one
  const btn = wrap.querySelector<HTMLElement>(".ht-btn");
  const bubble = bubbleOf(wrap);
  if (!btn || !bubble) return;
  purgeDetached();
  if (!bubble.hasAttribute("data-ht-moved")) {
    // Moved to <body> so overflow/transform on ancestors can never clip or offset it.
    owners.set(bubble, wrap);
    bubble.setAttribute("data-ht-moved", "");
    document.body.appendChild(bubble);
  }
  bubble.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  openWrap = wrap;
  place(wrap, bubble);
}

let raf = 0;
function reposition() {
  if (!openWrap || raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    const b = openWrap && bubbleOf(openWrap);
    if (openWrap && b) place(openWrap, b);
  });
}

function onClick(e: MouseEvent) {
  const t = e.target as Element | null;
  if (!t || !t.closest) return;
  const btn = t.closest<HTMLElement>(".ht-btn");
  if (btn) {
    e.preventDefault();
    const wrap = btn.closest<HTMLElement>(".ht-wrap");
    if (!wrap) return;
    if (openWrap === wrap) close();
    else open(wrap);
    return;
  }
  if (openWrap) {
    const bubble = bubbleOf(openWrap);
    if (!(bubble && bubble.contains(t))) close(); // click outside
  }
}

function onKey(e: KeyboardEvent) {
  if (e.key === "Escape" && openWrap) {
    e.preventDefault(); // also stops a native <dialog> from closing
    e.stopImmediatePropagation(); // an enclosing modal must not close too
    close(true); // focus returns to the "?" button
  }
}

function labelTextOf(label: Element, el: Element): string {
  const clone = label.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("input,select,textarea,button,.ht-wrap").forEach((n) => n.remove());
  const t = (clone.textContent || "").replace(/\s+/g, " ").trim();
  return t || (el.getAttribute("aria-label") || "").trim();
}

/** Places the tip of a wrapping-label field right after the end of the label's first text. */
function posAbs(holder: HTMLElement) {
  const label = holder.querySelector("label");
  const w = holder.querySelector<HTMLElement>(".ht-wrap--abs");
  if (!label || !w) return;
  const node = Array.from(label.childNodes).find((n) => n.nodeType === 3 && (n.textContent || "").trim());
  if (!node) return;
  const range = document.createRange();
  range.selectNodeContents(node);
  const rect = range.getBoundingClientRect();
  const base = holder.getBoundingClientRect();
  if (!rect.width) return;
  const rtl = getComputedStyle(label).direction === "rtl";
  const left = rtl ? rect.left - base.left - 34 : rect.right - base.left - 10;
  w.style.left = `${Math.max(0, Math.round(left))}px`;
  w.style.top = `${Math.max(0, Math.round(rect.bottom - base.top - 44))}px`;
}

function posAllAbs() {
  document.querySelectorAll<HTMLElement>(".ht-abs").forEach(posAbs);
}

function enhance(el: HTMLElement, key: string) {
  if (el.dataset.htDone || !isHelpKey(key)) return;
  const lang = pageLang(el);
  const text = FIELD_HELP[key][lang];
  const wrapping = el.closest("label");
  let label: HTMLElement | null = null;
  if (!wrapping) {
    if (el.id) label = document.querySelector<HTMLElement>(`label[for="${CSS.escape(el.id)}"]`);
    if (!label) {
      let n: Element | null = el.previousElementSibling;
      for (let i = 0; n && i < 3 && !label; i++, n = n.previousElementSibling) if (n.tagName === "LABEL") label = n as HTMLElement;
    }
    if (!label) {
      const prev = el.parentElement?.previousElementSibling;
      if (prev?.tagName === "LABEL") label = prev as HTMLElement;
    }
  }
  const labelNode = wrapping || label;
  if (!labelNode) return;
  const tip = helpTipHtml({ label: labelTextOf(labelNode, el), text, lang, id: `htc-${++uid}` });

  if (wrapping) {
    // The label wraps the control: keep the label exactly as it is (so el.labels and label-tap focus
    // keep working) and put the tip OUTSIDE it, absolutely positioned at the end of the label text.
    const holder = document.createElement("div");
    holder.className = "ht-abs";
    wrapping.parentNode!.insertBefore(holder, wrapping);
    holder.appendChild(wrapping);
    holder.insertAdjacentHTML("beforeend", tip);
    holder.querySelector<HTMLElement>(".ht-wrap")!.classList.add("ht-wrap--abs");
    posAbs(holder);
  } else {
    // Link label and control BEFORE moving the label, so FormExperience (which looks for a sibling
    // <label>) and assistive tech still see the pair. An existing for= is kept.
    if (!labelNode.getAttribute("for")) {
      if (!el.id) el.id = `ht-f-${++uid}`;
      (labelNode as HTMLLabelElement).htmlFor = el.id;
    }
    const row = document.createElement("div");
    row.className = "ht-row";
    const mb = getComputedStyle(labelNode).marginBottom;
    labelNode.parentNode!.insertBefore(row, labelNode);
    row.appendChild(labelNode);
    if (mb && mb !== "0px") {
      row.style.marginBottom = mb;
      labelNode.style.marginBottom = "0";
    }
    row.insertAdjacentHTML("beforeend", tip);
  }
  el.dataset.htDone = "1";
}

export function enhanceHelpFields(root: ParentNode = document) {
  for (const [id, key] of Object.entries(HELP_ID_TO_KEY)) {
    const el = root.querySelector<HTMLElement>(`[id="${id}"],[name="${id}"]`);
    if (el) enhance(el, key);
  }
  root.querySelectorAll<HTMLElement>("[data-help]").forEach((el) => enhance(el, el.dataset.help || ""));
}

export function initHelpTips() {
  if (bound || typeof document === "undefined") return;
  bound = true;
  document.addEventListener("click", onClick);
  window.addEventListener("keydown", onKey, true); // capture: runs before a modal's own Escape handler
  window.addEventListener("resize", reposition, { passive: true });
  window.addEventListener("resize", posAllAbs, { passive: true });
  window.addEventListener("scroll", reposition, { passive: true, capture: true });
  const run = () => enhanceHelpFields();
  run();
  let timer: number | undefined;
  new MutationObserver(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, 60);
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("astro:page-load", run);
}
