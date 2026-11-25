import { COMMUNICATION_LABELS } from "../customer-communication/rules";
import type { GmailLabelMapping } from "./models";

export const ASPHALT_LABEL_ROOT = "Asphalt";
export const requiredGmailLabels = () => COMMUNICATION_LABELS.map((label) => ({ internalLabelId: label.id, displayName: `${ASPHALT_LABEL_ROOT}/${label.displayNameHe}` }));

export function planLabelReconciliation(input: { connectionId: string; existing: Array<{ id: string; name: string }>; mappings: GmailLabelMapping[]; now: string }) {
  const byName = new Map(input.existing.map((label) => [label.name, label.id]));
  const byInternal = new Map(input.mappings.map((mapping) => [mapping.internalLabelId, mapping]));
  const create: Array<{ internalLabelId: string; displayName: string }> = [];
  const resolved: GmailLabelMapping[] = [];
  for (const required of requiredGmailLabels()) {
    const mapped = byInternal.get(required.internalLabelId);
    const providerId = mapped?.gmailLabelId ?? byName.get(required.displayName);
    if (!providerId) create.push(required);
    else resolved.push({ connectionId: input.connectionId, internalLabelId: required.internalLabelId, gmailLabelId: providerId, gmailDisplayName: required.displayName, createdAt: mapped?.createdAt ?? input.now, updatedAt: input.now });
  }
  return { create, resolved };
}

export function mapInternalLabels(ids: readonly string[], mappings: readonly GmailLabelMapping[]): { providerLabelIds: string[]; missing: string[] } {
  const map = new Map(mappings.map((m) => [m.internalLabelId, m.gmailLabelId]));
  return { providerLabelIds: ids.flatMap((id) => map.get(id) ? [map.get(id)!] : []), missing: ids.filter((id) => !map.has(id)) };
}
