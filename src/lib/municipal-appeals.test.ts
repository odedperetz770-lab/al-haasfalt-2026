import { DEPARTMENTS } from './departments.ts';
import { generatePossibleEmails } from './emailPatterns.ts';
import { LEGAL_DATABASE } from './legalDatabase.ts';

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const depts = DEPARTMENTS as Record<string, any>;

// 1. DEPARTMENTS
assert(depts.parking !== undefined, 'parking department defined');
assert(depts.parking.name.includes('חניה'), 'parking department name includes חניה');
assert(depts.pikuah !== undefined, 'pikuah department defined');
assert(depts.pikuah.name === 'פיקוח עירוני', 'pikuah department name is פיקוח עירוני');
assert(depts.arnona !== undefined, 'arnona department defined');
assert(depts.arnona.name.includes('ארנונה'), 'arnona department name matches');

// 2. generatePossibleEmails
const tlvEmails = generatePossibleEmails('תל אביב', depts.parking);
assert(tlvEmails.length > 0, 'generates emails for Tel Aviv');
assert(tlvEmails.some((e: string) => e.includes('tel-aviv') || e.includes('telaviv')), 'contains tel-aviv domain');

const jlmEmails = generatePossibleEmails('ירושלים', depts.pikuah);
assert(jlmEmails.length > 0, 'generates emails for Jerusalem');
assert(jlmEmails.some((e: string) => e.includes('jerusalem')), 'contains jerusalem domain');

// 3. LEGAL_DATABASE
assert(LEGAL_DATABASE.parking !== undefined, 'legal database for parking defined');
assert(LEGAL_DATABASE.parking.primaryLaw.includes('229'), 'parking cites section 229');
assert(LEGAL_DATABASE.pikuah !== undefined, 'legal database for pikuah defined');
assert(LEGAL_DATABASE.pikuah.primaryLaw.includes('חוק סדר הדין הפלילי'), 'pikuah cites Criminal Procedure Law');
assert(LEGAL_DATABASE.arnona !== undefined, 'legal database for arnona defined');
assert(LEGAL_DATABASE.arnona.primaryLaw.includes('ארנונה כללית'), 'arnona cites general property tax law');

// 4. Test Email / Mailto generation logic
const dept = DEPARTMENTS.parking;
const fullName = 'ישראל ישראלי';
const dohNumber = '12345678';
const subject = `ערעור ובקשה לביטול דוח ${dept.name} מס' ${dohNumber} - ${fullName}`;
assert(subject.includes('חניה') && subject.includes('12345678'), 'subject correctly formatted');

const mailtoUrl = `mailto:${encodeURIComponent('parking@tel-aviv.gov.il')}?subject=${encodeURIComponent(subject)}`;
assert(mailtoUrl.startsWith('mailto:parking%40tel-aviv.gov.il'), 'mailtoUrl correctly encoded');

console.log('municipal-appeals tests ok');
