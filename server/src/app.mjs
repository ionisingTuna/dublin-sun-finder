// HTTP layer for the SunnySip API.
//
// Plain node:http with a small router: the API has eight endpoints, so a
// framework would add a dependency without adding much. Every response is
// JSON, writes are rate limited per client address, and the moderation
// endpoints need an admin token.

import { timingSafeEqual } from "node:crypto";

const MAX_BODY_BYTES = 16 * 1024;
const REPORT_REASONS = new Set(["closed", "not-sunny", "wrong-details", "other"]);
const ASPECTS = new Set(["N", "NE", "E", "SE", "S", "SW", "W", "NW", "open"]);
const READ_LIMIT_PER_MINUTE = 240;
const WRITE_LIMIT_PER_HOUR = 20;

class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(payload),
    "cache-control": "no-store",
  });
  res.end(payload);
}

function clientAddress(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) return forwarded.split(",")[0].trim();
  return req.socket?.remoteAddress ?? "unknown";
}

function createRateLimiter({ limit, windowMs, now }) {
  const hits = new Map();
  return function check(key) {
    const stamp = now().getTime();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= stamp) {
      hits.set(key, { count: 1, resetAt: stamp + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "body_too_large", "Request bodies are limited to 16 KB."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const type = String(req.headers["content-type"] ?? "");
  if (!type.toLowerCase().includes("application/json")) {
    throw new HttpError(415, "unsupported_media_type", "Send the body as application/json.");
  }
  const raw = await readBody(req);
  if (raw.trim() === "") throw new HttpError(400, "empty_body", "The request body is empty.");
  try {
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    return parsed;
  } catch {
    throw new HttpError(400, "invalid_json", "The request body is not a JSON object.");
  }
}

function text(value, { field, min = 0, max = 200, required = false }) {
  if (value === undefined || value === null || value === "") {
    if (required) throw new HttpError(400, "invalid_field", `${field} is required.`);
    return null;
  }
  if (typeof value !== "string") throw new HttpError(400, "invalid_field", `${field} must be text.`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw new HttpError(400, "invalid_field", `${field} is too short.`);
  if (trimmed.length > max) throw new HttpError(400, "invalid_field", `${field} is longer than ${max} characters.`);
  return trimmed;
}

function coordinate(value, { field, min, max }) {
  const number = typeof value === "string" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number) || number < min || number > max) {
    throw new HttpError(400, "invalid_field", `${field} must be a number between ${min} and ${max}.`);
  }
  return Number(number.toFixed(6));
}

function link(value, { field }) {
  const raw = text(value, { field, max: 300 });
  if (raw === null) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new HttpError(400, "invalid_field", `${field} must be a full web address.`);
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new HttpError(400, "invalid_field", `${field} must start with http:// or https://.`);
  }
  return parsed.href;
}

function phone(value) {
  const raw = text(value, { field: "phone", max: 30 });
  if (raw === null) return null;
  if (!/^[+0-9][0-9 ()-]{4,29}$/.test(raw)) {
    throw new HttpError(400, "invalid_field", "phone must be a phone number.");
  }
  return raw;
}

function aspect(value) {
  if (value === undefined || value === null || value === "") return "open";
  const raw = String(value).trim();
  const normalised = raw.toLowerCase() === "open" ? "open" : raw.toUpperCase();
  if (!ASPECTS.has(normalised)) {
    throw new HttpError(400, "invalid_field", `terraceAspect must be one of ${[...ASPECTS].join(", ")}.`);
  }
  return normalised;
}

function venueDraft(body) {
  return {
    name: text(body.name, { field: "name", min: 2, max: 120, required: true }),
    area: text(body.area, { field: "area", min: 2, max: 80, required: true }),
    address: text(body.address, { field: "address", min: 4, max: 200, required: true }),
    latitude: coordinate(body.latitude, { field: "latitude", min: -90, max: 90 }),
    longitude: coordinate(body.longitude, { field: "longitude", min: -180, max: 180 }),
    terraceAspect: aspect(body.terraceAspect),
    phone: phone(body.phone),
    contactUrl: link(body.contactUrl, { field: "contactUrl" }),
    mapsUrl: link(body.mapsUrl, { field: "mapsUrl" }),
    notes: text(body.notes, { field: "notes", max: 500 }),
  };
}

function safeEqual(first, second) {
  const left = Buffer.from(String(first));
  const right = Buffer.from(String(second));
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function createApp({
  store,
  sun,
  adminToken = "",
  allowedOrigin = "*",
  now = () => new Date(),
  logger = console,
} = {}) {
  if (!store) throw new TypeError("createApp needs a store");
  if (!sun) throw new TypeError("createApp needs a sun service");

  const allowRead = createRateLimiter({ limit: READ_LIMIT_PER_MINUTE, windowMs: 60_000, now });
  const allowWrite = createRateLimiter({ limit: WRITE_LIMIT_PER_HOUR, windowMs: 3_600_000, now });

  function requireAdmin(req) {
    if (!adminToken) {
      throw new HttpError(503, "moderation_disabled", "Moderation is off until ADMIN_TOKEN is set.");
    }
    const provided = req.headers["x-admin-token"];
    if (typeof provided !== "string" || !safeEqual(provided, adminToken)) {
      throw new HttpError(401, "unauthorised", "A valid admin token is needed.");
    }
  }

  async function withSun(venue, at) {
    return { ...venue, sun: await sun.forVenue(venue, at) };
  }

  async function route(req, res, url) {
    const segments = url.pathname.split("/").filter(Boolean);
    const at = now();

    if (req.method === "GET" && url.pathname === "/api/health") {
      return sendJson(res, 200, {
        ok: true,
        service: "sunnysip-api",
        version: "0.1.0",
        time: at.toISOString(),
      });
    }

    if (req.method === "GET" && url.pathname === "/api/venues") {
      const filter = url.searchParams.get("sun");
      if (filter && filter !== "sunny" && filter !== "shaded") {
        throw new HttpError(400, "invalid_query", "sun must be sunny or shaded.");
      }
      const venues = await Promise.all(store.listVenues().map((venue) => withSun(venue, at)));
      const weather = await sun.conditions(venues[0]?.latitude ?? 53.35, venues[0]?.longitude ?? -6.26);
      return sendJson(res, 200, {
        venues: filter ? venues.filter((venue) => venue.sun?.state === filter) : venues,
        weather: {
          source: weather.source,
          cloudCover: weather.cloudCover,
          observedAt: at.toISOString(),
        },
      });
    }

    if (req.method === "GET" && segments.length === 3 && segments[0] === "api" && segments[1] === "venues") {
      const venue = store.getVenue(segments[2]);
      if (!venue) throw new HttpError(404, "not_found", "No venue with that id.");
      const schedule = [];
      for (let hour = 0; hour < 8; hour += 1) {
        const moment = new Date(at.getTime() + hour * 3_600_000);
        const state = await sun.forVenue(venue, moment);
        schedule.push({ time: moment.toISOString(), state: state.state, score: state.score });
      }
      return sendJson(res, 200, {
        venue: await withSun(venue, at),
        schedule,
      });
    }

    if (req.method === "POST" && url.pathname === "/api/venues") {
      const body = await readJson(req);
      const submission = store.createSubmission(venueDraft(body), at);
      return sendJson(res, 202, {
        submission: { id: submission.id, status: submission.status },
        message: "Thanks. A moderator reviews new spots before they appear.",
      });
    }

    if (req.method === "POST" && segments.length === 4 && segments[0] === "api"
      && segments[1] === "venues" && segments[3] === "reports") {
      const venue = store.getVenue(segments[2]);
      if (!venue) throw new HttpError(404, "not_found", "No venue with that id.");
      const body = await readJson(req);
      const reason = text(body.reason, { field: "reason", required: true, max: 20 });
      if (!REPORT_REASONS.has(reason)) {
        throw new HttpError(400, "invalid_field", `reason must be one of ${[...REPORT_REASONS].join(", ")}.`);
      }
      const report = store.createReport({
        venueId: venue.id,
        reason,
        note: text(body.note, { field: "note", max: 500 }),
      }, at);
      return sendJson(res, 201, { report: { id: report.id, status: report.status } });
    }

    if (req.method === "GET" && url.pathname === "/api/submissions") {
      requireAdmin(req);
      const status = url.searchParams.get("status") ?? "pending";
      if (!["pending", "approved", "rejected"].includes(status)) {
        throw new HttpError(400, "invalid_query", "status must be pending, approved or rejected.");
      }
      return sendJson(res, 200, { submissions: store.listSubmissions(status) });
    }

    if (req.method === "POST" && segments.length === 4 && segments[0] === "api"
      && segments[1] === "submissions" && (segments[3] === "approve" || segments[3] === "reject")) {
      requireAdmin(req);
      if (segments[3] === "reject") {
        const submission = store.rejectSubmission(segments[2], at);
        if (!submission) throw new HttpError(404, "not_found", "No submission with that id.");
        return sendJson(res, 200, { submission });
      }
      const result = store.approveSubmission(segments[2], at);
      if (!result.submission) throw new HttpError(404, "not_found", "No submission with that id.");
      return sendJson(res, 200, { submission: result.submission, venue: result.venue });
    }

    if (req.method === "GET" && url.pathname === "/api/reports") {
      requireAdmin(req);
      const status = url.searchParams.get("status") ?? "open";
      if (!["open", "resolved"].includes(status)) {
        throw new HttpError(400, "invalid_query", "status must be open or resolved.");
      }
      return sendJson(res, 200, { reports: store.listReports(status) });
    }

    throw new HttpError(404, "not_found", "No such endpoint.");
  }

  return async function handler(req, res) {
    const url = new URL(req.url ?? "/", "http://localhost");
    const origin = allowedOrigin === "*" ? (req.headers.origin ?? "*") : allowedOrigin;
    res.setHeader("access-control-allow-origin", origin);
    res.setHeader("vary", "origin");
    res.setHeader("access-control-allow-methods", "GET, POST, OPTIONS");
    res.setHeader("access-control-allow-headers", "content-type, x-admin-token");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const address = clientAddress(req);
    const isWrite = req.method === "POST";
    const allowed = isWrite ? allowWrite(address) : allowRead(address);
    if (!allowed) {
      sendJson(res, 429, {
        error: {
          code: "rate_limited",
          message: isWrite
            ? "Too many changes from this address. Try again later."
            : "Too many requests from this address. Slow down.",
        },
      });
      return;
    }

    try {
      await route(req, res, url);
    } catch (error) {
      if (error instanceof HttpError) {
        sendJson(res, error.status, { error: { code: error.code, message: error.message } });
        return;
      }
      logger.error("api: unhandled error", error);
      sendJson(res, 500, { error: { code: "server_error", message: "Something went wrong." } });
    }
  };
}
