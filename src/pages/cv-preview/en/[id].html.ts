/** en preview of every CV design with the fictional en sample CV (same renderer as the order pipeline). */
import type { APIRoute } from "astro";
import { SAMPLE_CV_EN } from "../../../data/cv-sample";
import { CV_TEMPLATE_CATALOG } from "../../../data/cv-template-catalog";
import { renderPreview } from "../[id].html";

export function getStaticPaths() {
  return CV_TEMPLATE_CATALOG.map((t) => ({ params: { id: t.id } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(renderPreview(String(params.id), SAMPLE_CV_EN), { headers: { "Content-Type": "text/html; charset=utf-8" } });
