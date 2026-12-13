import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, FilePenLine, GraduationCap, Mail, ClipboardCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabaseClient";
import { fetchRecentActivity } from "@/api/activity";
import { listBatches } from "@/api/internships";
import { intake } from "@/types/internships";
import { ActivityLine } from "./Activity";
import { Button } from "@/components/ui/button";
function Count({ task }: { task: (typeof tasks)[number] }) {
  const [table, status, title, path, Icon] = task;
  const count = useQuery({
    queryKey: ["home", table],
    queryFn: async () => {
      const { count, error } = await supabase
        .from(table)
        .select("*", { count: "exact", head: true })
        .eq("status", status);
      if (error) throw error;
      return count;
    },
  });
  return (
    <Link to={"/admin/" + path} className="paper hover:border-primary">
      <div className="flex items-center justify-between">
        <Icon size={22} />
        <ArrowUpRight size={17} />
      </div>
      <strong className="text-4xl block mt-4">{count.isError ? "Unavailable" : (count.data ?? "…")}</strong>
      {title}
    </Link>
  );
}
const tasks = [
  ["publications", "draft", "Publication drafts", "publications?status=draft", FilePenLine],
  ["contact_messages", "new", "Unread messages", "messages?new=1", Mail],
  [
    "internship_applications",
    "pending",
    "Internship applications pending",
    "alumni?tab=applications&pending=1",
    GraduationCap,
  ],
  ["membership_applications", "pending", "Other applications pending", "membership?pending=1", ClipboardCheck],
] as const;
const totals = [
  ["alumni_profiles", "Interns & alumni", "alumni?tab=people"],
  ["activities", "Published events", "activities"],
  ["publications", "Publications", "publications"],
  ["team_members", "Team & partners", "team"],
  ["testimonials", "Testimonials", "testimonials"],
  ["membership_applications", "Applications", "membership"],
] as const;
function SiteTotal({ metric }: { metric: (typeof totals)[number] }) {
  const [table, label, path] = metric;
  const query = useQuery({
    queryKey: ["home", "total", table],
    queryFn: async () => {
      let q = supabase.from(table).select("*", { count: "exact", head: true });
      if (table === "activities") q = q.eq("is_published", true);
      const { count, error } = await q;
      if (error) throw error;
      return count;
    },
  });
  return (
    <Link className="border-t py-3 flex justify-between gap-2 hover:underline" to={path}>
      {label}
      <strong>{query.isError ? "Unavailable" : (query.data ?? "…")}</strong>
    </Link>
  );
}
export default function Dashboard() {
  const [expanded, toggle] = useState(false);
  const { profile, role } = useAuth();
  const admin = role === "super_admin";
  const recent = useQuery({
    queryKey: ["activity", "home"],
    queryFn: () => fetchRecentActivity(5),
    enabled: admin,
  });
  const batches = useQuery({
    queryKey: ["internship-admin"],
    queryFn: () => listBatches(false),
    enabled: role !== "member",
  });
  return (
    <div className="space-y-6">
      <section className="welcome">
        <p className="eyebrow !text-[#ffdfa6] mb-3">
          {new Date().toLocaleDateString("en-GB", { dateStyle: "full", timeZone: "Asia/Karachi" })}
        </p>
        <h1>Welcome back, {profile?.name?.split(" ")[0] || "colleague"}.</h1>
        {role !== "member" ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button className="bg-white text-primary hover:bg-accent" asChild>
              <Link to="publications?edit=new">Write a publication</Link>
            </Button>
            <Button asChild className="border border-white/50 hover:bg-white/10 bg-transparent">
              <Link to="alumni?new=1">Set up a batch</Link>
            </Button>
          </div>
        ) : (
          <p className="mt-4">Contact a HEAL Pakistan administrator for editing access.</p>
        )}
      </section>
      {role !== "member" && (
        <>
          <div className={"grid gap-4 sm:grid-cols-2 " + (admin ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
            {tasks.slice(0, admin ? 4 : 3).map((t) => (
              <Count key={t[0]} task={t} />
            ))}
          </div>
          <div className={"grid gap-5 items-start " + (admin ? "xl:grid-cols-[3fr_2fr]" : "")}>
            {admin && (
              <section className="paper">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold">Recent changes</h2>
                  <Link className="underline" to="activity">
                    Full activity log
                  </Link>
                </div>
                {recent.isError
                  ? "History unavailable"
                  : recent.isPending
                    ? "Loading…"
                    : recent.data.length
                      ? recent.data.map((row) => (
                          <div key={row.id} className="py-3 border-t">
                            <ActivityLine row={row} />
                          </div>
                        ))
                      : "No changes recorded."}
              </section>
            )}
            <section className="paper">
              <h2 className="text-2xl font-bold mb-4">Internship batches</h2>
              {batches.isError
                ? "Batches unavailable"
                : batches.isPending
                  ? "Loading…"
                  : batches.data.length
                    ? batches.data.slice(0, 4).map((b) => (
                        <Link
                          key={b.id}
                          className="block py-4 border-t hover:underline"
                          to={"alumni?tab=applications&batch=" + b.id}
                        >
                          <strong>{b.title}</strong>
                          <div className="text-muted-foreground">Applications · {intake(b)}</div>
                        </Link>
                      ))
                    : "No batches yet."}
              <Link className="block underline mt-4" to="alumni">
                Manage programme
              </Link>
            </section>
          </div>
          <details className="paper" onToggle={(e) => toggle(e.currentTarget.open)}>
            <summary className="text-xl font-bold cursor-pointer">Site totals</summary>
            {expanded && (
              <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-x-8">
                {totals.slice(0, admin ? 6 : 5).map((t) => (
                  <SiteTotal key={t[0]} metric={t} />
                ))}
              </div>
            )}
          </details>
        </>
      )}
    </div>
  );
}
