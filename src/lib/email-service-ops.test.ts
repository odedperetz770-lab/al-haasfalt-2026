import assert from "node:assert/strict";
import { EmailService } from "./email-service.ts";

const fallback = EmailService.adminEmail();
assert.equal(fallback, EmailService.ADMIN_EMAIL, "default when OPS_EMAIL is unset");
EmailService.useEnv({ OPS_EMAIL: "ops@example.com" });
assert.equal(EmailService.adminEmail(), "ops@example.com", "OPS_EMAIL wins");
EmailService.useEnv({ OPS_EMAIL: "not an email" });
assert.equal(EmailService.adminEmail(), fallback, "invalid value ignored");
EmailService.useEnv(undefined);
assert.equal(EmailService.adminEmail(), fallback);
