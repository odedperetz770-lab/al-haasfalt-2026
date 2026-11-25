/**
 * לוגיקה למחולל פתיחת לקוח בשטח (NewClientFieldForm.astro).
 * המסמך בנוי לפי "הסכם ראשי בעלים": הסכם בין החברה למזמין, התחייבות לשיפוי
 * שכל ערב חותם עליה בנפרד, וסוכן השטח חותם כעד. נוסח הסעיפים ב-src/data/field-orgs.ts.
 * כל טקסט של משתמש נכנס ל-DOM דרך textContent בלבד.
 */
import { isCompanyNumber, lookupCompany } from '../lib/company-registry';

interface FieldOrg {
  company: string;
  companyId?: string;
  logo?: string;
  officeWhatsApp?: string;
  companyCity?: string;
  companyAddress?: string;
  agreementTerms?: string[];
  indemnityText?: string[];
}

/** מה שנשמר במכשיר: מי הסוכן ובשם איזו חברה. הנוסח נטען מחדש בכל כניסה. */
interface Session {
  mode: 'org' | 'guest';
  code?: string;
  agent: string;
  company: string;
  companyId?: string;
  /** עיר מושב החברה: ממנה נגזרת הסמכות השיפוטית. */
  companyCity?: string;
  companyAddress?: string;
  officeWhatsApp?: string;
  logo?: string;
}

interface Owner {
  name: string;
  id: string;
  address: string;
  photo: string;
  sig: string;
}

const SESSION_KEY = 'ncf.session.v2';
const MAX_PHOTO_PX = 1400;

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function writeSession(s: Session | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* מצב פרטי: הכניסה תחזיק רק עד רענון */
  }
}

/** בדיקת ספרת ביקורת של ת.ז ישראלית */
export function isValidIsraeliId(raw: string): boolean {
  const id = raw.replace(/\D/g, '');
  if (id.length < 5 || id.length > 9) return false;
  const padded = id.padStart(9, '0');
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let n = Number(padded[i]) * ((i % 2) + 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

export function toWaNumber(raw: string): string {
  const d = (raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('972')) return d;
  if (d.startsWith('0')) return '972' + d.slice(1);
  return d;
}

function isValidPhone(raw: string): boolean {
  const d = raw.replace(/\D/g, '');
  return d.length >= 9 && d.length <= 12;
}

/** מחליף את תגיות הנוסח בערכים מהטופס; ערך חסר נשאר כקו למילוי ידני. */
export function fillTemplate(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, k: string) => values[k] || '__________');
}

function readImage(file: File, maxPx = MAX_PHOTO_PX): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => {
        const scale = Math.min(1, maxPx / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext('2d');
        if (!ctx) return resolve(String(reader.result));
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** משטח חתימה מבוסס Pointer Events, שומר את הקווים כדי לשרטט מחדש אחרי שינוי גודל */
class SignaturePad {
  private strokes: Array<Array<[number, number]>> = [];
  private current: Array<[number, number]> | null = null;
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', () => this.up());
    canvas.addEventListener('pointercancel', () => this.up());
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  get isEmpty() {
    return this.strokes.length === 0;
  }

  clear() {
    this.strokes = [];
    this.redraw();
  }

  toDataUrl(): string {
    return this.isEmpty ? '' : this.canvas.toDataURL('image/png');
  }

  private point(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }

  private down(e: PointerEvent) {
    e.preventDefault();
    this.canvas.setPointerCapture(e.pointerId);
    this.current = [this.point(e)];
    this.strokes.push(this.current);
    this.redraw();
  }

  private move(e: PointerEvent) {
    if (!this.current) return;
    e.preventDefault();
    this.current.push(this.point(e));
    this.redraw();
  }

  private up() {
    this.current = null;
  }

  private resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width) return;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(r.width * dpr);
    this.canvas.height = Math.round(r.height * dpr);
    this.redraw();
  }

  private redraw() {
    const { width: w, height: h } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 2.4 * (window.devicePixelRatio || 1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0f172a';
    for (const s of this.strokes) {
      ctx.beginPath();
      s.forEach(([x, y], i) => (i ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)));
      if (s.length === 1) ctx.lineTo(s[0][0] * w + 0.5, s[0][1] * h + 0.5);
      ctx.stroke();
    }
  }
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string, cls?: string) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

/**
 * DOM append. tsconfig also loads the Cloudflare Worker types, whose Element.append(content, options)
 * hides the browser signature, so this file appends through appendChild (same result).
 */
function add(parent: Node, ...kids: Array<Node | string>): void {
  for (const k of kids) parent.appendChild(typeof k === 'string' ? document.createTextNode(k) : k);
}

function defList(rows: Array<[string, string]>) {
  const dl = el('dl');
  for (const [k, v] of rows) {
    if (!v) continue;
    const row = el('div');
    add(row, el('dt', k + ':'), el('dd', v));
    add(dl, row);
  }
  return dl;
}

function listOf(tag: 'ol' | 'ul', items: string[]) {
  const list = el(tag);
  for (const t of items) add(list, el('li', t));
  return list;
}

function sigBox(src: string, label: string) {
  const b = el('div', undefined, 'ncf-doc-sig');
  if (src) {
    const img = el('img');
    img.src = src;
    img.alt = label;
    add(b, img);
  }
  add(b, el('small', label));
  return b;
}

function setupRoot(root: HTMLElement) {
  if (root.dataset.bound) return;
  root.dataset.bound = '1';

  const orgs: Record<string, FieldOrg> = JSON.parse(root.dataset.orgs || '{}');
  const defaultTerms: string[] = JSON.parse(root.dataset.terms || '[]');
  const defaultIndemnity: string[] = JSON.parse(root.dataset.indemnity || '[]');
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const loginScreen = $('[data-screen="login"]');
  const formScreen = $('[data-screen="form"]');
  const form = $<HTMLFormElement>('form');
  const loginError = $('[data-error="login"]');
  const formError = $('[data-error="form"]');
  const ownersBox = $('[data-owners]');
  const ownerTpl = $<HTMLTemplateElement>('[data-owner-template]');
  const dialog = $<HTMLDialogElement>('dialog');
  const previewBox = $('[data-preview]');
  const input = (name: string) => root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;

  let session: Session | null = readSession();
  let guestLogo = '';
  const pads: Record<string, SignaturePad> = {};
  const ownerPads = new WeakMap<HTMLElement, SignaturePad>();

  const org = () => (session?.mode === 'org' && session.code ? orgs[session.code] : undefined);
  const terms = () => org()?.agreementTerms ?? defaultTerms;
  const indemnity = () => org()?.indemnityText ?? defaultIndemnity;
  // הסמכות השיפוטית נקבעת לפי מקום מושב החברה, ומשתנה מהסכם להסכם
  const companyCity = () => org()?.companyCity || session?.companyCity || '';
  const jurisdiction = () => {
    const city = companyCity();
    return `המוסמכות באזור השיפוט של ${city ? `העיר ${city}` : 'מקום מושב החברה'}`;
  };

  // ---------- נתונים ----------
  const val = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | null)?.value.trim() || '';
  const radio = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value || '';

  function filledTerms(): string[] {
    const values = { company: session?.company || '', paymentTerms: radio('paymentTerms'), jurisdiction: jurisdiction() };
    return terms().map((t) => fillTemplate(t, values));
  }

  function renderAgreementText() {
    $('[data-terms-list]').replaceChildren(...filledTerms().map((t) => el('li', t)));
    $('[data-indemnity-list]').replaceChildren(...indemnity().map((t) => el('li', t)));
  }

  // ---------- כניסה ----------
  function showForm() {
    if (!session) return;
    loginScreen.hidden = true;
    formScreen.hidden = false;
    $('[data-org-name]').textContent = session.company;
    $('[data-agent-name]').textContent = session.agent;
    $('[data-jurisdiction]').textContent = companyCity() || 'לא הוגדר';
    const logo = $<HTMLImageElement>('[data-org-logo]');
    if (session.logo) {
      logo.src = session.logo;
      logo.alt = `לוגו ${session.company}`;
      logo.hidden = false;
    } else {
      logo.hidden = true;
    }
    if (!pads.client) {
      root.querySelectorAll<HTMLCanvasElement>('canvas[data-sig]').forEach((c) => {
        pads[c.dataset.sig!] = new SignaturePad(c);
      });
    }
    if (!ownersBox.children.length) addOwner();
    renderAgreementText();
  }

  function setLogoPreview(src: string) {
    guestLogo = src;
    const img = $<HTMLImageElement>('[data-logo-preview]');
    img.hidden = !src;
    if (src) img.src = src;
    $('[data-action="remove-logo"]').hidden = !src;
    $('[data-logo-label]').textContent = src ? 'החלפת לוגו' : 'העלאת לוגו';
  }

  /** Opens the company details screen, filled with what this device already knows. */
  function showLogin() {
    loginScreen.hidden = false;
    formScreen.hidden = true;
    if (session) {
      input('agentName').value = session.agent || '';
      if (session.mode === 'guest') {
        input('guestCompany').value = session.company || '';
        input('guestCompanyId').value = session.companyId || '';
        input('guestAddress').value = session.companyAddress || '';
        input('guestCity').value = session.companyCity || '';
        input('guestOfficeWa').value = session.officeWhatsApp || '';
        setLogoPreview(session.logo || '');
      }
    }
  }

  function showLoginError(msg: string) {
    loginError.textContent = msg;
    loginError.hidden = !msg;
  }

  root.querySelector('[data-action="login"]')!.addEventListener('click', () => {
    const code = input('orgCode').value.trim();
    const agent = input('agentName').value.trim();
    const found = orgs[code];
    if (!found) return showLoginError('קוד הארגון לא נמצא. בדוק עם המעסיק או עבוד כסוכן עצמאי.');
    if (agent.length < 2) return showLoginError('צריך שם סוכן. הוא מופיע בהסכם כעד לחתימה.');
    showLoginError('');
    session = {
      mode: 'org',
      code,
      agent,
      company: found.company,
      companyId: found.companyId,
      companyCity: found.companyCity,
      companyAddress: found.companyAddress,
      officeWhatsApp: found.officeWhatsApp,
      logo: found.logo,
    };
    writeSession(session);
    showForm();
  });

  input('guestLogo').addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      setLogoPreview(await readImage(file, 400));
    } catch {
      $('[data-logo-label]').textContent = 'הקובץ לא נקרא, נסו תמונה אחרת';
    }
  });

  root.querySelector('[data-action="remove-logo"]')!.addEventListener('click', () => {
    input('guestLogo').value = '';
    setLogoPreview('');
  });

  root.querySelector('[data-action="guest-start"]')!.addEventListener('click', () => {
    const agent = input('agentName').value.trim();
    const company = input('guestCompany').value.trim();
    if (agent.length < 2) return showLoginError('צריך שם סוכן (בשדה למעלה). הוא מופיע בהסכם כעד לחתימה.');
    if (!company) return showLoginError('צריך את שם החברה שאתה מייצג.');
    const city = input('guestCity').value.trim();
    if (!city) return showLoginError('צריך את העיר שבה החברה ממוקמת. לפיה נקבעת הסמכות השיפוטית בהסכם.');
    showLoginError('');
    session = {
      mode: 'guest',
      agent,
      company,
      companyId: input('guestCompanyId').value.trim(),
      companyCity: city,
      companyAddress: input('guestAddress').value.trim(),
      officeWhatsApp: input('guestOfficeWa').value.trim(),
      logo: guestLogo,
    };
    writeSession(session);
    showForm();
  });

  // "עריכת פרטי החברה": back to the details screen, already filled in
  root.querySelector('[data-action="logout"]')!.addEventListener('click', () => showLogin());

  // ---------- בעלים וערבים ----------
  function renumberOwners() {
    const cards = ownersBox.querySelectorAll<HTMLElement>('.ncf-owner');
    cards.forEach((card, i) => {
      card.querySelector('[data-owner-title]')!.textContent = `בעלים / ערב ${i + 1}`;
      (card.querySelector('[data-action="remove-owner"]') as HTMLElement).hidden = cards.length === 1;
    });
  }

  function addOwner() {
    const frag = ownerTpl.content.cloneNode(true) as DocumentFragment;
    const card = frag.querySelector<HTMLElement>('.ncf-owner')!;
    const photo = card.querySelector<HTMLInputElement>('[data-owner="photo"]')!;
    const thumb = card.querySelector<HTMLImageElement>('[data-owner="thumb"]')!;
    const label = card.querySelector<HTMLElement>('[data-photo-label]')!;
    photo.addEventListener('change', async () => {
      const file = photo.files?.[0];
      if (!file) return;
      try {
        const data = await readImage(file);
        card.dataset.photo = data;
        thumb.src = data;
        thumb.hidden = false;
        label.textContent = 'צילום מחדש';
      } catch {
        label.textContent = 'הקובץ לא נקרא. נסה צילום נוסף';
      }
    });
    card.querySelector('[data-action="remove-owner"]')!.addEventListener('click', () => {
      card.remove();
      renumberOwners();
    });
    add(ownersBox, card);
    // המשטח נוצר אחרי ההוספה ל-DOM כדי שיהיה לו רוחב
    const pad = new SignaturePad(card.querySelector<HTMLCanvasElement>('[data-owner="sig"]')!);
    ownerPads.set(card, pad);
    card.querySelector('[data-action="clear-owner-sig"]')!.addEventListener('click', () => pad.clear());
    renumberOwners();
    return card;
  }

  root.querySelector('[data-action="add-owner"]')!.addEventListener('click', () => {
    addOwner().querySelector<HTMLInputElement>('[data-owner="name"]')!.focus();
  });

  root.querySelectorAll<HTMLButtonElement>('[data-clear]').forEach((b) =>
    b.addEventListener('click', () => pads[b.dataset.clear!]?.clear()),
  );

  function owners(): Owner[] {
    return [...ownersBox.querySelectorAll<HTMLElement>('.ncf-owner')].map((c) => ({
      name: c.querySelector<HTMLInputElement>('[data-owner="name"]')!.value.trim(),
      id: c.querySelector<HTMLInputElement>('[data-owner="id"]')!.value.trim(),
      address: c.querySelector<HTMLInputElement>('[data-owner="address"]')!.value.trim(),
      photo: c.dataset.photo || '',
      sig: ownerPads.get(c)?.toDataUrl() || '',
    }));
  }

  function data() {
    const days = [...form.querySelectorAll<HTMLInputElement>('input[name="unloadDays"]:checked')].map((i) => i.value);
    return {
      clientName: val('clientName'),
      clientId: val('clientId'),
      mainAddress: val('mainAddress'),
      warehouseAddress: val('warehouseAddress'),
      signPlace: val('signPlace'),
      contactName: val('contactName'),
      contactPhone: val('contactPhone'),
      email: val('email'),
      accountingEmail: val('accountingEmail'),
      unloadDays: days.join(', '),
      unloadHours: val('unloadHours'),
      paymentTerms: radio('paymentTerms'),
      orderRequired: radio('orderRequired'),
      invoiceMethod: radio('invoiceMethod'),
      creditLimit: val('creditLimit'),
      owners: owners(),
      clientSig: pads.client?.toDataUrl() || '',
      agentSig: pads.agent?.toDataUrl() || '',
    };
  }

  // ---------- אימות ----------
  function mark(node: Element | null, bad: boolean) {
    if (!node) return;
    if (node instanceof HTMLInputElement) node.setAttribute('aria-invalid', String(bad));
    else if (bad) node.setAttribute('data-invalid', '');
    else node.removeAttribute('data-invalid');
  }

  function validate(): boolean {
    const errors: string[] = [];
    let first: HTMLElement | null = null;
    const check = (node: HTMLElement | null, ok: boolean, msg: string) => {
      mark(node, !ok);
      if (!ok) {
        errors.push(msg);
        first ??= node;
      }
    };
    const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement;
    check(field('clientName'), !!val('clientName'), 'שם הלקוח');
    check(field('clientId'), /^\d{5,9}$/.test(val('clientId').replace(/[\s-]/g, '')), 'ח.פ / ת.ז של הלקוח (5-9 ספרות)');
    check(field('contactName'), !!val('contactName'), 'איש קשר');
    check(field('contactPhone'), isValidPhone(val('contactPhone')), 'טלפון איש קשר');
    for (const n of ['email', 'accountingEmail']) {
      const v = val(n);
      check(field(n), !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), n === 'email' ? 'דוא״ל ראשי' : 'דוא״ל הנהלת חשבונות');
    }
    for (const [g, label] of [
      ['paymentTerms', 'תנאי תשלום'],
      ['orderRequired', 'הזמנה רשמית'],
      ['invoiceMethod', 'שליחת חשבוניות'],
    ]) {
      check(form.querySelector<HTMLElement>(`[data-group="${g}"]`), !!radio(g), label);
    }
    ownersBox.querySelectorAll<HTMLElement>('.ncf-owner').forEach((c, i) => {
      const name = c.querySelector<HTMLInputElement>('[data-owner="name"]')!;
      const id = c.querySelector<HTMLInputElement>('[data-owner="id"]')!;
      const address = c.querySelector<HTMLInputElement>('[data-owner="address"]')!;
      check(name, !!name.value.trim(), `שם ערב ${i + 1}`);
      check(id, isValidIsraeliId(id.value), `ת.ז ערב ${i + 1} (ספרת ביקורת לא תקינה)`);
      check(address, !!address.value.trim(), `כתובת ערב ${i + 1}`);
    });

    if (errors.length) {
      formError.textContent = `חסר או לא תקין: ${errors.join(' · ')}`;
      formError.hidden = false;
      const target = first as HTMLElement | null;
      target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (target instanceof HTMLInputElement ? target : target?.querySelector('input'))?.focus({ preventScroll: true });
      return false;
    }
    formError.hidden = true;
    return true;
  }

  form.addEventListener('input', (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement && t.getAttribute('aria-invalid') === 'true') t.setAttribute('aria-invalid', 'false');
    t.closest('[data-invalid]')?.removeAttribute('data-invalid');
  });
  form.addEventListener('change', (e) => {
    if ((e.target as HTMLInputElement).name === 'paymentTerms') renderAgreementText();
  });
  // ח.פ. typed -> Companies Registry (data.gov.il): fill the registered name / address if still empty,
  // and warn when the company is not active. No answer = nothing changes; the agent types by hand.
  const idInput = form.elements.namedItem('clientId') as HTMLInputElement | null;
  if (idInput) {
    const note = document.createElement('p');
    note.className = 'ncf-registry';
    note.setAttribute('role', 'status');
    note.setAttribute('aria-live', 'polite');
    note.hidden = true;
    const idLabel = idInput.closest('label');
    idLabel?.parentNode?.insertBefore(note, idLabel.nextSibling);
    let lastLooked = '';
    idInput.addEventListener('change', async () => {
      const num = idInput.value.replace(/\D/g, '');
      if (num === lastLooked) return;
      lastLooked = num;
      note.hidden = true;
      if (!isCompanyNumber(num)) return;
      note.textContent = 'בודק ברשם החברות...';
      note.hidden = false;
      const info = await lookupCompany(num);
      if (lastLooked !== num) return;
      if (!info) { note.hidden = true; return; }
      const nameEl = form.elements.namedItem('clientName') as HTMLInputElement | null;
      const addrEl = form.elements.namedItem('mainAddress') as HTMLInputElement | null;
      if (nameEl && !nameEl.value.trim() && info.name) nameEl.value = info.name;
      if (addrEl && !addrEl.value.trim() && info.address) addrEl.value = info.address;
      note.textContent = `ברשם החברות: ${info.name}${info.status ? ` · ${info.status}` : ''}${info.warning ? ` · שימו לב: ${info.warning}` : ''}. מקור: data.gov.il`;
      note.dataset.warn = info.warning ? '1' : '';
    });
  }
  form.addEventListener('submit', (e) => e.preventDefault());

  // ---------- המסמך: הסכם, התחייבות לשיפוי, נספח פרטים ----------
  function buildDoc(): HTMLElement {
    const d = data();
    const s = session!;
    const today = new Date().toLocaleDateString('he-IL');
    const doc = el('article', undefined, 'ncf-doc');

    const top = el('div', undefined, 'ncf-doc-top');
    const titles = el('div');
    add(titles, el('h1', 'הסכם'), el('div', `שנערך ונחתם ב${d.signPlace || '__________'} ביום ${today}`));
    add(top, titles);
    if (s.logo) {
      const img = el('img');
      img.src = s.logo;
      img.alt = `לוגו ${s.company}`;
      add(top, img);
    }
    add(doc, top);

    add(doc, el('h2', 'בין'));
    const city = companyCity();
    const companyPlace = [s.companyAddress, city].filter(Boolean).join(', ');
    add(doc, el('p', `${s.company}${s.companyId ? `, ח.פ ${s.companyId}` : ''}${companyPlace ? `, מ${companyPlace}` : ''} (להלן: "החברה")`));
    add(doc, el('h2', 'לבין'));
    add(doc, 
      el(
        'p',
        `${d.clientName}, ת.ז/ח.פ ${d.clientId}${d.mainAddress ? `, שכתובתו ${d.mainAddress}` : ''} (להלן: "המזמין")`,
      ),
    );
    add(doc, 
      listOf('ul', [
        'הואיל והמזמין מעוניין לרכוש מהחברה מוצרים ושירותים שונים (להלן: "הסחורה");',
        'והואיל ורצון הצדדים להסדיר את נהלי רכישת הסחורה ואופן התשלום עבורה;',
      ]),
    );
    add(doc, el('p', 'לפיכך הוסכם והותנה בין הצדדים כדלקמן:'));
    add(doc, listOf('ol', filledTerms()));
    add(doc, el('p', 'ולראיה באו הצדדים על החתום במקום ובמועד הנקובים לעיל:'));
    const sigs = el('div', undefined, 'ncf-doc-sigs');
    add(sigs, sigBox('', `החברה: ${s.company} (חתימה וחותמת)`), sigBox(d.clientSig, `המזמין: ${d.clientName}`));
    add(doc, sigs);

    // התחייבות לשיפוי: כל ערב חותם בנפרד, הסוכן חותם כעד
    const page2 = el('section', undefined, 'ncf-doc-page2');
    add(page2, el('h1', 'התחייבות לשיפוי'));
    d.owners.forEach((o, i) => {
      const box = el('div', undefined, 'ncf-doc-owner');
      add(box, el('strong', `אני הח"מ (${String.fromCharCode(0x05d0 + i)})`));
      add(box, defList([['שם', o.name], ['ת.ז', o.id], ['מרחוב', o.address]]));
      const sig = sigBox(o.sig, `חתימה (${String.fromCharCode(0x05d0 + i)})`);
      sig.classList.add('ncf-doc-owner-sig');
      add(box, sig);
      add(page2, box);
    });
    add(page2, listOf('ul', indemnity()));
    const wit = el('div', undefined, 'ncf-doc-sigs');
    add(wit, sigBox(d.agentSig, `עד לחתימה: ${s.agent}`), el('div'), sigBox('', `תאריך: ${today}`));
    add(page2, wit);
    add(page2, 
      el('p', `אני, ${s.agent}, מאשר כי זיהיתי את החותמים והמסמך נחתם בפניי בפגישה בשטח.`, 'ncf-doc-foot'),
    );
    add(doc, page2);

    // נספח: פרטי תפעול וצילומי תעודות זהות
    const page3 = el('section', undefined, 'ncf-doc-page2');
    add(page3, el('h1', 'נספח: פרטי הלקוח ותנאי עבודה'));
    add(page3, 
      defList([
        ['כתובת מחסן לפריקה', d.warehouseAddress || (d.mainAddress ? 'כמו הכתובת הראשית' : '')],
        ['איש קשר', d.contactName],
        ['טלפון', d.contactPhone],
        ['דוא״ל', d.email],
        ['דוא״ל הנה״ח', d.accountingEmail],
        ['ימי פריקה', d.unloadDays],
        ['שעות פריקה', d.unloadHours],
        ['תנאי תשלום', d.paymentTerms],
        ['הזמנה רשמית', d.orderRequired],
        ['חשבוניות ומסמכים', d.invoiceMethod],
        ['מסגרת אשראי מבוקשת', d.creditLimit ? `${d.creditLimit} ₪` : ''],
      ]),
    );
    d.owners
      .filter((o) => o.photo)
      .forEach((o) => {
        const box = el('div', undefined, 'ncf-doc-owner');
        add(box, el('strong', `צילום ת.ז: ${o.name}`));
        const img = el('img');
        img.src = o.photo;
        img.alt = `צילום ת.ז ${o.name}`;
        add(box, img);
        add(page3, box);
      });
    add(doc, page3);
    return doc;
  }

  function whatsappText(): string {
    const d = data();
    const s = session!;
    const lines = [
      `*פתיחת לקוח חדש - ${s.company}*`,
      `סוכן: ${s.agent}${d.signPlace ? ` · נחתם ב${d.signPlace}` : ''}`,
      '',
      `*לקוח:* ${d.clientName}`,
      `ח.פ / ת.ז: ${d.clientId}`,
      d.mainAddress && `כתובת: ${d.mainAddress}`,
      d.warehouseAddress && `מחסן לפריקה: ${d.warehouseAddress}`,
      '',
      `*איש קשר:* ${d.contactName} · ${d.contactPhone}`,
      d.email && `דוא״ל: ${d.email}`,
      d.accountingEmail && `דוא״ל הנה״ח: ${d.accountingEmail}`,
      (d.unloadDays || d.unloadHours) && `פריקה: ${[d.unloadDays, d.unloadHours].filter(Boolean).join(' · ')}`,
      '',
      `*תנאי תשלום:* ${d.paymentTerms}`,
      `*הזמנה רשמית:* ${d.orderRequired}`,
      `*חשבוניות:* ${d.invoiceMethod}`,
      d.creditLimit && `*מסגרת מבוקשת:* ${d.creditLimit} ₪`,
      '',
      `*ערבים (התחייבות לשיפוי):*`,
      ...d.owners.map(
        (o, i) =>
          `${i + 1}. ${o.name} · ת.ז ${o.id} · ${o.address} · חתם: ${o.sig ? 'כן' : 'לא'} · צילום ת.ז: ${o.photo ? 'צורף' : 'לא צורף'}`,
      ),
      '',
      `חתימת המזמין: ${d.clientSig ? 'נחתם' : 'לא נחתם'} · חתימת הסוכן כעד: ${d.agentSig ? 'נחתם' : 'לא נחתם'}`,
      'ההסכם החתום וצילומי ת.ז יישלחו כקובץ PDF בנפרד.',
    ];
    return lines.filter((l) => l != null).join('\n').replace(/\n{3,}/g, '\n\n');
  }

  function printDoc() {
    let host = document.getElementById('ncf-print-root');
    if (!host) {
      host = document.createElement('div');
      host.id = 'ncf-print-root';
      add(document.body, host);
    }
    host.replaceChildren(buildDoc());
    document.documentElement.classList.add('ncf-printing');
    const done = () => {
      document.documentElement.classList.remove('ncf-printing');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    // תמונות base64 נטענות מיד, אבל נותנים לדפדפן פריים אחד לפריסה
    requestAnimationFrame(() => window.print());
  }

  root.querySelectorAll('[data-action="preview"]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.preventDefault();
      if (!validate()) return;
      previewBox.replaceChildren(buildDoc());
      dialog.showModal();
      window.dispatchEvent(new CustomEvent('preview:open', { detail: { tool: 'new-client' } }));
    }),
  );
  root.querySelector('[data-action="close-preview"]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  root.querySelectorAll('[data-action="print"]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.preventDefault();
      if (!validate()) return;
      if (dialog.open) dialog.close();
      printDoc();
    }),
  );

  root.querySelector('[data-action="whatsapp"]')!.addEventListener('click', (e) => {
    e.preventDefault();
    if (!validate()) return;
    const num = toWaNumber(session?.officeWhatsApp || '');
    const url = `https://wa.me/${num}?text=${encodeURIComponent(whatsappText())}`;
    window.open(url, '_blank', 'noopener');
  });

  if (session) showForm();
  else showLogin();
}

export function initNewClientForms() {
  document.querySelectorAll<HTMLElement>('.ncf').forEach(setupRoot);
}
