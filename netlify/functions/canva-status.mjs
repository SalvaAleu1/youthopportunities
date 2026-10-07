import { canvaFetch } from "./_canva.mjs";

const DESIGN_ID = "DAHXPxkp9T4";

export default async (req) => {
  const key = Netlify.env.get("AUTOMATION_ADMIN_KEY");
  if (!key || req.headers.get("authorization") !== `Bearer ${key}`) return new Response("Not found", { status: 404 });

  try {
    const res = await canvaFetch(`/designs/${DESIGN_ID}/dataset`);
    const data = await res.json();
    return Response.json({ ok: res.ok, design_id: DESIGN_ID, dataset: data.dataset || data }, { status: res.status });
  } catch (error) {
    return Response.json({ ok: false, error: String(error?.message || error) }, { status: 500 });
  }
};

export const config = { path: "/api/canva/status" };
