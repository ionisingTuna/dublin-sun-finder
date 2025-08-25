import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Sun, Play, Pause, RotateCcw } from "lucide-react";

const TimeSlider = () => {
  const [currentHour, setCurrentHour] = useState([14]); // 2 PM default
  const [isPlaying, setIsPlaying] = useState(false);
  
  const formatTime = (hour: number) => {
    return `${hour.toString().padStart(2, '0')}:00`;
  };
  
  const getSunPosition = (hour: number) => {
    // Mock sun position calculation (sunrise ~7AM, sunset ~8PM in summer)
    if (hour < 7 || hour > 20) return 0; // No sun
    const sunHours = 20 - 7; // 13 hours of daylight
    const progress = (hour - 7) / sunHours;
    return Math.sin(progress * Math.PI) * 100; // Arc of sun
  };
  
  const sunHeight = getSunPosition(currentHour[0]);
  const sunLeftPosition = ((currentHour[0] - 7) / 13) * 100; // Position along timeline

  return (
    <section className="py-16 px-6 bg-muted/30">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-sunny-bright to-accent bg-clip-text text-transparent">
              Sun Preview
            </span>
          </h2>
          <p className="text-xl text-muted-foreground">
            See where the sun will be throughout the day in Dublin
          </p>
        </div>

        <Card className="p-8">
          {/* Sun Visualization */}
          <div className="relative h-48 mb-8 bg-gradient-to-b from-sunny/20 to-dublin-green/10 rounded-lg overflow-hidden">
            {/* Horizon line */}
            <div className="absolute bottom-0 left-0 right-0 h-px bg-border"></div>
            
            {/* Sun */}
            {sunHeight > 0 && (
              <div 
                className="absolute w-8 h-8 bg-sunny-bright rounded-full shadow-lg transition-all duration-500 flex items-center justify-center"
                style={{
                  bottom: `${sunHeight}%`,
                  left: `${Math.max(0, Math.min(92, sunLeftPosition))}%`,
                  boxShadow: `0 0 20px hsl(var(--sunny-bright) / 0.6)`
                }}
              >
                <Sun className="h-4 w-4 text-foreground" />
              </div>
            )}
            
            {/* Time display */}
            <div className="absolute top-4 left-4 bg-card/80 backdrop-blur-sm rounded-lg px-3 py-2">
              <div className="text-2xl font-bold text-sunny-bright">
                {formatTime(currentHour[0])}
              </div>
              <div className="text-xs text-muted-foreground">
                {sunHeight > 0 ? 'Sun visible' : 'No direct sun'}
              </div>
            </div>
            
            {/* Dublin skyline silhouette */}
            <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-foreground/20 to-transparent"></div>
          </div>

          {/* Time Slider */}
          <div className="space-y-6">
            <div className="px-4">
              <Slider
                value={currentHour}
                onValueChange={setCurrentHour}
                max={23}
                min={6}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-muted-foreground mt-2">
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>
            
            {/* Controls */}
            <div className="flex items-center justify-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentHour([new Date().getHours()])}
                className="border-dublin-green text-dublin-green hover:bg-dublin-green hover:text-white"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Now
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsPlaying(!isPlaying)}
                className="border-sunny-bright text-sunny-bright hover:bg-sunny-bright hover:text-foreground"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Play Day
                  </>
                )}
              </Button>
            </div>
            
            {/* Sun intensity indicator */}
            <div className="bg-muted rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Sun intensity at {formatTime(currentHour[0])}</span>
                <span className="text-sm text-muted-foreground">
                  {Math.round(sunHeight)}% of peak
                </span>
              </div>
              <div className="w-full bg-border rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-sunny-warm to-sunny-bright h-2 rounded-full transition-all duration-500"
                  style={{ width: `${sunHeight}%` }}
                ></div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
};

export default TimeSlider;