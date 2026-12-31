// Client for the SunnySip API in server/.
//
// The app works without the API: when VITE_API_URL is unset every call here is
// skipped and the built-in venue list is used, so the static site behaves as it
// always has. See docs/backend.md for running the API.

const configuredBase = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

export const backendConfigured = configuredBase.length > 0;

export type SunState = "sunny" | "shaded" | "dark";
export type WeatherSource = "open-meteo" | "clear-sky";
export type ReportReason = "closed" | "not-sunny" | "wrong-details" | "other";

export interface VenueSun {
  state: SunState;
  score: number;
  exposure: number;
  sunUntil: string | null;
  cloudCover: number | null;
  sunAltitude: number;
  sunBearing: number;
  source: WeatherSource;
}

export interface Venue {
  id: string;
  name: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  terraceAspect: string;
  phone: string | null;
  contactUrl: string | null;
  mapsUrl: string | null;
  notes: string | null;
  sun: VenueSun | null;
}

export interface VenueWeather {
  source: WeatherSource;
  cloudCover: number | null;
  observedAt: string;
}

export interface VenueList {
  venues: Venue[];
  weather: VenueWeather;
}

export interface VenueDraft {
  name: string;
  area: string;
  address: string;
  latitude: string;
  longitude: string;
  terraceAspect: string;
  phone?: string;
  contactUrl?: string;
  mapsUrl?: string;
  notes?: string;
}

export interface VenueScheduleSlot {
  time: string;
  state: SunState;
  score: number;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!backendConfigured) {
    throw new ApiError("The SunnySip API is not configured.", 0, "not_configured");
  }

  let response: Response;
  try {
    response = await fetch(`${configuredBase}${path}`, {
      ...init,
      headers: {
        accept: "application/json",
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...init.headers,
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ApiError("The SunnySip API did not answer.", 0, "unreachable");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      error?.message ?? "The SunnySip API refused the request.",
      response.status,
      error?.code ?? "unknown",
    );
  }

  return body as T;
}

export function listVenues(): Promise<VenueList> {
  return request<VenueList>("/api/venues");
}

export function getVenue(id: string): Promise<{ venue: Venue; schedule: VenueScheduleSlot[] }> {
  return request(`/api/venues/${encodeURIComponent(id)}`);
}

export function submitVenue(draft: VenueDraft): Promise<{ submission: { id: string; status: string } }> {
  return request("/api/venues", { method: "POST", body: JSON.stringify(draft) });
}

export function reportIssue(
  venueId: string,
  report: { reason: ReportReason; note?: string },
): Promise<{ report: { id: string } }> {
  return request(`/api/venues/${encodeURIComponent(venueId)}/reports`, {
    method: "POST",
    body: JSON.stringify(report),
  });
}
