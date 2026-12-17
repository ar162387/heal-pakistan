import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { SiteFrame, GetInvolved } from "./components/SiteFrame";
import { Photo } from "./components/Photo";
import type { PublicTestimonial } from "@/types/testimonials";
import "./voices.css";
import { useSiteData, useTestimonials } from "./data";
import { HealLoader } from "./components/Loader";

function credit(person: PublicTestimonial) {
  return [...new Set([person.role, person.institute, person.university, person.batch].filter(Boolean))].join(
    " · ",
  );
}

export function Testimonials() {
  const site = useSiteData();
  const { data: people = [], isPending, isError } = useTestimonials();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  useEffect(() => {
    document.title = "Testimonials · HEAL Pakistan";
  }, []);
  useEffect(() => {
    const id = location.hash.slice(1);
    if (people.length && (id === "stories" || id.startsWith("story-"))) document.getElementById(id)?.scrollIntoView();
  }, [people.length]);
  const groups = [
    ["all", "Everyone"],
    ["supporter", "Supporters"],
    ["intern", "Interns"],
  ];
  const matches = people.filter(
    (p) =>
      (group === "all" || p.category === group) &&
      [p.name, credit(p), p.quote].join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <SiteFrame page="testimonials" data={site}>
      <section className="voice-intro">
        <div className="site-shell">
          <div>
            <p>Testimonials</p>
            <h1>
              In their
              <br />
              <em>own words</em>
            </h1>
            {people.length > 0 && (
              <a href="#stories">
                {people.length === 1 ? "Read the story" : `Browse all ${people.length} stories`} ↓
              </a>
            )}
          </div>
          {!!people.length && (
            <nav aria-label="Featured voices" className="voice-prints">
              {people.slice(0, 6).map((p) => (
                <a
                  key={p.id}
                  href={"#story-" + p.id}
                  onClick={() => {
                    setSearch("");
                    setGroup("all");
                  }}
                >
                  <span className="voice-print">
                    <Photo src={p.photo_url} />
                    {p.name}
                  </span>
                </a>
              ))}
            </nav>
          )}
        </div>
      </section>
      <section id="stories" className="site-shell voice-directory">
        <div className="voice-tools">
          <h2 className="site-section-title">Community voices</h2>
          {new Set(people.map((p) => p.category)).size > 1 && (
            <div>
              {groups.map(([value, label]) => (
                <button key={value} aria-pressed={group === value} onClick={() => setGroup(value)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {!!people.length && (
            <label>
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                aria-label="Search testimonials"
                placeholder="Search testimonials"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          )}
        </div>
        {!matches.length && isPending && <HealLoader label="Loading testimonials" />}
        {!matches.length && !isPending && (
          <p role="status">
            {isError
                ? "Testimonials are unavailable right now."
                : !people.length
                  ? "No testimonials have been published yet."
                  : "No matching testimonials."}
          </p>
        )}
        <div className="voice-wall">
          {matches.map((p) => (
            <figure key={p.id} id={"story-" + p.id} tabIndex={-1}>
              <figcaption>
                <Photo src={p.photo_url} />
                <span>
                  <strong>{p.name}</strong>
                  {credit(p)}
                </span>
              </figcaption>
              <blockquote dir="auto">{p.quote}</blockquote>
            </figure>
          ))}
        </div>
      </section>
      <GetInvolved />
    </SiteFrame>
  );
}
