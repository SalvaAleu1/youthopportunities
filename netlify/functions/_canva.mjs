import { getStore } from "@netlify/blobs";

const STORE = "youth-opportunities-secrets";

export async function getCanvaAccessToken() {
  const store = getStore(STORE, { consistency: "strong" });
  const saved = await store.get("canva-oauth", { type: "json" });
  if (!saved?.refresh_token) throw new Error("Canva authorization is not stored");

  if (saved.access_token && Number(saved.expires_at || 0) > Date.now() + 60_000) return saved.access_token;

  const clientId = Netlify.env.get("CANVA_CLIENT_ID");
  const clientSecret = Netlify.env.get("CANVA_CLIENT_SECRET");
  if (!clientId || !clientSecret) throw new Error("Canva credentials are not configured");

  const basic = btoa(`${clientId}:${clientSecret}`);
  const body = new URLSearchParams({ grant_type: "refresh_token", refresh_token: saved.refresh_token });
  const res = await fetch("https://api.canva.com/rest/v1/oauth/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body
  });
  const next = await res.json().catch(() => ({}));
  if (!res.ok || !next.access_token || !next.refresh_token) throw new Error(`Canva token refresh failed (${res.status})`);

  await store.setJSON("canva-oauth", {
    access_token: next.access_token,
    refresh_token: next.refresh_token,
    expires_at: Date.now() + Math.max(60, Number(next.expires_in || 14400) - 120) * 1000,
    scope: next.scope || saved.scope || "",
    token_type: next.token_type || "Bearer",
    updated_at: new Date().toISOString()
  });
  return next.access_token;
}

export async function canvaFetch(path, init = {}) {
  const token = await getCanvaAccessToken();
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return fetch(`https://api.canva.com/rest/v1${path}`, { ...init, headers });
}
