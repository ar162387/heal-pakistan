import { exportRows } from "@/lib/exportRows";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUp, ArrowDown, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { listAlumni } from "@/api/alumni";
import { listBatches, saveBatch, listInternshipApplications, reviewApplication } from "@/api/internships";
import {
  batchKey,
  batchLabel,
  decisions,
  fieldTypes,
  phase,
  intake,
  type Question,
  type InternshipBatch,
  type InternshipApplication,
} from "@/types/internships";
import AlumniManagement from "./AlumniManagement";

const selectStyle = "border rounded-md h-10 px-2 bg-background text-sm min-w-0";
const queryKey = ["internship-admin"];
function question(label = "", type: Question["type"] = "text", required = true): Question {
  return { id: crypto.randomUUID(), label, type, required };
}
function newBatch(label = ""): InternshipBatch {
  return {
    id: "",
    title: label,
    roster_label: label,
    description: "",
    starts_on: "",
    ends_on: "",
    is_published: false,
    accepting: false,
    opens_on: null,
    closes_on: null,
    fields: [
      question("Full name"),
      question("Email", "email"),
      question("University"),
      question("Why would you like to join?", "textarea"),
    ],
  };
}

function FormBuilder({ fields, change }: { fields: Question[]; change: (fields: Question[]) => void }) {
  function patch(i: number, values: Partial<Question>) {
    change(fields.map((f, j) => (i === j ? { ...f, ...values } : f)));
  }
  function move(i: number, direction: number) {
    const next = fields.slice();
    next.splice(i + direction, 0, ...next.splice(i, 1));
    change(next);
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Application questions</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= 40}
          onClick={() => change([...fields, question()])}
        >
          <Plus size={16} /> Add question
        </Button>
      </div>
      {fields.map((f, i) => (
        <div key={f.id} className="border rounded-md p-3 space-y-2">
          <div className="flex gap-2 flex-wrap">
            <Input
              required
              maxLength={160}
              className="flex-1 min-w-40"
              aria-label={`Question ${i + 1}`}
              placeholder="Question label"
              value={f.label}
              onChange={(e) => patch(i, { label: e.target.value })}
            />
            <select
              aria-label={`Answer type ${i + 1}`}
              className={selectStyle}
              value={f.type}
              onChange={(e) => patch(i, { type: e.target.value as Question["type"] })}
            >
              {Object.entries(fieldTypes).map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {f.type === "select" && (
            <label className="block">
              Options, one per line
              <Textarea
                required
                rows={3}
                value={f.options?.join("\n") || ""}
                onChange={(e) => patch(i, { options: e.target.value.split("\n") })}
              />
            </label>
          )}
          <div className="flex items-center gap-2">
            <label className="mr-auto">
              <input
                type="checkbox"
                checked={f.required}
                onChange={(e) => patch(i, { required: e.target.checked })}
              />{" "}
              Required
            </label>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={!i}
              aria-label="Move question up"
              onClick={() => move(i, -1)}
            >
              <ArrowUp size={16} />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={i === fields.length - 1}
              aria-label="Move question down"
              onClick={() => move(i, 1)}
            >
              <ArrowDown size={16} />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-label="Delete question"
              onClick={() => change(fields.filter((x) => x.id !== f.id))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}

function BatchEditor({
  initial,
  close,
  existing,
}: {
  initial: InternshipBatch;
  close: () => void;
  existing: string[];
}) {
  const [step, next] = useState(0);
  const [batch, set] = useState(initial);
  const [warning, warn] = useState("");
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: saveBatch,
    onSuccess: () => {
      client.invalidateQueries({ queryKey });
      close();
    },
  });
  function submit(event: FormEvent) {
    event.preventDefault();
    const fields = batch.fields.map((f) => ({
      ...f,
      label: f.label.trim(),
      options:
        f.type === "select" ? Array.from(new Set(f.options?.map((s) => s.trim()).filter(Boolean))) : undefined,
    }));
    const roster_label = batch.roster_label || batch.title.trim();
    if (!batch.title.trim() || !batchKey(roster_label)) return warn("Enter a batch name.");
    if (!initial.roster_label && existing.includes(batchKey(roster_label)))
      return warn("This batch already exists. Edit its dates and form from the batch list.");
    warn("");
    if (step === 0) {
      next(1);
      return;
    }
    if (batch.accepting && !fields.length) return warn("Add at least one question before opening applications.");
    if (
      fields.some(
        (f) =>
          !f.label ||
          (f.type === "select" &&
            (!f.options?.length || f.options.length > 100 || f.options.some((o) => o.length > 500))),
      )
    )
      return warn("Give every question a label and each dropdown 1–100 options of up to 500 characters.");
    if (new Set(fields.map((f) => f.label.toLowerCase())).size !== fields.length)
      return warn("Use a different label for each question.");
    warn("");
    if (step === 1) {
      next(2);
      return;
    }
    save.mutate({ ...batch, title: batch.title.trim(), roster_label, fields });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close();
      }}
    >
      <DialogContent aria-describedby={undefined} className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{initial.id ? "Edit internship batch" : "Set up internship batch"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 text-sm">
          <ol className="grid grid-cols-3 gap-2">
            {["Batch details", "Questions", "Review & open"].map((text, i) => (
              <li
                key={text}
                aria-current={step === i ? "step" : undefined}
                className={
                  "border-b-4 pb-2 font-bold " + (step === i ? "border-primary" : "text-muted-foreground")
                }
              >
                {i + 1}. {text}
              </li>
            ))}
          </ol>
          {step === 0 && (
            <>
              {" "}
              <label className="block">
                Batch title
                <Input
                  required
                  maxLength={150}
                  placeholder="e.g. Summer 2027"
                  value={batch.title}
                  onChange={(e) => set({ ...batch, title: e.target.value })}
                />
              </label>
              {initial.roster_label && <p>Linked alumni batch · {initial.roster_label}</p>}
              <label className="block">
                Programme details and eligibility
                <Textarea
                  maxLength={5000}
                  value={batch.description}
                  onChange={(e) => set({ ...batch, description: e.target.value })}
                />
              </label>
              <div className="grid sm:grid-cols-2 gap-4">
                <label>
                  Start date
                  <Input
                    type="date"
                    required
                    value={batch.starts_on}
                    onChange={(e) => set({ ...batch, starts_on: e.target.value })}
                  />
                </label>
                <label>
                  End date
                  <Input
                    type="date"
                    required
                    min={batch.starts_on}
                    value={batch.ends_on}
                    onChange={(e) => set({ ...batch, ends_on: e.target.value })}
                  />
                </label>
              </div>
              <p className="text-muted-foreground">
                Batches move from upcoming to ongoing to alumni automatically. Dates follow Pakistan time.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <p>Choose what to ask. Saved applications keep the questions applicants originally answered.</p>{" "}
              <FormBuilder fields={batch.fields} change={(fields) => set({ ...batch, fields })} />
            </>
          )}
          {step === 2 && (
            <>
              <div className="bg-muted rounded-lg p-4">
                <h3 className="text-xl font-bold">{batch.title}</h3>
                <p>
                  {batch.starts_on} – {batch.ends_on}
                </p>
                <p className="whitespace-pre-wrap">{batch.description}</p>
              </div>
              <details>
                <summary className="font-bold cursor-pointer">
                  Preview application ({batch.fields.length} questions)
                </summary>
                <fieldset disabled className="grid gap-3 p-4">
                  {batch.fields.map((f) => (
                    <label key={f.id}>
                      {f.label} {f.required ? "*" : "(optional)"}
                      {f.type === "textarea" ? (
                        <Textarea />
                      ) : f.type === "select" ? (
                        <select className="field">
                          {f.options?.map((o, i) => (
                            <option key={i}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <Input type={f.type} />
                      )}
                    </label>
                  ))}
                </fieldset>
              </details>
              <div className="border-y py-4 space-y-3">
                <label className="block font-medium">
                  <input
                    type="checkbox"
                    checked={batch.is_published}
                    onChange={(e) => set({ ...batch, is_published: e.target.checked })}
                  />{" "}
                  Publish batch on the internship page
                </label>
                <label className="block font-medium">
                  <input
                    type="checkbox"
                    checked={batch.accepting}
                    onChange={(e) => set({ ...batch, accepting: e.target.checked })}
                  />{" "}
                  Accept applications
                </label>
                <div className="grid sm:grid-cols-2 gap-4">
                  <label>
                    Open on (default today)
                    <Input
                      type="date"
                      value={batch.opens_on || ""}
                      max={batch.closes_on || batch.ends_on}
                      onChange={(e) => set({ ...batch, opens_on: e.target.value || null })}
                    />
                  </label>
                  <label>
                    Deadline (default end date)
                    <Input
                      type="date"
                      min={batch.opens_on || undefined}
                      max={batch.ends_on}
                      value={batch.closes_on || ""}
                      onChange={(e) => set({ ...batch, closes_on: e.target.value || null })}
                    />
                  </label>
                </div>
                <p>
                  Application status after saving · <strong>{intake(batch)}</strong>
                </p>
              </div>
              {batch.accepting && !batch.is_published && (
                <p className="text-amber-900">Applications stay private until you publish this batch.</p>
              )}
            </>
          )}
          {(warning || save.isError) && (
            <p role="alert" className="text-destructive">
              {warning || "Could not save this batch. Check the dates and batch title, then try again."}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={close} disabled={save.isPending}>
              Cancel
            </Button>
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  warn("");
                  next(step - 1);
                }}
              >
                Back
              </Button>
            )}
            <Button type="submit" disabled={save.isPending}>
              {step < 2
                ? "Continue"
                : save.isPending
                  ? "Saving…"
                  : batch.is_published
                    ? "Save and publish"
                    : "Save draft"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Inbox({
  batch,
  batches,
  add,
}: {
  batch?: InternshipBatch;
  batches: InternshipBatch[];
  add: (a: InternshipApplication) => void;
}) {
  const key = ["internship-applications", batch?.id];
  const rows = useQuery({ queryKey: key, queryFn: () => listInternshipApplications(batch?.id) });
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(new URLSearchParams(location.search).has("pending") ? "pending" : "");
  const batchName = (a: InternshipApplication) =>
    batches.find((b) => b.id === a.batch_id)?.title || "Unknown batch";
  const review = useMutation({
    mutationFn: ({ id, status }: Pick<InternshipApplication, "id" | "status">) => reviewApplication(id, status),
    onSuccess: () => {
      toast.success("Decision saved");
      return client.invalidateQueries({ queryKey: ["internship-applications"] });
    },
  });
  const results = rows.data?.filter(
    (a) =>
      (!status || a.status === status) &&
      Object.values(a.answers).join(" ").toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Input
          className="flex-1 min-w-48"
          placeholder="Search answers"
          aria-label="Search answers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {["", ...decisions].map((d) => (
          <Button
            key={d}
            aria-pressed={status === d}
            variant={status === d ? "default" : "outline"}
            className="capitalize"
            onClick={() => setStatus(d)}
          >
            {d || "All"} · {rows.data?.filter((x) => !d || x.status === d).length ?? "…"}
          </Button>
        ))}
        <Button variant="outline" onClick={() => rows.refetch()}>
          Refresh
        </Button>
        <Button
          variant="outline"
          disabled={!results?.length}
          onClick={() => {
            const labels = Array.from(new Set(results.flatMap((a) => a.fields.map((f) => f.label))));
            exportRows("internship-applications", [
              ["Batch", "Decision", "Received", ...labels],
              ...results.map((a) => [
                batchName(a),
                a.status,
                a.created_at,
                ...labels.map((label) => a.answers[a.fields.find((f) => f.label === label)?.id] || ""),
              ]),
            ]);
          }}
        >
          Export results
        </Button>
      </div>
      {rows.isPending ? (
        <p>Loading applications…</p>
      ) : rows.isError ? (
        <p role="alert">Could not load applications.</p>
      ) : (
        <p>
          {results.length} of {rows.data.length} applications
        </p>
      )}
      {review.isError && <p role="alert">Could not save this decision.</p>}
      {results?.map((a) => (
        <details className="paper" key={a.id}>
          <summary className="cursor-pointer font-medium break-words">
            <strong>{batchName(a)}</strong> ·{" "}
            {a.fields
              .map((f) => a.answers[f.id])
              .filter(Boolean)
              .slice(0, 2)
              .join(" · ")
              .slice(0, 120) || "Application"}{" "}
            · {a.status} ·{" "}
            {new Date(a.created_at).toLocaleString("en-GB", {
              timeZone: "Asia/Karachi",
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            PKT{""}
          </summary>
          <dl className="grid gap-3 my-4">
            {a.fields.map((f) => (
              <div key={f.id}>
                <dt className="text-sm font-semibold">{f.label}</dt>
                <dd className="whitespace-pre-wrap break-words">{a.answers[f.id] || "—"}</dd>
              </div>
            ))}
          </dl>
          <label>
            Decision{" "}
            <select
              className={selectStyle + " capitalize"}
              disabled={review.isPending}
              value={a.status}
              onChange={(e) =>
                review.mutate({ id: a.id, status: e.target.value as InternshipApplication["status"] })
              }
            >
              {decisions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          {a.status === "accepted" && (
            <Button variant="outline" className="m-2" onClick={() => add(a)}>
              Prepare intern profile
            </Button>
          )}
        </details>
      ))}
    </div>
  );
}
export default function InternshipsManagement() {
  const { role } = useAuth();
  const enabled = role === "super_admin" || role === "content_manager";
  const query = useQuery({ queryKey, queryFn: () => listBatches(false), enabled });
  const profiles = useQuery({ queryKey: ["alumni", "internship-roster"], queryFn: () => listAlumni(), enabled });
  const [params, change] = useSearchParams();
  const tab = ["people", "applications"].includes(params.get("tab")) ? params.get("tab") : "batches";
  const selected = params.get("batch");
  const setTab = (value: string, batch = selected) => change({ tab: value, ...(batch ? { batch } : {}) });
  const [prefill, prepare] = useState<{ full_name: string; university: string }>();
  const [search, find] = useState("");
  const [editor, setEditor] = useState<InternshipBatch>(() => (params.has("new") ? newBatch() : undefined));
  const [roster, setRoster] = useState("");
  if (!enabled) return <p>Restricted to programme editors.</p>;
  const batches = query.data || [];
  const current = batches.find((b) => b.id === selected);
  const labels = new Map(batches.map((b) => [batchKey(b.roster_label), b.roster_label]));
  const counts = new Map<string, number>();
  for (const profile of profiles.data || []) {
    const key = batchKey(profile.batch);
    if (!labels.has(key)) labels.set(key, batchLabel(profile.batch));
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h1 className="text-2xl font-bold">Internship programme</h1>
        <a className="text-primary underline" href="/internship/" target="_blank" rel="noreferrer">
          View public page ↗
        </a>
      </div>
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setRoster("");
          prepare(undefined);
          setTab(value);
        }}
      >
        <TabsList>
          <TabsTrigger value="batches">Batches</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
          <TabsTrigger value="applications">Applications</TabsTrigger>
        </TabsList>
        {query.isError || profiles.isError ? (
          <p role="alert">Unable to load internship data.</p>
        ) : query.isPending || profiles.isPending ? (
          <p>Loading programme…</p>
        ) : (
          <>
            <TabsContent value="batches" className="space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <p className="text-muted-foreground">Manage dates, applications and people for each batch.</p>
                <Button onClick={() => setEditor(newBatch())}>
                  <Plus size={16} /> New batch
                </Button>
              </div>
              <Input
                value={search}
                aria-label="Search batches"
                placeholder="Find a batch by title or year"
                onChange={(e) => find(e.target.value)}
              />
              {!labels.size && <p>Create your first batch to set up an application form.</p>}
              {Array.from(labels)
                .filter(([key, label]) =>
                  [label, batches.find((x) => batchKey(x.roster_label) === key)?.title]
                    .join(" ")
                    .toLowerCase()
                    .includes(search.toLowerCase().trim()),
                )
                .map(([key, label]) => {
                  const b = batches.find((x) => batchKey(x.roster_label) === key);
                  return (
                    <article className="paper flex flex-wrap items-center gap-3" key={key}>
                      <div className="flex-1 min-w-52">
                        <h2 className="font-semibold">{b?.title || label}</h2>
                        <p className="text-sm text-muted-foreground">
                          {b
                            ? `${phase(b)} · ${b.starts_on} – ${b.ends_on} · Applications: ${intake(b)}`
                            : "Alumni directory"}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        onClick={() => {
                          prepare(undefined);
                          setRoster(label);
                          setTab("people");
                        }}
                      >
                        People ({counts.get(key) || 0})
                      </Button>
                      {b && (
                        <Button
                          variant="outline"
                          onClick={() => {
                            setTab("applications", b.id);
                          }}
                        >
                          Applications
                        </Button>
                      )}
                      {b && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setEditor({
                              ...newBatch(),
                              fields: b.fields.map((f) => ({ ...f, id: crypto.randomUUID() })),
                            })
                          }
                        >
                          Reuse questions
                        </Button>
                      )}
                      <Button onClick={() => setEditor(b || newBatch(label))}>
                        {b ? "Edit batch" : "Set up batch"}
                      </Button>
                    </article>
                  );
                })}
            </TabsContent>
            <TabsContent value="people">
              <AlumniManagement
                initialBatch={roster}
                prefill={prefill}
                rosterLabels={Array.from(labels.values())}
              />
            </TabsContent>
            <TabsContent value="applications" className="space-y-4">
              {batches.length ? (
                <>
                  <label>
                    Batch{" "}
                    <select
                      className={selectStyle}
                      value={current?.id || ""}
                      onChange={(e) => setTab("applications", e.target.value)}
                    >
                      <option value="">All batches</option>
                      {batches.map((b) => (
                        <option value={b.id} key={b.id}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <Inbox
                    key={current?.id || "all"}
                    batches={batches}
                    batch={current}
                    add={(app) => {
                      const target = batches.find((b) => b.id === app.batch_id);
                      if (!target) return toast.error("This batch is unavailable.");
                      const answer = (pattern: RegExp) =>
                        app.answers[app.fields.find((f) => pattern.test(f.label.trim()))?.id] || "";
                      prepare({
                        full_name: answer(/^(full )?name$/i),
                        university: answer(/university|institution/i),
                      });
                      setRoster(target.roster_label);
                      setTab("people", target.id);
                    }}
                  />
                </>
              ) : (
                <p>Set up a batch to start receiving applications.</p>
              )}
            </TabsContent>
          </>
        )}
      </Tabs>
      {editor && (
        <BatchEditor
          initial={editor}
          existing={Array.from(labels.keys())}
          close={() => {
            setEditor(undefined);
            if (params.has("new")) change({}, { replace: true });
          }}
        />
      )}
    </div>
  );
}
