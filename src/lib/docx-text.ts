/**
 * Plain text out of a Word (.docx) file, on the server, with no library: a
 * .docx is a zip; we find word/document.xml in the zip's central directory,
 * inflate it with the platform's DecompressionStream, and turn paragraphs
 * into lines. Enough for Claude to read the content; formatting is ignored.
 */

function u16(b: Uint8Array, o: number) { return b[o] | (b[o + 1] << 8); }
function u32(b: Uint8Array, o: number) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** The bytes of one file inside a zip, or null. Supports stored and deflated entries. */
export async function readZipEntry(zip: Uint8Array, name: string): Promise<Uint8Array | null> {
  // End of central directory: signature 0x06054b50, within the last 64KB.
  let eocd = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--) {
    if (u32(zip, i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) return null;
  const count = u16(zip, eocd + 10);
  let p = u32(zip, eocd + 16);
  for (let n = 0; n < count && p + 46 <= zip.length; n++) {
    if (u32(zip, p) !== 0x02014b50) return null;
    const method = u16(zip, p + 10);
    const compSize = u32(zip, p + 20);
    const nameLen = u16(zip, p + 28), extraLen = u16(zip, p + 30), commentLen = u16(zip, p + 32);
    const localOffset = u32(zip, p + 42);
    const entryName = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nameLen));
    if (entryName === name) {
      const lh = localOffset;
      if (u32(zip, lh) !== 0x04034b50) return null;
      const start = lh + 30 + u16(zip, lh + 26) + u16(zip, lh + 28);
      const raw = zip.subarray(start, start + compSize);
      if (method === 0) return raw;
      if (method === 8) return inflateRaw(raw);
      return null;
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  return null;
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Paragraphs → lines, tabs and breaks kept, tags and entities resolved. "" when the file is not a readable .docx. */
export async function docxToText(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const zip = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let xml: Uint8Array | null;
  try {
    xml = await readZipEntry(zip, "word/document.xml");
  } catch {
    return "";
  }
  if (!xml) return "";
  return new TextDecoder()
    .decode(xml)
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, k) => ENT[k])
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
