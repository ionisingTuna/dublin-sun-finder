import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Heart, Navigation, Phone, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const venues = [
  {
    "name": "Pavilion Bar",
    "address": "College Green, South-East Inner City, Dublin, Ireland",
    "mapsUrl": "https://www.google.com/maps/search/?api=1&query=Pavilion+Bar&query_place_id=ChIJYZ6khZAOZ0gR0Sq8oY7nDcM",
    "id": "pavilion",
    "area": "Trinity College",
    "phone": null,
    "contactUrl": "https://www.pavilionbar.ie/info"
  },
  {
    "name": "Phoenix Park Tea Rooms",
    "address": "Chesterfield Ave, Saint James, Dublin, Ireland",
    "mapsUrl": "https://www.google.com/maps/search/?api=1&query=Phoenix+Park+Tea+Rooms&query_place_id=ChIJA133-gANZ0gRnPoFzSd9pxE",
    "id": "tea-rooms",
    "area": "Phoenix Park",
    "phone": "+35316719376",
    "contactUrl": "https://phoenixparkcafe.ie/tea-rooms/"
  },
  {
    "name": "The Woollen Mills",
    "address": "Entrance on, 42 Ormond Quay Lower, Liffey St. Lower, North City, Dublin 1, D01 H304, Ireland",
    "mapsUrl": "https://www.google.com/maps/search/?api=1&query=The+Woollen+Mills&query_place_id=ChIJXRnkfoIOZ0gRXvx4BukwPoc",
    "id": "woollen-mills",
    "area": "North Quays",
    "phone": "+35318280835",
    "contactUrl": "https://www.thewoollenmills.com/contact.htm"
  }
];
const savedKey = "sunnysip:saved-venues";

function readSaved(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(savedKey) ?? "[]");
    return Array.isArray(stored) ? venues.filter((venue) => stored.includes(venue.id)).map((venue) => venue.id) : [];
  } catch {
    return [];
  }
}

function routeUrl(venue: (typeof venues)[number]) {
  const placeId = new URL(venue.mapsUrl).searchParams.get("query_place_id");
  const route = new URL("https://www.google.com/maps/dir/");
  route.searchParams.set("api", "1");
  route.searchParams.set("destination", `${venue.name}, ${venue.address}`);
  if (placeId) route.searchParams.set("destination_place_id", placeId);
  return route.href;
}

const dublinClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Dublin", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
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

const Index = () => {
  const [saved, setSaved] = useState(readSaved);
  const [onlySaved, setOnlySaved] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [preview, setPreview] = useState(() => localDublin());
  const { rise, set } = daylightHours(preview.day);
  const fraction = (preview.minutes - rise) / (set - rise);
  const daylight = fraction > 0 && fraction < 1 ? Math.round(100 * Math.sin(fraction * Math.PI)) : 0;
  const visible = onlySaved ? venues.filter((venue) => saved.includes(venue.id)) : venues;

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
            <p className="mt-2 text-muted-foreground">Open directions or check with the venue before heading out. This guide does not show live weather, opening hours or terrace shade.</p>
          </div>
          <Button type="button" variant={onlySaved ? "default" : "outline"} aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}>
            Saved places ({saved.length})
          </Button>
          {storageUnavailable && <p role="status" className="text-sm text-muted-foreground">Saved places are only available until you close this page.</p>}
          {visible.length === 0 && <p className="text-muted-foreground">No saved places yet. Turn off the filter to browse the guide.</p>}
          <ul className="grid gap-3">
            {visible.map((venue) => {
              const isSaved = saved.includes(venue.id);
              return (
                <li key={venue.id}>
                  <Card className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-lg font-semibold">{venue.name}</h2>
                        <p className="text-sm text-muted-foreground">{venue.area} · {venue.address}</p>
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
                          <a href={venue.contactUrl} target="_blank" rel="noopener noreferrer" aria-label={`Contact ${venue.name} (opens in a new tab)`}><ExternalLink className="mr-2 size-4" aria-hidden="true" />Venue info</a>
                        )}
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
    </div>
  );
};

export default Index;
