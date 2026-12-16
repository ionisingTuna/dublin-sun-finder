import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, MessageSquare, MapPin, Star, Flag } from "lucide-react";

const exampleSubmissions = [
  {
    id: 1,
    name: "Bewley's Grafton Street Terrace",
    location: "Grafton Street"
  },
  {
    id: 2,
    name: "The Library Bar Rooftop",
    location: "Central Hotel"
  },
  {
    id: 3,
    name: "Iveagh Gardens Cafe",
    location: "Iveagh Gardens"
  }
];

const CommunityFeatures = () => {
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

            <div className="text-center py-8">
              <p className="text-muted-foreground mb-6">
                Know a great terrace or outdoor cafe that's not on our map?
                Add it from the app and it stays in your list of spots.
              </p>
              <Button asChild className="bg-dublin-green hover:bg-dublin-green/90 text-white">
                <Link to="/app">
                  <Plus className="h-4 w-4 mr-2" />
                  Add a spot in the app
                </Link>
              </Button>
            </div>
          </Card>

          {/* Report Issues */}
          <Card className="p-6">
            <div className="flex items-center mb-4">
              <Flag className="h-6 w-6 text-accent mr-3" />
              <h3 className="text-2xl font-semibold">Report & Improve</h3>
            </div>

            <div className="space-y-4">
              <p className="text-muted-foreground">
                Open any spot in the app to flag:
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

              <Button asChild variant="outline" className="w-full border-accent text-accent hover:bg-accent hover:text-white">
                <Link to="/app">
                  <Flag className="h-4 w-4 mr-2" />
                  Open the app
                </Link>
              </Button>
            </div>
          </Card>
        </div>

        {/* Example Community Submissions */}
        <Card className="p-6">
          <h3 className="text-2xl font-semibold mb-2 flex items-center">
            <MessageSquare className="h-6 w-6 text-sunny-bright mr-3" />
            Example Community Suggestions
          </h3>
          <p className="text-sm text-muted-foreground mb-6">
            Sample submissions that ship with the app - there is no live community data yet.
          </p>

          <div className="space-y-4">
            {exampleSubmissions.map((submission) => (
              <div key={submission.id} className="p-4 bg-muted/30 rounded-lg">
                <h4 className="font-semibold mb-1">{submission.name}</h4>
                <p className="text-sm text-muted-foreground">{submission.location}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
};

export default CommunityFeatures;
