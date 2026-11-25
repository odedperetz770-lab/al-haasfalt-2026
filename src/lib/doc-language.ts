/** The language a customer chose for their document: Hebrew, Arabic, or both (Hebrew, then Arabic). */
export type DocumentLanguage = "he" | "ar" | "bi";

export function parseDocumentLanguage(value: unknown): DocumentLanguage {
  const v = typeof value === "string" ? value.trim() : "";
  return v === "ar" || v === "bi" ? v : "he";
}
