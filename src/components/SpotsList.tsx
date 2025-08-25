import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sun, Cloud, Star, Navigation, Clock } from "lucide-react";
import SpotDetailsModal from "./SpotDetailsModal";

const dublinSpots = [
  {
    id: 1,
    name: "The Greenhouse",
    location: "Temple Bar",
    status: "sunny" as const,
    rating: 4.8,
    distance: "0.2 km",
    sunUntil: "17:30",
    description: "Perfect south-facing terrace"
  },
  {
    id: 2,
    name: "Phoenix Park Pavilion",
    location: "Phoenix Park",
    status: "sunny" as const,
    rating: 4.6,
    distance: "1.2 km",
    sunUntil: "18:15",
    description: "Large outdoor seating area"
  },
  {
    id: 3,
    name: "Trinity Courtyard",
    location: "Trinity College",
    status: "shaded" as const,
    rating: 4.4,
    distance: "0.8 km",
    sunUntil: "14:30",
    description: "Historic setting, afternoon sun"
  },
  {
    id: 4,
    name: "St. Stephen's Green Cafe",
    location: "St. Stephen's Green",
    status: "sunny" as const,
    rating: 4.7,
    distance: "0.5 km",
    sunUntil: "16:45",
    description: "Garden view, prime location"
  }
];

const SpotsList = () => {
  const [filter, setFilter] = useState<"all" | "sunny" | "shaded">("all");
  const [selectedSpot, setSelectedSpot] = useState<typeof dublinSpots[0] | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSpotClick = (spot: typeof dublinSpots[0]) => {
    setSelectedSpot(spot);
    setIsModalOpen(true);
  };
  
  const filteredSpots = dublinSpots.filter(spot => 
    filter === "all" || spot.status === filter
  );
  
  const sunnyCount = dublinSpots.filter(s => s.status === "sunny").length;

  return (
    <div className="px-4 pb-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Nearby Spots</h2>
        <div className="text-sm text-muted-foreground">
          {sunnyCount} sunny now
        </div>
      </div>
      
      <div className="flex space-x-2 mb-4">
        <Button
          variant={filter === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("all")}
          className={`transition-all duration-200 hover:scale-105 ${filter === "all" ? "bg-dublin-green text-white" : "hover:bg-dublin-green/10"}`}
        >
          All ({dublinSpots.length})
        </Button>
        <Button
          variant={filter === "sunny" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("sunny")}
          className={`transition-all duration-200 hover:scale-105 ${filter === "sunny" ? "bg-sunny-bright text-foreground" : "hover:bg-sunny-bright/10"}`}
        >
          <Sun className="h-3 w-3 mr-1" />
          Sunny ({sunnyCount})
        </Button>
        <Button
          variant={filter === "shaded" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("shaded")}
          className={`transition-all duration-200 hover:scale-105 ${filter === "shaded" ? "bg-shade text-foreground" : "hover:bg-shade/20"}`}
        >
          <Cloud className="h-3 w-3 mr-1" />
          Shaded
        </Button>
      </div>
      
      <div className="space-y-3">
        {filteredSpots.map((spot) => (
          <Card 
            key={spot.id} 
            className="p-4 hover:shadow-lg transition-all duration-200 cursor-pointer hover:scale-[1.02] hover:border-sunny-bright/50"
            onClick={() => handleSpotClick(spot)}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center mb-1">
                  <h3 className="font-semibold text-base mr-2">{spot.name}</h3>
                  <Badge 
                    variant={spot.status === "sunny" ? "default" : "secondary"}
                    className={spot.status === "sunny" ? "bg-sunny-bright text-foreground" : "bg-shade text-foreground"}
                  >
                    {spot.status === "sunny" ? <Sun className="h-3 w-3 mr-1" /> : <Cloud className="h-3 w-3 mr-1" />}
                    {spot.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-1">{spot.location}</p>
                <p className="text-xs text-muted-foreground">{spot.description}</p>
              </div>
            </div>
            
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center space-x-3">
                <div className="flex items-center">
                  <Star className="h-3 w-3 text-sunny-warm mr-1" />
                  {spot.rating}
                </div>
                <div className="flex items-center text-muted-foreground">
                  <Navigation className="h-3 w-3 mr-1" />
                  {spot.distance}
                </div>
              </div>
              <div className="flex items-center text-muted-foreground">
                <Clock className="h-3 w-3 mr-1" />
                {spot.status === "sunny" ? `Sun until ${spot.sunUntil}` : `Sun from ${spot.sunUntil}`}
              </div>
            </div>
          </Card>
        ))}
      </div>
      
      <SpotDetailsModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        spot={selectedSpot}
      />
    </div>
  );
};

export default SpotsList;