import { useEffect } from "react";
import { eventPhase, publicationLimit, useHomeData } from "./data";
import { GetInvolved, SiteFrame } from "./components/SiteFrame";
import { Hero } from "./components/Hero";
import { Alumni, CabinetAndCollaborators, Chapters } from "./components/Network";
import { Voices } from "./components/Voices";
import { Impact, Programmes } from "./components/Work";

const networkLinks = [
  ["Alumni", "/alumni/"], ["Team", "/team/"],
  ["Collaborators", "/collaborators/"], ["Testimonials", "/testimonials/"],
];

export function Home() {
  const data = useHomeData();
  // The sections above the testimonial anchor grow as their public data arrives.
  const loading = Object.values(data).some(query => query.isPending);
  useEffect(() => {
    if (!loading && location.hash === "#testimonials") {
      document.getElementById("testimonials")?.scrollIntoView({ block: "center" });
    }
  }, [loading]);
  const activities = data.activities.data ?? [];
  const alumni = data.alumni.data ?? [];
  const publications = data.publications.data ?? [];
  const totals = [
    { label: "Internship alumni", value: data.alumni.data?.length, href: "/alumni/" },
    { label: "Published chapters", value: data.chapters.data?.length, href: "/team/#chapters" },
    { label: "Past events", value: data.activities.data?.filter((item) => eventPhase(item,Date.now()) === "Past").length, href: "/activities/" },
    { label: "Publications", value: data.publications.data && (publications.length === publicationLimit ? `${publicationLimit}+` : publications.length), href: "/publications/" },
  ];

  return (
    <SiteFrame page="home" data={data}>
      {({ openPanel }) => <>
        <Hero settings={data.settings.data} slides={data.slides.data ?? []} activities={activities} pending={data.activities.isPending} failed={data.activities.isError} />
        <nav className="site-network-bar" aria-label="Our network">
          <div className="site-shell">
            <span className="site-eyebrow">Our network</span>
            {networkLinks.map(([text, href]) => <a key={text} href={href}>{text}</a>)}
          </div>
        </nav>
        <Impact totals={totals} />
        <Programmes />
        <Chapters
          chapters={data.chapters.data ?? []}
          pending={data.chapters.isPending}
          failed={data.chapters.isError}
          onApply={() => openPanel("chapter")}
        />
        <Alumni profiles={alumni} pending={data.alumni.isPending} failed={data.alumni.isError} />
        <CabinetAndCollaborators people={data.people.data ?? []} pending={data.people.isPending} failed={data.people.isError} />
        <Voices testimonials={data.testimonials.data ?? []} pending={data.testimonials.isPending} failed={data.testimonials.isError} />
        <GetInvolved />
      </>}
    </SiteFrame>
  );
}
