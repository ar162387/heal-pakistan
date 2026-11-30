import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import type { PublicAlumniProfile } from "@/types/alumni";
import type { PublicChapter } from "@/types/chapters";
import type { PublicTeamMember } from "@/types/team";
import type { PublicTestimonial } from "@/types/testimonials";
import { getCabinet, getChapterRegion, regions } from "../data";
import { ChapterMap } from "./ChapterMap";
import { Photo } from "./Photo";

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
  const [stopped, setStopped] = useState(false);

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
    <div className={`v2-marquee ${className || ""}`} data-animated={overflow} data-stopped={stopped} data-right={right}>
      {overflow && (
        <button type="button" className="v2-marquee__toggle" onClick={() => setStopped(!stopped)} aria-label={`${stopped ? "Play" : "Pause"} ${label}`}>
          {stopped ? <Play size={16} /> : <Pause size={16} />}
        </button>
      )}
      <div className="v2-marquee__viewport" ref={viewport}>
        <div className="v2-marquee__track">
          <ul ref={first}>{items.map((item) => <li key={item.id}>{render(item, false)}</li>)}</ul>
          {overflow && <ul aria-hidden="true" className="v2-marquee__copy">{items.map((item) => <li key={item.id}>{render(item, true)}</li>)}</ul>}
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
    <section className="v2-shell v2-coverage" id="chapters" aria-labelledby="v2-chapters-heading">
      <h2 className="v2-section-title" id="v2-chapters-heading">Nationwide presence</h2>
      <p>Find HEAL Pakistan’s university chapters by region.</p>
      <div className="v2-region-tabs" aria-label="Chapter regions" role="group">
        <button type="button" aria-pressed={!currentRegion} onClick={() => setSelected("all")}>All regions</button>
        {activeRegions.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={currentRegion?.id === id} onClick={() => setSelected(id)}>{name}</button>
        ))}
      </div>
      <div className="v2-coverage__grid">
        <div aria-live="polite">
          <h3>{currentRegion?.name || "Explore the chapter network"}</h3>
          {pending ? <p>Loading chapters…</p> : failed ? <p>Chapters are unavailable right now.</p> :
            currentRegion ? (
              <>
                <p className="v2-count">{groups[currentRegion.id].length} {groups[currentRegion.id].length === 1 ? "chapter" : "chapters"}</p>
                <ul className="v2-region-list">
                  {groups[currentRegion.id].map((chapter) => (
                    <li key={chapter.id}>
                      <a href={`/chapters/${encodeURIComponent(chapter.slug)}`}><Photo src={chapter.logo_url} kind="chapter" />{chapter.name}</a>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                <p className="v2-count">{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}{listedRegions > 0 && !groups.other.length ? ` across ${listedRegions} ${listedRegions === 1 ? "region" : "regions"}` : ""}</p>
                <ul className="v2-region-list">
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
        <div className="v2-chapter-rail">
          <h3>University chapters</h3>
          <Marquee label="chapter logos" items={chapters} className="v2-chapter-marquee" render={(chapter, duplicate) => (
            <a href={`/chapters/${encodeURIComponent(chapter.slug)}`} tabIndex={duplicate ? -1 : undefined}><Photo src={chapter.logo_url} kind="chapter" />{chapter.name}</a>
          )} />
        </div>
      )}
      <div className="v2-application">
        <strong>Start a chapter at your university</strong>
        <button className="v2-button" type="button" onClick={onApply}>Open application</button>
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
    <section className="v2-alumni" id="internship" aria-labelledby="v2-alumni-heading">
      <div className="v2-shell v2-alumni__entry">
        <div>
          <h2 className="v2-section-title" id="v2-alumni-heading">Internship alumni</h2>
          <p>Meet our past interns.</p>
          <a href="/v2/alumni/">View all alumni</a>
        </div>
        {preview.length ? (
          <Marquee label="alumni portraits" className="v2-alumni-marquee" items={preview} render={(person) => (
            <article>
              <Photo src={person.profile_photo_url} />
              <h3>{person.full_name}</h3>
              <p>{person.university}</p>
            </article>
          )} />
        ) : <p>{pending ? "Loading alumni…" : failed ? "Alumni are unavailable right now." : "No alumni profiles are published yet."}</p>}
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
  const collaborators = people.filter((person) => person.role === "collaborator" && person.photo_url);

  return (
    <>
      <section className="v2-shell v2-cabinet" id="cabinet" aria-labelledby="v2-cabinet-heading">
        {cabinet.map((member, index) => (
          <figure key={member.id} className={`v2-cabinet__portrait v2-cabinet__portrait--${index + 1}`}>
            <Photo src={member.photo_url} />
            <figcaption><strong>{member.name}</strong><span>{member.label}</span></figcaption>
          </figure>
        ))}
        <div className="v2-cabinet__title">
          <h2 className="v2-section-title" id="v2-cabinet-heading">Cabinet</h2>
          <a className="v2-button" href="/v2/team/">Meet the full team</a>
          {cabinet.length === 0 && (pending || failed) && <p>{pending ? "Loading the cabinet…" : "Cabinet profiles are unavailable right now."}</p>}
        </div>
      </section>
      <section className="v2-collaborators" id="collaborators" aria-labelledby="v2-collaborators-heading">
        <h2 className="v2-section-title" id="v2-collaborators-heading">Collaborators</h2>
        {collaborators.length ? (
          <Marquee label="collaborator logos" className="v2-collaborator-marquee" items={collaborators} right render={(person) => (
            <img src={person.photo_url} alt={person.name} loading="lazy" />
          )} />
        ) : <p>{pending ? "Loading collaborators…" : failed ? "Collaborators are unavailable right now." : "No collaborator logos are published yet."}</p>}
      </section>
    </>
  );
}

export function Testimonials({ testimonials, pending, failed }: {
  testimonials: PublicTestimonial[];
  pending: boolean;
  failed: boolean;
}) {
  return (
    <section className="v2-testimonials" id="testimonials" aria-labelledby="v2-testimonials-heading">
      <div className="v2-shell">
        <div className="v2-testimonials__heading">
          <div>
            <p className="v2-eyebrow">Testimonials</p>
            <h2 className="v2-section-title" id="v2-testimonials-heading">From our supporters</h2>
          </div>
          <a className="v2-text-link" href="/testimonials">Read all testimonials</a>
        </div>
        {testimonials.length ? (
          <div className="v2-quotes">
            {testimonials.map((person) => (
              <figure key={person.id}>
                <blockquote>{person.quote}</blockquote>
                <figcaption>
                  <Photo src={person.photo_url} />
                  <span><strong>{person.name}</strong>{person.role && <small>{person.role}</small>}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : <p>{pending ? "Loading testimonials…" : failed ? "Testimonials are unavailable right now." : "No supporter testimonials are published yet."}</p>}
      </div>
    </section>
  );
}
