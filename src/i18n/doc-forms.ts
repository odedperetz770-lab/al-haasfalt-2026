/**
 * The Arabic labels that already exist for the agreement and letter forms
 * (documents-agreements-ar.ts, documents-letters-ar.ts), keyed by the field's Hebrew label and
 * option label instead of its field name, so the text-node swap in doc-ui.ts can use them.
 * Loaded on demand (dynamic import) only on the pages that have such a form.
 */
import { AGREEMENTS, type AgreementKind } from "../lib/documents-agreements.ts";
import { AR_FIELD_LABELS, AR_OPTION_LABELS } from "../lib/documents-agreements-ar.ts";
import { LETTERS, type LetterKind } from "../lib/documents-letters.ts";
import { AR_LETTER_FIELD_LABELS, AR_LETTER_OPTION_LABELS } from "../lib/documents-letters-ar.ts";

interface FieldLike {
  name: string;
  label: string;
  options?: Array<{ value: string; label: string }>;
}

function mapFields(
  fields: FieldLike[],
  labels: Record<string, string>,
  optionLabels: Record<string, string>,
  out: Record<string, string>,
  missing?: string[],
): void {
  for (const f of fields) {
    const ar = labels[f.name];
    if (ar) {
      if (!(f.label in out)) out[f.label] = ar;
    } else missing?.push(f.label);
    for (const o of f.options ?? []) {
      const oar = optionLabels[`${f.name}:${o.value}`];
      if (oar) {
        if (!(o.label in out)) out[o.label] = oar;
      } else missing?.push(o.label);
    }
  }
}

/**
 * Hebrew label -> Arabic label. With a kind: that form only; without: every agreement and letter form
 * (for the template pages, whose fields reuse the same Hebrew labels).
 * `missing` collects Hebrew labels that have no Arabic (used by the tests).
 */
export function formLabelDict(agreement?: AgreementKind, letter?: LetterKind, missing?: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  const all = !agreement && !letter;
  for (const k of Object.keys(AGREEMENTS) as AgreementKind[]) {
    if (all || k === agreement) mapFields(AGREEMENTS[k].fields, AR_FIELD_LABELS[k], AR_OPTION_LABELS, out, missing);
  }
  for (const k of Object.keys(LETTERS) as LetterKind[]) {
    if (all || k === letter) mapFields(LETTERS[k].fields, AR_LETTER_FIELD_LABELS[k], AR_LETTER_OPTION_LABELS, out, missing);
  }
  return out;
}
