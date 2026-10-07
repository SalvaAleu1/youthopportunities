import { canvaFetch } from "./_canva.mjs";

const TEMPLATE_ID = "DAHXPxkp9T4";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default async (req) => {
  try {
    const body = {
      brand_template_id: TEMPLATE_ID,
      data: {
        TITLE: { type: "text", text: "2027 Mo Ibrahim Foundation Leadership Fellowship" },
        ORGANIZATION: { type: "text", text: "African Development Bank / Mo Ibrahim Foundation" },
        CATEGORY: { type: "text", text: "Fellowship" },
        FUNDING: { type: "text", text: "12-month funded leadership fellowship" },
        DEADLINE: { type: "text", text: "20 November 2026" },
        WEBSITE: { type: "text", text: "youthopp.yifoss.org" }
      },
      title: "Mo Ibrahim Foundation Leadership Fellowship 2027"
    };
    const start = await canvaFetch("/autofills", { method: "POST", body: JSON.stringify(body) });
    const started = await start.json().catch(() => ({}));
    if (!start.ok || !started?.job?.id) return Response.json({ error: "Autofill could not start", details: started }, { status: 502 });
    let job = started.job;
    for (let i=0; i<15 && job.status === "in_progress"; i++) {
      await sleep(1200);
      const p = await canvaFetch(`/autofills/${encodeURIComponent(job.id)}`);
      const d = await p.json().catch(() => ({}));
      if (!p.ok) return Response.json({ error: "Autofill polling failed", details: d }, { status: 502 });
      job = d.job || job;
    }
    return Response.json({ ok: job.status === "success", job });
  } catch (e) {
    return Response.json({ error: e?.message || String(e) }, { status: 500 });
  }
};
export const config = { path: "/api/run-mo-ibrahim-autofill" };
