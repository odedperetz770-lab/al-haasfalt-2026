import assert from "node:assert/strict";
import { garbledBlock, looksGarbled } from "./garbled-text.ts";

for (const bad of ["\\גAFD", "\\ADשג", "asdשדג fgדכע", "אאאאאאא", "....", "123 456", "םגכדע ןכעגד ץגכד", "מכירות"]) assert.ok(looksGarbled(bad), bad);
for (const good of [
  "להישאר בתפקיד או לעבור לחברה אחרת",
  "לקבל את ההצעה",
  "להטמיע CRM חדש, ולעבוד בSAP עם הצוות",
  "Stay in my job or open a business",
  "שכר 18,000 ₪ + רכב; מול עמלות של 3%",
  "חוזה ל-12 חודשים. המנהל לחץ עליי להחליט עד יום ה׳",
]) assert.ok(!looksGarbled(good), good);

const full = "מהלך: מעבר עבודה\n\nהחלטה ומטרה: לעבור לניהול אזור הצפון\n\nאפשרויות שעל הפרק:\n\\גAFD";
assert.equal(garbledBlock(full, ["החלטה ומטרה", "אפשרויות שעל הפרק"]), "אפשרויות שעל הפרק");
assert.equal(garbledBlock(full.replace("\\גAFD", "להישאר או לעבור"), ["החלטה ומטרה", "אפשרויות שעל הפרק"]), null);
console.log("garbled text: ok");
