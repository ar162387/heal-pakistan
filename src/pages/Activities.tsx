import { Layout } from "@/components/layout/Layout";
import { Calendar, MapPin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchPublicActivities } from "@/api/activities";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { PublicActivity } from "@/types/activities";

const coverImage = (activity: PublicActivity) =>
  activity.hero_image_url || activity.gallery?.[0]?.image_url || null;

const getActivityStatus = (activity: PublicActivity) => {
  const now = new Date();
  const start = new Date(activity.starts_at);
  const end = activity.ends_at ? new Date(activity.ends_at) : null;

  if (start > now) return { label: "Upcoming", className: "bg-blue-600 text-white" };
  if (end && now > end) return { label: "Completed", className: "bg-slate-700 text-white" };
  return { label: "Ongoing", className: "bg-emerald-600 text-white" };
};

const Activities = () => {
  const { data: activities, isLoading, isError } = useQuery({
    queryKey: ["public-activities", "all"],
    queryFn: () => fetchPublicActivities(),
  });

  const { upcoming, past } = useMemo(() => {
    if (!activities) return { upcoming: [] as PublicActivity[], past: [] as PublicActivity[] };
    const now = new Date();
    const upcomingActivities = activities.filter((a) => new Date(a.starts_at) >= now);
    const pastActivities = activities.filter((a) => new Date(a.starts_at) < now);
    return {
      upcoming: upcomingActivities,
      past: pastActivities.sort((a, b) => new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime()),
    };
  }, [activities]);

  return (
    <Layout>
      <section className="bg-primary py-16 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-primary-foreground mb-4">Activities</h1>
          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
            Join us in our upcoming activities and be part of the change.
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="font-serif text-3xl font-bold text-foreground">Upcoming activities</h2>
            {isLoading && <p className="text-sm text-muted-foreground">Loading activities…</p>}
            {isError && <p className="text-sm text-destructive">Failed to load activities.</p>}
          </div>

          {upcoming.length === 0 && !isLoading ? (
            <p className="text-muted-foreground">No upcoming activities right now. Check back soon!</p>
          ) : (
            <div className="space-y-8">
              {upcoming.map((activity) => {
                const imageUrl = coverImage(activity);
                return (
                  <div key={activity.id} className="bg-card rounded-lg overflow-hidden shadow-md flex flex-col lg:flex-row">
                    {imageUrl && (
                      <Link to={`/activities/${activity.slug}`} className="lg:w-1/3">
                        <div className="aspect-video w-full overflow-hidden relative">
                          <img src={imageUrl} alt={activity.title} className="w-full h-full object-cover" />
                          <Badge className={`absolute top-3 right-3 ${getActivityStatus(activity).className}`}>
                            {getActivityStatus(activity).label}
                          </Badge>
                        </div>
                      </Link>
                    )}
                    <div className="lg:w-2/3 p-6 lg:p-8">
                      <h3 className="font-serif text-2xl font-bold text-foreground mb-3">{activity.title}</h3>
                      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-4">
                        <span className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" /> {new Date(activity.starts_at).toLocaleDateString()}
                        </span>
                        {activity.ends_at && (
                          <span className="flex items-center gap-2">
                            <Clock className="h-4 w-4" />
                            Ends {new Date(activity.ends_at).toLocaleDateString()}
                          </span>
                        )}
                        {activity.location && (
                          <span className="flex items-center gap-2">
                            <MapPin className="h-4 w-4" /> {activity.location}
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground mb-6">{activity.description}</p>
                      <Button asChild>
                        <Link to={`/activities/${activity.slug}`}>View details</Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="py-16 lg:py-24 bg-accent">
        <div className="container mx-auto px-4">
          <h2 className="font-serif text-3xl font-bold text-foreground mb-8">Past activities</h2>
          {past.length === 0 && !isLoading ? (
            <p className="text-muted-foreground">No past activities to show yet.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {past.map((activity) => {
                const imageUrl = coverImage(activity);
                return (
                  <Link
                    key={activity.id}
                    to={`/activities/${activity.slug}`}
                    className="bg-card rounded-lg overflow-hidden shadow-md"
                  >
                    {imageUrl && (
                      <div className="aspect-video w-full overflow-hidden relative">
                        <img src={imageUrl} alt={activity.title} className="w-full h-full object-cover" />
                        <Badge className={`absolute top-3 right-3 ${getActivityStatus(activity).className}`}>
                          {getActivityStatus(activity).label}
                        </Badge>
                      </div>
                    )}
                    <div className="p-6">
                      <p className="text-sm text-primary font-medium mb-2">
                        {new Date(activity.starts_at).toLocaleDateString()}
                      </p>
                      <h3 className="font-semibold text-lg text-foreground mb-2">{activity.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3">{activity.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Activities;
