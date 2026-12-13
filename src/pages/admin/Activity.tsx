import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { activityPage, activityStaff, pageSize } from "@/api/activity";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RecentActivity } from "@/types/admin";

const sections: Record<string, string> = {
  publications: "Publications",
  publication_authors: "Authors",
  activities: "News & events",
  gallery_albums: "Photo albums",
  alumni_profiles: "Interns & alumni",
  internship_batches: "Batches",
  internship_applications: "Internship applications",
  contact_messages: "Messages",
  membership_applications: "Membership & chapters",
  hero_slides: "Homepage slides",
  site_settings: "Site settings",
  admin_users: "Staff accounts",
  chapters: "University chapters",
  team_members: "Team & partners",
  testimonials: "Testimonials",
};
const words = (s: string) => s.replace(/_/g, " ");
const person = (a: RecentActivity) =>
  a.actor?.name || (a.actor_id ? "Staff " + a.actor_id.slice(0, 6) : "Unknown actor");
const section = (a: RecentActivity) => sections[a.entity] || words(a.entity);
const action = (a: RecentActivity) =>
  a.action.startsWith("membership_")
    ? "reviewed application"
    : words(a.action).replace("alumni", "intern or alumni profile");
const date = (a: RecentActivity) =>
  new Date(a.created_at).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "short",
  });
const fields = (a: RecentActivity) =>
  Array.isArray(a.metadata?.changed_fields)
    ? a.metadata.changed_fields.map(String)
    : Array.isArray(a.metadata?.recorded_fields)
      ? a.metadata.recorded_fields.map(String)
      : Object.keys(a.metadata || {});
const subject = (a: RecentActivity) =>
  String(a.metadata?.title || a.metadata?.name || a.metadata?.full_name || a.metadata?.batch || "");
const status = (a: RecentActivity) =>
  String(
    a.metadata?.status ||
      (typeof a.metadata?.is_published === "boolean" ? (a.metadata.is_published ? "Published" : "Hidden") : ""),
  );
export function ActivityLine({ row }: { row: RecentActivity }) {
  return (
    <span className="inline-flex flex-wrap justify-between w-[95%] gap-2 align-top">
      <span className="break-words min-w-0">
        <strong>{person(row)}</strong> · {action(row)} {status(row) && <b> · {status(row)}</b>}
        <span className="block text-muted-foreground">
          {section(row)} {subject(row) && " · " + subject(row)}
        </span>
      </span>
      <time className="text-sm text-muted-foreground">{date(row)} PKT</time>
    </span>
  );
}
const empty = { q: "", who: "", where: "", what: "", start: "", end: "" };
const actions = [
  ...[
    "activity",
    "album",
    "alumni",
    "chapter",
    "publication",
    "slide",
    "team_member",
    "testimonial",
    "user",
  ].flatMap((entity) => ["created", "updated", "deleted"].map((verb) => verb + "_" + entity)),
  "created_author",
  "updated_author",
  "created_batch",
  "updated_batch",
  "reviewed_application",
  "updated_message",
  "updated_settings",
  "membership_pending",
  "membership_approved",
  "membership_rejected",
];
function Pager({ page, total, go }: { page: number; total: number; go: (page: number) => void }) {
  if (total <= pageSize && !page) return null;
  return (
    <div className="flex items-center justify-between gap-2 text-sm py-2">
      <Button size="sm" variant="outline" disabled={!page} onClick={() => go(page - 1)}>
        Previous
      </Button>
      Page {page + 1} of {Math.max(1, Math.ceil(total / pageSize))}
      <Button size="sm" disabled={(page + 1) * pageSize >= total} onClick={() => go(page + 1)}>
        Next
      </Button>
    </div>
  );
}
function RecordHistory({ row }: { row: RecentActivity }) {
  const [page, go] = useState(0);
  const query = useQuery({
    queryKey: ["activity", "record", row.entity, row.entity_id, page],
    queryFn: ({ signal }) => activityPage(page, { where: row.entity, record: row.entity_id }, signal),
  });
  if (query.isPending) return <p>Loading record history…</p>;
  if (query.isError)
    return (
      <Button variant="outline" onClick={() => query.refetch()}>
        Retry record history
      </Button>
    );
  return (
    <>
      <h3 className="font-bold mt-3">All changes to this record</h3>
      {query.data.rows.map((b) => (
        <div className="border-t py-2" key={b.id}>
          <ActivityLine row={b} />
        </div>
      ))}
      <Pager page={page} total={query.data.total} go={go} />
    </>
  );
}
export default function Activity() {
  const { profile } = useAuth();
  const staff = useQuery({ queryKey: ["activity", "staff"], queryFn: activityStaff, staleTime: 60000 });
  const [f, set] = useState(empty),
    [page, go] = useState(0),
    [text, input] = useState(""),
    [expanded, expand] = useState<number | null>(null);
  const results = useRef<HTMLDivElement>(null);
  function patch(p: Partial<typeof empty>) {
    go(0);
    expand(null);
    set((old) => ({ ...old, ...p }));
  }
  useEffect(() => {
    if (text === f.q) return;
    const timer = setTimeout(() => patch({ q: text }), 300);
    return () => clearTimeout(timer);
  }, [text, f.q]);
  const term = f.q.trim().toLowerCase();
  const filters = {
    ...f,
    actors: term ? staff.data?.filter((x) => x.name?.toLowerCase().includes(term)).map((x) => x.user_id) : [],
    sections: term ? Object.keys(sections).filter((k) => sections[k].toLowerCase().includes(term)) : [],
  };
  const history = useQuery({
    queryKey: ["activity", "history", filters, page],
    queryFn: ({ signal }) => activityPage(page, filters, signal),
    staleTime: 15000,
  });
  const total = history.data?.total ?? 0;
  function turn(n: number) {
    go(n);
    expand(null);
    results.current?.scrollIntoView({ block: "start" });
  }
  function select(key: "who" | "where" | "what", label: string, choices: [string, string][]) {
    return (
      <label>
        {label}
        <select className="field" value={f[key]} onChange={(e) => patch({ [key]: e.target.value })}>
          <option value="">All</option>
          {[...choices]
            .filter(([id]) => id)
            .sort((a, b) => a[1].localeCompare(b[1]))
            .map(([id, text]) => (
              <option key={id} value={id}>
                {text}
              </option>
            ))}
        </select>
      </label>
    );
  }
  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <h1 className="font-bold">Activity log</h1>
        <Button variant="outline" onClick={() => history.refetch()} disabled={history.isFetching}>
          Refresh
        </Button>
      </div>
      <p>Find a change and open it to see the record’s history. Times are shown in Pakistan time.</p>
      <div className="paper space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input
            className="flex-1 min-w-52"
            placeholder="Search by person, title, field or record ID"
            aria-label="Search activity"
            value={text}
            maxLength={120}
            onChange={(e) => input(e.target.value)}
          />
          <Button onClick={() => patch({ who: profile.user_id })}>My changes</Button>
          <Button
            variant="outline"
            onClick={() => {
              input("");
              patch(empty);
            }}
          >
            Clear filters
          </Button>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {select(
            "who",
            "Person",
            (staff.data || [profile]).map((a) => [a.user_id, a.name]),
          )}
          {select("where", "Section", Object.entries(sections))}
          {select(
            "what",
            "Action",
            actions.map((id) => [id, words(id).replace("alumni", "intern or alumni profile")]),
          )}
          <label>
            From
            <Input type="date" max={f.end} value={f.start} onChange={(e) => patch({ start: e.target.value })} />
          </label>
          <label>
            Through
            <Input type="date" min={f.start} value={f.end} onChange={(e) => patch({ end: e.target.value })} />
          </label>
        </div>
      </div>
      <div ref={results} className="paper">
        <p className="pb-4 font-bold" role="status">
          {history.isPending
            ? "Loading history…"
            : history.isError
              ? "Unable to load history. Try refreshing."
              : total
                ? page * pageSize +
                  1 +
                  "–" +
                  (page * pageSize + history.data.rows.length) +
                  " of " +
                  total +
                  " changes"
                : "No matching changes"}
        </p>
        {history.data && <Pager page={page} total={total} go={turn} />}
        {history.data?.rows.map((a) => (
          <details key={a.id} open={expanded === a.id} className="border-t py-4">
            <summary
              className="cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                expand(expanded === a.id ? null : a.id);
              }}
            >
              <ActivityLine row={a} />
            </summary>
            <div className="mt-4 bg-muted rounded p-4 break-words">
              <p>Current role · {words(a.actor?.role || "Unknown")}</p>
              <p>Record · {a.entity_id || "Unavailable"}</p>
              <p>
                {a.metadata?.changed_fields ? "Changed fields" : "Fields recorded"} ·{" "}
                {fields(a).map(words).join(", ") || "None"}
              </p>
              {a.entity_id && expanded === a.id && <RecordHistory row={a} />}
            </div>
          </details>
        ))}
        {history.data && <Pager page={page} total={total} go={turn} />}
      </div>
    </div>
  );
}
