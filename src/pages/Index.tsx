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

const Index = () => {
  const [saved, setSaved] = useState(readSaved);
  const [onlySaved, setOnlySaved] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [hour, setHour] = useState(12);
  const daylight = hour > 7 && hour < 20 ? Math.round(100 * Math.sin((hour - 7) / 13 * Math.PI)) : 0;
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
            <h2 className="text-lg font-semibold">Sunlight demo</h2>
            <p className="text-sm text-muted-foreground">An example daylight curve, not a forecast for these venues.</p>
          </div>
          <div className="flex items-center gap-3">
            <output className="font-semibold tabular-nums" aria-live="polite">{String(hour).padStart(2, "0")}:00</output>
            <input type="range" className="w-full accent-sunny-bright" value={hour} min={0} max={23} onChange={(event) => setHour(event.currentTarget.valueAsNumber)} aria-label="Example hour" />
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Example daylight" aria-valuenow={daylight}>
            <div className="h-full bg-sunny-bright" style={{ width: `${daylight}%` }} />
          </div>
        </Card>
      </main>
    </div>
  );
};

export default Index;
