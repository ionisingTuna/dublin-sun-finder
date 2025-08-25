import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { X, MapPin, Camera, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AddSpotModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AddSpotModal = ({ isOpen, onClose }: AddSpotModalProps) => {
  const [formData, setFormData] = useState({
    name: "",
    location: "",
    description: "",
    bestSunTime: ""
  });
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.location) {
      toast({
        title: "Missing Information",
        description: "Please fill in the spot name and location.",
        variant: "destructive"
      });
      return;
    }

    toast({
      title: "Spot Submitted! 🌞",
      description: `${formData.name} has been added for community review.`
    });
    
    setFormData({ name: "", location: "", description: "", bestSunTime: "" });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 animate-fade-in">
      <Card className="w-full max-w-md p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Add Sunny Spot</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Spot Name *</label>
            <Input
              placeholder="e.g., The Garden Cafe"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="transition-all duration-200 focus:ring-2 focus:ring-sunny-bright"
            />
          </div>
          
          <div>
            <label className="text-sm font-medium mb-1 block">Location *</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Address or area in Dublin"
                value={formData.location}
                onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
                className="pl-10 transition-all duration-200 focus:ring-2 focus:ring-sunny-bright"
              />
            </div>
          </div>
          
          <div>
            <label className="text-sm font-medium mb-1 block">Best Sun Time</label>
            <div className="relative">
              <Clock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="e.g., 2-6 PM"
                value={formData.bestSunTime}
                onChange={(e) => setFormData(prev => ({ ...prev, bestSunTime: e.target.value }))}
                className="pl-10 transition-all duration-200 focus:ring-2 focus:ring-sunny-bright"
              />
            </div>
          </div>
          
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea
              placeholder="Why is this spot great for sunny weather?"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="min-h-20 resize-none transition-all duration-200 focus:ring-2 focus:ring-sunny-bright"
            />
          </div>
          
          <div className="flex space-x-3 pt-2">
            <Button 
              type="submit" 
              className="flex-1 bg-dublin-green hover:bg-dublin-green/90 text-white transition-all duration-200 hover:scale-[1.02]"
            >
              <MapPin className="h-4 w-4 mr-2" />
              Submit Spot
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose}
              className="transition-all duration-200 hover:scale-[1.02]"
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default AddSpotModal;