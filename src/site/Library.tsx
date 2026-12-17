import { Mail, MapPin, Phone } from "lucide-react";
import { SiteFrame } from "./components/SiteFrame";
import { SubmissionForm } from "./components/Dialogs";
import { Photo } from "./components/Photo";
import { usePublicChapters, useSiteData } from "./data";
import { Publications } from "./Publications";
import { Events } from "./Events";
import { Gallery } from "./Gallery";
import { AnimatedCardBorder } from "@/components/chapters/AnimatedCardBorder";
import { HealLoader } from "./components/Loader";

function Chapter({ id }: { id: string }) {
  const chapters = usePublicChapters();
  const c = chapters.data?.find((x) => x.slug === id || x.id === id);
  if (!c && chapters.isPending) return <HealLoader label="Loading chapter" />;
  if (!c)
    return (
      <a className="lib-back" href="/team/#chapters">
        Chapter unavailable. View all chapters →
      </a>
    );
  const leaders = (["president", "vice_president", "general_secretary", "media_head"] as const)
    .map((role) => ({
      name: c[`${role}_name`],
      image_url: c[`${role}_image_url`],
      label: c[`${role}_role_label`] || role.replace(/_/g, " "),
    }))
    .filter((x) => x.name);
  const members = (c.members || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  return (
    <>
      <a className="lib-back" href="/team/#chapters">
        ← University chapters
      </a>
      <header className="lib-chapter-name">
        <Photo src={c.logo_url} kind="chapter" />
        <div>
          <div className="lib-label">HEAL Pakistan chapter</div>
          <h1>{c.name}</h1>
        </div>
      </header>
      <div
        className="lib-campus"
        style={
          c.background_image_url
            ? { backgroundImage: `linear-gradient(#102f2670,#102f26b3),url("${c.background_image_url}")` }
            : undefined
        }
      >
        {(
          [
            ["Chapter leadership", leaders],
            ["Members", members],
          ] as const
        ).map(
          ([label, people]) =>
            people.length > 0 && (
              <section key={label}>
                <h2>{label}</h2>
                <div>
                  {people.map((person, i) => (
                    <article key={i}>
                      <AnimatedCardBorder />
                      <Photo src={person.image_url} />
                      <h3>{person.name}</h3>
                      {"label" in person && <p>{person.label}</p>}
                    </article>
                  ))}
                </div>
              </section>
            ),
        )}
        {!members.length && !leaders.length && <p>Chapter roster coming soon.</p>}
      </div>
    </>
  );
}

export function Library() {
  const data = useSiteData();
  const [, section, slug] = location.pathname.split("/");
  let id = slug;
  try {
    if (slug) id = decodeURIComponent(slug);
  } catch {
    // A malformed link should still render the section's unavailable state.
  }
  const page =
    section === "authors"
      ? "publications"
      : (section as "activities" | "gallery" | "chapters" | "publications" | "contact");
  const settings = data.settings.data;
  const query = page === "publications" ? data.publications : page === "activities" ? data.activities : null;
  return (
    <SiteFrame page={page} data={data}>
      {({ openPanel }) => (
        <div className="site-shell lib">
          {query?.isPending ? (
            <HealLoader />
          ) : query?.isError ? (
            <p>
              Unable to load this page. <button onClick={() => query.refetch()}>Try again</button>
            </p>
          ) : page === "publications" ? (
            <Publications items={data.publications.data || []} id={id} author={section === "authors"} />
          ) : page === "activities" ? (
            <Events items={data.activities.data || []} id={id} />
          ) : page === "gallery" ? (
            <Gallery id={id} />
          ) : page === "chapters" ? (
            <Chapter id={id || ""} />
          ) : (
            <div className="lib-contact">
              <section>
                <h1>Contact us</h1>
                <p>For questions about our work, partnerships or volunteering, get in touch with HEAL Pakistan.</p>
                {settings?.contact_email && (
                  <a href={"mailto:" + settings.contact_email}>
                    <Mail />
                    {settings.contact_email}
                  </a>
                )}
                {settings?.contact_phone && (
                  <a href={"tel:" + settings.contact_phone.replace(/[^+0-9]/g, "")}>
                    <Phone />
                    {settings.contact_phone.replace(/[^+0-9]/g, "")}
                  </a>
                )}
                {settings?.contact_address && (
                  <address>
                    <MapPin />
                    {settings.contact_address}
                  </address>
                )}
                <div>
                  <button className="site-button" onClick={() => openPanel("join")}>
                    Join HEAL Pakistan
                  </button>
                  <button className="site-inline site-text-link" onClick={() => openPanel("chapter")}>
                    Start a university chapter
                  </button>
                </div>
              </section>
              <section id="message">
                <h2>Send a message</h2>
                <SubmissionForm mode="contact" />
              </section>
            </div>
          )}
        </div>
      )}
    </SiteFrame>
  );
}
