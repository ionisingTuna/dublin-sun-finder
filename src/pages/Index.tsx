import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Cloud, ExternalLink, Flag, Heart, Moon, Navigation, Phone, Plus, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ApiError,
  backendConfigured,
  listVenues,
  reportIssue,
  submitVenue,
  type ReportReason,
  type Venue,
  type VenueWeather,
} from "@/lib/api";

// Used when the API is not configured, so the static site keeps working.
const builtInVenues: Venue[] = [
  {
    id: "pavilion",
    name: "Pavilion Bar",
    area: "Trinity College",
    address: "College Green, South-East Inner City, Dublin, Ireland",
    latitude: 53.3442,
    longitude: -6.2594,
    terraceAspect: "S",
    phone: null,
    contactUrl: "https://www.pavilionbar.ie/info",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Pavilion+Bar&query_place_id=ChIJYZ6khZAOZ0gR0Sq8oY7nDcM",
    notes: null,
    sun: null,
  },
  {
    id: "tea-rooms",
    name: "Phoenix Park Tea Rooms",
    area: "Phoenix Park",
    address: "Chesterfield Ave, Saint James, Dublin, Ireland",
    latitude: 53.3569,
    longitude: -6.3299,
    terraceAspect: "open",
    phone: "+35316719376",
    contactUrl: "https://phoenixparkcafe.ie/tea-rooms/",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Phoenix+Park+Tea+Rooms&query_place_id=ChIJA133-gANZ0gRnPoFzSd9pxE",
    notes: null,
    sun: null,
  },
  {
    id: "woollen-mills",
    name: "The Woollen Mills",
    area: "North Quays",
    address: "Entrance on, 42 Ormond Quay Lower, Liffey St. Lower, North City, Dublin 1, D01 H304, Ireland",
    latitude: 53.3465,
    longitude: -6.2654,
    terraceAspect: "S",
    phone: "+35318280835",
    contactUrl: "https://www.thewoollenmills.com/contact.htm",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Woollen+Mills&query_place_id=ChIJXRnkfoIOZ0gRXvx4BukwPoc",
    notes: null,
    sun: null,
  },
];

const savedKey = "sunnysip:saved-venues";

const reportReasons: { value: ReportReason; label: string }[] = [
  { value: "closed", label: "This place has closed" },
  { value: "not-sunny", label: "It is in shade, not sunny" },
  { value: "wrong-details", label: "The details are wrong" },
  { value: "other", label: "Something else" },
];

const aspects = ["open", "N", "NE", "E", "SE", "S", "SW", "W", "NW"];

function readSaved(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(savedKey) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function routeUrl(venue: Venue) {
  const route = new URL("https://www.google.com/maps/dir/");
  route.searchParams.set("api", "1");
  route.searchParams.set("destination", `${venue.name}, ${venue.address}`);
  if (venue.mapsUrl) {
    try {
      const placeId = new URL(venue.mapsUrl).searchParams.get("query_place_id");
      if (placeId) route.searchParams.set("destination_place_id", placeId);
    } catch {
      // A malformed stored link is not worth failing the directions button over.
    }
  }
  return route.href;
}

const dublinClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

const dublinTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Dublin", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function localDublin(date = new Date()) {
  const parts = Object.fromEntries(dublinClock.formatToParts(date).map(({ type, value }) => [type, value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

function timeLabel(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

function daylightHours(day: string) {
  // Approximate solar declination and equation of time at noon, then convert
  // the estimated horizon crossings to Dublin wall time, including summer time.
  const [year, month, date] = day.split("-").map(Number);
  const at = Date.UTC(year, month - 1, date);
  const ordinal = (at - Date.UTC(year, 0, 1)) / 86_400_000;
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
  const g = 2 * Math.PI * ordinal / days;
  const equation = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const declination = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g)
    - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g)
    - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const rad = Math.PI / 180;
  const latitude = 53.35 * rad;
  const longitude = -6.26;
  const angle = Math.acos(Math.cos(90.833 * rad) / (Math.cos(latitude) * Math.cos(declination))
    - Math.tan(latitude) * Math.tan(declination)) / rad;
  const noonUtc = 720 - 4 * longitude - equation;
  const localMinutes = (minutes: number) => localDublin(new Date(at + Math.round(minutes) * 60_000)).minutes;
  return { rise: localMinutes(noonUtc - 4 * angle), set: localMinutes(noonUtc + 4 * angle) };
}

function sunLabel(venue: Venue) {
  if (!venue.sun) return null;
  if (venue.sun.state === "sunny") return "Sunny now";
  if (venue.sun.state === "shaded") return "In shade";
  return "After dark";
}

const Index = () => {
  const [venues, setVenues] = useState<Venue[]>(builtInVenues);
  const [weather, setWeather] = useState<VenueWeather | null>(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(backendConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [onlySaved, setOnlySaved] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [preview, setPreview] = useState(() => localDublin());
  const [addOpen, setAddOpen] = useState(false);
  const [reportFor, setReportFor] = useState<Venue | null>(null);

  const { rise, set } = daylightHours(preview.day);
  const fraction = (preview.minutes - rise) / (set - rise);
  const daylight = fraction > 0 && fraction < 1 ? Math.round(100 * Math.sin(fraction * Math.PI)) : 0;
  const visible = onlySaved ? venues.filter((venue) => saved.includes(venue.id)) : venues;

  const load = useCallback(async () => {
    if (!backendConfigured) return;
    setLoading(true);
    try {
      const result = await listVenues();
      setVenues(result.venues);
      setWeather(result.weather);
      setLive(true);
      setLoadError(null);
      setSaved((current) => current.filter((id) => result.venues.some((venue) => venue.id === id)));
    } catch (error) {
      setVenues(builtInVenues);
      setLive(false);
      setLoadError(error instanceof ApiError ? error.message : "The SunnySip API did not answer.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter((key) => key !== id) : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem(savedKey, JSON.stringify(next));
      setStorageUnavailable(false);
    } catch {
      setStorageUnavailable(true);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <Link to="/" className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-4 font-semibold">
          <Sun className="size-6 text-sunny-bright" aria-hidden="true" />
          SunnySip Dublin
        </Link>
      </header>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        <section aria-labelledby="venues-heading" className="space-y-4">
          <div>
            <h1 id="venues-heading" className="text-3xl font-bold">Dublin terrace guide</h1>
            <p className="mt-2 text-muted-foreground">
              {live
                ? "Sun and shade are estimated from the sun's position, the way each terrace faces and the current cloud cover. Check with the venue before you head out."
                : "Open directions or check with the venue before heading out. This guide does not show live weather, opening hours or terrace shade."}
            </p>
            {live && weather && (
              <p className="mt-2 text-sm text-muted-foreground">
                {weather.source === "open-meteo" && weather.cloudCover !== null
                  ? `Cloud cover now: ${weather.cloudCover}% (Open-Meteo, ${dublinTime.format(new Date(weather.observedAt))} Dublin time).`
                  : "Cloud cover is unavailable right now, so the estimate assumes a clear sky."}
              </p>
            )}
            {loadError && (
              <p role="status" className="mt-2 text-sm text-muted-foreground">
                {loadError} Showing the built-in list.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={onlySaved ? "default" : "outline"} aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
              Saved places ({saved.length})
            </Button>
            <Button type="button" variant="outline" onClick={() => setAddOpen(true)}>
              <Plus className="mr-2 size-4" aria-hidden="true" />Add a spot
            </Button>
            {backendConfigured && (
              <Button type="button" variant="ghost" onClick={() => void load()} disabled={loading}>
                {loading ? "Refreshing" : "Refresh sun status"}
              </Button>
            )}
          </div>
          {storageUnavailable && <p role="status" className="text-sm text-muted-foreground">Saved places are only available until you close this page.</p>}
          {visible.length === 0 && <p className="text-muted-foreground">No saved places yet. Turn off the filter to browse the guide.</p>}
          <ul className="grid gap-3">
            {visible.map((venue) => {
              const isSaved = saved.includes(venue.id);
              const label = sunLabel(venue);
              return (
                <li key={venue.id}>
                  <Card className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">{venue.name}</h2>
                        <p className="text-sm text-muted-foreground">{venue.area} · {venue.address}</p>
                        {label && (
                          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                            <Badge variant={venue.sun?.state === "sunny" ? "default" : "outline"}>
                              {venue.sun?.state === "sunny" && <Sun className="mr-1 size-3" aria-hidden="true" />}
                              {venue.sun?.state === "shaded" && <Cloud className="mr-1 size-3" aria-hidden="true" />}
                              {venue.sun?.state === "dark" && <Moon className="mr-1 size-3" aria-hidden="true" />}
                              {label}
                            </Badge>
                            {venue.sun?.state === "sunny" && venue.sun.sunUntil && (
                              <span className="text-muted-foreground">
                                Sun until about {dublinTime.format(new Date(venue.sun.sunUntil))}
                              </span>
                            )}
                            {venue.sun && venue.sun.cloudCover !== null && (
                              <span className="text-muted-foreground">Cloud {venue.sun.cloudCover}%</span>
                            )}
                          </p>
                        )}
                        {venue.notes && <p className="mt-2 text-sm text-muted-foreground">{venue.notes}</p>}
                      </div>
                      <Button type="button" size="icon" variant="outline" className="shrink-0" aria-label={`Save ${venue.name}`} aria-pressed={isSaved} onClick={() => toggleSaved(venue.id)}>
                        <Heart className={`size-4 ${isSaved ? "fill-current text-accent" : ""}`} aria-hidden="true" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <a href={routeUrl(venue)} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${venue.name} in Google Maps (opens in a new tab)`}>
                          <Navigation className="mr-2 size-4" aria-hidden="true" />Directions
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="outline">
                        {venue.phone ? (
                          <a href={`tel:${venue.phone}`} aria-label={`Call ${venue.name}`}><Phone className="mr-2 size-4" aria-hidden="true" />Call</a>
                        ) : (
                          <a href={venue.contactUrl ?? routeUrl(venue)} target="_blank" rel="noopener noreferrer" aria-label={`Contact ${venue.name} (opens in a new tab)`}><ExternalLink className="mr-2 size-4" aria-hidden="true" />Venue info</a>
                        )}
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setReportFor(venue)}>
                        <Flag className="mr-2 size-4" aria-hidden="true" />Report
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
        <Card className="space-y-4 p-4" id="sun-preview">
          <div>
            <h2 className="text-lg font-semibold">Dublin daylight estimate</h2>
            <p className="text-sm text-muted-foreground">Approximate sunrise and sunset for central Dublin. This is a daylight guide, not live weather or terrace shade.</p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm" htmlFor="preview-date">
              Dublin date
              <input id="preview-date" type="date" min="1900-01-01" max="2099-12-31" value={preview.day}
                className="rounded-md border border-input bg-background p-2"
                onChange={(event) => {
                  const date = event.currentTarget.value;
                  if (date && event.currentTarget.validity.valid) setPreview((current) => ({ ...current, day: date }));
                }} />
            </label>
            <Button variant="outline" className="hover:text-foreground" type="button" onClick={() => setPreview(localDublin())}>Now in Dublin</Button>
          </div>
          <div className="space-y-2">
            <label htmlFor="preview-time" className="text-sm font-medium">Dublin time: {timeLabel(preview.minutes)}</label>
            <input id="preview-time" type="range" className="w-full accent-sunny-bright" value={preview.minutes}
              min={0} max={1439} aria-valuetext={timeLabel(preview.minutes)}
              onChange={(event) => {
                const minutes = event.currentTarget.valueAsNumber;
                setPreview((current) => ({ ...current, minutes }));
              }} />
          </div>
          <p className="text-sm text-muted-foreground">Sunrise about {timeLabel(rise)} · Sunset about {timeLabel(set)}, Dublin time</p>
          <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Relative daylight estimate" aria-valuenow={daylight}>
            <div className="h-full bg-sunny-bright" style={{ width: `${daylight}%` }} />
          </div>
        </Card>
      </main>

      <AddSpotDialog open={addOpen} onOpenChange={setAddOpen} onAdded={() => void load()} />
      <ReportDialog venue={reportFor} onOpenChange={(open) => { if (!open) setReportFor(null); }} />
    </div>
  );
};

function AddSpotDialog({ open, onOpenChange, onAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onAdded: () => void }) {
  const [draft, setDraft] = useState({ name: "", area: "", address: "", latitude: "", longitude: "", terraceAspect: "open", phone: "", contactUrl: "", notes: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof typeof draft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function send() {
    setSending(true);
    setError(null);
    try {
      await submitVenue(draft);
      toast.success("Thanks. A moderator reviews new spots before they appear.");
      setDraft({ name: "", area: "", address: "", latitude: "", longitude: "", terraceAspect: "open", phone: "", contactUrl: "", notes: "" });
      onOpenChange(false);
      onAdded();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not send that spot.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a sunny spot</DialogTitle>
          <DialogDescription>
            {backendConfigured
              ? "Send a terrace for review. Nothing appears in the guide until a moderator approves it."
              : "Adding spots needs the SunnySip API. See docs/backend.md for how to run it."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1">
            <Label htmlFor="spot-name">Name</Label>
            <Input id="spot-name" value={draft.name} onChange={(event) => update("name", event.target.value)} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-area">Area</Label>
            <Input id="spot-area" value={draft.area} onChange={(event) => update("area", event.target.value)} placeholder="Portobello" />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-address">Address</Label>
            <Input id="spot-address" value={draft.address} onChange={(event) => update("address", event.target.value)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Label htmlFor="spot-latitude">Latitude</Label>
              <Input id="spot-latitude" inputMode="decimal" value={draft.latitude} onChange={(event) => update("latitude", event.target.value)} placeholder="53.3306" />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="spot-longitude">Longitude</Label>
              <Input id="spot-longitude" inputMode="decimal" value={draft.longitude} onChange={(event) => update("longitude", event.target.value)} placeholder="-6.2653" />
            </div>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-aspect">Which way does the terrace face?</Label>
            <Select value={draft.terraceAspect} onValueChange={(value) => update("terraceAspect", value)}>
              <SelectTrigger id="spot-aspect"><SelectValue /></SelectTrigger>
              <SelectContent>
                {aspects.map((aspect) => (
                  <SelectItem key={aspect} value={aspect}>{aspect === "open" ? "Open, no single side" : aspect}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-phone">Phone (optional)</Label>
            <Input id="spot-phone" value={draft.phone} onChange={(event) => update("phone", event.target.value)} />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-contact">Website or contact link (optional)</Label>
            <Input id="spot-contact" value={draft.contactUrl} onChange={(event) => update("contactUrl", event.target.value)} placeholder="https://" />
          </div>
          <div className="grid gap-1">
            <Label htmlFor="spot-notes">Anything else (optional)</Label>
            <Textarea id="spot-notes" value={draft.notes} onChange={(event) => update("notes", event.target.value)} maxLength={500} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={() => void send()} disabled={sending || !backendConfigured || draft.name.trim().length < 2}>
            {sending ? "Sending" : "Send for review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReportDialog({ venue, onOpenChange }: { venue: Venue | null; onOpenChange: (open: boolean) => void }) {
  const [reason, setReason] = useState<ReportReason>("not-sunny");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    if (!venue) return;
    setSending(true);
    setError(null);
    try {
      await reportIssue(venue.id, { reason, note: note.trim() || undefined });
      toast.success("Report sent. Thanks for the correction.");
      setNote("");
      onOpenChange(false);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not send that report.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={venue !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report {venue?.name}</DialogTitle>
          <DialogDescription>
            {backendConfigured
              ? "Reports go to the moderator who keeps this guide up to date."
              : "Reports need the SunnySip API. See docs/backend.md for how to run it."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1">
            <Label htmlFor="report-reason">What is wrong?</Label>
            <Select value={reason} onValueChange={(value) => setReason(value as ReportReason)}>
              <SelectTrigger id="report-reason"><SelectValue /></SelectTrigger>
              <SelectContent>
                {reportReasons.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1">
            <Label htmlFor="report-note">Details (optional)</Label>
            <Textarea id="report-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={() => void send()} disabled={sending || !backendConfigured}>
            {sending ? "Sending" : "Send report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default Index;
