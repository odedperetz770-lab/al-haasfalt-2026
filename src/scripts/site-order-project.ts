/** The client's project page. The key sits after the # so it never reaches a server log or another site. */
import type { Studio } from "./site-studio";
import { DEMOS } from "../data/business-website";
import { FILE_RULES, fileProblem, PART_BYTES, partCount, PAYMENT_FOR, STAGES, type FileKind } from "../data/site-order";

const API = "/api/site-orders";
const STEPS = ["תשלום ראשון", "חומרים", "סקיצה", "תשלום שני", "אתר מלא", "תשלום אחרון", "באוויר"];
const nis = (n: number) => `${n.toLocaleString("en-US")} ₪`;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ACCEPT = Object.values(FILE_RULES).flatMap((r) => r.types).join(",") + ",.heic,.mov,.docx";

export function mountProject(root: HTMLElement) {
  // The page's inline script already moved the key from the address into this tab's memory.
  let token = location.hash.slice(1);
  try { token = sessionStorage.getItem("site-order-key") || token; } catch {}
  let p: any = null;

  const call = async (method: string, path: string, body?: unknown): Promise<any> => {
    const raw = body instanceof Blob;
    let res: Response;
    try {
      res = await fetch(API + path, { method, headers: { Authorization: `Bearer ${token}`, ...(raw || body === undefined ? {} : { "Content-Type": "application/json" }) }, body: raw ? (body as Blob) : body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new Error("אין חיבור לאינטרנט כרגע. מה שכבר נשמר לא הלך לאיבוד.");
    }
    const r: any = await res.json().catch(() => ({ ok: false, error: "משהו השתבש. נסו שוב בעוד רגע." }));
    if (!r.ok) throw new Error(r.error);
    return r;
  };
  // Outline until the sketch, no colour until it is approved, then the real thing.
  let studio: Studio | null = null;
  const live = () => {
    if (!studio || !p) return;
    const a = p.answers;
    const mode = p.stage === "materials" ? "sketch" : ["pay1", "sketch_work", "stopped"].includes(p.stage) ? "wire" : p.stage.startsWith("sketch") ? "sketch" : "full";
    studio.look({ name: a.bizName, headline: p.texts?.headline ?? "", what: a.what, reach: a.reach, place: a.place, goal: a.goal, special: a.special, reviews: a.reviews, domain: a.domain, style: p.style, mode });
    studio.marks(p.stage === "live" ? 7 : Math.max(0, STAGES[p.stage as keyof typeof STAGES].step - 1));
    studio.shot(p.stage === "live" ? "turn" : "all");
  };
  import("./site-studio").then((m) => { studio = m.mountStudio(document.querySelector<HTMLElement>("[data-stage]")!); live(); }).catch(() => {});
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const say = (text: string, kind: "so-err" | "so-note" = "so-err") => {
    const el = $("[data-msg]");
    el.className = kind;
    el.textContent = text;
    el.hidden = !text;
    if (text) el.scrollIntoView({ block: "nearest" });
  };
  const act = (sel: string, fn: (el: HTMLButtonElement) => Promise<void>) =>
    root.querySelectorAll<HTMLButtonElement>(sel).forEach((b) =>
      b.addEventListener("click", async () => {
        say("");
        b.disabled = true;
        try {
          await fn(b);
        } catch (e) {
          say((e as Error).message);
        }
        b.disabled = false;
      }),
    );
  const show = (project: any) => {
    p = project;
    draw();
    root.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };

  /* ---------- the one thing to do now ---------- */
  const pay = () => {
    const { pulse, amount } = p.due;
    return `<h2>${p.prepaid ? "תשלום מלא מראש" : `תשלום ${pulse + 1} מתוך 3`}: ${nis(amount)}</h2>
      <p><b>מה מקבלים:</b> ${p.prepaid ? PAYMENT_FOR.map((x) => x.buys).join(" ") : PAYMENT_FOR[pulse as 0].buys}</p>
      <label class="so-check"><input type="checkbox" data-agree><span>${p.prepaid ? "אני מאשר את ההזמנה. קראתי והבנתי את" : "אני מאשר את השלב הזה. קראתי והבנתי את"} <a href="/services/business-website/terms/" target="_blank" rel="noopener">תנאי התשלום, העצירה וההחזר</a>. ${p.prepaid ? "ידוע לי שאם אעצור, יוחזר לי החלק של השלבים שהעבודה עליהם עוד לא התחילה." : "האישור הוא לשלב הזה בלבד."}</span></label>
      <div class="p-methods">${p.methods.map((m: string) => `<button class="so-btn${m === "paypal" ? " so-btn--line" : ""}" data-pay="${m}">${{ card: "כרטיס אשראי", bit: "ביט", paypal: "PayPal" }[m]}</button>`).join("")}</div>
      <p class="p-safe">פרטי הכרטיס לא נשמרים אצלנו. מקלידים אותם רק בעמוד המאובטח של חברת הסליקה.</p>
      ${p.payments === "simulation" ? `<p class="so-note"><b>הדמיה.</b> הכפתורים מעבירים לשלב הבא בלי לחייב.</p>` : ""}
      <p class="so-hint" style="margin-top:14px">לא רוצים להמשיך? לא משלמים, וזהו. ${pulse ? "מה שכבר שולם מכסה עבודה שכבר נעשתה." : ""}</p>`;
  };

  const t = () => p.texts ?? {};
  const materials = () => {
    const x = t();
    const area = (name: string, label: string, value: string, hint = "") => `<label class="so-field"><span>${label}</span><textarea name="${name}" maxlength="6000" placeholder="${esc(hint)}">${esc(value)}</textarea></label>`;
    return `<h2>עכשיו צריך את החומרים שלך</h2>
      <p>הכול נשמר תוך כדי. אפשר לעצור ולהמשיך אחר כך מהקישור שבמייל. חסר משהו? כותבים למטה, ולא נתקעים.</p>
      <p><b>נתקשר אליך לשיחת היכרות קצרה,</b> לטלפון שהשארת בהזמנה, כדי לתאם מה יהיה באתר לפני שמתחילים.</p>
      <div class="p-block"><h3>1. תמונות, לוגו ומסמכים</h3>
        <p class="so-hint">עד ${FILE_RULES.image.count} תמונות, סרטון אחד עד ${FILE_RULES.video.max / 1048576}MB, ו-${FILE_RULES.doc.count} מסמכים. ככל שיש יותר תמונות ופרטים, האתר יוצא מדויק יותר. אם ההעלאה נקטעת, בוחרים שוב את אותו קובץ והיא ממשיכה.</p>
        <p style="margin-block:14px"><label class="so-btn so-btn--line" style="cursor:pointer">לבחור קבצים<input type="file" data-file-ui="native" data-file-preview="off" data-upload-privacy="off" multiple accept="${ACCEPT}" data-files class="sr-only"></label></p>
        <ul class="p-files" data-list></ul>
        ${area("bigFiles", "קובץ גדול, או תיקייה שלמה? מדביקים כאן קישור", x.bigFiles ?? "", "קישור מגוגל דרייב, דרופבוקס או WeTransfer")}
        <p class="so-hint">בגוגל דרייב מסמנים בשיתוף "כל מי שיש לו את הקישור". ב-WeTransfer הקישור פג אחרי כמה ימים, אז כדאי להדביק אותו מיד.</p>
        <p class="so-hint">נוח יותר במייל? שולחים אל <a href="mailto:info@al-haasfalt.com?subject=${encodeURIComponent(`חומרים לאתר ${p.id}`)}" dir="ltr">info@al-haasfalt.com</a> עם מספר ההזמנה ${esc(p.id)}. במייל אחד נכנסים עד כ-20MB, ומה שגדול מזה עובר בהעלאה כאן או בקישור.</p></div>
      <div class="p-block"><h3>2. מה מייחד אותך, והטקסטים</h3>
        ${area("special", "מה יש אצלך שאין אצל אחרים?", x.special ?? p.answers.special ?? "", "דרך עבודה, סיפור, התמחות, משהו שלקוחות תמיד מזכירים")}
        <p class="so-hint">את זה נבליט באתר. לא "שירות אישי", אלא מה בדיוק קורה אצלך.</p>
        <p class="so-hint">אפשר לקבל טיוטה לפי התשובות שלך, ולתקן. מוחקים כל מה שלא מדויק.</p>
        ${p.aiLeft ? `<p style="margin-top:12px"><button class="so-btn so-btn--line" type="button" data-draft>להציע לי טקסט</button></p>` : ""}
        <label class="so-field"><span>כותרת</span><input type="text" name="headline" maxlength="90" value="${esc(x.headline)}"></label>
        ${area("about", "על העסק", x.about ?? "")}
        ${area("services", "השירותים, כל שירות בשורה", (x.services ?? []).map((s: any) => [s.title, s.text].filter(Boolean).join(": ")).join("\n"), "תיקון מזגנים: מגיעים עד הבית ובודקים את התקלה")}
        ${area("searches", "מה אנשים מקלידים בגוגל כדי למצוא עסק כמו שלך, כל חיפוש בשורה", (x.searches ?? (p.answers.search ? String(p.answers.search).split(",").map((s) => s.trim()) : [])).join("\n"), "ספר בנהריה")}</div>
      <div class="p-block"><h3>3. פרטים שיופיעו באתר</h3>
        <label class="so-field"><span>טלפון שיופיע באתר</span><input type="tel" name="phone" dir="ltr" maxlength="40" value="${esc(x.phone)}"></label>
        ${area("hours", "שעות פעילות", x.hours ?? "", "א-ה 8:00-18:00, ו 8:00-13:00")}
        ${area("links", "קישורים: פייסבוק, אינסטגרם, גוגל", x.links ?? "")}
        ${area("reviews", "המלצות של לקוחות, אם יש", x.reviews ?? "", "מעתיקים כמו שהלקוח כתב, עם השם שלו")}
        <label class="so-check"><input type="checkbox" name="reviewsOk" ${x.reviewsOk ? "checked" : ""}><span>ההמלצות אמיתיות, ומי שכתב אותן הסכים לפרסום</span></label>
        ${area("more", "עוד משהו שחשוב שנדע, או משהו שחסר לך", x.more ?? "")}</div>
      <label class="so-check" style="margin-top:20px"><input type="checkbox" name="rightsOk" ${x.rightsOk ? "checked" : ""}><span>התמונות והקבצים שלי, או שמותר לי להשתמש בהם. מי שמופיע בתמונות הסכים</span></label>
      <p class="so-hint">מרגע השליחה אנחנו מתחילים לעבוד, ולכן התשלום הראשון כבר לא מוחזר.</p>
      <p style="margin-top:18px"><button class="so-btn" data-send>לשלוח ולהתחיל בסקיצה</button> <span class="so-hint" data-saved></span></p>`;
  };

  const review = () => {
    const sketch = p.stage === "sketch_review";
    return `<h2>${sketch ? "הסקיצה שלך מוכנה" : "האתר המלא מוכן"}</h2>
      ${p.note ? `<p class="so-note">${esc(p.note).replace(/\n/g, "<br>")}</p>` : ""}
      <p style="margin-block:18px"><a class="so-btn" href="${esc(p.url)}" target="_blank" rel="noopener">${sketch ? "לפתוח את הסקיצה" : "לפתוח את האתר"}</a></p>
      <p>${sketch ? "כדאי לראות גם בטלפון וגם במחשב." : "כדאי לבדוק טלפון, שעות, כתובת וכל שם."}</p>
      <div class="p-block"><h3>הכול טוב?</h3><p>${p.prepaid ? "הכול כבר שולם. אחרי האישור ממשיכים ישר לשלב הבא." : `האישור לא מחייב תשלום. התשלום הבא, ${nis(p.amounts[sketch ? 1 : 2])}, נפתח אחריו, ורק אם רוצים להמשיך.`}</p><p style="margin-top:14px"><button class="so-btn" data-approve>${sketch ? "לאשר את הסקיצה" : "לאשר את האתר"}</button></p></div>
      <div class="p-block"><h3>יש הערות?</h3>
        <p class="so-hint">${p.round ? "סבב התיקונים שכלול במחיר כבר נוצל. כתבו מה חסר, ונגיד מראש אם יש לזה מחיר. טעות שלנו מתקנים תמיד בחינם." : "סבב תיקונים אחד כלול. כדאי לרכז הכול יחד."}</p>
        <label class="so-field"><span>מה לתקן</span><textarea data-notes maxlength="4000" placeholder="למשל: להגדיל את הטלפון, להחליף את התמונה הראשונה"></textarea></label>
        <p style="margin-top:14px"><button class="so-btn so-btn--line" data-send-notes>לשלוח הערות</button></p></div>`;
  };
  const wait = () => {
    const text: Record<string, string> = {
      sketch_work: "הסקיצה תהיה מוכנה עד שבועיים מהרגע שהחומרים הגיעו. נשלח מייל, אין צורך לחזור לכאן.",
      sketch_fix: "קיבלנו את ההערות. נשלח מייל כשהגרסה החדשה מוכנה.",
      full_work: "רושמים את הכתובת ובונים את כל הדף. נשלח מייל כשהוא מוכן לבדיקה שלך.",
      full_fix: "קיבלנו את ההערות. נשלח מייל כשהאתר מתוקן.",
      launch: "הכול אושר ושולם. נשלח מייל כשהאתר פעיל בכתובת שלך.",
    };
    return `<h2>הכדור אצלנו</h2><p>${text[p.stage] ?? ""}</p>`;
  };
  const done = () =>
    p.stage === "live"
      ? `<h2>האתר שלך באוויר</h2><p style="margin-block:16px"><a class="so-btn" href="${esc(p.liveUrl)}" target="_blank" rel="noopener">לפתוח את האתר</a></p><p>עד 4 עדכונים קטנים בשנה כלולים במחיר.</p>`
      : `<h2>הפרויקט נעצר</h2><p>לא יהיה שום תשלום נוסף. ${p.refund ? (p.refunded ? `החזרנו לך ${nis(p.refund)}.` : `מגיע לך החזר של ${nis(p.refund)}, בתוך 14 ימים, לאמצעי התשלום המקורי.`) : ""}</p>`;

  const stop = () =>
    !p.canStop
      ? ""
      : `<details class="p-stop"><summary>רוצים לעצור כאן?</summary>
        <p>אפשר לעצור בכל שלב, בלי להסביר. לא משלמים יותר כלום. ${!p.paid.length ? "עוד לא שילמת, אז אין מה להחזיר." : p.refund ? p.prepaid ? `<b>יוחזרו לך ${nis(p.refund)}</b>, החלק של השלבים שהעבודה עליהם עוד לא התחילה.` : `<b>יוחזרו לך ${nis(p.refund)}</b>, כי העבודה על השלב הזה עוד לא התחילה.${p.paid.length > 1 ? " התשלומים שלפניו כיסו עבודה שכבר נעשתה." : ""}` : "מה ששולם עד עכשיו מכסה עבודה שכבר התחילה, ולא מוחזר."}</p>
        <label class="so-check"><input type="checkbox" data-sure><span>אני רוצה לעצור את הפרויקט. אי אפשר לבטל את העצירה</span></label>
        <p style="padding-bottom:14px"><button class="so-btn so-btn--line" data-stop>לעצור את הפרויקט</button></p></details>`;

  function draw() {
    const step = STAGES[p.stage as keyof typeof STAGES].step;
    const body = { pay, materials, wait, review, done }[p.view as "pay"]();
    root.removeAttribute("aria-busy");
    root.innerHTML = `<p class="so-hint">${esc(p.id)}, סגנון ${esc(DEMOS.find((d) => d.id === p.style)?.name)}</p>
      <h1 tabindex="-1" style="outline:none">${esc(p.answers.bizName)}</h1>
      <p class="so-lead">${esc(p.title)}</p>
      ${p.stage === "stopped" ? "" : `<p class="p-steps-now">שלב ${step} מתוך 7: ${STEPS[step - 1]}</p><ol class="p-steps">${STEPS.map((s, i) => `<li ${i + 1 < step || p.stage === "live" ? "data-done" : ""} ${i + 1 === step ? 'aria-current="step"' : ""}><span>${s}</span></li>`).join("")}</ol>`}
      <p data-msg role="alert" hidden></p>
      <section class="p-now">${body}</section>
      <section class="so-sum"><h3>התשלומים שלך</h3><ul class="so-lines">${p.amounts.filter((n: number, i: number) => !p.prepaid || !i).map((n: number, i: number) => `<li><span>${p.prepaid ? "תשלום מלא מראש, אחרי 7% הנחה" : PAYMENT_FOR[i].title}</span><b>${nis(n)}${p.paid.includes(i) ? ", שולם" : ""}</b></li>`).join("")}</ul><p class="so-total"><span>סה״כ, מחיר סופי</span><strong>${nis(p.total)}</strong></p></section>
      ${stop()}`;
    wire();
    live();
  }

  function wire() {
    act("[data-pay]", async (b) => {
      if (!$<HTMLInputElement>("[data-agree]").checked) throw new Error("לפני התשלום קוראים את התנאים ומסמנים שהבנתם אותם.");
      const r = await call("POST", "/pay", { method: b.dataset.pay, agree: true });
      if (r.closed) return say("התשלום המקוון עוד לא נפתח, ולא חויבת. ההזמנה והאישור שלך שמורים, ונשלח מייל כשאפשר לשלם.", "so-note");
      location.href = r.redirect;
    });
    act("[data-approve]", async () => show((await call("POST", "/approve")).project));
    act("[data-send-notes]", async () => show((await call("POST", "/notes", { notes: $<HTMLTextAreaElement>("[data-notes]").value })).project));
    act("[data-stop]", async () => {
      if (!$<HTMLInputElement>("[data-sure]").checked) throw new Error("כדי לעצור צריך לסמן את האישור.");
      show((await call("POST", "/stop", { sure: true })).project);
    });
    if (p.view === "materials") wireMaterials();
  }

  /* ---------- materials ---------- */
  const lines = (n: string) => $<HTMLTextAreaElement>(`[name="${n}"]`).value.split("\n").map((x) => x.trim()).filter(Boolean);
  const read = () => {
    const v = (n: string) => $<HTMLInputElement>(`[name="${n}"]`).value;
    const c = (n: string) => $<HTMLInputElement>(`[name="${n}"]`).checked;
    return {
      headline: v("headline"), about: v("about"), searches: lines("searches"), phone: v("phone"), hours: v("hours"), links: v("links"), special: v("special"), bigFiles: v("bigFiles"), reviews: v("reviews"), more: v("more"), reviewsOk: c("reviewsOk"), rightsOk: c("rightsOk"),
      services: lines("services").map((l) => { const i = l.indexOf(":"); return i < 0 ? { title: l, text: "" } : { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() }; }),
    };
  };
  function drawFiles() {
    const list = $("[data-list]");
    list.innerHTML = p.files.map((f: any) => `<li><span dir="auto">${esc(f.name)}</span>${f.done ? "<small>הועלה</small>" : `<progress max="1" value="${f.progress ?? 0}" aria-label="התקדמות"></progress>`}<button type="button" class="so-text" data-del="${esc(f.id)}" aria-label="למחוק את ${esc(f.name)}">למחוק</button></li>`).join("");
    act("[data-del]", async (b) => {
      await call("DELETE", `/file?id=${b.dataset.del}`);
      p.files = p.files.filter((f: any) => f.id !== b.dataset.del);
      drawFiles();
    });
  }
  /** The picture he just uploaded goes up on the laptop at once, in this browser only. */
  function hang(file: File) {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.decode().then(() => {
      const k = Math.min(1, 1200 / img.naturalWidth);
      const c = Object.assign(document.createElement("canvas"), { width: img.naturalWidth * k, height: img.naturalHeight * k });
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const small = new Image();
      small.src = c.toDataURL("image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
      return small.decode().then(() => studio?.photo(small));
    }).catch(() => {});
  }
  async function upload(file: File) {
    const type = file.type || ({ heic: "image/heic", mov: "video/quicktime", docx: FILE_RULES.doc.types[1] } as Record<string, string>)[file.name.split(".").pop()!.toLowerCase()] || "";
    const count: Record<FileKind, number> = { image: 0, video: 0, doc: 0 };
    p.files.forEach((f: any) => f.done && count[f.kind as FileKind]++);
    const problem = fileProblem({ type, size: file.size }, count);
    if (problem) throw new Error(`${file.name}: ${problem}`);
    const { id, have } = await call("POST", "/file", { name: file.name, type, size: file.size });
    let row = p.files.find((f: any) => f.id === id);
    if (!row) p.files.push((row = { id, name: file.name, size: file.size, kind: type.split("/")[0], done: false }));
    const total = partCount(file.size);
    for (let n = 1; n <= total; n++) {
      if (!have.includes(n)) {
        const part = file.slice((n - 1) * PART_BYTES, n * PART_BYTES);
        // Mobile connections drop: three tries before giving up, and the next pick continues from here.
        for (let go = 1; ; go++) {
          try { await call("PUT", `/file?id=${id}&n=${n}`, part); break; } catch (e) {
            if (go === 3 || /תואם|תקין|נמצא/.test((e as Error).message)) { if (/תואם/.test((e as Error).message)) p.files = p.files.filter((f: any) => f.id !== id); throw e; }
            await new Promise((r) => setTimeout(r, go * 1500));
          }
        }
      }
      row.progress = n / total;
      if (n === total && type !== "image/heic" && type.startsWith("image/")) hang(file);
      drawFiles();
    }
    await call("POST", `/file/done?id=${id}`);
    row.done = true;
  }
  function wireMaterials() {
    drawFiles();
    const box = $(".p-now");
    let timer = 0;
    const saveNow = async () => {
      await call("PUT", "/texts", read());
      if (root.querySelector("[data-saved]")) $("[data-saved]").textContent = "נשמר";
    };
    box.addEventListener("input", (e) => {
      if ((e.target as HTMLElement).matches("[data-files]")) return;
      clearTimeout(timer);
      $("[data-saved]").textContent = "";
      timer = window.setTimeout(() => saveNow().catch((err) => say(err.message)), 900);
    });
    $<HTMLInputElement>("[data-files]").addEventListener("change", async (e) => {
      const input = e.currentTarget as HTMLInputElement;
      const files = [...(input.files ?? [])];
      input.value = "";
      say("");
      const failed: string[] = [];
      for (const f of files) {
        try { await upload(f); } catch (err) { failed.push((err as Error).message); }
        drawFiles();
      }
      if (failed.length) say(failed.join(" "));
    });
    act("[data-draft]", async (b) => {
      const label = b.textContent;
      const filled = ["headline", "about", "services", "searches"].some((n) => $<HTMLInputElement>(`[name="${n}"]`).value.trim());
      if (filled && b.dataset.again !== "1") {
        b.dataset.again = "1";
        return say("הטיוטה תחליף את הטקסט שכתבת. לוחצים שוב כדי להמשיך.", "so-note");
      }
      b.textContent = "כותבים טיוטה...";
      try {
        const { texts } = await call("POST", "/texts");
        const keep = read();
        p.texts = { ...keep, ...texts };
        $<HTMLInputElement>('[name="headline"]').value = texts.headline;
        $<HTMLTextAreaElement>('[name="about"]').value = texts.about;
        $<HTMLTextAreaElement>('[name="services"]').value = texts.services.map((s: any) => `${s.title}: ${s.text}`).join("\n");
        $<HTMLTextAreaElement>('[name="searches"]').value = texts.searches.join("\n");
        await saveNow();
      } finally {
        b.textContent = label;
        b.dataset.again = "";
      }
    });
    act("[data-send]", async () => {
      clearTimeout(timer);
      show((await call("POST", "/materials", read())).project);
    });
  }

  /* ---------- start ---------- */
  (async () => {
    try {
      if (!/^[0-9a-f]{64}$/.test(token)) throw new Error("כדי לראות את הפרויקט פותחים את הקישור שנשלח אליך במייל.");
      const paid = new URLSearchParams(location.search).get("paid");
      if (paid) {
        history.replaceState(null, "", location.pathname + location.hash);
        try {
          let r = await call("POST", "/paid", { id: paid });
          for (let n = 0; r.waiting && n < 5; n++) {
            await new Promise((ok) => setTimeout(ok, 3000));
            r = await call("POST", "/paid", { id: paid });
          }
          show(r.project);
          if (r.waiting) say("עוד לא קיבלנו אישור מחברת הסליקה. אם שילמת, לא משלמים שוב: האישור יגיע במייל. אם יצאת לפני התשלום, אפשר לנסות עכשיו.", "so-note");
          return;
        } catch (e) {
          show((await call("GET", "/project")).project);
          return say((e as Error).message);
        }
      }
      show((await call("GET", "/project")).project);
    } catch (e) {
      root.removeAttribute("aria-busy");
      root.innerHTML = `<h1>הפרויקט שלי</h1><p class="so-lead">${esc((e as Error).message)}</p>`;
    }
  })();
}
