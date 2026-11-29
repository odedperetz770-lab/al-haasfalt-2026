import type { APIRoute } from "astro";
import { assistantCatalog } from "../lib/ai-agents/site-catalog";

export const GET: APIRoute = () =>
  new Response(JSON.stringify(assistantCatalog()), {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
