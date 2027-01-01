/**
 * /legal/ , the quiet documents hub (15.12.2026, unified road-sign design & navigation command).
 * Six exits aligned with LEGAL_EXITS in src/data/road-sign-exits.ts.
 * Prices come from src/config/prices.ts (priceLabel).
 */
import { LEGAL_EXITS, type LegalToolPlate } from "../data/road-sign-exits";

export type LegalItem = { href: string; label: string; desc?: string };
export type LegalGroup = { id: string; title: string; items: LegalItem[] };

export const LEGAL_CORE_ROUTES = [
  { href: "/services/small-claim-filing/", title: "תביעה קטנה" },
  { href: "/services/statement-of-defense/", title: "כתב הגנה" },
  { href: "/goready/", title: "מגיעים מוכנים" },
] as const;

export const LEGAL_PAGE = {
  seo: {
    title: "מסמכים ושירותים מיוחדים באמצעות AI: דוחות, תביעות וחוזים | על האספלט",
    description:
      "עזרה משפטית בלי עורך דין: דוחות, תביעות, מכתבים וחוזים. בוחרים מה קרה, ממלאים, ומקבלים מסמך מסודר.",
  },
  title: "מסמכים ושירותים מיוחדים באמצעות AI",
  lead: "עזרה משפטית בלי עורך דין: דוחות, תביעות, מכתבים וחוזים. בוחרים מה קרה, ממלאים, ומקבלים מסמך מסודר.",
  subtitle: "השירותים מכינים את המסמך ואתם מגישים בעצמכם. אין כאן ייעוץ משפטי.",
  groups: LEGAL_EXITS.map((ex) => ({
    id: ex.id,
    title: ex.title,
    items: ex.shield
      ? [
          {
            href: "/services/driver-shield/",
            label: "מגן נהג וערעורים",
            desc: "ערעור על דוחות חניה, עירוניים ומשטרה",
          },
        ]
      : ex.tools.map((t: LegalToolPlate) => ({
          href: t.href,
          label: t.title,
          desc: t.description,
        })),
  })) as LegalGroup[],
};
