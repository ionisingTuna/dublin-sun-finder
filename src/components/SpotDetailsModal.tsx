import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { X, Sun, Cloud, Star, Navigation, Clock, Phone, Globe, Flag, Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SpotDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  spot: {
    id: number;
    name: string;
    location: string;
    status: "sunny" | "shaded";
    rating: number;
    distance: string;
    sunUntil: string;
    description: string;
  } | null;
}

const SpotDetailsModal = ({ isOpen, onClose, spot }: SpotDetailsModalProps) => {
  const { toast } = useToast();

  if (!isOpen || !spot) return null;

  const handleGetDirections = () => {
    toast({
      title: "Opening Directions",
      description: `Getting directions to ${spot.name}...`
    });
  };

  const handleCallSpot = () => {
    toast({
      title: "Contact Info",
      description: "Phone number would be shown in a real app"
    });
  };

  const handleReportIssue = () => {
    toast({
      title: "Report Submitted",
      description: "Thanks for helping keep SunnySip accurate!"
    });
  };

  const handleFavorite = () => {
    toast({
      title: "Added to Favorites ❤️",
      description: `${spot.name} saved to your sunny spots list`
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto animate-scale-in">
        <div className="sticky top-0 bg-card/95 backdrop-blur-sm border-b p-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <h2 className="text-xl font-semibold mr-3">{spot.name}</h2>
                <Badge 
                  variant={spot.status === "sunny" ? "default" : "secondary"}
                  className={`${spot.status === "sunny" ? "bg-sunny-bright text-foreground animate-pulse-glow" : "bg-shade text-foreground"}`}
                >
                  {spot.status === "sunny" ? <Sun className="h-3 w-3 mr-1" /> : <Cloud className="h-3 w-3 mr-1" />}
                  {spot.status} now
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">{spot.location}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="hover:scale-110 transition-transform">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <div className="p-4 space-y-4">
          {/* Status Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-muted/50 rounded-lg p-3">
              <div className="flex items-center text-sm font-medium mb-1">
                <Star className="h-4 w-4 text-sunny-warm mr-1" />
                Rating
              </div>
              <div className="text-lg font-semibold">{spot.rating}/5</div>
            </div>
            <div className="bg-muted/50 rounded-lg p-3">
              <div className="flex items-center text-sm font-medium mb-1">
                <Navigation className="h-4 w-4 text-dublin-green mr-1" />
                Distance
              </div>
              <div className="text-lg font-semibold">{spot.distance}</div>
            </div>
          </div>
          
          {/* Sun Status */}
          <div className="bg-gradient-to-r from-sunny/10 to-sunny-warm/10 rounded-lg p-4">
            <div className="flex items-center mb-2">
              <Clock className="h-4 w-4 text-sunny-bright mr-2" />
              <span className="font-medium">Sun Schedule</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {spot.status === "sunny" 
                ? `Currently sunny until ${spot.sunUntil}` 
                : `Shaded until ${spot.sunUntil}, then sunny`}
            </p>
          </div>
          
          {/* Description */}
          <div>
            <h3 className="font-medium mb-2">About this spot</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{spot.description}</p>
          </div>
          
          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3">
              <Button 
                onClick={handleGetDirections}
                className="bg-dublin-green hover:bg-dublin-green/90 text-white transition-all duration-200 hover:scale-[1.02]"
              >
                <Navigation className="h-4 w-4 mr-2" />
                Directions
              </Button>
              <Button 
                onClick={handleFavorite}
                variant="outline" 
                className="border-accent text-accent hover:bg-accent hover:text-white transition-all duration-200 hover:scale-[1.02]"
              >
                <Heart className="h-4 w-4 mr-2" />
                Favorite
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Button 
                onClick={handleCallSpot}
                variant="outline" 
                size="sm"
                className="transition-all duration-200 hover:scale-[1.02]"
              >
                <Phone className="h-4 w-4 mr-2" />
                Call
              </Button>
              <Button 
                onClick={handleReportIssue}
                variant="outline" 
                size="sm"
                className="text-muted-foreground hover:text-foreground transition-all duration-200 hover:scale-[1.02]"
              >
                <Flag className="h-4 w-4 mr-2" />
                Report
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SpotDetailsModal;