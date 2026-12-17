import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CalendarDays, Search, ArrowRight } from "lucide-react";
import { applyForInternship, listBatches } from "@/api/internships";
import { batchKey, batchLabel, phase, intake, pakistanDay, type InternshipBatch } from "@/types/internships";
import type { PublicAlumniProfile } from "@/types/alumni";
import { SiteFrame } from "./components/SiteFrame";
import { Photo } from "./components/Photo";
import { Modal } from "./components/Dialogs";
import { usePublicAlumni, useSiteData } from "./data";
import "./internship.css";
import { HealLoader } from "./components/Loader";

function date(value: string) {
  return new Date(value + "T00:00:00Z").toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" });
}

function Apply({ batch, close }: { batch: InternshipBatch; close: () => void }) {
  const send = useMutation({
    mutationFn: (answers: Record<string, string>) => applyForInternship(batch, answers),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (send.isPending) return;
    const data = new FormData(event.currentTarget);
    const answers = Object.fromEntries(batch.fields.map(({ id }) => [id, String(data.get(id) ?? "").trim()]));
    send.mutate(answers);
  }
  return (
    <Modal title={batch.title} onClose={close}>
      {send.isSuccess ? (
        <div role="status">
          <h3>Application received</h3>
          <p>Thank you for applying to HEAL Pakistan.</p>
          <button className="site-button" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <>
          <p>Apply by {date(batch.closes_on || batch.ends_on)} (Pakistan time). Fields marked * are required.</p>
          <form className="site-application-form ip-form" onSubmit={submit}>
            {batch.fields.map((f) => {
              const props = { name: f.id, required: f.required };
              return (
                <label key={f.id} className={f.type === "textarea" ? "wide" : ""}>
                  {f.label}
                  {f.required ? " *" : ""}
                  {f.type === "textarea" ? (
                    <textarea
                      {...props}
                      rows={4}
                      maxLength={5000}
                      onChange={(e) =>
                        e.target.setCustomValidity(
                          f.required && !e.target.value.trim() ? "Please enter an answer." : "",
                        )
                      }
                    />
                  ) : f.type === "select" ? (
                    <select {...props} defaultValue="">
                      <option value="">Select an option</option>
                      {f.options?.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      type={f.type}
                      maxLength={500}
                      pattern={
                        f.type === "email"
                          ? ".+@.+[.].+"
                          : f.type === "url"
                            ? "https?://.+"
                            : f.required
                              ? ".*\\S.*"
                              : undefined
                      }
                    />
                  )}
                </label>
              );
            })}
            {send.isError && (
              <p className="wide" role="alert">
                {(send.error as { code?: string }).code === "42501"
                  ? "This application has closed or the questions have changed. Reload the page for the latest form."
                  : "We couldn’t submit your application. Check your answers and try again."}
              </p>
            )}
            <button className="site-button wide" disabled={send.isPending}>
              {send.isPending ? "Submitting…" : "Submit application"}
            </button>
          </form>
        </>
      )}
    </Modal>
  );
}

type Group = { label: string; people: PublicAlumniProfile[]; batch?: InternshipBatch };
function directory(people: PublicAlumniProfile[], batches: InternshipBatch[], today: string) {
  const groups = new Map<string, Group>();
  for (const batch of batches) groups.set(batchKey(batch.roster_label), { label: batch.title, batch, people: [] });
  for (const person of people) {
    const key = batchKey(person.batch);
    const group = groups.get(key) ?? { label: batchLabel(person.batch) || "Unlisted batch", people: [] };
    group.people.push(person);
    groups.set(key, group);
  }
  return Array.from(groups.entries())
    .filter(([, g]) => (g.batch ? phase(g.batch, today) === "Completed" : true))
    .sort(([, a], [, b]) => {
      const year = (label: string) => label.match(/20\d\d/g)?.pop() || "";
      return (
        (b.batch?.ends_on || year(b.label)).localeCompare(a.batch?.ends_on || year(a.label)) ||
        b.people.length - a.people.length
      );
    });
}

function People({ people }: { people: PublicAlumniProfile[] }) {
  const [limit, setLimit] = useState(12);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = end.current;
    if (!target) return;
    if (!("IntersectionObserver" in window)) {
      setLimit(people.length);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setLimit(limit + 12);
      }
    }, { rootMargin: "0px 0px 320px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [limit, people.length]);
  return (
    <>
      <ul className="ip-people">
        {people.slice(0, limit).map((person) => {
          const role = person.batch.match(/^(?:batch\s*\d+\s+)?(supervisor|internship coordinator)\s+[-–—]/i)?.[1];
          return (
            <li key={person.id}>
              <Photo src={person.profile_photo_url} />
              <div>
                <h3>{person.full_name}</h3>
                {role && <strong>{role}</strong>}
                <p>{person.university}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {people.length > limit && <div ref={end} aria-hidden="true" style={{height: 1}} />}
    </>
  );
}

export function Internship() {
  const site = useSiteData();
  const alumni = usePublicAlumni();
  const batches = useQuery({
    queryKey: ["internship-batches"],
    queryFn: () => listBatches(),
    refetchInterval: 60000,
  });
  const [today, setToday] = useState(pakistanDay);
  const [active, setActive] = useState("");
  const [search, setSearch] = useState("");
  const [applying, setApplying] = useState<InternshipBatch>();
  useEffect(() => {
    document.title = "Internship programme · HEAL Pakistan";
    const timer = setInterval(() => setToday(pakistanDay()), 30000);
    return () => clearInterval(timer);
  }, []);
  const archive = useMemo(
    () => directory(alumni.data || [], batches.data || [], today),
    [alumni.data, batches.data, today],
  );
  const [key, selected] = archive.find(([k]) => k === active) || archive[0] || [];
  const words = search.trim().toLowerCase().split(/\s+/);
  const matches =
    selected?.people.filter((p) =>
      words.every((w) => (p.full_name + " " + p.university).toLowerCase().includes(w)),
    ) || [];
  const current = (batches.data || []).filter((b) => phase(b, today) !== "Completed").reverse();
  const openings = current.filter((b) => intake(b, today) === "Open");
  const next = current.find((b) => intake(b, today) === "Scheduled");
  return (
    <SiteFrame page="internship" data={site}>
      <div className="site-shell ip">
        <div className="ip-intro">
          <header>
            <h1>Internship programme</h1>
            <p>Explore HEAL Pakistan’s internship batches, check application dates and meet our alumni.</p>
            <a className="site-text-link" href="#batches">
              Browse alumni by batch ↓
            </a>
          </header>
          <aside>
            <CalendarDays size={29} aria-hidden />
            <h2>Applications</h2>
            {batches.isPending ? (
              <HealLoader size="sm" label="Checking dates" />
            ) : batches.isError ? (
              <button className="site-button site-button--white" onClick={() => batches.refetch()}>
                Retry loading batches
              </button>
            ) : openings.length ? (
              openings.map((b) => (
                <a key={b.id} href={"#batch-" + b.id}>
                  {b.title} · Apply by {date(b.closes_on || b.ends_on)} <ArrowRight size={17} />
                </a>
              ))
            ) : next ? (
              <p>
                {next.title} opens on {date(next.opens_on!)}.
              </p>
            ) : (
              <>
                <p>Applications are currently closed.</p>
                <a href="/contact/">
                  Contact the team <ArrowRight size={17} />
                </a>
              </>
            )}
          </aside>
        </div>
        {(["Ongoing", "Upcoming"] as const).map((label) => {
          const items = current.filter((batch) => phase(batch, today) === label);
          return (
            items.length > 0 && (
              <section className="ip-current" key={label}>
                <h2 className="site-section-title">{label} internships</h2>
                {items.map((batch) => {
                  const roster =
                    alumni.data?.filter((p) => batchKey(p.batch) === batchKey(batch.roster_label)) || [];
                  return (
                    <article key={batch.id} id={"batch-" + batch.id}>
                      <div>
                        <h3>{batch.title}</h3>
                        <strong>
                          {date(batch.starts_on)} – {date(batch.ends_on)}
                        </strong>
                        <p>{batch.description}</p>
                      </div>
                      <div>
                        {intake(batch, today) === "Open" ? (
                          <>
                            <button className="site-button" onClick={() => setApplying(batch)}>
                              Apply now
                            </button>
                            <p>Deadline · {date(batch.closes_on || batch.ends_on)}</p>
                          </>
                        ) : intake(batch, today) === "Scheduled" ? (
                          <strong>Applications open {date(batch.opens_on!)}</strong>
                        ) : (
                          <span>Applications closed</span>
                        )}
                      </div>
                      {roster.length > 0 && (
                        <details>
                          <summary>Meet the batch ({roster.length})</summary>
                          <People people={roster} />
                        </details>
                      )}
                    </article>
                  );
                })}
              </section>
            )
          );
        })}
        <section id="batches" className="ip-archive">
          <div className="ip-heading">
            <h2 className="site-section-title">Internship alumni</h2>
            <a className="site-text-link" href="/alumni/">
              Full alumni directory →
            </a>
          </div>
          {alumni.isPending ? (
            <HealLoader label="Loading alumni" />
          ) : alumni.isError ? (
            <button className="site-button" onClick={() => alumni.refetch()}>
              Retry loading alumni
            </button>
          ) : selected ? (
            <div className="ip-directory">
              <nav aria-label="Alumni batches">
                <h3>Browse by batch</h3>
                {archive.map(([id, group]) => (
                  <button
                    key={id}
                    aria-pressed={id === key}
                    onClick={() => {
                      setActive(id);
                      setSearch("");
                    }}
                  >
                    {group.label}
                    <span>{group.people.length}</span>
                  </button>
                ))}
              </nav>
              <div>
                <div className="ip-heading">
                  <h3>{selected.label}</h3>
                  <label className="ip-search">
                    <Search size={18} />
                    <input
                      type="search"
                      aria-label="Search this batch"
                      placeholder="Name or university"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                {selected.batch && (
                  <p>
                    {date(selected.batch.starts_on)} – {date(selected.batch.ends_on)}
                    <br />
                    {selected.batch.description}
                  </p>
                )}
                {matches.length ? (
                  <People key={key + ":" + search} people={matches} />
                ) : (
                  <p role="status">
                    {search
                      ? "No one matches this search in this batch."
                      : "No profiles have been published for this batch yet."}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p>No alumni batches have been published yet.</p>
          )}
        </section>
      </div>
      {applying && <Apply batch={applying} close={() => setApplying(undefined)} />}
    </SiteFrame>
  );
}
