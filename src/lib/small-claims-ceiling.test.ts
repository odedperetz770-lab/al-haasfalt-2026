import assert from "node:assert/strict";
import { smallClaimsCeilingShekels, smallClaimsFeePhrase, smallClaimsDefenseDaysText } from "./small-claims-ceiling.ts";

assert.equal(smallClaimsCeilingShekels(), `${(39900).toLocaleString("he-IL")} ₪`);
assert.equal(smallClaimsFeePhrase(), "1% מסכום התביעה (מינימום 50 ₪)");
assert.equal(smallClaimsDefenseDaysText(), "30 יום");
