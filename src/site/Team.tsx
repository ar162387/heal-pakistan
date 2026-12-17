import type { PublicTeamMember } from "@/types/team";
import { Photo } from "./components/Photo";
import { SiteFrame } from "./components/SiteFrame";
import { getCabinet, usePublicChapters, usePublicTeam, useSiteData } from "./data";
import { HealLoader } from "./components/Loader";

function TeamGroup({ id, title, members, pending, failed }: {
  id: string;
  title: string;
  members: PublicTeamMember[];
  pending: boolean;
  failed: boolean;
}) {
  return (
    <section className="site-shell site-team-section" id={id} aria-labelledby={`site-${id}-title`}>
      <h2 className="site-section-title" id={`site-${id}-title`}>{title}</h2>
      {members.length ? (
        <ul className="site-team-roster">
          {members.map((member) => (
            <li key={member.id}>
              <Photo src={member.photo_url} />
              <div>
                <h3>{member.name}</h3>
                <p className="site-team-role">
                  {member.designation?.trim() || (member.role === "founder" ? "Founder" : member.role === "co-founder" ? "Co-Founder" : "Cabinet Member")}
                </p>
                {member.description && <p className="site-team-bio">{member.description}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        pending ? <HealLoader label="Loading profiles" /> : <p role="status">{failed ? "Profiles are unavailable right now." : "No profiles have been published yet."}</p>
      )}
    </section>
  );
}

export function Team() {
  const site = useSiteData();
  const team = usePublicTeam();
  const chapters = usePublicChapters();
  const members = team.data ?? [];
  const leadership = members.filter(({ role }) => role === "founder" || role === "co-founder");
  const cabinet = members.filter(({ role }) => role === "cabinet_member");
  const officers = getCabinet(cabinet);
  const officerIds = new Set(officers.map(({ id }) => id));
  const roster = [...officers, ...cabinet.filter(({ id }) => !officerIds.has(id))];

  return (
    <SiteFrame page="team" data={site}>
      <section className="site-shell site-team-overview" aria-labelledby="site-team-title">
        <div>
          <h1 id="site-team-title">Our team</h1>
          <p>Meet the people leading HEAL Pakistan’s work across the country.</p>
        </div>
        <nav aria-label="On this page">
          <a href="#leadership">Leadership</a>
          <a href="#cabinet">Cabinet</a>
          <a href="#chapters">Chapters</a>
        </nav>
      </section>
      <TeamGroup id="leadership" title="Leadership" members={leadership} pending={team.isPending} failed={team.isError} />
      <TeamGroup id="cabinet" title="Cabinet" members={roster} pending={team.isPending} failed={team.isError} />
      <section className="site-shell site-team-section" id="chapters" aria-labelledby="site-team-chapters-title">
        <h2 className="site-section-title" id="site-team-chapters-title">Chapters</h2>
        <p>Find a HEAL Pakistan chapter and meet its local team.</p>
        {chapters.data?.length ? (
          <ul className="site-team-chapters">
            {chapters.data.map((chapter) => (
              <li key={chapter.id}>
                <a href={`/chapters/${encodeURIComponent(chapter.slug)}`}>
                  <Photo src={chapter.logo_url} kind="chapter" />
                  <span>{chapter.name}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          chapters.isPending ? <HealLoader label="Loading chapters" /> : <p role="status">{chapters.isError ? "Chapters are unavailable right now." : "No chapters have been published yet."}</p>
        )}
      </section>
    </SiteFrame>
  );
}
