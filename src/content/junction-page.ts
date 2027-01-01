/**
 * Home page as a junction (13.12.2026, junction command).
 * Source: the draft at the end of junction-command.txt, approved by Oded. Texts are copied as-is.
 * Do not reword or add services without Oded.
 */
export const JUNCTION = {
  brand: "אספלט",
  byline: "עודד פרץ · 25 שנה בשטח",
  signs: [
    {
      id: "shetach",
      href: "/shetach/",
      title: "אספלט שטח",
      subtitle: "עבודה, קורות חיים, גיוס והרצאה",
      arrow: "→",
      side: "right" as const,
      links: [
        { href: "/services/cv/", label: "קורות חיים" },
        { href: "/database/", label: "מאגר עסקים" },
        { href: "/services/lectures/", label: "ההרצאה" },
        { href: "/services/driver-shield/", label: "מגן נהג" },
      ],
      linksLabel: "אספלט שטח",
    },
    {
      id: "legal",
      href: "/legal/",
      title: "מסמכים ושירותים מיוחדים באמצעות AI",
      subtitle: "דוחות, תביעות, מכתבים וחוזים",
      arrow: "←",
      side: "left" as const,
      links: [
        { href: "/services/driver-shield/", label: "קיבלתי דוח" },
        { href: "/legal/#owed", label: "חייבים לי כסף" },
        { href: "/services/small-claim-filing/", label: "תביעה קטנה" },
        { href: "/services/before-you-sign/", label: "בדיקת חוזה" },
      ],
      linksLabel: "מסמכים ושירותים מיוחדים באמצעות AI",
    },
  ],
} as const;

/** Background: open Israeli asphalt road without blank highway signs (avoids duplicate signs on desktop). */
export const JUNCTION_IMAGE_PUBLIC_PATH = "public/images/lecture/asphalt-1280.webp";
export const JUNCTION_IMAGE_SRC = "/images/lecture/asphalt-1280.webp";
export const JUNCTION_FALLBACK_SRC = "/images/lecture/asphalt-1280.webp";
export const JUNCTION_FALLBACK_SRCSET = "/images/lecture/asphalt-640.webp 640w, /images/lecture/asphalt-1280.webp 1280w";
