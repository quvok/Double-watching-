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

const supportedLanguages = new Set(["ru", "es", "en", "fr", "de", "uk", "pt", "ja"]);

function videoUrl(input: unknown) {
  if (typeof input !== "string" || input.length > 2048) return;
  const url = URL.parse(input);
  if (url?.protocol === "https:" && !url.username && !url.password) return url.href;
}

function sourceLanguage(body: string, hint: string | undefined, target: string) {
  if (/[іїєґ]/iu.test(body)) return "uk";
  if (/\p{Script=Cyrillic}/u.test(body)) return "ru";
  if (/[¿¡ñ]/iu.test(body)) return "es";
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(body)) return "ja";
  if (hint && supportedLanguages.has(hint) && !["ru", "uk", "ja"].includes(hint)) return hint;
  return target === "ru" ? "es" : "en";
}

async function translate(body: string, language: string, hint?: string) {
  const source = sourceLanguage(body, hint, language);
  if (source === language) return body;
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let part = "";
  for (const word of body.match(/\S+\s*|\s+/g) || []) {
    if (encoder.encode(part + word).length > 450 && part) {
      chunks.push(part);
      part = "";
    }
    if (encoder.encode(word).length > 450) {
      for (const char of word) {
        if (encoder.encode(part + char).length > 450) {
          chunks.push(part);
          part = "";
        }
        part += char;
      }
    } else {
      part += word;
    }
  }
  if (part) chunks.push(part);
  const results = await Promise.all(chunks.map(async (chunk) => {
    const query = new URLSearchParams({ q: chunk.trim(), langpair: source + "|" + language });
    const response = await fetch("https://api.mymemory.translated.net/get?" + query, {
      signal: AbortSignal.timeout(6500),
    });
    if (!response.ok) throw new Error("Translation unavailable");
    const data = await response.json();
    if (Number(data.responseStatus) !== 200 || !data.responseData?.translatedText) {
      throw new Error("Translation unavailable");
    }
    return data.responseData.translatedText;
  }));
  return results.join(" ");
}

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
      !["create", "read", "video", "chat", "enqueue", "take", "translate"].includes(action)) return reply({ error: "invalid" }, 400);

    let value = null;
    if (action === "video") {
      const url = videoUrl(payload?.url);
      if (!url || !Number.isFinite(payload.time) || payload.time < 0 ||
        typeof payload.paused !== "boolean" || (payload.sourceId != null && !uuid.test(payload.sourceId))) {
        return reply({ error: "invalid" }, 400);
      }
      value = { url, time: payload.time, paused: payload.paused, sourceId: payload.sourceId };
    } else if (action === "enqueue") {
      const url = videoUrl(payload?.url);
      if (!url || !uuid.test(payload?.id) || typeof payload.name !== "string") {
        return reply({ error: "invalid" }, 400);
      }
      value = { id: payload.id, url, name: payload.name.trim().slice(0, 32) };
    } else if (action === "take" || action === "translate") {
      if (!uuid.test(payload?.id) || (action === "translate" && !supportedLanguages.has(payload.language))) {
        return reply({ error: "invalid" }, 400);
      }
      value = { id: payload.id };
    } else if (action === "chat") {
      if (!uuid.test(payload?.id) || typeof payload.name !== "string" ||
        typeof payload.body !== "string" || !payload.body.trim()) return reply({ error: "invalid" }, 400);
      value = { id: payload.id, name: payload.name.trim().slice(0, 32), body: payload.body.trim().slice(0, 500),
        language: supportedLanguages.has(payload.language) ? payload.language : undefined };
    }

    const upstream = await fetch(apiUrl + "/rest/v1/rpc/kadr_room_exchange", {
      method: "POST",
      headers: { apikey: serviceKey!, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" },
      body: JSON.stringify({ room_id: room, member_id: member, owner_id: owner ?? null, action: action === "translate" ? "read" : action, payload: value }),
    });
    if (!upstream.ok) {
      console.error("Room database returned", upstream.status);
      return reply({ error: "connectionError" }, 502);
    }
    const snapshot = await upstream.json();
    if (action !== "translate" || snapshot.error) return reply(snapshot);
    const message = snapshot.history.find((entry: { id: string }) => entry.id === payload.id);
    if (!message) return reply({ error: "translationError" }, 404);
    const translated = await translate(message.body, payload.language, message.language);
    return translated ? reply({ translated }) : reply({ error: "translationError" }, 502);
  } catch {
    return reply({ error: "connectionError" }, 400);
  }
});
