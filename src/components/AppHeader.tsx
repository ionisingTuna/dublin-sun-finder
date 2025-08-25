import { Sun, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

const AppHeader = () => {
  const currentTime = new Date().toLocaleTimeString('en-GB', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  return (
    <header className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex items-center">
              <Sun className="h-8 w-8 text-sunny-bright" />
              <div className="ml-3">
                <h1 className="text-xl font-bold text-foreground">SunnySip Dublin</h1>
                <p className="text-xs text-muted-foreground">Live: {currentTime}</p>
              </div>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" className="text-dublin-green hover:text-dublin-green/80">
              <MapPin className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Current Location</span>
            </Button>
            <Button variant="outline" size="sm" className="border-sunny-bright text-sunny-bright hover:bg-sunny-bright hover:text-foreground">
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