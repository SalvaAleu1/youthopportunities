const enc = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

async function sha256(value) {
  const data = new TextEncoder().encode(value);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data));
}

function randomString(bytes = 48) {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return enc(data);
}

function cookie(name, value, maxAge = 600) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export default async (req) => {
  const clientId = Netlify.env.get("CANVA_CLIENT_ID");
  if (!clientId) return new Response("Canva OAuth is not configured yet.", { status: 503 });

  const verifier = randomString(64);
  const challenge = enc(await sha256(verifier));
  const state = randomString(32);
  const redirectUri = new URL("/api/canva/callback", req.url).toString();
  const scopes = Netlify.env.get("CANVA_SCOPES") || "design:meta:read design:content:read design:content:write asset:read asset:write";

  const authorize = new URL("https://www.canva.com/api/oauth/authorize");
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("client_id", clientId);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("scope", scopes);
  authorize.searchParams.set("code_challenge", challenge);
  authorize.searchParams.set("code_challenge_method", "s256");
  authorize.searchParams.set("state", state);

  const headers = new Headers({ Location: authorize.toString(), "Cache-Control": "no-store" });
  headers.append("Set-Cookie", cookie("canva_oauth_verifier", verifier));
  headers.append("Set-Cookie", cookie("canva_oauth_state", state));
  return new Response(null, { status: 302, headers });
};

export const config = { path: "/api/canva/connect" };
