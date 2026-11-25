// One entry per core service (see svc-*.mjs): run(session, rec, fixtures) drives the real UI; api(fixtures) checks the HTTP contract.
import { cvCustom } from "./svc-cv-custom.mjs";
import { cvPolish } from "./svc-cv-polish.mjs";
import { smallClaim } from "./svc-small-claim.mjs";
import { driverShield } from "./svc-driver-shield.mjs";
import { goready } from "./svc-goready.mjs";
import { cvFiles } from "./svc-cv-files.mjs";

export const services = [cvCustom, cvPolish, smallClaim, driverShield, goready, cvFiles];
