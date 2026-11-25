// Magic-byte upload validation - the declared MIME type (file.type) is
// entirely client-supplied and spoofable; this inspects the actual file
// bytes so a renamed/relabeled file can't pass as a PDF or DOCX. Additive
// only - CV Polish's ACCEPTED_FILE_TYPES (cv-polish-config.ts) stays the
// single source of truth for which types are allowed at all; this only
// confirms the bytes actually match what was declared.
export type UploadSecurityDecision = "ACCEPT" | "REJECT" | "NEEDS_REVIEW";

export type DetectedUploadType =
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "application/msword"
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/heic"
  | "audio/mpeg"
  | "audio/wav"
  | "audio/mp4"
  | "audio/webm"
  | "audio/ogg"
  | "video/mp4"
  | "video/webm"
  | "video/quicktime"
  | "text/plain";

export interface UploadSecurityResult {
  decision: UploadSecurityDecision;
  code: string;
  normalizedFilename: string;
  detectedType?: DetectedUploadType;
}

const PDF = "application/pdf" as const;
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document" as const;
const DOC = "application/msword" as const;

const EXT_TO_MIME: Record<string, DetectedUploadType> = {
  pdf: PDF,
  docx: DOCX,
  doc: DOC,
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heic",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
  webm: "audio/webm",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  mp4: "video/mp4",
  mov: "video/quicktime",
  txt: "text/plain",
};

const DECLARED_ALIASES: Record<string, DetectedUploadType> = {
  "application/pdf": PDF,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": DOCX,
  "application/msword": DOC,
  "image/jpeg": "image/jpeg",
  "image/jpg": "image/jpeg",
  "image/pjpeg": "image/jpeg",
  "image/png": "image/png",
  "image/webp": "image/webp",
  "image/heic": "image/heic",
  "image/heif": "image/heic",
  "audio/mpeg": "audio/mpeg",
  "audio/mp3": "audio/mpeg",
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/mp4": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/m4a": "audio/mp4",
  "audio/aac": "audio/mp4",
  "audio/webm": "audio/webm",
  "audio/ogg": "audio/ogg",
  "application/ogg": "audio/ogg",
  "video/mp4": "video/mp4",
  "video/webm": "video/webm",
  "video/quicktime": "video/quicktime",
  "text/plain": "text/plain",
};

export function normalizeUploadFilename(name: string): string {
  return name
    .normalize("NFKC")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[\x5c/:*?"<>|]/g, "_")
    .trim()
    .slice(0, 160);
}

export function extensionOf(filename: string): string {
  const lower = filename.toLowerCase();
  const dot = lower.lastIndexOf(".");
  if (dot < 0 || dot === lower.length - 1) return "";
  return lower.slice(dot + 1);
}

export function mimeFromFilename(filename: string): DetectedUploadType | undefined {
  return EXT_TO_MIME[extensionOf(filename)];
}

export function normalizeDeclaredMime(declaredType: string): DetectedUploadType | undefined {
  const raw = (declaredType || "").split(";")[0].trim().toLowerCase();
  if (!raw) return undefined;
  return DECLARED_ALIASES[raw];
}

export function isAudioMime(mime: string, filename = ""): boolean {
  if (mime.startsWith("audio/")) return true;
  return /^(mp3|wav|m4a|ogg|oga)$/i.test(extensionOf(filename));
}

export function isImageMime(mime: string, filename = ""): boolean {
  if (mime.startsWith("image/")) return true;
  return /^(jpe?g|png|webp|heic|heif)$/i.test(extensionOf(filename));
}

function asciiAt(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.slice(start, start + length));
}

function detectSignature(bytes: Uint8Array): DetectedUploadType | undefined {
  if (bytes.length >= 5 && asciiAt(bytes, 0, 5) === "%PDF-") return PDF;

  const isZip =
    bytes.length >= 4 &&
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    [0x03, 0x05, 0x07].includes(bytes[2]) &&
    [0x04, 0x06, 0x08].includes(bytes[3]);
  if (isZip) return DOCX;

  if (bytes.length >= 8 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
    return DOC;
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (bytes.length >= 12 && asciiAt(bytes, 0, 4) === "RIFF" && asciiAt(bytes, 8, 4) === "WEBP") return "image/webp";
  if (bytes.length >= 12 && asciiAt(bytes, 4, 4) === "ftyp") {
    const brand = asciiAt(bytes, 8, 4).toLowerCase();
    if (["heic", "heix", "heif", "mif1"].includes(brand)) return "image/heic";
    if (brand === "m4a " || brand.startsWith("m4a")) return "audio/mp4";
    if (brand === "qt  ") return "video/quicktime";
    return "video/mp4";
  }

  if (bytes.length >= 12 && asciiAt(bytes, 0, 4) === "RIFF" && asciiAt(bytes, 8, 4) === "WAVE") return "audio/wav";
  if (bytes.length >= 3 && asciiAt(bytes, 0, 3) === "ID3") return "audio/mpeg";
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return "audio/mpeg";
  if (bytes.length >= 4 && asciiAt(bytes, 0, 4) === "OggS") return "audio/ogg";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "audio/webm";
  }

  return undefined;
}

export function inspectUpload(input: {
  filename: string;
  declaredType: string;
  bytes: Uint8Array;
  maxBytes: number;
}): UploadSecurityResult {
  const normalizedFilename = normalizeUploadFilename(input.filename);
  if (!normalizedFilename) return { decision: "REJECT", code: "INVALID_FILENAME", normalizedFilename };
  if (input.bytes.byteLength === 0) return { decision: "REJECT", code: "EMPTY_FILE", normalizedFilename };
  if (input.bytes.byteLength > input.maxBytes) return { decision: "REJECT", code: "FILE_TOO_LARGE", normalizedFilename };

  const ext = extensionOf(normalizedFilename);
  const expectedFromExt = EXT_TO_MIME[ext];
  if (!expectedFromExt) {
    return { decision: "REJECT", code: "INVALID_EXTENSION", normalizedFilename };
  }

  let detectedType = detectSignature(input.bytes);
  if (!detectedType && expectedFromExt === "text/plain") {
    if (input.bytes.length >= 2 && input.bytes[0] === 0x4d && input.bytes[1] === 0x5a) {
      return { decision: "REJECT", code: "SIGNATURE_MISMATCH", normalizedFilename };
    }
    detectedType = "text/plain";
  }
  if (!detectedType) return { decision: "REJECT", code: "SIGNATURE_MISMATCH", normalizedFilename };

  const declared = normalizeDeclaredMime(input.declaredType);

  // .webm is both audio and video; accept either container against the EBML signature.
  const webmOk =
    detectedType === "audio/webm" &&
    (expectedFromExt === "audio/webm" || expectedFromExt === "video/webm" || declared === "video/webm" || declared === "audio/webm");

  // ftyp-based MP4/M4A: audio .m4a vs video .mp4 share a family.
  const mp4Family =
    (detectedType === "audio/mp4" || detectedType === "video/mp4" || detectedType === "video/quicktime") &&
    (expectedFromExt === "audio/mp4" || expectedFromExt === "video/mp4" || expectedFromExt === "video/quicktime");

  const typeAligned =
    detectedType === expectedFromExt ||
    webmOk ||
    mp4Family ||
    (detectedType === "image/heic" && expectedFromExt === "image/heic") ||
    (detectedType === "text/plain" && expectedFromExt === "text/plain");

  if (!typeAligned) {
    return { decision: "REJECT", code: "TYPE_MISMATCH", normalizedFilename, detectedType };
  }

  if (declared && declared !== detectedType && !(webmOk && (declared === "audio/webm" || declared === "video/webm")) && !(mp4Family && (declared === "audio/mp4" || declared === "video/mp4" || declared === "video/quicktime" || declared === "audio/mpeg"))) {
    // Empty/unknown declared type is common on mobile; only reject a *conflicting* declared type.
    const declaredFamilyOk =
      (declared.startsWith("image/") && detectedType.startsWith("image/")) ||
      (declared.startsWith("audio/") && (detectedType.startsWith("audio/") || detectedType === "video/mp4")) ||
      (declared.startsWith("video/") && (detectedType.startsWith("video/") || detectedType === "audio/webm"));
    if (!declaredFamilyOk) {
      return { decision: "REJECT", code: "TYPE_MISMATCH", normalizedFilename, detectedType };
    }
  }

  if (detectedType === DOCX) return { decision: "NEEDS_REVIEW", code: "DOCX_CONTAINER_REQUIRES_SAFE_PARSER", normalizedFilename, detectedType };
  if (detectedType === DOC) return { decision: "NEEDS_REVIEW", code: "DOC_OLE_REQUIRES_SAFE_PARSER", normalizedFilename, detectedType };
  if (detectedType === "text/plain") return { decision: "NEEDS_REVIEW", code: "TEXT_NO_MAGIC_BYTES", normalizedFilename, detectedType };
  if (detectedType === "image/heic") return { decision: "NEEDS_REVIEW", code: "HEIC_STORED_NOT_SENT_TO_GEMINI", normalizedFilename, detectedType };

  return { decision: "ACCEPT", code: "SIGNATURE_VALID", normalizedFilename, detectedType };
}
