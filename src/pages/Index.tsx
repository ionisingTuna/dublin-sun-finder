import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import SunTracker from "@/components/SunTracker";
import SpotsList from "@/components/SpotsList";
import AddSpotModal from "@/components/AddSpotModal";

const Index = () => {
  const [isAddSpotModalOpen, setIsAddSpotModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader onAddSpotClick={() => setIsAddSpotModalOpen(true)} />
      <main>
        <SunTracker />
        <SpotsList />
      </main>
      <AddSpotModal 
        isOpen={isAddSpotModalOpen} 
        onClose={() => setIsAddSpotModalOpen(false)} 
      />
    </div>
  );
};

export default Index;
