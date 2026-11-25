import {
  AFTER_LOGIN_KEY,
  classifyGatedClick,
  isGatedHash,
  mergeIntent,
  parseAfterLogin,
  pathsMatch,
  serializeAfterLogin,
} from "./after-login.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(AFTER_LOGIN_KEY === "afterLogin", "sessionStorage key is afterLogin");
assert(isGatedHash("upload-section"), "hero upload hash is gated");
assert(isGatedHash("agent-unlock"), "database unlock hash is gated");
assert(isGatedHash("cv-polish-form"), "cv form hash is gated");
assert(!isGatedHash("employers"), "unrelated hash is not gated");

const buy = classifyGatedClick({
  href: "#agent-unlock",
  id: "",
  className: "buy-region-btn",
  hasGatedAttr: false,
  isProcessJump: false,
  dataTrack: null,
  dataRegion: "center",
  dataAction: null,
});
assert(buy.gated, "30₪ region buy is gated");
assert(buy.intent.region === "center", "buy stores region");
assert(buy.intent.action === "unlock", "buy intent is unlock");

const jump = classifyGatedClick({
  href: "#upload-section",
  id: "",
  className: "",
  hasGatedAttr: false,
  isProcessJump: true,
  dataTrack: null,
  dataRegion: null,
  dataAction: null,
});
assert(jump.gated, "ProcessSteps jump is gated");
assert(jump.intent.hash === "upload-section", "jump keeps hash");

const hero = classifyGatedClick({
  href: "#upload-section",
  id: "",
  className: "btn-lift",
  hasGatedAttr: true,
  isProcessJump: false,
  dataTrack: null,
  dataRegion: null,
  dataAction: null,
});
assert(hero.gated, "hero CTA is gated");

const track = classifyGatedClick({
  href: null,
  id: "",
  className: "track-card",
  hasGatedAttr: false,
  isProcessJump: false,
  dataTrack: "municipal",
  dataRegion: null,
  dataAction: null,
});
assert(track.gated, "driver-shield track card is gated");
assert(track.intent.track === "municipal", "track stores police vs muni");

const join = classifyGatedClick({
  href: null,
  id: "open-join-db-btn",
  className: "",
  hasGatedAttr: false,
  isProcessJump: false,
  dataTrack: null,
  dataRegion: null,
  dataAction: null,
});
assert(join.gated && join.intent.action === "join-map", "join-map button is gated");

const parsed = parseAfterLogin(
  serializeAfterLogin(mergeIntent("/database/", { region: "north", hash: "agent-unlock", action: "unlock" })),
);
assert(parsed?.path === "/database/", "roundtrip path");
assert(parsed?.region === "north", "roundtrip region");
assert(pathsMatch("/database/", "/database"), "path slash match");
assert(parseAfterLogin("not-json") === null, "bad json is ignored");
assert(parseAfterLogin('{"path":"https://evil"}') === null, "reject non-relative path");

console.log("after-login tests ok");
