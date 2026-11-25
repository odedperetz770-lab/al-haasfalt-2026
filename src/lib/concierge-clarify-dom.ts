/**
 * Renders the assistant's one clarifying question as a heading plus a list of
 * links (name bold, reason small). Shared by the floating assistant and the
 * home page free-text box. Each option is a plain link, so a click navigates:
 * only one question is ever asked.
 */

export interface ClarifyOption {
  category?: string;
  name: string;
  url: string;
  why: string;
}

const LINK_CLASS =
  "flex flex-col justify-center gap-0.5 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-[#2E2118] no-underline hover:border-[#B9A48E]";

/** Fills `container` (previous content removed) and returns it. */
export function renderClarify(container: HTMLElement, question: string, options: ClarifyOption[]): HTMLElement {
  container.replaceChildren();

  const heading = document.createElement("p");
  heading.className = "concierge-clarify-question font-black text-sm text-[#1A52A6] m-0 mb-2";
  heading.textContent = question;
  container.appendChild(heading);

  const list = document.createElement("ul");
  list.className = "list-none p-0 m-0 space-y-1.5";
  // Only site paths ("/x", never "//host"); a reason shared by several options says nothing, so it is left out.
  const safe = options.filter((o) => typeof o?.url === "string" && o.url.startsWith("/") && !o.url.startsWith("//"));
  const whyCount = new Map<string, number>();
  for (const o of safe) whyCount.set(o.why, (whyCount.get(o.why) ?? 0) + 1);
  for (const opt of safe) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = opt.url;
    a.className = LINK_CLASS;
    const name = document.createElement("span");
    name.className = "font-bold text-xs sm:text-sm";
    name.textContent = opt.name;
    const why = document.createElement("small");
    why.className = "text-[11px] text-[#6B5A4C] leading-snug";
    why.textContent = opt.why;
    a.appendChild(name);
    if (opt.why && whyCount.get(opt.why) === 1) a.appendChild(why);
    li.appendChild(a);
    list.appendChild(li);
  }
  container.appendChild(list);
  return container;
}
