import { resolveAppealChannels } from "./driver-shield-authorities.ts";
import { buildDriverShieldLetterHtml } from "./driver-shield-report.ts";
import { draftDriverAppealLetter } from "./driver-shield-letter.ts";
import { knowledgeAppendixHtml } from "./knowledge-report.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const tlv = resolveAppealChannels({ ticketType: "municipal", authorityHint: "עיריית תל אביב" });
assert(tlv.some((c) => c.url.includes("tel-aviv")), "tlv portal");
assert(tlv.every((c) => !c.mailto), "no invented municipal mailto");

const rishon = resolveAppealChannels({ ticketType: "municipal", authorityHint: "ראשון לציון" });
assert(rishon.some((c) => /rishonlezion/i.test(c.url)), "rishon portal");

const police = resolveAppealChannels({ ticketType: "police" });
assert(police.some((c) => c.url.includes("appeal_traffic_report")), "gov police appeal");
assert(police.some((c) => c.url.includes("kolzchut.org.il")), "who-to-file Kol Zchut");

const letter = draftDriverAppealLetter({
  name: "בדיקה",
  analysis: {
    ticket_number: "123",
    ticket_type: "municipal",
    issuing_authority: "עיריית תל אביב",
    incident_date: "",
    incident_time: "",
    incident_location: "",
    offense_type: "חניה",
    penalty_amount: 100,
    points_assigned: 0,
    measuring_device: "",
    measured_speed: 0,
    allowed_speed: 0,
    officer_name: "",
    officer_id: "",
    ticket_description: "",
    procedural_flaws: [],
  },
});
const html = buildDriverShieldLetterHtml({
  name: "בדיקה",
  letter,
  channels: tlv,
  extraHits: ["סריקת data.gov.il"],
  ticketType: "municipal",
});
assert(html.includes("מאגר הידע"), "knowledge in letter");
assert(html.includes("איך להגיש בפועל"), "self-submit how-to section present");
assert(html.includes("ההגשה בפועל היא באחריותכם"), "honest self-submit framing, no system-send option");
assert(knowledgeAppendixHtml("driver-shield").includes("פקודת"), "driver pack");

console.log("driver-shield-report tests passed");

// Official-list matching (pure part; the live fetch is exercised in production).
import { matchOfficialAuthority } from "./driver-shield-authorities.ts";
const officialSample = [
  { code: 6900, name: "כפר סבא", longName: "עיריית כפר סבא", type: "עירייה", district: "המרכז" },
  { code: 5000, name: "תל אביב -יפו", longName: "עיריית תל אביב-יפו", type: "עירייה", district: "תל אביב" },
  { code: 69, name: "גזר", longName: "מועצה אזורית גזר", type: "מועצה אזורית", district: "המרכז" },
];
assert(matchOfficialAuthority("עירית כפר-סבא", officialSample)?.code === 6900, "kfar saba from ticket spelling");
assert(matchOfficialAuthority("עיריית תל אביב-יפו", officialSample)?.code === 5000, "tlv hyphenated");
assert(matchOfficialAuthority("מועצה אזורית גזר", officialSample)?.code === 69, "regional council");
assert(matchOfficialAuthority("xyz", officialSample) === null, "no false match");

// Long source / portal URLs must wrap, not widen the letter page on a phone.
assert(buildDriverShieldLetterHtml({ name: "א", letter: "x", channels: [], pointsNote: "", extraHits: [], ticketType: "police", requestType: "cancel" } as never).includes("overflow-wrap:anywhere"), "letter page wraps long URLs");
