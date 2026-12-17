import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { usePublicTeam, useSiteData } from "./data";
import { SiteFrame } from "./components/SiteFrame";
import { Photo } from "./components/Photo";
import { HealLoader } from "./components/Loader";

export function Collaborators() {
  const site = useSiteData();
  const team = usePublicTeam();
  const [search, setSearch] = useState("");
  const partners = team.data?.filter((p) => p.role === "collaborator") ?? [];
  const matches = partners.filter((p) =>
    [p.name, p.designation, p.description, p.university]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase().trim()),
  );
  useEffect(() => {
    if (team.data && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [team.data]);
  return (
    <SiteFrame page="collaborators" data={site}>
      <section className="site-shell partners">
        <header>
          <div>
            <p className="site-eyebrow">Our network</p>
            <h1>Collaborators</h1>
            <p>
              Meet the organisations working alongside HEAL Pakistan in education, research and community service.
            </p>
          </div>
          <a className="site-button" href="/contact/?partnership#message">
            Partner with us
          </a>
        </header>
        <div className="partners-tools">
          <strong aria-live="polite">
            {matches.length} {matches.length === 1 ? "collaborator" : "collaborators"}
          </strong>
          <label>
            <Search size={18} />
            <input
              type="search"
              aria-label="Search collaborators"
              placeholder="Search collaborators"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
        {!matches.length && team.isPending && <HealLoader label="Loading collaborators" />}
        {!matches.length && !team.isPending && (
          <p role="status">
            {team.isError
                ? "Collaborators are unavailable right now."
                : search
                  ? "No matching collaborators."
                  : "No collaborators published yet."}
          </p>
        )}
        <div className="partners-grid">
          {matches.map((p) => (
            <article key={p.id} id={"partner-" + p.id}>
              <Photo kind="chapter" src={p.photo_url} />
              <div>
                {p.designation && <p className="site-eyebrow">{p.designation}</p>}
                <h2>{p.name}</h2>
                {p.university && <p>{p.university}</p>}
                {p.description && <p>{p.description}</p>}
              </div>
            </article>
          ))}
        </div>
      </section>
    </SiteFrame>
  );
}
