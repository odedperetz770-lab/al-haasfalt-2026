import { LOCAL_AUTHORITIES } from "../data/local-authorities";
/**
 * Live municipal + traffic-police channels from public Israeli sources.
 * Municipality names come from data.gov.il CKAN package search (not a
 * invented 257-email table). Official appeal URLs stay gov.il / municipal
 * portals. Unmatched cities get the generic local-government path.
 */

export type AppealChannel = {
  id: string;
  label: string;
  url: string;
  mailto?: string;
  note: string;
};

export const DATA_GOV_MUNICIPALITIES =
  "https://data.gov.il/api/3/action/package_search?q=%D7%A8%D7%A9%D7%95%D7%99%D7%95%D7%AA%20%D7%9E%D7%A7%D7%95%D7%9E%D7%99%D7%95%D7%AA";
/** Human-readable dataset page (customers must never be sent to a raw JSON API URL). */
export const DATA_GOV_MUNICIPALITIES_PAGE = "https://data.gov.il/dataset/municipal-authorities";
/** Interior Ministry list of all local authorities (CKAN datastore resource). */
export const OFFICIAL_AUTHORITIES_API =
  "https://data.gov.il/api/3/action/datastore_search?resource_id=c4916937-f5d3-4295-a22e-88a1af5cde6a&limit=400";
export const DATA_GOV_TRAFFIC =
  "https://data.gov.il/api/3/action/package_search?q=%D7%AA%D7%A2%D7%91%D7%95%D7%A8%D7%94";

export const GOV_TRAFFIC_APPEAL = "https://www.gov.il/he/service/appeal_traffic_report";
export const GOV_LICENSE_POINTS = "https://www.gov.il/he/departments/topics/driving_licenses";
export const GOV_LOCAL_GOV = "https://www.gov.il/he/departments/units/center_local_authorities/govil-landing-page";
export const POLICE_TRAFFIC_UNITS = "https://www.gov.il/he/departments/israel_police";

const POLICE_CHANNELS: AppealChannel[] = [
  {
    id: "gov-traffic-appeal",
    label: "השגה למפנ״א — דוח משטרת ישראל (gov.il)",
    url: GOV_TRAFFIC_APPEAL,
    note: "השגה לגורם שנתן את הדוח המשטרתי. מוקד מפנ״א *9666. לא לעירייה.",
  },
  {
    id: "kolzchut-who-to-file",
    label: "כל-זכות: למי מגישים השגה / ערר (מפנ״א, רשות מקומית, בית דין לתעבורה)",
    url: "https://www.kolzchut.org.il/he/%D7%A2%D7%A8%D7%A2%D7%95%D7%A8_%D7%A2%D7%9C_%D7%93%D7%95%D7%97_%D7%AA%D7%A0%D7%95%D7%A2%D7%94_%D7%9C%D7%AA%D7%A9%D7%9C%D7%95%D7%9D_%D7%A7%D7%A0%D7%A1",
    note: "ערר לבית דין לתעבורה רק אם מצוין על הדוח. חניה עירונית אינה בית הדין. חניה ברש״ת — כן.",
  },
  {
    id: "gov-points",
    label: "בירור נקודות ורישיון נהיגה (gov.il)",
    url: GOV_LICENSE_POINTS,
    note: "לבירור ניקוד מצטבר מול משרד התחבורה.",
  },
  {
    id: "police-units",
    label: "יחידות תנועה ומשטרת ישראל",
    url: POLICE_TRAFFIC_UNITS,
    note: "פורטל משטרת ישראל ליחידות תנועה ומפנ״א.",
  },
];

const MUNICIPAL_KNOWN: Array<{ match: RegExp; channel: AppealChannel }> = [
  {
    match: /תל[\s-]*אביב|tel[\s-]*aviv/i,
    channel: {
      id: "tlv",
      label: "עיריית תל אביב-יפו — דוחות חניה ופיקוח",
      url: "https://www.tel-aviv.gov.il/",
    note: "דוח עירוני: השגה בפורטל העירייה לפי חוק העזר המקומי. לא מפנ״א ולא בית הדין לתעבורה.",
    },
  },
  {
    match: /ירושלים|jerusalem/i,
    channel: {
      id: "jerusalem",
      label: "עיריית ירושלים — דוחות ופיקוח",
      url: "https://www.jerusalem.muni.il/",
      note: "דוח עירוני: השגה בפורטל העירייה. לא מפנ״א.",
    },
  },
  {
    match: /חיפה|haifa/i,
    channel: {
      id: "haifa",
      label: "עיריית חיפה — דוחות ופיקוח",
      url: "https://www.haifa.muni.il/",
      note: "דוח עירוני: השגה בפורטל העירייה. לא מפנ״א.",
    },
  },
  {
    match: /ראשון[\s-]*לציון|rishon/i,
    channel: {
      id: "rishon",
      label: "עיריית ראשון לציון — דוחות ופיקוח",
      url: "https://www.rishonlezion.muni.il/",
      note: "השגה בפורטל העירייה. אין במערכת כתובת מייל מאומתת לרשות.",
    },
  },
  {
    match: /פתח[\s-]*תקווה|petah[\s-]*tikva|petach/i,
    channel: {
      id: "pt",
      label: "עיריית פתח תקווה — דוחות ופיקוח",
      url: "https://www.petah-tikva.muni.il/",
      note: "השגה בפורטל העירייה. אין במערכת כתובת מייל מאומתת לרשות.",
    },
  },
  {
    match: /באר[\s-]*שבע|beer[\s-]*sheva/i,
    channel: {
      id: "beer-sheva",
      label: "עיריית באר שבע — דוחות ופיקוח",
      url: "https://www.beer-sheva.muni.il/",
      note: "השגה בפורטל העירייה. אין במערכת כתובת מייל מאומתת לרשות.",
    },
  },
  {
    match: /נתניה|netanya/i,
    channel: {
      id: "netanya",
      label: "עיריית נתניה — דוחות ופיקוח",
      url: "https://www.netanya.muni.il/",
      note: "השגה בפורטל העירייה. אין במערכת כתובת מייל מאומתת לרשות.",
    },
  },
  {
    match: /אשדוד|ashdod/i,
    channel: {
      id: "ashdod",
      label: "עיריית אשדוד — דוחות ופיקוח",
      url: "https://www.ashdod.muni.il/",
      note: "השגה בפורטל העירייה. אין במערכת כתובת מייל מאומתת לרשות.",
    },
  },
];

/** Pick-list for the Driver Shield form: police, the Airports Authority, and all 259 local authorities (Interior Ministry list). */
export const DRIVER_AUTHORITY_OPTIONS = [
  { value: "משטרת ישראל", label: "משטרת ישראל / מפנ״א", track: "police" as const },
  { value: "רשות שדות התעופה", label: "רשות שדות התעופה (רש״ת)", track: "municipal" as const },
  ...LOCAL_AUTHORITIES.map((a) => ({ value: a.label, label: `${a.label} · ${a.district}`, track: "municipal" as const })),
  { value: "רשות מקומית אחרת", label: "רשות מקומית אחרת (יקלידו את השם)", track: "municipal" as const },
];

const MUNICIPAL_GENERIC: AppealChannel = {
  id: "muni-generic",
  label: "רשות מקומית — פורטל הרשות המנפיקה",
  url: GOV_LOCAL_GOV,
  note: "השגה בפורטל של הרשות שמופיעה בדוח. דוח חניה עירוני: אין ערר לבית הדין לתעבורה. אין במערכת כתובת מייל מאומתת לכל רשות.",
};

type MuniCache = { at: number; count: number; names: string[]; packages: string[]; sourceUrl: string };
let muniCache: MuniCache | null = null;
const CACHE_MS = 6 * 60 * 60 * 1000;

export async function fetchMunicipalAuthorities(): Promise<{
  ok: boolean;
  count: number;
  names: string[];
  packages: string[];
  sourceUrl: string;
}> {
  if (muniCache && Date.now() - muniCache.at < CACHE_MS) {
    return { ok: true, ...muniCache, sourceUrl: DATA_GOV_MUNICIPALITIES };
  }
  try {
    const res = await fetch(DATA_GOV_MUNICIPALITIES, { headers: { Accept: "application/json" } });
    if (!res.ok) return { ok: false, count: 0, names: [], packages: [], sourceUrl: DATA_GOV_MUNICIPALITIES };
    const data = (await res.json()) as {
      success?: boolean;
      result?: { count?: number; results?: Array<{ title?: string; name?: string }> };
    };
    const results = data.result?.results ?? [];
    const packages = results.map((r) => r.title || r.name || "").filter(Boolean);
    const names = packages.slice(0, 40);
    muniCache = {
      at: Date.now(),
      count: Number(data.result?.count || packages.length),
      names,
      packages,
      sourceUrl: DATA_GOV_MUNICIPALITIES,
    };
    return { ok: Boolean(data.success), count: muniCache.count, names, packages, sourceUrl: DATA_GOV_MUNICIPALITIES };
  } catch {
    return { ok: false, count: 0, names: [], packages: [], sourceUrl: DATA_GOV_MUNICIPALITIES };
  }
}

export function resolveAppealChannels(args: {
  ticketType: "police" | "municipal" | string;
  authorityHint?: string;
}): AppealChannel[] {
  const authority = args.authorityHint ?? "";
  if (args.ticketType === "municipal") {
    const known = MUNICIPAL_KNOWN.find((row) => row.match.test(authority));
    if (known) return [known.channel, { ...MUNICIPAL_GENERIC, id: "data-gov-muni", label: "קטלוג data.gov.il — רשויות מקומיות", url: DATA_GOV_MUNICIPALITIES_PAGE, note: "סנכרון חי מול קטלוג הרשויות המקומיות." }];
    return [
      {
        ...MUNICIPAL_GENERIC,
        label: authority ? `רשות מקומית: ${authority}` : MUNICIPAL_GENERIC.label,
      },
      {
        id: "data-gov-muni",
        label: "קטלוג data.gov.il — רשויות מקומיות",
        url: DATA_GOV_MUNICIPALITIES_PAGE,
        note: "פרטי קשר ומחלקות חניה מתעדכנים מול המאגר הפתוח.",
      },
    ];
  }
  return POLICE_CHANNELS;
}

export function formatAppealChannelsHtml(channels: AppealChannel[]): string {
  return channels
    .map(
      (c) =>
        `<p><strong>${c.label}</strong><br><a href="${c.url}">${c.url}</a>` +
        (c.mailto ? `<br><a href="mailto:${c.mailto}">${c.mailto}</a>` : "") +
        `<br><span style="color:#666;font-size:13px">${c.note}</span></p>`,
    )
    .join("");
}


export interface OfficialAuthority {
  code: number;
  name: string;
  longName: string;
  type: string;
  district: string;
}

let officialCache: { at: number; list: OfficialAuthority[] } | null = null;

/** All ~259 Israeli local authorities from the Interior Ministry dataset on data.gov.il (cached 24h). */
export async function fetchOfficialLocalAuthorities(): Promise<OfficialAuthority[]> {
  if (officialCache && Date.now() - officialCache.at < 24 * 60 * 60 * 1000) return officialCache.list;
  try {
    const res = await fetch(OFFICIAL_AUTHORITIES_API, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (!res.ok) return officialCache?.list ?? [];
    const data = (await res.json()) as { result?: { records?: Array<Record<string, unknown>> } };
    const list = (data.result?.records ?? [])
      .map((r) => ({
        code: Number(r.LocalAuthorityCode),
        name: String(r.LocalAuthorityName ?? "").trim(),
        // The source spells it "עריית" and double-spaces some names; fix for display.
        longName: String(r.LocalAuthorityLongName ?? r.LocalAuthorityName ?? "")
          .replace(/^עריית /, "עיריית ")
          .replace(/\s+/g, " ")
          .replace(/ -/g, "-")
          .trim(),
        type: String(r.LocalAuthorityType ?? "").trim(),
        district: String(r.LocalAuthorityDistrict ?? "").trim(),
      }))
      .filter((a) => a.name);
    if (list.length) officialCache = { at: Date.now(), list };
    return list;
  } catch {
    return officialCache?.list ?? [];
  }
}

function normalizeAuthority(s: string): string {
  return s
    .replace(/עיריית|עירית|עיריה|עירייה|מועצה\s+מקומית|מועצה\s+אזורית|מ\.?א\.?|מ\.?מ\.?/g, " ")
    .replace(/[-־–"'״׳().,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Best match of a free-text authority (from the ticket or the customer) against the official list. */
export function matchOfficialAuthority(hint: string, list: OfficialAuthority[]): OfficialAuthority | null {
  const h = normalizeAuthority(hint);
  if (!h) return null;
  const exact = list.find((a) => normalizeAuthority(a.name) === h);
  if (exact) return exact;
  const contained = list
    .filter((a) => {
      const n = normalizeAuthority(a.name);
      return n.length >= 2 && (h.includes(n) || n.includes(h));
    })
    .sort((a, b) => b.name.length - a.name.length);
  return contained[0] ?? null;
}

/**
 * resolveAppealChannels plus a live check of the issuing authority against the
 * Interior Ministry list: the customer sees the authority's official name,
 * type and district and a concrete next step, instead of a generic catalog.
 */
export async function resolveAppealChannelsLive(args: {
  ticketType: "police" | "municipal" | string;
  authorityHint?: string;
}): Promise<{ channels: AppealChannel[]; authority: OfficialAuthority | null }> {
  const channels = resolveAppealChannels(args);
  if (args.ticketType !== "municipal" || !args.authorityHint) return { channels, authority: null };
  const authority = matchOfficialAuthority(args.authorityHint, await fetchOfficialLocalAuthorities());
  if (!authority) return { channels, authority: null };
  const known = MUNICIPAL_KNOWN.find((row) => row.match.test(authority.name) || row.match.test(authority.longName));
  const official: AppealChannel = {
    id: `authority-${authority.code}`,
    label: `${authority.longName} (${authority.type}, מחוז ${authority.district}) — אומת מול רשימת הרשויות של משרד הפנים`,
    url: known?.channel.url ?? `https://www.google.com/search?q=${encodeURIComponent(`${authority.longName} בקשה לביטול דוח חניה`)}`,
    note: known
      ? "הגישו בקשה לביטול או בקשה להישפט דרך פורטל הרשות. לפי סעיף 229 לחוק סדר הדין הפלילי: בקשה לביטול — תוך 30 יום מיום קבלת הדוח; בקשה להישפט — תוך 90 יום. המועדים המחייבים מופיעים גם על גבי הדוח."
      : "חפשו באתר הרשות את 'בקשה לביטול דוח חניה' או את פורטל התשלומים שמופיע על גבי הדוח. לפי סעיף 229 לחוק סדר הדין הפלילי: בקשה לביטול — תוך 30 יום מיום קבלת הדוח; בקשה להישפט — תוך 90 יום. המועדים המחייבים מופיעים גם על גבי הדוח.",
  };
  return {
    authority,
    channels: [official, ...channels.filter((c) => c.id !== "data-gov-muni" && c.id !== known?.channel.id)],
  };
}
