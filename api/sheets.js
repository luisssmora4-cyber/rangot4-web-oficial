const WINDOW_MS = 60_000;
const MAX_POST_PER_WINDOW = 15;
const TIMEOUT_MS = 10_000;
const counters = new Map();

function allowedOrigin(origin) {
  if (!origin) return null;
  try {
    const h = new URL(origin).hostname;
    if (
      h === "rangot4.com" ||
      h === "www.rangot4.com" ||
      h.endsWith(".vercel.app") ||
      h === "luisssmora4-cyber.github.io" ||
      h === "localhost" ||
      h === "127.0.0.1"
    ) {
      return origin;
    }
  } catch {
    return null;
  }
  return null;
}

function setCors(req, res) {
  const ok = allowedOrigin(req.headers.origin);
  if (ok) {
    res.setHeader("Access-Control-Allow-Origin", ok);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function cleanStr(val, max = 180) {
  return typeof val === "string" ? val.trim().slice(0, max) : "";
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  const webhook = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || "").trim();

  // GET /api/sheets?action=status | calendar
  if (req.method === "GET") {
    const action = String(req.query?.action || "status").toLowerCase();

    if (action === "status") {
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json({
        ok: Boolean(webhook),
        service: "rangot4-google-sheets",
        connected: Boolean(webhook),
      });
    }

    if (action === "calendar") {
      if (!webhook) {
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).json({
          ok: true,
          source: "local-default",
          busyDates: [],
          blockedDates: [],
          reasons: {},
        });
      }

      try {
        const sep = webhook.includes("?") ? "&" : "?";
        const response = await fetch(`${webhook}${sep}action=calendar`, {
          method: "GET",
          redirect: "follow",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.ok) {
          throw new Error("SHEETS_CALENDAR_UNAVAILABLE");
        }
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).json({
          ok: true,
          source: "google-sheets",
          busyDates: Array.isArray(payload.busyDates) ? payload.busyDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))) : [],
          blockedDates: Array.isArray(payload.blockedDates) ? payload.blockedDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))) : [],
          reasons: payload.reasons && typeof payload.reasons === "object" ? payload.reasons : {},
          updatedAt: payload.updatedAt || null,
          ...(Array.isArray(payload.reservations) ? { reservations: payload.reservations.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(String(r.start)) && /^\d{4}-\d{2}-\d{2}$/.test(String(r.delivery))).map(r => ({start:r.start, delivery:r.delivery})) } : {}),
        });
      } catch {
        res.setHeader("Cache-Control", "no-store");
        return res.status(200).json({
          ok: true,
          source: "local-default",
          busyDates: [],
          blockedDates: [],
          reasons: {},
        });
      }
    }

    return res.status(400).json({ ok: false, error: "INVALID_ACTION" });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "METHOD_NOT_ALLOWED" });
  }

  const origin = req.headers.origin;
  if (origin && !allowedOrigin(origin)) {
    return res.status(403).json({ ok: false, error: "ORIGIN_NOT_ALLOWED" });
  }

  if (!webhook) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ ok: false, error: "SHEETS_NOT_CONFIGURED" });
  }

  // Protección anti-spam por IP
  const ip = String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || "visitor").split(",")[0].trim();
  const now = Date.now();
  const usage = counters.get(ip);
  if (usage && now < usage.until && usage.count >= MAX_POST_PER_WINDOW) {
    return res.status(429).json({ ok: false, error: "RATE_LIMIT" });
  }
  counters.set(
    ip,
    !usage || now >= usage.until ? { count: 1, until: now + WINDOW_MS } : { ...usage, count: usage.count + 1 },
  );
  if (counters.size > 2000) {
    for (const [address, entry] of counters) {
      if (now >= entry.until) counters.delete(address);
    }
  }

  const rawBody = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const action = cleanStr(rawBody?.action, 20).toLowerCase();

  let outgoing = null;
  if (action === "club") {
    const phone = cleanStr(rawBody.phone, 40);
    const email = cleanStr(rawBody.email, 120);
    if (!phone && !email) {
      return res.status(400).json({ ok: false, error: "MISSING_CONTACT" });
    }
    outgoing = {
      action: "club",
      phone: phone || "—",
      email: email || "—",
      source: cleanStr(rawBody.source, 24) || "web",
      origin: cleanStr(origin || "rangot4.com", 80),
    };
  } else if (action === "order") {
    const folio = cleanStr(rawBody.folio, 32);
    const customerName = cleanStr(rawBody.customerName, 120);
    if (!folio || !customerName) {
      return res.status(400).json({ ok: false, error: "MISSING_ORDER_FIELDS" });
    }
    outgoing = {
      action: "order",
      folio,
      clientKind: cleanStr(rawBody.clientKind, 20) || "Personal",
      customerName,
      companyName: cleanStr(rawBody.companyName, 120) || "Particular",
      phone: cleanStr(rawBody.phone, 40),
      email: cleanStr(rawBody.email, 120),
      totalQty: Math.max(1, Math.min(5000, Number(rawBody.totalQty) || 1)),
      estimatedTotal: Math.max(0, Number(rawBody.estimatedTotal) || 0),
      productionStart: cleanStr(rawBody.productionStart, 20),
      requestedDelivery: cleanStr(rawBody.requestedDelivery, 20),
      summary: cleanStr(rawBody.summary, 600),
    };
  } else {
    return res.status(400).json({ ok: false, error: "UNKNOWN_ACTION" });
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      body: JSON.stringify(outgoing),
    });
    const text = await response.text();
    let parsed = {};
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { ok: response.ok };
    }
    res.setHeader("Cache-Control", "no-store");
    if (!response.ok || parsed.ok === false) {
      return res.status(502).json({ ok: false, error: "SHEETS_WRITE_FAILED" });
    }
    return res.status(200).json({ ok: true, saved: action });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ ok: false, error: "SHEETS_CONNECTION_FAILED" });
  }
}
