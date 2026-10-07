import { getStore } from "@netlify/blobs";

function getCookie(req, name) {
  const raw = req.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}
function html(title, message, ok = false) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:680px;margin:70px auto;padding:24px;color:#172033}h1{color:${ok?"#0b7a3e":"#9b1c1c"}}</style></head><body><h1>${title}</h1><p>${message}</p></body></html>`;
}

export default async (req) => {
  const url = new URL(req.url);
  if (url.searchParams.get("error")) return new Response(html("Canva authorization cancelled", "Canva did not authorize the connection."), { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } });
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expectedState = getCookie(req, "canva_oauth_state");
  const verifier = getCookie(req, "canva_oauth_verifier");
  if (!code || !state || !expectedState || state !== expectedState || !verifier) return new Response(html("Invalid Canva authorization", "The authorization session is missing or expired. Start the Canva connection again."), { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } });

  const clientId = Netlify.env.get("CANVA_CLIENT_ID");
  const clientSecret = Netlify.env.get("CANVA_CLIENT_SECRET");
  if (!clientId || !clientSecret) return new Response(html("Canva is not configured", "The server is missing its Canva credentials."), { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });

  const redirectUri = new URL("/api/canva/callback", req.url).toString();
  const body = new URLSearchParams({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri });
  const basic = btoa(`${clientId}:${clientSecret}`);
  const tokenRes = await fetch("https://api.canva.com/rest/v1/oauth/token", { method: "POST", headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" }, body });
  const token = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !token.refresh_token || !token.access_token) {
    console.error("Canva token exchange failed", tokenRes.status, token.error || "unknown");
    return new Response(html("Canva connection failed", "The secure Canva token exchange failed. Start the connection again."), { status: 502, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const store = getStore("youth-opportunities-secrets", { consistency: "strong" });
  await store.setJSON("canva-oauth", {
    access_token: token.access_token,
    refresh_token: token.refresh_token,
    expires_at: Date.now() + Math.max(60, Number(token.expires_in || 14400) - 120) * 1000,
    scope: token.scope || "",
    token_type: token.token_type || "Bearer",
    updated_at: new Date().toISOString()
  });

  return new Response(html("Canva connected", "Authorization succeeded and the renewable Canva connection is now stored for the publishing backend.", true), { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
};

export const config = { path: "/api/canva/callback" };
