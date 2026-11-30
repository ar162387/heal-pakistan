import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { PublicAlumniProfile } from "@/types/alumni";
import { Photo } from "./components/Photo";
import { SiteFrame } from "./components/SiteFrame";
import { usePublicAlumni, useSiteData } from "./data";

const numberFormat = new Intl.NumberFormat("en-PK");
const labelOrder = new Intl.Collator("en-PK", { numeric: true, sensitivity: "base" });
const emptyProfiles: PublicAlumniProfile[] = [];

function searchKey(value: string) {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function batchLabel(value: string) {
  const batch = value.trim();
  const numberedBatch = /^(?:batch\s*[-#:]?\s*)?0*(\d+)$/i.exec(batch);
  return numberedBatch ? `Batch ${numberedBatch[1]}` : batch;
}

function buildDirectory(profiles: PublicAlumniProfile[]) {
  const universities = new Map<string, string>();
  const batches = new Map<string, { label: string; count: number }>();
  const recordedBatches = new Set(profiles.map(({ batch }) => searchKey(batchLabel(batch))));
  let unlistedBatchCount = 0;

  const entries = profiles.map((profile) => {
    const university = profile.university.trim().replace(/\s+/g, " ");
    const recordedBatch = batchLabel(profile.batch);
    const roleBatch = /^(?:internship coordinator|supervisor)\s+[-–—]\s+(.+)$/i.exec(recordedBatch)?.[1];
    const batch = roleBatch && recordedBatches.has(searchKey(roleBatch)) ? roleBatch : recordedBatch;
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
      <section className="v2-shell v2-alumni-overview" aria-labelledby="v2-alumni-page-title">
        <div className="v2-alumni-overview__intro">
          <h1 id="v2-alumni-page-title">Internship alumni</h1>
          <p>Meet the interns who have contributed to HEAL Pakistan’s work across the country.</p>
          <dl className="v2-alumni-overview__stats">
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
        <section className="v2-alumni-chart" aria-labelledby="v2-alumni-chart-title">
          <h2 id="v2-alumni-chart-title">Alumni by batch</h2>
          {batchCounts.length ? (
            <ul>
              {batchCounts.map(({ label, count }) => (
                <li key={label}>
                  <span>{label}</span>
                  <span className="v2-alumni-chart__track" aria-hidden="true"><span style={{ width: `${count / maxBatch * 100}%` }} /></span>
                  <strong>{numberFormat.format(count)}</strong>
                </li>
              ))}
            </ul>
          ) : <p>{alumni.isPending ? "Loading batch totals…" : alumni.isError ? "Batch totals are unavailable." : "No batches have been published yet."}</p>}
        </section>
      </section>

      <section className="v2-shell v2-alumni-directory" aria-labelledby="v2-directory-heading">
        <h2 className="v2-section-title" id="v2-directory-heading">Alumni directory</h2>
        <form className="v2-alumni-filters" role="search" aria-label="Filter alumni" onSubmit={(event) => event.preventDefault()}>
          <label>
            Search by name or university
            <span className="v2-alumni-search">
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
            <button className="v2-text-link" type="button" onClick={() => { setSearch(""); setUniversity(""); setBatch(""); }}>Clear filters</button>
          )}
        </form>
        {alumni.isPending ? <p role="status">Loading alumni…</p> : alumni.isError && !alumni.data ? (
          <div className="v2-alumni-directory__message" role="status">
            <p>Alumni are unavailable right now.</p>
            <button type="button" className="v2-button" onClick={() => void alumni.refetch()}>Try again</button>
          </div>
        ) : (
          <>
            <p className="v2-alumni-directory__result" role="status">
              {matches.length === 0
                ? (hasFilters ? "No alumni match these filters." : "No alumni have been published yet.")
                : `Showing ${numberFormat.format(matches.length)} of ${numberFormat.format(profiles.length)} alumni`}
            </p>
            <ul className="v2-alumni-directory__grid">
              {matches.map(({ profile, university, batch }) => (
                <li key={profile.id}>
                  <Photo src={profile.profile_photo_url} />
                  <div>
                    <h3>{profile.full_name}</h3>
                    {university && <p>{university}</p>}
                    {batch && <span className="v2-alumni-directory__batch">{batch}</span>}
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
