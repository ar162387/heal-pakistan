import { publicationLimit, useHomeData } from "./data";
import { GetInvolved, SiteFrame } from "./components/SiteFrame";
import { Hero } from "./components/Hero";
import { Alumni, CabinetAndCollaborators, Chapters, Testimonials } from "./components/Network";
import { Impact, Programmes } from "./components/Work";

const networkLinks = [
  ["Alumni", "/v2/alumni/"], ["Team", "/v2/team/"],
  ["Collaborators", "/collaborators"], ["Testimonials", "/testimonials"],
];

export function Home() {
  const data = useHomeData();
  const activities = data.activities.data ?? [];
  const alumni = data.alumni.data ?? [];
  const publications = data.publications.data ?? [];
  const totals = [
    { label: "Internship alumni", value: data.alumni.data?.length, href: "/v2/alumni/" },
    { label: "Published chapters", value: data.chapters.data?.length, href: "/v2/team/#chapters" },
    { label: "Past events", value: data.activities.data?.filter((item) => Date.parse(item.starts_at) < Date.now()).length, href: "/activities" },
    { label: "Publications", value: data.publications.data && (publications.length === publicationLimit ? `${publicationLimit}+` : publications.length), href: "/publications" },
  ];

  return (
    <SiteFrame page="home" data={data}>
      {({ internshipHref, openPanel }) => <>
        <Hero slides={data.slides.data ?? []} activities={activities} pending={data.activities.isPending} failed={data.activities.isError} />
        <nav className="v2-network-bar" aria-label="Our network">
          <div className="v2-shell">
            <span className="v2-eyebrow">Our network</span>
            {networkLinks.map(([text, href]) => <a key={text} href={href}>{text}</a>)}
          </div>
        </nav>
        <Impact totals={totals} />
        <Programmes internshipHref={internshipHref} />
        <Chapters
          chapters={data.chapters.data ?? []}
          pending={data.chapters.isPending}
          failed={data.chapters.isError}
          onApply={() => openPanel("chapter")}
        />
        <Alumni profiles={alumni} pending={data.alumni.isPending} failed={data.alumni.isError} />
        <CabinetAndCollaborators people={data.people.data ?? []} pending={data.people.isPending} failed={data.people.isError} />
        <Testimonials testimonials={data.testimonials.data ?? []} pending={data.testimonials.isPending} failed={data.testimonials.isError} />
        <GetInvolved />
      </>}
    </SiteFrame>
  );
}
