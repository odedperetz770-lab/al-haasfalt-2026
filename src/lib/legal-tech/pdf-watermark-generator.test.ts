import { handleStreamPdfPreview, handleGenerateLegalPdfRequest } from "./pdf-watermark-generator";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const payload = JSON.stringify({ documentTitle: "טיוטה", plaintiffName: "דני כהן", defendantName: "חברה בע\"מ", claimAmountIls: 5000, bodyText: "פרטים אישיים" });

// Previews carry the customer's names and amounts: never public/edge cached.
const preview = await handleStreamPdfPreview(new Request("https://al-haasfalt.com/api/legal-tech/preview-pdf", { method: "POST", body: payload }));
assert(preview.status === 200, `preview should render, got ${preview.status}`);
assert(preview.headers.get("Cache-Control") === "private, no-store", `preview cache header: ${preview.headers.get("Cache-Control")}`);

const full = await handleGenerateLegalPdfRequest(new Request("https://al-haasfalt.com/api/legal-tech/generate-pdf", { method: "POST", body: payload }));
assert(full.status === 200, `generate should render, got ${full.status}`);
assert(full.headers.get("Cache-Control") === "private, no-store", `generate cache header: ${full.headers.get("Cache-Control")}`);

console.log("pdf-watermark-generator: ok");
