import Hero from "@/components/Hero";
import MapView from "@/components/MapView";
import TimeSlider from "@/components/TimeSlider";
import CommunityFeatures from "@/components/CommunityFeatures";

const Index = () => {
  return (
    <div className="min-h-screen">
      <Hero />
      <MapView />
      <TimeSlider />
      <CommunityFeatures />
    </div>
  );
};

export default Index;
