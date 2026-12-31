import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { createApp } from "../src/app.mjs";
import { openStore } from "../src/store.mjs";
import { createSunService } from "../src/sun.mjs";

const ADMIN_TOKEN = "test-token";
const NOW = new Date("2026-06-21T13:00:00Z");

async function withServer(run, { adminToken = ADMIN_TOKEN, now = NOW } = {}) {
  const store = openStore(":memory:");
  const sun = createSunService({
    fetchImpl: async () => { throw new Error("offline"); },
    now: () => now,
    logger: { warn() {} },
  });
  const server = createServer(createApp({ store, sun, adminToken, now: () => now, logger: { error() {} } }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    await run({ base, store });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    store.close();
  }
}

function post(base, path, body, headers = {}) {
  return fetch(`${base}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

const validDraft = {
  name: "The Sun Trap",
  area: "Portobello",
  address: "12 South Richmond Street, Dublin 2",
  latitude: 53.3306,
  longitude: -6.2653,
  terraceAspect: "SW",
  contactUrl: "https://example.com/suntrap",
  notes: "Pavement tables facing the canal.",
};

test("health reports the service as up", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ok, true);
    assert.equal(body.service, "sunnysip-api");
  });
});

test("venues come back with a sun estimate and the seeded list", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/venues`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.venues.length, 3);
    assert.equal(body.weather.source, "clear-sky");
    const pavilion = body.venues.find((venue) => venue.id === "pavilion");
    assert.ok(pavilion, "expected the seeded Pavilion venue");
    assert.equal(pavilion.sun.state, "sunny");
    assert.ok(pavilion.sun.sunUntil);
  });
});

test("a venue detail includes an hourly schedule", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/venues/woollen-mills`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.venue.id, "woollen-mills");
    assert.equal(body.schedule.length, 8);
    assert.ok(body.schedule.every((slot) => ["sunny", "shaded", "dark"].includes(slot.state)));
  });
});

test("an unknown venue is a 404", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/venues/nowhere`);
    assert.equal(response.status, 404);
    const body = await response.json();
    assert.equal(body.error.code, "not_found");
  });
});

test("a submission needs the required fields", async () => {
  await withServer(async ({ base }) => {
    const response = await post(base, "/api/venues", { name: "A" });
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.error.code, "invalid_field");
  });
});

test("a submission is stored as pending and only appears once approved", async () => {
  await withServer(async ({ base }) => {
    const created = await post(base, "/api/venues", validDraft);
    assert.equal(created.status, 202);
    const { submission } = await created.json();
    assert.equal(submission.status, "pending");

    const before = await (await fetch(`${base}/api/venues`)).json();
    assert.equal(before.venues.length, 3);

    const unauthorised = await fetch(`${base}/api/submissions`);
    assert.equal(unauthorised.status, 401);

    const listed = await fetch(`${base}/api/submissions`, { headers: { "x-admin-token": ADMIN_TOKEN } });
    assert.equal(listed.status, 200);
    assert.equal((await listed.json()).submissions.length, 1);

    const approved = await post(base, `/api/submissions/${submission.id}/approve`, {}, { "x-admin-token": ADMIN_TOKEN });
    assert.equal(approved.status, 200);
    const approval = await approved.json();
    assert.equal(approval.venue.name, "The Sun Trap");
    assert.equal(approval.venue.terraceAspect, "SW");

    const after = await (await fetch(`${base}/api/venues`)).json();
    assert.equal(after.venues.length, 4);
    assert.ok(after.venues.some((venue) => venue.id === approval.venue.id));
  });
});

test("a submission can be rejected", async () => {
  await withServer(async ({ base }) => {
    const { submission } = await (await post(base, "/api/venues", validDraft)).json();
    const rejected = await post(base, `/api/submissions/${submission.id}/reject`, {}, { "x-admin-token": ADMIN_TOKEN });
    assert.equal(rejected.status, 200);
    assert.equal((await rejected.json()).submission.status, "rejected");
    const listed = await fetch(`${base}/api/submissions?status=rejected`, { headers: { "x-admin-token": ADMIN_TOKEN } });
    assert.equal((await listed.json()).submissions.length, 1);
  });
});

test("a report is recorded against a venue", async () => {
  await withServer(async ({ base }) => {
    const created = await post(base, "/api/venues/pavilion/reports", { reason: "not-sunny", note: "Umbrellas up all afternoon." });
    assert.equal(created.status, 201);
    const body = await created.json();
    assert.equal(body.report.status, "open");

    const reports = await fetch(`${base}/api/reports`, { headers: { "x-admin-token": ADMIN_TOKEN } });
    const payload = await reports.json();
    assert.equal(payload.reports.length, 1);
    assert.equal(payload.reports[0].venueId, "pavilion");
  });
});

test("a report with an unknown reason is refused", async () => {
  await withServer(async ({ base }) => {
    const response = await post(base, "/api/venues/pavilion/reports", { reason: "meh" });
    assert.equal(response.status, 400);
  });
});

test("moderation is switched off without an admin token", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/submissions`);
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.error.code, "moderation_disabled");
  }, { adminToken: "" });
});

test("writes are rate limited per client address", async () => {
  await withServer(async ({ base }) => {
    let lastStatus = 0;
    for (let attempt = 0; attempt < 21; attempt += 1) {
      const response = await post(base, "/api/venues", validDraft);
      lastStatus = response.status;
    }
    assert.equal(lastStatus, 429);
  });
});

test("a non-JSON body is refused", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/venues`, {
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "hello",
    });
    assert.equal(response.status, 415);
  });
});

test("an unknown endpoint is a 404", async () => {
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/nope`);
    assert.equal(response.status, 404);
  });
});

test("a winter evening lists every venue as after dark", async () => {
  // 19:40 in Dublin on 31 December, well after the 16:15 sunset.
  await withServer(async ({ base }) => {
    const response = await fetch(`${base}/api/venues`);
    const body = await response.json();
    assert.equal(body.venues.length, 3);
    for (const venue of body.venues) {
      assert.equal(venue.sun.state, "dark", `${venue.id} should be dark`);
      assert.equal(venue.sun.sunUntil, null);
      assert.ok(venue.sun.sunAltitude < 0, `${venue.id} sun altitude was ${venue.sun.sunAltitude}`);
    }
  }, { now: new Date("2026-12-31T19:40:00Z") });
});
