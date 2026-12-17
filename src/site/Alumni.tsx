import {batchLabel} from "@/types/internships";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { PublicAlumniProfile } from "@/types/alumni";
import { Photo } from "./components/Photo";
import { SiteFrame } from "./components/SiteFrame";
import { usePublicAlumni, useSiteData } from "./data";
import { HealLoader } from "./components/Loader";

const numberFormat = new Intl.NumberFormat("en-PK");
const labelOrder = new Intl.Collator("en-PK", { numeric: true, sensitivity: "base" });
const emptyProfiles: PublicAlumniProfile[] = [];

function searchKey(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function buildDirectory(profiles: PublicAlumniProfile[]) {
  const universities = new Map<string, string>();
  const batches = new Map<string, { label: string; count: number }>();
  let unlistedBatchCount = 0;

  const entries = profiles.map((profile) => {
    const university = profile.university.trim().replace(/\s+/g, " ");
    const recordedBatch = profile.batch;
    const batch = batchLabel(recordedBatch);
    const universityKey = searchKey(university);
    const batchKey = searchKey(batch);

    if (universityKey && !universities.has(universityKey)) universities.set(universityKey, university);
    const cohort = batches.get(batchKey);
    if (cohort) cohort.count++;
    else if (batchKey) batches.set(batchKey, { label: batch, count: 1 });
    else unlistedBatchCount++;

    return { profile, university, universityKey, batch, batchKey, search: searchKey(`${profile.full_name} ${university} ${recordedBatch}`) };
  });

  return {
    entries,
    universities: [...universities].sort(([, a], [, b]) => labelOrder.compare(a, b)),
    batches: [...batches].sort(([, a], [, b]) => labelOrder.compare(a.label, b.label)),
    unlistedBatchCount,
  };
}

export function Alumni() {
  const site = useSiteData();
  const alumni = usePublicAlumni();
  const profiles = alumni.data ?? emptyProfiles;
  const directory = useMemo(() => buildDirectory(profiles), [profiles]);
  const [search, setSearch] = useState("");
  const [university, setUniversity] = useState("");
  const [batch, setBatch] = useState("");

  const query = searchKey(search);
  const words = query ? query.split(" ") : [];
  const matches = directory.entries.filter((entry) =>
    (!university || entry.universityKey === university) &&
    (!batch || entry.batchKey === batch) &&
    words.every((word) => entry.search.includes(word)),
  );
  const hasFilters = Boolean(search || university || batch);
  const batchCounts = directory.batches.map(([, cohort]) => cohort);
  if (directory.unlistedBatchCount) batchCounts.push({ label: "Batch not listed", count: directory.unlistedBatchCount });
  const maxBatch = Math.max(0, ...batchCounts.map(({ count }) => count));

  return (
    <SiteFrame page="alumni" data={site}>
      <section className="site-shell site-alumni-overview" aria-labelledby="site-alumni-page-title">
        <div className="site-alumni-overview__intro">
          <h1 id="site-alumni-page-title">Internship alumni</h1>
          <p>Meet the interns who have contributed to HEAL Pakistan’s work across the country.</p>
          <a className="site-text-link" href="/internship/">Explore the internship programme →</a>
          <dl className="site-alumni-overview__stats">
            {([
              ["Alumni", profiles.length],
              ["Universities", directory.universities.length],
              ["Batches", directory.batches.length],
            ] as const).map(([label, count]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{alumni.data ? numberFormat.format(count) : "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
        <section className="site-alumni-chart" aria-labelledby="site-alumni-chart-title">
          <h2 id="site-alumni-chart-title">Alumni by batch</h2>
          {batchCounts.length ? (
            <ul>
              {batchCounts.map(({ label, count }) => (
                <li key={label}>
                  <span>{label}</span>
                  <span className="site-alumni-chart__track" aria-hidden="true"><span style={{ width: `${count / maxBatch * 100}%` }} /></span>
                  <strong>{numberFormat.format(count)}</strong>
                </li>
              ))}
            </ul>
          ) : alumni.isPending ? <HealLoader size="sm" label="Loading batch totals" /> : <p>{alumni.isError ? "Batch totals are unavailable." : "No batches have been published yet."}</p>}
        </section>
      </section>

      <section className="site-shell site-alumni-directory" aria-labelledby="site-directory-heading">
        <h2 className="site-section-title" id="site-directory-heading">Alumni directory</h2>
        <form className="site-alumni-filters" role="search" aria-label="Filter alumni" onSubmit={(event) => event.preventDefault()}>
          <label>
            Search by name or university
            <span className="site-alumni-search">
              <Search size={17} aria-hidden="true" />
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Enter a name or university" />
            </span>
          </label>
          <label>
            University
            <select value={university} onChange={(event) => setUniversity(event.target.value)}>
              <option value="">All universities</option>
              {directory.universities.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>
            Batch
            <select value={batch} onChange={(event) => setBatch(event.target.value)}>
              <option value="">All batches</option>
              {directory.batches.map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          {hasFilters && (
            <button className="site-text-link" type="button" onClick={() => { setSearch(""); setUniversity(""); setBatch(""); }}>Clear filters</button>
          )}
        </form>
        {alumni.isPending ? <HealLoader label="Loading alumni" /> : alumni.isError && !alumni.data ? (
          <div className="site-alumni-directory__message" role="status">
            <p>Alumni are unavailable right now.</p>
            <button type="button" className="site-button" onClick={() => void alumni.refetch()}>Try again</button>
          </div>
        ) : (
          <>
            <p className="site-alumni-directory__result" role="status">
              {matches.length === 0
                ? (hasFilters ? "No alumni match these filters." : "No alumni have been published yet.")
                : `Showing ${numberFormat.format(matches.length)} of ${numberFormat.format(profiles.length)} alumni`}
            </p>
            <ul className="site-alumni-directory__grid">
              {matches.map(({ profile, university, batch }) => (
                <li key={profile.id}>
                  <Photo src={profile.profile_photo_url} />
                  <div>
                    <h3>{profile.full_name}</h3>
                    {university && <p>{university}</p>}
                    {batch && <span className="site-alumni-directory__batch">{batch}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </SiteFrame>
  );
}
