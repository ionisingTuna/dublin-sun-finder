import { Card } from "@/components/ui/card";
import { MessageSquare } from "lucide-react";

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
        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-2 flex items-center">
            <MessageSquare className="h-6 w-6 text-sunny-bright mr-3" />
            Example Community Suggestions
          </h2>
          <p className="text-sm text-muted-foreground mb-6">
            These are examples, not live community submissions.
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
