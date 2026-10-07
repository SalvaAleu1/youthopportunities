import { getStore } from "@netlify/blobs";
import { canvaFetch } from "./_canva.mjs";

const GRAPHICS_STORE = "youth-opportunities-graphics";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  try {
    const { design_id, opportunity_id } = await req.json();
    if (!design_id || !opportunity_id) {
      return Response.json({ error: "design_id and opportunity_id are required" }, { status: 400 });
    }

    const start = await canvaFetch("/exports", {
      method: "POST",
      body: JSON.stringify({
        design_id,
        format: { type: "png", pages: [1], lossless: true, transparent_background: false }
      })
    });
    const started = await start.json().catch(() => ({}));
    if (!start.ok || !started?.job?.id) {
      return Response.json({ error: "Canva export could not start", details: started }, { status: 502 });
    }

    let job = started.job;
    for (let attempt = 0; attempt < 12 && job.status === "in_progress"; attempt++) {
      await sleep(1500);
      const poll = await canvaFetch(`/exports/${encodeURIComponent(job.id)}`);
      const result = await poll.json().catch(() => ({}));
      if (!poll.ok) return Response.json({ error: "Canva export polling failed", details: result }, { status: 502 });
      job = result.job || job;
    }

    if (job.status !== "success" || !job.urls?.[0]) {
      return Response.json({ error: "Canva export did not complete", job }, { status: 502 });
    }

    const imageRes = await fetch(job.urls[0]);
    if (!imageRes.ok) return Response.json({ error: "Exported PNG download failed" }, { status: 502 });
    const bytes = await imageRes.arrayBuffer();

    const key = `${String(opportunity_id).replace(/[^a-zA-Z0-9_-]/g, "")}.png`;
    const store = getStore(GRAPHICS_STORE);
    await store.set(key, bytes);

    const publicUrl = new URL(`/graphics/${key}`, req.url).toString();
    return Response.json({ ok: true, design_id, export_job_id: job.id, graphic_url: publicUrl });
  } catch (error) {
    console.error("Canva export/store failed", error);
    return Response.json({ error: "Canva export/store failed", message: error?.message || "Unknown error" }, { status: 500 });
  }
};

export const config = { path: "/api/canva/export" };
