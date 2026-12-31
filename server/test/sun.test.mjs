import assert from "node:assert/strict";
import test from "node:test";
import { angleBetween, aspectExposure, createSunService, solarPosition, sunState } from "../src/sun.mjs";

const DUBLIN = { latitude: 53.3498, longitude: -6.2603 };

function dublinClock(date) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Dublin",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

// First minute of a Dublin day at which the sun is above the horizon, found by
// scanning the solar altitude. Used to check the model against the published
// sunrise and sunset times for Dublin.
function crossing(dayStartUtc, direction) {
  let previous = null;
  for (let minute = 0; minute < 24 * 60; minute += 1) {
    const moment = new Date(dayStartUtc + minute * 60_000);
    const altitude = solarPosition(moment, DUBLIN.latitude, DUBLIN.longitude).altitude;
    const above = altitude > -0.833;
    if (previous !== null && above !== previous) {
      if (direction === "rise" && above) return moment;
      if (direction === "set" && !above) return moment;
    }
    previous = above;
  }
  return null;
}

function minutesApart(first, second) {
  return Math.abs(first.getTime() - second.getTime()) / 60_000;
}

test("sun is high in the south at midsummer noon in Dublin", () => {
  const position = solarPosition(new Date("2026-06-21T13:00:00Z"), DUBLIN.latitude, DUBLIN.longitude);
  assert.ok(position.altitude > 55 && position.altitude < 62, `altitude was ${position.altitude}`);
  assert.ok(position.azimuth > 175 && position.azimuth < 215, `azimuth was ${position.azimuth}`);
});

test("sun is low in the south at midwinter noon in Dublin", () => {
  const position = solarPosition(new Date("2026-12-21T12:30:00Z"), DUBLIN.latitude, DUBLIN.longitude);
  assert.ok(position.altitude > 11 && position.altitude < 15, `altitude was ${position.altitude}`);
  assert.ok(position.azimuth > 170 && position.azimuth < 200, `azimuth was ${position.azimuth}`);
});

test("sunrise and sunset match published Dublin times", () => {
  const midsummerRise = crossing(Date.UTC(2026, 5, 20, 12), "rise");
  const midsummerSet = crossing(Date.UTC(2026, 5, 21, 12), "set");
  const midwinterRise = crossing(Date.UTC(2026, 11, 20, 12), "rise");
  const midwinterSet = crossing(Date.UTC(2026, 11, 21, 12), "set");

  const expected = [
    { label: "21 June sunrise", actual: dublinClock(midsummerRise), want: "04:57", tolerance: 20 },
    { label: "21 June sunset", actual: dublinClock(midsummerSet), want: "21:57", tolerance: 20 },
    { label: "21 December sunrise", actual: dublinClock(midwinterRise), want: "08:38", tolerance: 20 },
    { label: "21 December sunset", actual: dublinClock(midwinterSet), want: "16:08", tolerance: 20 },
  ];

  for (const { label, actual, want, tolerance } of expected) {
    const [wantHours, wantMinutes] = want.split(":").map(Number);
    const [actualHours, actualMinutes] = actual.split(":").map(Number);
    const difference = Math.abs(actualHours * 60 + actualMinutes - (wantHours * 60 + wantMinutes));
    assert.ok(difference <= tolerance, `${label} was ${actual}, expected about ${want}`);
  }
});

test("angleBetween wraps around north", () => {
  assert.equal(angleBetween(350, 10), 20);
  assert.equal(angleBetween(10, 350), 20);
  assert.equal(angleBetween(90, 270), 180);
});

test("aspect exposure follows the terrace's facing direction", () => {
  assert.equal(aspectExposure(180, "S"), 1);
  assert.equal(aspectExposure(180, "N"), 0);
  assert.equal(aspectExposure(0, "open"), 0);
  assert.ok(aspectExposure(180, "SE") > 0.9);
  assert.ok(aspectExposure(180, "NE") < 0.2);
});

test("sun state accounts for the sun's height and cloud", () => {
  assert.equal(sunState({ position: { altitude: 1, azimuth: 180 }, aspect: "S", cloudCover: 0 }).state, "dark");
  assert.equal(sunState({ position: { altitude: 40, azimuth: 180 }, aspect: "S", cloudCover: 0 }).state, "sunny");
  assert.equal(sunState({ position: { altitude: 40, azimuth: 180 }, aspect: "S", cloudCover: 90 }).state, "shaded");
  assert.equal(sunState({ position: { altitude: 40, azimuth: 180 }, aspect: "N", cloudCover: 0 }).state, "shaded");
});

test("a venue reports a sun-until time while the sun is up", async () => {
  const sun = createSunService({ fetchImpl: async () => { throw new Error("offline"); }, logger: { warn() {} } });
  const venue = { latitude: DUBLIN.latitude, longitude: DUBLIN.longitude, terraceAspect: "S" };
  const result = await sun.forVenue(venue, new Date("2026-06-21T13:00:00Z"));
  assert.equal(result.source, "clear-sky");
  assert.equal(result.state, "sunny");
  assert.ok(result.sunUntil, "expected a sun-until time");
  assert.ok(new Date(result.sunUntil) > new Date("2026-06-21T13:00:00Z"));
});

test("weather comes from the forecast service when it answers", async () => {
  const hourly = {
    time: ["2026-06-21T13:00", "2026-06-21T14:00", "2026-06-21T15:00"],
    cloud_cover: [10, 95, 60],
  };
  const sun = createSunService({
    fetchImpl: async () => new Response(JSON.stringify({ current: { cloud_cover: 10 }, hourly }), { status: 200 }),
  });
  const venue = { latitude: DUBLIN.latitude, longitude: DUBLIN.longitude, terraceAspect: "S" };
  const clear = await sun.forVenue(venue, new Date("2026-06-21T13:00:00Z"));
  const cloudy = await sun.forVenue(venue, new Date("2026-06-21T14:00:00Z"));
  assert.equal(clear.source, "open-meteo");
  assert.equal(clear.cloudCover, 10);
  assert.equal(clear.state, "sunny");
  assert.equal(cloudy.cloudCover, 95);
  assert.equal(cloudy.state, "shaded");
});

test("the same clock time gives very different sun in June and December", async () => {
  const sun = createSunService({ fetchImpl: async () => { throw new Error("offline"); }, logger: { warn() {} } });
  const venue = { latitude: DUBLIN.latitude, longitude: DUBLIN.longitude, terraceAspect: "S" };
  const summer = await sun.forVenue(venue, new Date("2026-06-21T13:00:00Z"));
  const winter = await sun.forVenue(venue, new Date("2026-12-21T13:00:00Z"));

  assert.ok(summer.sunAltitude > 55, `June sun altitude was ${summer.sunAltitude}`);
  assert.ok(winter.sunAltitude < 15, `December sun altitude was ${winter.sunAltitude}`);
  assert.ok(summer.sunUntil && new Date(summer.sunUntil) >= new Date("2026-06-21T20:00:00Z"),
    `June sun should last past 20:00Z, got ${summer.sunUntil}`);
  assert.ok(winter.sunUntil && new Date(winter.sunUntil) < new Date("2026-12-21T16:30:00Z"),
    `December sun should be gone before 16:30Z, got ${winter.sunUntil}`);
});

test("a winter evening in Dublin is after dark whichever way a terrace faces", async () => {
  const sun = createSunService({ fetchImpl: async () => { throw new Error("offline"); }, logger: { warn() {} } });
  // 19:40 in Dublin on 31 December: sunset is about 16:15, so nothing is sunny.
  for (const aspect of ["N", "S", "E", "W", "open"]) {
    const result = await sun.forVenue(
      { latitude: DUBLIN.latitude, longitude: DUBLIN.longitude, terraceAspect: aspect },
      new Date("2026-12-31T19:40:00Z"),
    );
    assert.equal(result.state, "dark", `a ${aspect} terrace should be dark at 19:40 in December`);
    assert.equal(result.sunUntil, null);
  }
});
