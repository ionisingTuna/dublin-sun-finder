import { Link } from "react-router-dom";
import { Sun, MapPin, Plus, Locate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface AppHeaderProps {
  onAddSpotClick: () => void;
}

const AppHeader = ({ onAddSpotClick }: AppHeaderProps) => {
  const { toast } = useToast();
  const currentTime = new Date().toLocaleTimeString('en-GB', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  const handleLocationClick = () => {
    toast({
      title: "Getting your location...",
      description: "Finding sunny spots near you"
    });
  };

  return (
    <header className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link to="/" className="flex items-center">
              <Sun className="h-8 w-8 text-sunny-bright" />
              <div className="ml-3">
                <h1 className="text-xl font-bold text-foreground">SunnySip Dublin</h1>
                <p className="text-xs text-muted-foreground">Live: {currentTime}</p>
              </div>
            </Link>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleLocationClick}
              className="text-dublin-green hover:text-dublin-green/80 hover:bg-dublin-green/10 transition-all duration-200 hover:scale-105"
            >
              <Locate className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Find Near Me</span>
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onAddSpotClick}
              className="border-sunny-bright text-sunny-bright hover:bg-sunny-bright hover:text-foreground transition-all duration-200 hover:scale-105"
            >
              <Plus className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Add Spot</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default AppHeader;
