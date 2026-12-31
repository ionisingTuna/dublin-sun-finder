// Sun position and weather for SunnySip Dublin.
//
// The sun model is the NOAA solar position algorithm. It returns the sun's
// altitude and bearing for a place and a moment, which is accurate to about a
// tenth of a degree. Terrace shade is an estimate built on top of that: the
// sun's bearing is compared with the direction the terrace faces and mixed
// with the current cloud cover. Buildings, awnings, trees and hills are not
// modelled, so treat the result as a guide, not a measurement.

const RAD = Math.PI / 180;
const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";

// Bearing a terrace faces, in degrees clockwise from north. "open" means the
// seating is not screened on one side, so it takes the sun from any bearing.
export const ASPECT_BEARINGS = {
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
  open: 180,
};

// Below this altitude the sun is behind buildings or too low to feel warm.
const MIN_USEFUL_ALTITUDE = 4;
// Sun this far off the terrace's facing direction still reaches it.
const FULL_EXPOSURE_WITHIN = 90;
// Beyond this the terrace is treated as fully shaded by its own aspect.
const NO_EXPOSURE_BEYOND = 140;
// Score at which the terrace counts as sunny rather than shaded.
const SUNNY_SCORE = 0.35;

export function solarPosition(when, latitude, longitude) {
  const date = when instanceof Date ? when : new Date(when);
  if (Number.isNaN(date.getTime())) throw new TypeError("solarPosition needs a valid date");
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new TypeError("solarPosition needs numeric latitude and longitude");
  }

  const julianDay = date.getTime() / 86_400_000 + 2440587.5;
  const centuries = (julianDay - 2451545) / 36525;

  const meanLongitude = (280.46646 + centuries * (36000.76983 + 0.0003032 * centuries)) % 360;
  const meanAnomaly = 357.52911 + centuries * (35999.05029 - 0.0001537 * centuries);
  const eccentricity = 0.016708634 - centuries * (0.000042037 + 0.0000001267 * centuries);

  const centre = Math.sin(meanAnomaly * RAD) * (1.914602 - centuries * (0.004817 + 0.000014 * centuries))
    + Math.sin(2 * meanAnomaly * RAD) * (0.019993 - 0.000101 * centuries)
    + Math.sin(3 * meanAnomaly * RAD) * 0.000289;
  const trueLongitude = meanLongitude + centre;

  const ascendingNode = 125.04 - 1934.136 * centuries;
  const apparentLongitude = trueLongitude - 0.00569 - 0.00478 * Math.sin(ascendingNode * RAD);

  const meanObliquity = 23 + (26 + (21.448 - centuries * (46.815 + centuries * (0.00059 - centuries * 0.001813))) / 60) / 60;
  const obliquity = meanObliquity + 0.00256 * Math.cos(ascendingNode * RAD);

  const declination = Math.asin(Math.sin(obliquity * RAD) * Math.sin(apparentLongitude * RAD));

  // Equation of time in minutes. NOAA's terms are the radian measures read as
  // degrees, so no conversion factor is applied here.
  const y = Math.tan((obliquity * RAD) / 2) ** 2;
  const equationOfTime = 4 * (
    y * Math.sin(2 * meanLongitude * RAD)
    - 2 * eccentricity * Math.sin(meanAnomaly * RAD)
    + 4 * eccentricity * y * Math.sin(meanAnomaly * RAD) * Math.cos(2 * meanLongitude * RAD)
    - 0.5 * y * y * Math.sin(4 * meanLongitude * RAD)
    - 1.25 * eccentricity * eccentricity * Math.sin(2 * meanAnomaly * RAD)
  );

  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  const trueSolarMinutes = utcMinutes + equationOfTime + 4 * longitude;
  const hourAngle = (trueSolarMinutes / 4) - 180;

  const latitudeRad = latitude * RAD;
  const cosZenith = Math.sin(latitudeRad) * Math.sin(declination)
    + Math.cos(latitudeRad) * Math.cos(declination) * Math.cos(hourAngle * RAD);
  const altitude = Math.asin(Math.max(-1, Math.min(1, cosZenith))) / RAD;

  const azimuth = Math.atan2(
    Math.sin(hourAngle * RAD),
    Math.cos(hourAngle * RAD) * Math.sin(latitudeRad) - Math.tan(declination) * Math.cos(latitudeRad),
  ) / RAD + 180;

  return {
    altitude,
    azimuth: (azimuth + 360) % 360,
    declination: declination / RAD,
    equationOfTime,
  };
}

export function angleBetween(first, second) {
  return Math.abs((((first - second) % 360) + 540) % 360 - 180);
}

// How much of the sun's warmth reaches a terrace: 0 (fully shaded by its own
// aspect) to 1 (square on). Cloud is applied separately.
export function aspectExposure(sunBearing, aspect) {
  const facing = ASPECT_BEARINGS[aspect] ?? ASPECT_BEARINGS.open;
  const difference = angleBetween(sunBearing, facing);
  if (difference <= FULL_EXPOSURE_WITHIN) return 1;
  if (difference >= NO_EXPOSURE_BEYOND) return 0;
  return (NO_EXPOSURE_BEYOND - difference) / (NO_EXPOSURE_BEYOND - FULL_EXPOSURE_WITHIN);
}

export function sunState({ position, aspect, cloudCover }) {
  if (position.altitude <= MIN_USEFUL_ALTITUDE) {
    return { state: "dark", score: 0, exposure: 0 };
  }
  const exposure = aspectExposure(position.azimuth, aspect);
  const cloud = Number.isFinite(cloudCover) ? Math.max(0, Math.min(100, cloudCover)) : 0;
  const score = exposure * (1 - cloud / 100);
  return {
    state: score >= SUNNY_SCORE ? "sunny" : "shaded",
    score: Number(score.toFixed(3)),
    exposure: Number(exposure.toFixed(3)),
  };
}

function roundCoordinate(value) {
  return Math.round(value * 1000) / 1000;
}

// Open-Meteo returns local wall-clock stamps without an offset. The service asks
// for UTC, so a stamp without a zone is read as UTC.
function parseStamp(stamp) {
  const raw = String(stamp);
  return Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ? `${raw}:00Z` : raw);
}

function nearestHourly(hourly, when) {
  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly?.cloud_cover)) return null;
  const target = when.getTime();
  let best = null;
  hourly.time.forEach((stamp, index) => {
    const cloud = hourly.cloud_cover[index];
    const time = parseStamp(stamp);
    if (!Number.isFinite(cloud) || Number.isNaN(time)) return;
    const distance = Math.abs(time - target);
    if (best === null || distance < best.distance) best = { distance, cloud };
  });
  return best ? best.cloud : null;
}

export function createSunService({
  fetchImpl = globalThis.fetch,
  now = () => new Date(),
  cacheMinutes = 10,
  weatherUrl = OPEN_METEO_URL,
  logger = console,
} = {}) {
  let cache = { key: null, expiresAt: 0, value: null };

  async function conditions(latitude, longitude) {
    const key = `${roundCoordinate(latitude)},${roundCoordinate(longitude)}`;
    const stamp = now().getTime();
    if (cache.key === key && cache.expiresAt > stamp) return cache.value;

    const url = new URL(weatherUrl);
    url.searchParams.set("latitude", String(roundCoordinate(latitude)));
    url.searchParams.set("longitude", String(roundCoordinate(longitude)));
    url.searchParams.set("current", "cloud_cover");
    url.searchParams.set("hourly", "cloud_cover");
    url.searchParams.set("forecast_days", "1");
    url.searchParams.set("timezone", "UTC");

    // Without a forecast the estimate falls back to clear sky, so the source
    // says so rather than pretending the sky is cloudless.
    let value = { source: "clear-sky", cloudCover: null, hourly: null };
    try {
      const response = await fetchImpl(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error(`weather service answered ${response.status}`);
      const payload = await response.json();
      const current = payload?.current?.cloud_cover;
      value = {
        source: "open-meteo",
        cloudCover: Number.isFinite(current) ? current : null,
        hourly: payload?.hourly ?? null,
      };
    } catch (error) {
      logger.warn(`sun: falling back to a clear-sky estimate (${error.message})`);
    }

    cache = { key, expiresAt: stamp + cacheMinutes * 60_000, value };
    return value;
  }

  async function forVenue(venue, at = now()) {
    const position = solarPosition(at, venue.latitude, venue.longitude);
    const weather = await conditions(venue.latitude, venue.longitude);
    const cloudCover = weather.source === "open-meteo"
      ? (nearestHourly(weather.hourly, at) ?? weather.cloudCover)
      : null;
    const { state, score, exposure } = sunState({
      position,
      aspect: venue.terraceAspect ?? venue.terrace_aspect ?? "open",
      cloudCover,
    });

    return {
      state,
      score,
      exposure,
      sunUntil: state === "sunny" ? sunUntil(venue, at) : null,
      cloudCover,
      sunAltitude: Number(position.altitude.toFixed(1)),
      sunBearing: Number(position.azimuth.toFixed(0)),
      source: weather.source,
    };
  }

  // Last moment in the next eight hours at which the terrace still counts as
  // sunny. Clear-sky maths only: the forecast cloud is a single current value,
  // so the trend matters more than the minute.
  function sunUntil(venue, at) {
    const stepMinutes = 15;
    let lastSunny = null;
    for (let step = 1; step <= (8 * 60) / stepMinutes; step += 1) {
      const moment = new Date(at.getTime() + step * stepMinutes * 60_000);
      const position = solarPosition(moment, venue.latitude, venue.longitude);
      const { state } = sunState({
        position,
        aspect: venue.terraceAspect ?? venue.terrace_aspect ?? "open",
        cloudCover: 0,
      });
      if (state !== "sunny") break;
      lastSunny = moment;
    }
    return lastSunny ? lastSunny.toISOString() : null;
  }

  return { forVenue, conditions };
}
