/**
 * Is this text readable? Used before payment (crossroads form) and when a request is stored, so the report never quotes
 * broken characters or random typing back to the customer. Deliberately strict: a typo or slang is not "garbled".
 */
const KEYBOARD_RUNS = ["שדגכעיחלך", "קראטוןםפ", "זסבהנמצתץ", "qwertyuiop", "asdfghjkl", "zxcvbnm"];

function keyboardRun(word: string): boolean {
  for (const row of KEYBOARD_RUNS) {
    for (let i = 0; i + 5 <= row.length; i++) if (word.includes(row.slice(i, i + 5))) return true;
  }
  return false;
}

export function isGarbled(value: string): boolean {
  const text = (value || "").trim();
  if (!text) return false;
  // Broken encoding: the replacement character, question marks instead of letters, Hebrew read as Latin-1 ("×©×œ×•×").
  if (/\uFFFD/.test(text) || /\?{4,}/.test(text) || /(?:[×Ã][\u0080-\u00BF\u0152-\u2122]){2,}/.test(text)) return true;
  const words = text.toLowerCase().split(/[^\u05D0-\u05EA\u0620-\u064Aa-z]+/).filter(Boolean);
  if (!words.length) return !/\d/.test(text);
  const odd = words.filter((w) =>
    /(.)\1{4,}/.test(w) || keyboardRun(w) || w.length > 24
    || /[םןץףך][א-ת]/.test(w) && w.length > 5
    || /^[bcdfghjklmnpqrstvwxz]{6,}$/.test(w),
  );
  return odd.length * 2 >= words.length;
}

/** The labelled blocks of the crossroads text ("ידוע וחסר: ...") without the optional ones that cannot be read. */
export function dropGarbledBlocks(text: string): string {
  return text
    .split(/\n{2,}/)
    .filter((block) => {
      const answer = block.replace(/^[^:\n]{2,40}:\s*/, "");
      return !isGarbled(answer);
    })
    .join("\n\n");
}
