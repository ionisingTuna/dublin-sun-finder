import AppHeader from "@/components/AppHeader";
import SunTracker from "@/components/SunTracker";
import SpotsList from "@/components/SpotsList";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main>
        <SunTracker />
        <SpotsList />
      </main>
    </div>
  );
};

export default Index;
