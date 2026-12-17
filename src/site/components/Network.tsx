import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PublicAlumniProfile } from "@/types/alumni";
import type { PublicChapter } from "@/types/chapters";
import type { PublicTeamMember } from "@/types/team";
import { getCabinet, getChapterRegion, regions } from "../data";
import { ChapterMap } from "./ChapterMap";
import { Photo } from "./Photo";
import { HealLoader } from "./Loader";

function Marquee<T extends { id: string }>({ label, items, className, right = false, render }: {
  label: string;
  items: T[];
  className?: string;
  right?: boolean;
  render: (item: T, duplicate: boolean) => ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLUListElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const frame = viewport.current;
    const list = first.current;
    if (!frame || !list) return;
    const update = () => setOverflow(list.offsetWidth > frame.clientWidth);
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    observer.observe(list);
    update();
    return () => observer.disconnect();
  }, []);

  return (
    <div className={`site-marquee ${className || ""}`} data-animated={overflow} aria-label={label} role="group" data-right={right}>
      <div className="site-marquee__viewport" ref={viewport}>
        <div className="site-marquee__track">
          <ul ref={first}>{items.map((item) => <li key={item.id}>{render(item, false)}</li>)}</ul>
          {overflow && <ul aria-hidden="true" className="site-marquee__copy">{items.map((item) => <li key={item.id}>{render(item, true)}</li>)}</ul>}
        </div>
      </div>
    </div>
  );
}

export function Chapters({ chapters, pending, failed, onApply }: {
  chapters: PublicChapter[];
  pending: boolean;
  failed: boolean;
  onApply: () => void;
}) {
  const [selected, setSelected] = useState("all");
  const groups = Object.fromEntries(regions.map(({ id }) => [id, chapters.filter((chapter) => getChapterRegion(chapter) === id)]));
  const activeRegions = regions.filter(({ id }) => groups[id].length > 0);
  const currentRegion = activeRegions.find(({ id }) => id === selected);
  const listedRegions = activeRegions.filter(({ id }) => id !== "other").length;

  return (
    <section className="site-shell site-coverage" id="chapters" aria-labelledby="site-chapters-heading">
      <h2 className="site-section-title" id="site-chapters-heading">Nationwide presence</h2>
      <p>Find HEAL Pakistan’s university chapters by region.</p>
      <div className="site-region-tabs" aria-label="Chapter regions" role="group">
        <button type="button" aria-pressed={!currentRegion} onClick={() => setSelected("all")}>All regions</button>
        {activeRegions.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={currentRegion?.id === id} onClick={() => setSelected(id)}>{name}</button>
        ))}
      </div>
      <div className="site-coverage__grid">
        <div aria-live="polite">
          <h3>{currentRegion?.name || "Explore the chapter network"}</h3>
          {pending ? <HealLoader size="sm" label="Loading chapters" /> : failed ? <p>Chapters are unavailable right now.</p> :
            currentRegion ? (
              <>
                <p className="site-count">{groups[currentRegion.id].length} {groups[currentRegion.id].length === 1 ? "chapter" : "chapters"}</p>
                <ul className="site-region-list">
                  {groups[currentRegion.id].map((chapter) => (
                    <li key={chapter.id}>
                      <a href={`/chapters/${encodeURIComponent(chapter.slug)}`}><Photo src={chapter.logo_url} kind="chapter" />{chapter.name}</a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="site-count">{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}{listedRegions > 0 && !groups.other.length ? ` across ${listedRegions} ${listedRegions === 1 ? "region" : "regions"}` : ""}</p>
                <ul className="site-region-list">
                  {activeRegions.map(({ id, name }) => (
                    <li key={id}><button type="button" onClick={() => setSelected(id)}><span>{name}</span><strong>{groups[id].length}</strong></button></li>
                  ))}
                </ul>
              </>
            )}
        </div>
        <ChapterMap region={currentRegion} groups={groups} />
      </div>
      {!currentRegion && chapters.length > 0 && (
        <div className="site-chapter-rail">
          <h3>University chapters</h3>
          <Marquee label="chapter logos" items={chapters} className="site-chapter-marquee" render={(chapter, duplicate) => (
            <a href={`/chapters/${encodeURIComponent(chapter.slug)}`} tabIndex={duplicate ? -1 : undefined}><Photo src={chapter.logo_url} kind="chapter" />{chapter.name}</a>
          )} />
        </div>
      )}
      <div className="site-application">
        <strong>Start a chapter at your university</strong>
        <button className="site-button" type="button" onClick={onApply}>Open application</button>
      </div>
    </section>
  );
}

export function Alumni({ profiles, pending, failed }: {
  profiles: PublicAlumniProfile[];
  pending: boolean;
  failed: boolean;
}) {
  const withPhotos = profiles.filter((person) => person.profile_photo_url);
  const preview = [...withPhotos, ...profiles.filter((person) => !person.profile_photo_url)].slice(0, 16);

  return (
    <section className="site-alumni" id="internship" aria-labelledby="site-alumni-heading">
      <div className="site-shell site-alumni__entry">
        <div>
          <h2 className="site-section-title" id="site-alumni-heading">Internship alumni</h2>
          <p>Meet our past interns.</p>
          <a href="/alumni/">View all alumni</a>
        </div>
        {preview.length ? (
          <Marquee label="alumni portraits" className="site-alumni-marquee" items={preview} render={(person) => (
            <article>
              <Photo src={person.profile_photo_url} />
              <h3>{person.full_name}</h3>
              <p>{person.university}</p>
            </article>
          )} />
        ) : pending ? <HealLoader label="Loading alumni" /> : <p>{failed ? "Alumni are unavailable right now." : "No alumni profiles are published yet."}</p>}
      </div>
    </section>
  );
}

export function CabinetAndCollaborators({ people, pending, failed }: {
  people: PublicTeamMember[];
  pending: boolean;
  failed: boolean;
}) {
  const cabinet = getCabinet(people);
  const collaborators = people.filter((person) => person.role === "collaborator");

  return (
    <>
      <section className="site-shell site-cabinet" id="cabinet" aria-labelledby="site-cabinet-heading">
        {cabinet.map((member, index) => (
          <figure key={member.id} className={`site-cabinet__portrait site-cabinet__portrait--${index + 1}`}>
            <Photo src={member.photo_url} />
            <figcaption><strong>{member.name}</strong><span>{member.label}</span></figcaption>
          </figure>
        ))}
        <div className="site-cabinet__title">
          <h2 className="site-section-title" id="site-cabinet-heading">Cabinet</h2>
          <a className="site-button" href="/team/">Meet the full team</a>
          {cabinet.length === 0 && (pending || failed) && (pending ? <HealLoader size="sm" label="Loading the cabinet" /> : <p>Cabinet profiles are unavailable right now.</p>)}
        </div>
      </section>
      <section className="site-collaborators" id="collaborators" aria-labelledby="site-collaborators-heading">
        <h2 className="site-section-title" id="site-collaborators-heading">Collaborators</h2><a className="site-text-link" href="/collaborators/">Explore our network</a>
        {collaborators.length ? (
          <Marquee label="collaborator logos" className="site-collaborator-marquee" items={collaborators} right render={(person,duplicate) => (
            <a href={"/collaborators/#partner-"+person.id} tabIndex={duplicate?-1:undefined}>{person.photo_url ? <img src={person.photo_url} alt={person.name} loading="lazy" /> : person.name}</a>
          )} />
        ) : pending ? <HealLoader label="Loading collaborators" /> : <p>{failed ? "Collaborators are unavailable right now." : "No collaborator logos are published yet."}</p>}
      </section>
    </>
  );
}
