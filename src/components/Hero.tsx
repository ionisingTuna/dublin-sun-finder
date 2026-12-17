import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sun, MapPin, Clock } from "lucide-react";
import heroImage from "@/assets/dublin-sunny-terrace-hero.jpg";

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center z-0"
        style={{ backgroundImage: `url(${heroImage})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/65 to-background/90" />
      </div>
      
      {/* Content */}
      <div className="relative z-10 text-center max-w-4xl mx-auto px-6 py-24">
        <div className="flex items-center justify-center mb-6">
          <Sun className="h-9 w-9 shrink-0 text-foreground mr-3" />
          <h1 className="text-5xl md:text-7xl font-bold text-foreground">
            SunnySip Dublin
          </h1>
        </div>
        
        <p className="text-xl md:text-2xl text-foreground mb-8 max-w-2xl mx-auto leading-relaxed">
          Explore sample Dublin terraces and outdoor cafés, and see when they might catch the sun.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
          <Button asChild size="lg" className="bg-gradient-to-r from-sunny-bright to-sunny-warm hover:from-sunny-warm hover:to-accent text-foreground font-semibold px-8 py-6 text-lg shadow-xl hover:shadow-2xl transition-all duration-300">
            <Link to="/app">
              <MapPin className="mr-2 h-5 w-5" />
              Explore Sunny Spots
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="border-sunny-bright text-foreground hover:bg-sunny-bright hover:text-foreground px-8 py-6 text-lg transition-all duration-300">
            <Link to="/app">
              <Clock className="mr-2 h-5 w-5" />
              Check Sun Times
            </Link>
          </Button>
        </div>
        
        {/* Feature highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
          <div className="bg-card/80 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <Sun className="h-8 w-8 text-sunny-bright mx-auto mb-3" />
            <h3 className="font-semibold text-lg mb-2">Sunlight Estimates</h3>
            <p className="text-muted-foreground text-sm">See estimated sunlight for the time of day</p>
          </div>
          <div className="bg-card/80 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <MapPin className="h-8 w-8 text-dublin-green mx-auto mb-3" />
            <h3 className="font-semibold text-lg mb-2">Dublin Terraces</h3>
            <p className="text-muted-foreground text-sm">Browse example terraces and outdoor cafés</p>
          </div>
          <div className="bg-card/80 backdrop-blur-sm rounded-lg p-6 shadow-lg">
            <Clock className="h-8 w-8 text-accent mx-auto mb-3" />
            <h3 className="font-semibold text-lg mb-2">Sun Preview</h3>
            <p className="text-muted-foreground text-sm">Plan ahead with our time slider feature</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
