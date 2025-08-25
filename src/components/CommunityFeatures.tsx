import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, MessageSquare, MapPin, Star, ThumbsUp, Flag } from "lucide-react";

const CommunityFeatures = () => {
  const [showSuggestForm, setShowSuggestForm] = useState(false);
  
  const recentSubmissions = [
    {
      id: 1,
      name: "Bewley's Grafton Street Terrace",
      submittedBy: "SunSeeker42",
      location: "Grafton Street",
      status: "pending",
      votes: 12,
      timeAgo: "2 hours ago"
    },
    {
      id: 2,
      name: "The Library Bar Rooftop",
      submittedBy: "DublinCoffee",
      location: "Central Hotel",
      status: "verified",
      votes: 28,
      timeAgo: "1 day ago"
    },
    {
      id: 3,
      name: "Iveagh Gardens Cafe",
      submittedBy: "TerraceHunter",
      location: "Iveagh Gardens",
      status: "pending",
      votes: 7,
      timeAgo: "3 days ago"
    }
  ];

  return (
    <section className="py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold mb-4">
            <span className="bg-gradient-to-r from-dublin-green to-sunny-bright bg-clip-text text-transparent">
              Community Powered
            </span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Help fellow Dubliners discover the best sunny spots. 
            Share your finds and improve our sun tracking together.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Suggest New Spot */}
          <Card className="p-6">
            <div className="flex items-center mb-4">
              <Plus className="h-6 w-6 text-dublin-green mr-3" />
              <h3 className="text-2xl font-semibold">Suggest a Sunny Spot</h3>
            </div>
            
            {!showSuggestForm ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-6">
                  Know a great terrace or outdoor cafe that's not on our map? 
                  Help the community by sharing it!
                </p>
                <Button 
                  onClick={() => setShowSuggestForm(true)}
                  className="bg-dublin-green hover:bg-dublin-green/90 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Spot
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <Input placeholder="Spot name (e.g., 'The Garden Cafe')" />
                <Input placeholder="Address or location" />
                <Textarea 
                  placeholder="Tell us why this spot is great for sunny weather..."
                  className="min-h-20"
                />
                <div className="flex space-x-3">
                  <Button className="bg-dublin-green hover:bg-dublin-green/90 text-white flex-1">
                    <MapPin className="h-4 w-4 mr-2" />
                    Submit Suggestion
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setShowSuggestForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Report Issues */}
          <Card className="p-6">
            <div className="flex items-center mb-4">
              <Flag className="h-6 w-6 text-accent mr-3" />
              <h3 className="text-2xl font-semibold">Report & Improve</h3>
            </div>
            
            <div className="space-y-4">
              <p className="text-muted-foreground">
                Help us keep SunnySip accurate by reporting:
              </p>
              
              <div className="space-y-3">
                <div className="flex items-center p-3 bg-muted/50 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-sunny-bright mr-3" />
                  <span className="text-sm">Incorrect sun/shade information</span>
                </div>
                <div className="flex items-center p-3 bg-muted/50 rounded-lg">
                  <MapPin className="h-5 w-5 text-dublin-green mr-3" />
                  <span className="text-sm">Closed or moved locations</span>
                </div>
                <div className="flex items-center p-3 bg-muted/50 rounded-lg">
                  <Star className="h-5 w-5 text-accent mr-3" />
                  <span className="text-sm">Updated opening hours</span>
                </div>
              </div>
              
              <Button variant="outline" className="w-full border-accent text-accent hover:bg-accent hover:text-white">
                <Flag className="h-4 w-4 mr-2" />
                Report an Issue
              </Button>
            </div>
          </Card>
        </div>

        {/* Recent Community Submissions */}
        <Card className="p-6">
          <h3 className="text-2xl font-semibold mb-6 flex items-center">
            <MessageSquare className="h-6 w-6 text-sunny-bright mr-3" />
            Recent Community Suggestions
          </h3>
          
          <div className="space-y-4">
            {recentSubmissions.map((submission) => (
              <div key={submission.id} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
                <div className="flex-1">
                  <div className="flex items-center mb-2">
                    <h4 className="font-semibold mr-3">{submission.name}</h4>
                    <Badge variant={submission.status === 'verified' ? 'default' : 'secondary'} 
                           className={submission.status === 'verified' ? 'bg-dublin-green text-white' : ''}>
                      {submission.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {submission.location} • Suggested by {submission.submittedBy} • {submission.timeAgo}
                  </p>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <ThumbsUp className="h-4 w-4 mr-1" />
                    {submission.votes}
                  </div>
                  <Button variant="ghost" size="sm" className="text-sunny-bright hover:text-sunny-warm">
                    <ThumbsUp className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-center mt-6">
            <Button variant="outline" className="border-dublin-green text-dublin-green hover:bg-dublin-green hover:text-white">
              View All Suggestions
            </Button>
          </div>
        </Card>
      </div>
    </section>
  );
};

export default CommunityFeatures;