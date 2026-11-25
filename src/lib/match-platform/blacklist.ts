const STRIP = /[.,'"״׳]/g;
const COMPANY_SUFFIX =
  /\b(בע["״]?מ|ltd|inc|llc|co|company|חברה|שותפות|ע[\.]?מ)\b/gi;

export function normalizeEmployerName(value: string): string {
  return value
    .replace(COMPANY_SUFFIX, " ")
    .replace(STRIP, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function namesConflict(a: string, b: string): boolean {
  const left = normalizeEmployerName(a);
  const right = normalizeEmployerName(b);
  if (!left || !right) return false;
  if (left === right) return true;
  if (left.length >= 4 && right.includes(left)) return true;
  if (right.length >= 4 && left.includes(right)) return true;
  return false;
}
