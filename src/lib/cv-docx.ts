/**
 * Word (.docx) version of a CV, for the customer to edit and for ATS upload.
 * One column, real headings and bullet lists, right-to-left for Hebrew
 * (w:bidi on paragraphs, w:rtl on runs) and left-to-right for English.
 * No site branding: it is the customer's own CV.
 */
import { AlignmentType, BorderStyle, Document, LevelFormat, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from "docx";
import { formatCvPhone, formatCvRange, isRtlLang, type CvData } from "./cv-model";
import { resolveExecutiveKeyAchievements } from "./cv-templates";

const LABELS = {
  he: { profile: "תקציר מקצועי", work: "ניסיון תעסוקתי", achievements: "הישגים בולטים", skills: "כישורים", tools: "כלים ומערכות", education: "השכלה", languages: "שפות", service: "שירות צבאי / לאומי", extras: "פרטים נוספים" },
  en: { profile: "Profile", work: "Experience", achievements: "Key achievements", skills: "Skills", tools: "Tools", education: "Education", languages: "Languages", service: "Military / national service", extras: "Additional details" },
  ar: { profile: "الملخص المهني", work: "الخبرة العملية", achievements: "أبرز الإنجازات", skills: "المهارات", tools: "الأدوات والأنظمة", education: "التعليم", languages: "اللغات", service: "الخدمة العسكرية / الوطنية", extras: "معلومات إضافية" },
} as const;

function buildDocxChildren(cv: CvData, bulletRef: string, opts?: { accent?: string }): Array<Paragraph | Table> {
  const rtl = isRtlLang(cv.lang);
  const t = LABELS[cv.lang];
  const font = { ascii: "Arial", cs: "Arial", hAnsi: "Arial" };
  const align = AlignmentType.START;
  const rawHex = opts?.accent?.trim().replace(/^#/, "");
  const accentHex = rawHex && /^[0-9a-f]{6}$/i.test(rawHex) ? rawHex.toUpperCase() : undefined;
  const headingColor = accentHex ?? "1B2436";
  const borderColor = accentHex ?? "C9CFDA";
  const labelColor = accentHex ?? "B4651C";
  const run = (text: string, o: Record<string, unknown> = {}) =>
    new TextRun({ text, font, rightToLeft: rtl, size: 21, sizeComplexScript: 21, ...o });
  const para = (children: TextRun[], o: Record<string, unknown> = {}) =>
    new Paragraph({ bidirectional: rtl, alignment: align, spacing: { after: 60 }, children, ...o });
  const heading = (text: string) =>
    para([run(text, { bold: true, boldComplexScript: true, size: 24, sizeComplexScript: 24, color: headingColor })], {
      spacing: { before: 220, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: borderColor, space: 2 } },
    });
  const bullet = (text: string) => para([run(text)], { numbering: { reference: bulletRef, level: 0 } });

  const b = cv.basics;
  const contact = [b.phone ? formatCvPhone(b.phone, cv.lang) : "", b.email ?? "", b.location ?? "", b.url ?? ""].filter(Boolean).join(" | ");
  const children: Array<Paragraph | Table> = [
    para([run(b.name, { bold: true, boldComplexScript: true, size: 36, sizeComplexScript: 36 })], { spacing: { after: 40 } }),
    para([run(b.label, { bold: true, boldComplexScript: true, color: labelColor })]),
    para([run(contact, { color: "555555", size: 19, sizeComplexScript: 19 })], { spacing: { after: 120 } }),
    heading(t.profile),
    para([run(b.summary)]),
  ];

  // Key Achievements Strip: 1-row N-column OpenXML table (w:tbl), 100% ATS-compliant (zero floating w:txbx).
  const keyCards = resolveExecutiveKeyAchievements(cv);
  if (keyCards.length >= 2) {
    children.push(heading(t.achievements));
    const colWidthPct = Math.floor(100 / keyCards.length);
    const subtleBorder = { style: BorderStyle.SINGLE, size: 4, color: "D4AF37" };
    const tableRow = new TableRow({
      children: keyCards.map((card) => {
        const valHasRtl = /[֐-׿؀-ۿݐ-ݿ]/.test(card.value);
        return new TableCell({
          width: { size: colWidthPct, type: WidthType.PERCENTAGE },
          borders: {
            top: subtleBorder,
            bottom: subtleBorder,
            left: subtleBorder,
            right: subtleBorder,
          },
          margins: { top: 120, bottom: 120, left: 100, right: 100 },
          children: [
            new Paragraph({
              bidirectional: valHasRtl,
              alignment: AlignmentType.CENTER,
              spacing: { after: 30 },
              children: [
                new TextRun({
                  text: card.value,
                  font,
                  rightToLeft: valHasRtl,
                  bold: true,
                  boldComplexScript: true,
                  size: 32,
                  sizeComplexScript: 32,
                  color: "B4651C",
                }),
              ],
            }),
            new Paragraph({
              bidirectional: rtl,
              alignment: AlignmentType.CENTER,
              spacing: { after: 0 },
              children: [
                new TextRun({
                  text: card.label,
                  font,
                  rightToLeft: rtl,
                  size: 19,
                  sizeComplexScript: 19,
                  color: "555555",
                }),
              ],
            }),
          ],
        });
      }),
    });

    children.push(
      new Table({
        visuallyRightToLeft: rtl,
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [tableRow],
      }),
    );

    // Render any additional qualitative achievement bullets that are not already in keyCards
    const extraBullets = (cv.achievements ?? []).filter(
      (a) => !keyCards.some((k) => a.includes(k.value)),
    );
    if (extraBullets.length) {
      children.push(...extraBullets.map(bullet));
    }
  } else if (cv.achievements?.length && (!Array.isArray(cv.keyAchievements) || cv.keyAchievements.length === 0)) {
    children.push(heading(t.achievements), ...cv.achievements.map(bullet));
  }

  children.push(heading(t.work));
  for (const w of cv.work) {
    children.push(
      para(
        [
          run(w.position, { bold: true, boldComplexScript: true }),
          run(` · ${w.name}${w.location ? ` · ${w.location}` : ""}`),
          run(`   \u2066${formatCvRange(w.startDate, w.endDate, cv.lang)}\u2069`, { color: "666666", size: 19, sizeComplexScript: 19, rightToLeft: false }),
        ],
        { spacing: { before: 120, after: 40 }, keepNext: true },
      ),
    );
    if (w.summary) children.push(para([run(w.summary, { color: "555555" })]));
    children.push(...w.highlights.map(bullet));
  }
  if (cv.skills.length) children.push(heading(t.skills), para([run(cv.skills.join(", "))]));
  if (cv.tools?.length) children.push(heading(t.tools), para([run(cv.tools.join(", "))]));
  if (cv.education.length) {
    children.push(heading(t.education));
    for (const e of cv.education) {
      const what = [e.studyType, e.area].filter(Boolean).join(rtl ? " ב" : " in ");
      const inst = e.institution?.trim() ?? "";
      const eduRuns: TextRun[] = [];
      if (what) {
        eduRuns.push(run(what, { bold: true, boldComplexScript: true }));
        if (inst) eduRuns.push(run(`, ${inst}`));
      } else if (inst) {
        eduRuns.push(run(inst, { bold: true, boldComplexScript: true }));
      }
      if (e.startDate || e.endDate) {
        eduRuns.push(run("  "), run(`\u2066${formatCvRange(e.startDate, e.endDate, cv.lang)}\u2069`, { color: "666666", size: 19, sizeComplexScript: 19, rightToLeft: false }));
      }
      if (eduRuns.length) children.push(para(eduRuns));
    }
  }
  if (cv.service) children.push(heading(t.service), para([run(cv.service)]));
  if (cv.languages?.length) children.push(heading(t.languages), para([run(cv.languages.map((l) => (l.fluency ? `${l.language} (${l.fluency})` : l.language)).join(", "))]));

  if (cv.extras?.length) children.push(heading(t.extras), ...cv.extras.map(bullet));
  return children;
}

export async function cvToDocx(cv: CvData, opts?: { accent?: string }): Promise<Uint8Array> {
  const rtl = isRtlLang(cv.lang);
  const align = AlignmentType.START;
  const primaryChildren = buildDocxChildren(cv, rtl ? "cv-bullets-rtl" : "cv-bullets-ltr", opts);
  const partnerChildren = cv.bilingualPartner
    ? [
        new Paragraph({ pageBreakBefore: true, children: [] }),
        ...buildDocxChildren(cv.bilingualPartner, isRtlLang(cv.bilingualPartner.lang) ? "cv-bullets-rtl" : "cv-bullets-ltr", opts),
      ]
    : [];
  const children = [...primaryChildren, ...partnerChildren];

  const doc = new Document({
    creator: cv.basics.name,
    title: cv.basics.name,
    styles: {
      default: {
        document: {
          run: { font: "Arial", rightToLeft: rtl },
          paragraph: { alignment: align },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "cv-bullets-rtl",
          levels: [{
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            alignment: align,
            style: { paragraph: { indent: { right: 360, hanging: 240 } } },
          }],
        },
        {
          reference: "cv-bullets-ltr",
          levels: [{
            level: 0,
            format: LevelFormat.BULLET,
            text: "•",
            alignment: align,
            style: { paragraph: { indent: { left: 360, hanging: 240 } } },
          }],
        },
      ],
    },
    sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children }],
  });
  return new Uint8Array(await Packer.toArrayBuffer(doc));
}
