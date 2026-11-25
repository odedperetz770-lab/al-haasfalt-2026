// Local-only helper for scripts/make-share-photos.mjs (run with wrangler dev, never deployed):
// GET /?p=<prompt> -> FLUX image; POST <jpeg> -> Llama 3.2 vision "is there text?" answer.
export default {
  async fetch(req, env) {
    if (req.method === "POST") {
      const bytes = new Uint8Array(await req.arrayBuffer());
      const out = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
        image: Array.from(bytes),
        max_tokens: 20,
        prompt: "Look carefully at signs, packaging, labels and screens. Is there any readable or pseudo text, letters or logos anywhere in this image? Reply with YES or NO first, then name where.",
      });
      return Response.json(out);
    }
    const out = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt: new URL(req.url).searchParams.get("p") || "", steps: 4 });
    return new Response(Uint8Array.from(atob(out.image), (c) => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg" } });
  },
};
