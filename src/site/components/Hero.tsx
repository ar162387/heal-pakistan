import { useState } from "react";
import type { HeroSlide } from "@/api/hero";
import type { PublicActivity } from "@/types/activities";
import community from "../assets/community.webp";
import { activityHref, activityImage, eventPhase } from "../data";
import { HealLoader } from "./Loader";

const eventDate = new Intl.DateTimeFormat("en-PK", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Karachi",
});

function ActivityList({ activities }: { activities: PublicActivity[] }) {
  return (
    <ul className="site-events__list">
      {activities.map((activity) => {
        const image = activityImage(activity);
        const date = new Date(activity.starts_at);
        return (
          <li key={activity.id}>
            <a href={activityHref(activity)}>
              {image && <img src={image} alt="" width="112" height="64" />}
              <span>
                <strong>{activity.title}</strong>
                {Number.isFinite(date.getTime()) && (
                  <time dateTime={activity.starts_at}>{eventDate.format(date)}</time>
                )}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function EventRail({
  activities,
  pending,
  failed,
}: {
  activities: PublicActivity[];
  pending: boolean;
  failed: boolean;
}) {
  const [view, setView] = useState<"upcoming" | "ongoing" | "past">("upcoming");
  const now = Date.now();
  const upcoming = activities.filter((activity) => eventPhase(activity, now) === "Upcoming");
  const past = activities.filter((activity) => eventPhase(activity, now) === "Past").reverse();
  const ongoing = activities.filter((a) => eventPhase(a, now) === "Ongoing");
  const shown = view === "upcoming" ? upcoming : view === "ongoing" ? ongoing : past;

  return (
    <aside className="site-events" aria-labelledby="site-events-heading">
      <h2 id="site-events-heading">
        {view === "upcoming" ? "Upcoming" : view === "ongoing" ? "Ongoing" : "Past"} events
      </h2>
      <div className="site-event-tabs" role="group" aria-label="Event dates">
        <button type="button" aria-pressed={view === "upcoming"} onClick={() => setView("upcoming")}>
          Upcoming
        </button>
        {!!ongoing.length && (
          <button type="button" aria-pressed={view === "ongoing"} onClick={() => setView("ongoing")}>
            Ongoing
          </button>
        )}
        <button type="button" aria-pressed={view === "past"} onClick={() => setView("past")}>
          Past events
        </button>
      </div>
      <div className="site-events__results" aria-live="polite">
        {pending ? (
          <HealLoader size="sm" label="Loading events" />
        ) : failed ? (
          <p>Events are unavailable right now.</p>
        ) : shown.length ? (
          <ActivityList activities={shown.slice(0, 3)} />
        ) : (
          <p>
            <strong>{view === "upcoming" ? "No upcoming events right now." : "No past events to show."}</strong>
            {view === "upcoming" && <span>Check back for new dates.</span>}
          </p>
        )}
      </div>
      {view === "upcoming" && past.length > 0 && (
        <div className="site-events__recent">
          <h3>Recent activities</h3>
          <ActivityList activities={past.slice(0, 2)} />
        </div>
      )}
      <a className="site-events__more" href="/activities/">
        View all activities
      </a>
    </aside>
  );
}

export function Hero({
  settings,
  slides,
  activities,
  pending,
  failed,
}: {
  settings?: import("@/types/settings").SiteSettings | null;
  slides: HeroSlide[];
  activities: PublicActivity[];
  pending: boolean;
  failed: boolean;
}) {
  const [selectedSlide, setSelectedSlide] = useState(0);
  const activeSlides = slides.filter((slide) => slide.is_active);
  const slide = activeSlides[selectedSlide] ?? activeSlides[0];

  return (
    <section className="site-shell site-hero" aria-label="Welcome to HEAL Pakistan">
      <div className="site-hero__main">
        <div
          className="site-hero__intro"
          style={{ "--site-hero-image": `url("${community}")` } as React.CSSProperties}
        >
          <p className="site-eyebrow">{settings?.hero_title || "HEAL Pakistan Organisation"}</p>
          <h1>{settings?.hero_subtitle || "Reach the Unreached."}</h1>
          <p>{settings?.hero_text || "Education, awareness and leadership for communities across Pakistan."}</p>
          <a className="site-text-link" href="#what-we-do">
            Explore our work
          </a>
        </div>
        <figure className="site-hero__media">
          {slide?.media_type === "video" ? (
            <video src={slide.media_url} controls playsInline poster={community} />
          ) : (
            <img
              src={slide?.media_url || community}
              alt="HEAL Pakistan community members"
              loading="eager"
              onError={(event) => {
                if (event.currentTarget.getAttribute("src") !== community) event.currentTarget.src = community;
              }}
            />
          )}
          <figcaption>
            {settings?.site_name || "HEAL Pakistan"}{" "}
            {activeSlides.length > 1 && (
              <span>
                {" "}
                · {selectedSlide + 1} / {activeSlides.length}
              </span>
            )}
          </figcaption>
          {activeSlides.length > 1 && (
            <div className="site-hero__slides" aria-label="Featured media">
              {activeSlides.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Slide ${index + 1}`}
                  aria-pressed={selectedSlide === index}
                  onClick={() => setSelectedSlide(index)}
                />
              ))}
            </div>
          )}
        </figure>
      </div>
      <EventRail activities={activities} pending={pending} failed={failed} />
    </section>
  );
}
