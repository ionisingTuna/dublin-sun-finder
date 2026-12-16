import { Sun } from "lucide-react";
import Hero from "@/components/Hero";
import CommunityFeatures from "@/components/CommunityFeatures";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      <Hero />
      <CommunityFeatures />
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center">
            <Sun className="h-5 w-5 text-sunny-bright mr-2" />
            <span className="font-semibold text-foreground">SunnySip Dublin</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Find Dublin's sunniest terraces. Never sit in the shade again.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
