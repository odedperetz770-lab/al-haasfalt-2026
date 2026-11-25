import { DELIVERY_DOC_PATH, decorateDeliveryDocument } from "./delivery-document.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

const token = "a".repeat(64);
assert(DELIVERY_DOC_PATH.test(`/small-claim-filing/report/${token}`), "small claim report is a delivery doc");
assert(DELIVERY_DOC_PATH.test(`/driver-shield/letter/${token}`), "driver shield letter is a delivery doc");
assert(!DELIVERY_DOC_PATH.test(`/admin/requests/${token}`), "admin pages are not delivery docs");

const page = `<!doctype html><html lang="he" dir="rtl"><head><script>x()</script></head><body><h1>כתב תביעה</h1></body></html>`;
const html = (status = 200) => new Response(page, { status, headers: { "Content-Type": "text/html; charset=utf-8" } });

const withBar = await (await decorateDeliveryDocument(html(), false, `/small-claim-filing/report/${token}`)).text();
assert(withBar.includes("?format=pdf") && withBar.includes("?format=docx") && withBar.includes("window.print()"), "toolbar injected");
assert(withBar.indexOf("ah-doc-bar") > withBar.indexOf("<body"), "toolbar sits inside body");
assert(withBar.includes(`/small-claim-filing/report/${token}/exhibits`), "claim pages link the exhibits bundle");
const letterBar = await (await decorateDeliveryDocument(html(), false, `/driver-shield/letter/${token}`)).text();
assert(!letterBar.includes("/exhibits"), "no exhibits link outside claims/defense");

const word = await decorateDeliveryDocument(html(), true, `/small-claim-filing/report/${token}`);
assert(word.headers.get("Content-Type")?.startsWith("application/msword"), "word content type");
assert(/attachment; filename="al-haasfalt-small-claim-filing\.doc"/.test(word.headers.get("Content-Disposition") ?? ""), "word filename");
const wordText = await word.text();
assert(!wordText.includes("<script"), "scripts stripped from word export");
assert(wordText.includes('dir="rtl"') && wordText.includes("כתב תביעה"), "rtl content kept");

const pending = await decorateDeliveryDocument(html(202), true, `/small-claim-filing/report/${token}`);
assert(pending.status === 202 && !(pending.headers.get("Content-Type") ?? "").includes("msword"), "pending page untouched");

console.log("delivery-document tests passed");
