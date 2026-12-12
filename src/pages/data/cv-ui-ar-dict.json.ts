import type { APIRoute } from "astro";
import cvDict from "../../data/cv-ui-ar.json";
import chromeDict from "../../data/site-chrome-ar.json";
import { withEmojiFreeKeys } from "../../lib/ar-dict";

export const GET: APIRoute = () => {
  const dict = withEmojiFreeKeys({ ...chromeDict, ...cvDict });
  return new Response(JSON.stringify(dict), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
};
