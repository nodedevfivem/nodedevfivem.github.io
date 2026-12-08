/**
 * transferee-turn: Cloudflare Worker that gives Transferee short-lived
 * TURN relay credentials, so transfers work even when two devices
 * can't connect directly (VPS, office networks, mobile data).
 *
 * Deploy: Cloudflare dashboard → Workers & Pages → Create → Worker
 *   name: transferee-turn  → paste this file → Deploy
 * Secrets (Worker → Settings → Variables and Secrets → Add, type "Secret"):
 *   TURN_KEY_ID         = the TURN key's ID          (Realtime → TURN Server)
 *   TURN_KEY_API_TOKEN  = the TURN key's API token
 * URL used by the app: https://transferee-turn.<your-subdomain>.workers.dev/ice
 */
const ALLOWED_ORIGINS = ["https://nodedevfivem.github.io"];
const TTL_SECONDS = 6 * 60 * 60; // credentials last 6 hours

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
    const cors = {
      "Access-Control-Allow-Origin": allow,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Vary": "Origin",
      "Cache-Control": "no-store",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    const url = new URL(request.url);
    if (url.pathname !== "/ice") return new Response("Not found", { status: 404, headers: cors });
    // Only hand relay passwords to the Transferee site (and the Android app, which loads that site)
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return new Response("Forbidden", { status: 403, headers: cors });
    if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) {
      return Response.json({ error: "TURN secrets not set" }, { status: 500, headers: cors });
    }

    const r = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, "Content-Type": "application/json" },
        body: JSON.stringify({ ttl: TTL_SECONDS }),
      }
    );
    if (!r.ok) return Response.json({ error: "Cloudflare TURN error", status: r.status }, { status: 502, headers: cors });
    const data = await r.json();
    return Response.json({ iceServers: data.iceServers }, { headers: cors });
  },
};
