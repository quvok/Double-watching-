const origin = "https://quvok.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const apiUrl = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

function reply(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { headers, status });
}

Deno.serve(async (request) => {
  if (request.headers.get("Origin") !== origin) return reply({ error: "forbidden" }, 403);
  if (request.method === "OPTIONS") return new Response(null, { headers, status: 204 });
  if (request.method !== "POST") return reply({ error: "method" }, 405);

  try {
    const body = await request.text();
    if (body.length > 4096) return reply({ error: "invalid" }, 400);
    const { room, member, owner, action, payload } = JSON.parse(body);
    if (!uuid.test(room) || !uuid.test(member) || (owner != null && !uuid.test(owner)) ||
      !["create", "read", "video", "chat"].includes(action)) return reply({ error: "invalid" }, 400);

    let value = null;
    if (action === "video") {
      if (typeof payload?.url !== "string" || payload.url.length > 2048 ||
        !Number.isFinite(payload.time) || payload.time < 0 || typeof payload.paused !== "boolean") {
        return reply({ error: "invalid" }, 400);
      }
      const url = new URL(payload.url);
      if (url.protocol !== "https:" || url.username || url.password) return reply({ error: "invalid" }, 400);
      value = { url: url.href, time: payload.time, paused: payload.paused };
    } else if (action === "chat") {
      if (!uuid.test(payload?.id) || typeof payload.name !== "string" ||
        typeof payload.body !== "string" || !payload.body.trim()) return reply({ error: "invalid" }, 400);
      value = { id: payload.id, name: payload.name.trim().slice(0, 32), body: payload.body.trim().slice(0, 500) };
    }

    const upstream = await fetch(apiUrl + "/rest/v1/rpc/kadr_room_exchange", {
      method: "POST",
      headers: { apikey: serviceKey!, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
      body: JSON.stringify({ room_id: room, member_id: member, owner_id: owner ?? null, action, payload: value }),
    });
    if (!upstream.ok) {
      console.error("Room database returned", upstream.status);
      return reply({ error: "connectionError" }, 502);
    }
    return reply(await upstream.json());
  } catch {
    return reply({ error: "connectionError" }, 400);
  }
});
