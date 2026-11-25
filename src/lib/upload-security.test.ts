import { inspectUpload } from "./upload-security.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

function pdfBytes(): Uint8Array {
  const s = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n";
  return new TextEncoder().encode(s);
}

function jpegBytes(): Uint8Array {
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00]);
}

function pngBytes(): Uint8Array {
  return new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
}

function mp3Bytes(): Uint8Array {
  const id3 = new TextEncoder().encode("ID3");
  const rest = new Uint8Array(16);
  const out = new Uint8Array(id3.length + rest.length);
  out.set(id3, 0);
  out.set(rest, id3.length);
  return out;
}

function wavBytes(): Uint8Array {
  const out = new Uint8Array(16);
  out.set(new TextEncoder().encode("RIFF"), 0);
  out.set(new TextEncoder().encode("WAVE"), 8);
  return out;
}

const pdf = inspectUpload({
  filename: "contract.pdf",
  declaredType: "application/pdf",
  bytes: pdfBytes(),
  maxBytes: 1024 * 1024,
});
assert(pdf.decision === "ACCEPT" && pdf.detectedType === "application/pdf", "pdf still accepted");

const jpeg = inspectUpload({
  filename: "screenshot.whatsapp.jpg",
  declaredType: "image/jpeg",
  bytes: jpegBytes(),
  maxBytes: 1024 * 1024,
});
assert(jpeg.decision === "ACCEPT" && jpeg.detectedType === "image/jpeg", `jpeg must persist, got ${jpeg.decision} ${jpeg.code}`);

const pngEmptyType = inspectUpload({
  filename: "chat.png",
  declaredType: "",
  bytes: pngBytes(),
  maxBytes: 1024 * 1024,
});
assert(pngEmptyType.decision === "ACCEPT", `png with empty MIME, got ${pngEmptyType.decision} ${pngEmptyType.code}`);

const mp3 = inspectUpload({
  filename: "siha.mp3",
  declaredType: "audio/mpeg",
  bytes: mp3Bytes(),
  maxBytes: 1024 * 1024,
});
assert(mp3.decision === "ACCEPT" && mp3.detectedType === "audio/mpeg", `mp3 must persist, got ${mp3.decision} ${mp3.code}`);

const wav = inspectUpload({
  filename: "call.wav",
  declaredType: "audio/wav",
  bytes: wavBytes(),
  maxBytes: 1024 * 1024,
});
assert(wav.decision === "ACCEPT", `wav must persist, got ${wav.decision} ${wav.code}`);

const spoof = inspectUpload({
  filename: "cv.pdf",
  declaredType: "application/pdf",
  bytes: jpegBytes(),
  maxBytes: 1024 * 1024,
});
assert(spoof.decision === "REJECT", "jpeg labeled as pdf must reject");

const txt = inspectUpload({
  filename: "protocol.txt",
  declaredType: "text/plain",
  bytes: new TextEncoder().encode("תמלול ידני"),
  maxBytes: 1024 * 1024,
});
assert(txt.decision === "NEEDS_REVIEW", `txt stored for review, got ${txt.decision} ${txt.code}`);

console.log("upload-security tests passed");
