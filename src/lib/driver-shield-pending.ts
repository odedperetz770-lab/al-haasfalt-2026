/**
 * X3 stage 5 flag for the driver shield (מגן נהג): the OCR status line, the three routes chooser,
 * points radar, grounds and deadlines, and the "section_change" request type.
 * Oded approved the wording on 30.10.2026 (15:23), so it is on. The radar, grounds and deadlines
 * still render only for legal facts marked verified: true in legal-facts.json.
 * Setting this back to false hides them, drops section_change on the server and makes
 * /api/driver-shield/ocr-preview return 404.
 */
export const DRIVER_SHIELD_STAGE5_LIVE: boolean = true;

/**
 * X4 stage 8 flag: the "driver_transfer" route (move the report to the driver who actually drove),
 * for fleet owners and employers. Hidden until Oded approves the letter wording in
 * src/content/disclaimers.ts (DRIVER_TRANSFER_COPY). While false the page does not offer it and the
 * server drops it (it reads as a plain cancel request) together with the driver fields.
 */
export const DRIVER_TRANSFER_LIVE: boolean = false;
