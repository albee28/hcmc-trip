const KEY = "itinerary";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function tokenOf(request) {
  const auth = request.headers.get("authorization") || "";
  return auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/itinerary") {
      if (request.method === "GET") {
        const raw = await env.TRIP.get(KEY);
        if (!raw) return json({ ok: true, data: null });
        try {
          return json({ ok: true, data: JSON.parse(raw) });
        } catch {
          return json({ ok: false, error: "stored data is corrupted" }, 500);
        }
      }

      if (request.method === "PUT") {
        if (!env.EDIT_KEY || tokenOf(request) !== env.EDIT_KEY) {
          return json({ ok: false, error: "unauthorized" }, 401);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return json({ ok: false, error: "invalid json" }, 400);
        }
        if (!body || !Array.isArray(body.days)) {
          return json({ ok: false, error: "invalid payload" }, 400);
        }
        const serialized = JSON.stringify(body);
        if (serialized.length > 200000) {
          return json({ ok: false, error: "payload too large" }, 413);
        }
        await env.TRIP.put(KEY, serialized);
        return json({ ok: true });
      }

      if (request.method === "DELETE") {
        if (!env.EDIT_KEY || tokenOf(request) !== env.EDIT_KEY) {
          return json({ ok: false, error: "unauthorized" }, 401);
        }
        await env.TRIP.delete(KEY);
        return json({ ok: true });
      }

      return json({ ok: false, error: "method not allowed" }, 405);
    }

    return env.ASSETS.fetch(request);
  }
};
