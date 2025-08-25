import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Sun, Clock, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";

const SunTracker = () => {
  const [currentHour, setCurrentHour] = useState([new Date().getHours()]);
  const [isLive, setIsLive] = useState(true);
  
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLive) {
      interval = setInterval(() => {
        setCurrentHour([new Date().getHours()]);
      }, 60000); // Update every minute
    }
    return () => clearInterval(interval);
  }, [isLive]);
  
  const formatTime = (hour: number) => {
    return `${hour.toString().padStart(2, '0')}:00`;
  };
  
  const getSunIntensity = (hour: number) => {
    if (hour < 7 || hour > 20) return 0;
    const sunHours = 20 - 7;
    const progress = (hour - 7) / sunHours;
    return Math.sin(progress * Math.PI) * 100;
  };
  
  const sunIntensity = getSunIntensity(currentHour[0]);
  const isDaytime = sunIntensity > 0;

  return (
    <Card className="p-4 mx-4 mt-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Sun className="h-5 w-5 text-sunny-bright" />
          <h3 className="font-semibold">Sun Position</h3>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={isDaytime ? "default" : "secondary"} 
                 className={isDaytime ? "bg-sunny-bright text-foreground" : ""}>
            {isDaytime ? "Daylight" : "Night"}
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsLive(!isLive)}
            className={isLive ? "text-dublin-green" : "text-muted-foreground"}
          >
            {isLive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span className="ml-1 text-xs">{isLive ? "Live" : "Manual"}</span>
          </Button>
        </div>
      </div>
      
      <div className="space-y-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-sunny-bright mb-1">
            {formatTime(currentHour[0])}
          </div>
          <div className="text-sm text-muted-foreground">
            Sun intensity: {Math.round(sunIntensity)}%
          </div>
        </div>
        
        <div className="px-2">
          <Slider
            value={currentHour}
            onValueChange={(value) => {
              setCurrentHour(value);
              setIsLive(false);
            }}
            max={23}
            min={6}
            step={1}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>6AM</span>
            <span>12PM</span>
            <span>6PM</span>
            <span>11PM</span>
          </div>
        </div>
        
        <div className="bg-muted/50 rounded-lg p-3">
          <div className="w-full bg-border rounded-full h-1.5">
            <div 
              className="bg-gradient-to-r from-sunny-warm to-sunny-bright h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(0, sunIntensity)}%` }}
            ></div>
          </div>
        </div>
      </div>
    </Card>
  );
};

export default SunTracker;