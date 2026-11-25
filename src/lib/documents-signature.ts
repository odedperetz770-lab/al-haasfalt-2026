/**
 * Module A (חוזים): the optional "live identity verification" signature block and
 * the numbered photo annex.
 *
 * The customer opts in, gives explicit consent before the camera opens, takes a
 * selfie, draws a signature, and types a full name and ID number. The images are
 * stored in R2 with the order (evidenceFilesJson), so the existing retention sweep
 * deletes them with the rest of the order's content. The final document ends with
 * a verification box: selfie, signature, name, ID, IP and time.
 */
export interface SignerInfo {
  name: string;
  idNumber: string;
  ip: string;
  /** ISO time the order was submitted with the signature. */
  signedAt: string;
  /** ISO time the customer ticked the consent box (sent by the page). */
  consentAt: string;
}

/** Limits for the images sent with the form (bytes, after the page has shrunk them). */
export const SIGNATURE_LIMITS = { selfie: 1_500_000, drawing: 400_000, photo: 2_000_000, photos: 5 } as const;

/** Approved wording (Oded, 2026-10-30). */
export const SIGNATURE_WORDING = {
  declaration: "אני, החתום/ה מטה, מאשר/ת כי קראתי את המסמך, כי הצילום והחתימה שלעיל הם שלי, וכי חתמתי עליו באופן מקוון במועד המצוין.",
  privacyNote:
    "התמונה, החתימה ומספר הזהות משמשים רק להוספת בלוק האימות למסמך שלכם. הם נשמרים עם ההזמנה ונמחקים אוטומטית עם שאר תוכן ההזמנה, לפי מדיניות שמירת המידע באתר.",
} as const;

/** A base64 data URL of a PNG or JPEG within the size limit, as bytes. Null for anything else. */
export function parseImageDataUrl(value: unknown, maxBytes: number): { bytes: Uint8Array; mime: "image/png" | "image/jpeg" } | null {
  if (typeof value !== "string") return null;
  const m = value.match(/^data:(image\/png|image\/jpeg);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  if (m[2].length * 0.75 > maxBytes + 4) return null;
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const png = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const jpg = bytes[0] === 0xff && bytes[1] === 0xd8;
  // The bytes must really be what the data URL says.
  if ((m[1] === "image/png" && !png) || (m[1] === "image/jpeg" && !jpg)) return null;
  return { bytes, mime: m[1] as "image/png" | "image/jpeg" };
}

/** Israeli ID number check digit (the same rule the site's field validation uses). */
export function isValidIsraeliId(id: string): boolean {
  if (!/^\d{5,9}$/.test(id)) return false;
  const d = id.padStart(9, "0");
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(d[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const SIGNATURE_CSS = `
.sg-box{margin-top:1.75rem;padding:1rem 1.1rem;border:2px solid #1A52A6;border-radius:.9rem;background:#FFFBF4}
.sg-box h2,.sg-annex h2{font-size:1.05rem;font-weight:900;margin:0 0 .6rem}
.sg-grid{display:flex;flex-wrap:wrap;gap:1rem;align-items:flex-start}
.sg-grid figure{margin:0;text-align:center;font-size:.8rem;color:#6B5A4C}
.sg-selfie{width:140px;height:auto;border-radius:8px;border:1px solid #E8DFD2}
.sg-sign{width:220px;height:auto;border-bottom:1px solid #2E2118;background:#fff}
.sg-facts{margin:.75rem 0 0;padding:0;list-style:none;font-size:.9rem}
.sg-facts li{margin:.15rem 0}
.sg-annex{margin-top:2rem;padding-top:1rem;border-top:2px solid #1F5FBF;page-break-before:always}
.sg-annex figure{margin:0 0 1.25rem;text-align:center}
.sg-annex img{max-width:100%;height:auto;border:1px solid #E8DFD2;border-radius:6px}
.sg-annex figcaption{font-weight:800;margin-top:.3rem}
`;

const fmtTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("he-IL", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "medium" });
};

/** The verification box at the end of the document. Images are marked for the Word / PDF files. */
export function signatureBoxHtml(s: SignerInfo, images: { selfie?: string; drawing?: string }): string {
  return `<div class="sg-box">
  <h2>אימות זהות וחתימה</h2>
  <p>${esc(SIGNATURE_WORDING.declaration)}</p>
  <div class="sg-grid">
    ${images.selfie ? `<figure><img class="sg-selfie" data-doc-image src="${esc(images.selfie)}" alt="צילום החותם/ת"><figcaption>צילום בזמן החתימה</figcaption></figure>` : ""}
    ${images.drawing ? `<figure><img class="sg-sign" data-doc-image src="${esc(images.drawing)}" alt="חתימה"><figcaption>חתימה</figcaption></figure>` : ""}
  </div>
  <ul class="sg-facts">
    <li>שם מלא: ${esc(s.name)}</li>
    <li>מספר זהות: ${esc(s.idNumber)}</li>
    <li>כתובת IP: ${esc(s.ip)}</li>
    <li>מועד החתימה: ${esc(fmtTime(s.signedAt))}</li>
    <li>מועד מתן ההסכמה לצילום: ${esc(fmtTime(s.consentAt))}</li>
  </ul>
</div>`;
}

/** The numbered photo annex (ID or document photos the customer attached). */
export function photoAnnexHtml(srcs: string[]): string {
  if (!srcs.length) return "";
  return `<div class="sg-annex">
  <h2>נספח — צילומים מצורפים</h2>
  ${srcs.map((src, i) => `<figure><img data-doc-image src="${esc(src)}" alt="צילום ${i + 1}"><figcaption>צילום ${i + 1} מתוך ${srcs.length}</figcaption></figure>`).join("\n  ")}
</div>`;
}
