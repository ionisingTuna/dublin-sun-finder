import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sun, Cloud, MapPin, Star, Clock, Users } from "lucide-react";

// Mock data for Dublin cafes
const dublinCafes = [
  {
    id: 1,
    name: "The Greenhouse Cafe",
    location: "Temple Bar",
    status: "sunny",
    rating: 4.8,
    sunUntil: "17:30",
    coordinates: { lat: 53.3448, lng: -6.2678 },
    reviews: 127
  },
  {
    id: 2,
    name: "Phoenix Park Pavilion",
    location: "Phoenix Park",
    status: "sunny",
    rating: 4.6,
    sunUntil: "18:15",
    coordinates: { lat: 53.3558, lng: -6.3298 },
    reviews: 89
  },
  {
    id: 3,
    name: "Trinity College Terrace",
    location: "Trinity College",
    status: "shaded",
    rating: 4.4,
    sunUntil: "14:30",
    coordinates: { lat: 53.3438, lng: -6.2546 },
    reviews: 156
  },
  {
    id: 4,
    name: "St. Stephen's Green Cafe",
    location: "St. Stephen's Green",
    status: "sunny",
    rating: 4.7,
    sunUntil: "16:45",
    coordinates: { lat: 53.3387, lng: -6.2613 },
    reviews: 203
  }
];

const MapView = () => {
  const [selectedCafe, setSelectedCafe] = useState<number | null>(null);
  const [currentTime] = useState(new Date().toLocaleTimeString('en-GB', { 
    hour: '2-digit', 
    minute: '2-digit' 
  }));

  return (
    <section className="py-16 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-sunny-bright to-dublin-green bg-clip-text text-transparent">
              Dublin's Sunny Spots
            </span>
          </h2>
          <p className="text-xl text-muted-foreground mb-6">
            Current time: {currentTime} | Live sun tracking active
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Map Placeholder */}
          <div className="lg:col-span-2">
            <Card className="h-96 lg:h-[600px] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-sunny/10 to-dublin-green/10 flex items-center justify-center">
                <div className="text-center">
                  <MapPin className="h-16 w-16 text-sunny-bright mx-auto mb-4" />
                  <h3 className="text-2xl font-semibold mb-2">Interactive Map</h3>
                  <p className="text-muted-foreground mb-4">
                    Real-time sun tracking coming soon
                  </p>
                  <div className="flex items-center justify-center space-x-4">
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-sunny-bright rounded-full mr-2"></div>
                      <span className="text-sm">Sunny</span>
                    </div>
                    <div className="flex items-center">
                      <div className="w-4 h-4 bg-shade rounded-full mr-2"></div>
                      <span className="text-sm">Shaded</span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Mock sun position indicator */}
              <div className="absolute top-6 right-6 bg-sunny-bright text-foreground rounded-full p-3 shadow-lg">
                <Sun className="h-6 w-6" />
              </div>
            </Card>
          </div>

          {/* Cafes List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">Nearby Spots</h3>
              <Badge variant="outline" className="border-sunny-bright text-sunny-bright">
                <Sun className="h-3 w-3 mr-1" />
                Live
              </Badge>
            </div>
            
            {dublinCafes.map((cafe) => (
              <Card 
                key={cafe.id} 
                className={`p-4 cursor-pointer transition-all duration-200 hover:shadow-lg ${
                  selectedCafe === cafe.id ? 'ring-2 ring-sunny-bright' : ''
                }`}
                onClick={() => setSelectedCafe(cafe.id === selectedCafe ? null : cafe.id)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-lg">{cafe.name}</h4>
                    <p className="text-sm text-muted-foreground">{cafe.location}</p>
                  </div>
                  <Badge variant={cafe.status === 'sunny' ? 'default' : 'secondary'} 
                         className={cafe.status === 'sunny' ? 'bg-sunny-bright text-foreground' : 'bg-shade text-foreground'}>
                    {cafe.status === 'sunny' ? <Sun className="h-3 w-3 mr-1" /> : <Cloud className="h-3 w-3 mr-1" />}
                    {cafe.status}
                  </Badge>
                </div>
                
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center">
                      <Star className="h-4 w-4 text-sunny-warm mr-1" />
                      {cafe.rating}
                    </div>
                    <div className="flex items-center text-muted-foreground">
                      <Users className="h-4 w-4 mr-1" />
                      {cafe.reviews}
                    </div>
                  </div>
                  <div className="flex items-center text-muted-foreground">
                    <Clock className="h-4 w-4 mr-1" />
                    {cafe.status === 'sunny' ? `Sun until ${cafe.sunUntil}` : `Shaded until ${cafe.sunUntil}`}
                  </div>
                </div>
              </Card>
            ))}
            
            <Button variant="outline" className="w-full border-dublin-green text-dublin-green hover:bg-dublin-green hover:text-white">
              <MapPin className="h-4 w-4 mr-2" />
              Suggest a New Spot
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MapView;