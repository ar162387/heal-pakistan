import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { batchKey } from "@/types/internships";
import { AlumniProfile } from "@/types/alumni";
import { createAlumni, deleteAlumni, listAlumni, updateAlumni, uploadAlumniPhoto } from "@/api/alumni";
import { Plus, Search, Pencil, Trash2, Upload, Mail, Phone, EyeOff, Check, Loader2 } from "lucide-react";

type AlumniFormState = {
  full_name: string;
  university: string;
  batch: string;
  bio: string;
  contact_email: string;
  contact_phone: string;
  is_published: boolean;
  profile_photo_url?: string;
};

const emptyForm: AlumniFormState = {
  full_name: "",
  university: "",
  batch: "",
  bio: "",
  contact_email: "",
  contact_phone: "",
  is_published: true,
};

const allowedRoles = ["super_admin", "content_manager"] as const;

const AlumniManagement = ({
  initialBatch,
  rosterLabels,
  prefill,
}: {
  prefill?: { full_name: string; university: string };
  initialBatch: string;
  rosterLabels: string[];
}) => {
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [batchFilter, setBatchFilter] = useState<string | null>(initialBatch || null);
  const [universityFilter, setUniversityFilter] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(!!prefill);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [createForm, setCreateForm] = useState<AlumniFormState>({
    ...emptyForm,
    batch: initialBatch,
    ...prefill,
    is_published: !prefill,
  });
  const [editForm, setEditForm] = useState<AlumniFormState>(emptyForm);
  const [createPhoto, setCreatePhoto] = useState<File | null>(null);
  const [editPhoto, setEditPhoto] = useState<File | null>(null);
  const [editingAlumni, setEditingAlumni] = useState<AlumniProfile | null>(null);

  const isAllowed = role ? allowedRoles.includes(role as (typeof allowedRoles)[number]) : false;

  const {
    data: allProfiles,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["alumni", "internship-roster"],
    queryFn: () => listAlumni(),
    enabled: isAllowed,
  });
  const term = searchTerm.trim().toLowerCase();
  const alumni = allProfiles?.filter(
    (person) =>
      (!batchFilter || batchKey(person.batch) === batchKey(batchFilter)) &&
      (!universityFilter || person.university === universityFilter) &&
      [person.full_name, person.university, person.batch].join(" ").toLowerCase().includes(term),
  );

  const universities = useMemo(() => {
    const values = new Set<string>();
    allProfiles?.forEach((item) => {
      if (item.university) values.add(item.university);
    });
    return Array.from(values);
  }, [allProfiles]);

  const batches = rosterLabels;
  const [checked, selectPeople] = useState<string[]>([]);
  const [destination, moveTo] = useState("");
  const selected = alumni?.filter((a) => checked.includes(a.id)) || [];
  const move = useMutation({
    mutationFn: async () => {
      const failed: string[] = [];
      for (const person of selected) {
        try {
          await updateAlumni(person.id, { batch: destination });
        } catch {
          failed.push(person.id);
        }
      }
      return failed;
    },
    onSuccess: (failed) => {
      selectPeople(failed);
      queryClient.invalidateQueries({ queryKey: ["alumni"] });
      toast(
        failed.length
          ? {
              title: "Some profiles could not be moved",
              description: failed.length + " still selected. Please try again.",
              variant: "destructive",
            }
          : { title: "Profiles moved", description: "Batch updated to " + destination },
      );
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: { form: AlumniFormState; photoFile: File | null }) => {
      const { form, photoFile } = payload;
      const photoUrl = photoFile ? await uploadAlumniPhoto(photoFile) : undefined;
      return createAlumni({ ...form, profile_photo_url: photoUrl });
    },
    onSuccess: () => {
      toast({ title: "Alumni added", description: "Profile created successfully." });
      queryClient.invalidateQueries({ queryKey: ["alumni"] });
      setIsCreateOpen(false);
      setCreateForm({ ...emptyForm, batch: batchFilter || "" });
      setCreatePhoto(null);
    },
    onError: (error: unknown) => {
      toast({
        title: "Failed to add alumni",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: { id: string; form: AlumniFormState; photoFile: File | null }) => {
      const { id, form, photoFile } = payload;
      const photoUrl = photoFile ? await uploadAlumniPhoto(photoFile) : form.profile_photo_url;
      return updateAlumni(id, { ...form, profile_photo_url: photoUrl });
    },
    onSuccess: () => {
      toast({ title: "Alumni updated", description: "Profile saved successfully." });
      queryClient.invalidateQueries({ queryKey: ["alumni"] });
      setIsEditOpen(false);
      setEditingAlumni(null);
      setEditPhoto(null);
    },
    onError: (error: unknown) => {
      toast({
        title: "Update failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteAlumni,
    onSuccess: () => {
      toast({ title: "Alumni removed", description: "Profile deleted successfully." });
      queryClient.invalidateQueries({ queryKey: ["alumni"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const startEdit = (profile: AlumniProfile) => {
    setEditingAlumni(profile);
    setEditForm({
      full_name: profile.full_name,
      university: profile.university,
      batch: profile.batch,
      bio: profile.bio ?? "",
      contact_email: profile.contact_email ?? "",
      contact_phone: profile.contact_phone ?? "",
      is_published: profile.is_published,
      profile_photo_url: profile.profile_photo_url ?? "",
    });
    setIsEditOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({ form: createForm, photoFile: createPhoto });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAlumni) return;
    updateMutation.mutate({ id: editingAlumni.id, form: editForm, photoFile: editPhoto });
  };

  const handleDelete = (id: string) => {
    if (!confirm("Delete this alumni profile? This cannot be undone.")) return;
    deleteMutation.mutate(id);
  };

  if (!isAllowed) {
    return (
      <div className="p-6 bg-card border border-border rounded-lg">
        <h2 className="text-xl font-semibold mb-2">Restricted</h2>
        <p className="text-muted-foreground text-sm">Only super admins or content managers can manage alumni.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold">Interns and alumni</h2>
          <p className="text-muted-foreground">Assign profiles to batches and manage public visibility.</p>
        </div>
        <datalist id="internship-rosters">
          {rosterLabels.map((label) => (
            <option value={label} key={label} />
          ))}
        </datalist>
        <Dialog
          open={isCreateOpen}
          onOpenChange={(open) => {
            if (open) setCreateForm((form) => ({ ...form, batch: batchFilter || form.batch }));
            setIsCreateOpen(open);
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add person
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add person</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleCreateSubmit}>
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                  {createPhoto ? (
                    <img
                      src={URL.createObjectURL(createPhoto)}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Upload className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1">
                  <Label htmlFor="create-photo">Profile Photo</Label>
                  <Input
                    id="create-photo"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setCreatePhoto(e.target.files?.[0] ?? null)}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Square images work best (1:1).</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name</Label>
                  <Input
                    id="full_name"
                    placeholder="Enter full name"
                    value={createForm.full_name}
                    onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="university">University</Label>
                  <Input
                    id="university"
                    placeholder="e.g., National Defence University"
                    value={createForm.university}
                    onChange={(e) => setCreateForm({ ...createForm, university: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="batch">Internship Batch</Label>
                  <Input
                    id="batch"
                    list="internship-rosters"
                    placeholder="e.g., Summer 2024"
                    value={createForm.batch}
                    onChange={(e) => setCreateForm({ ...createForm, batch: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_email">Contact Email (admin only)</Label>
                  <Input
                    id="contact_email"
                    type="email"
                    placeholder="Email for internal use"
                    value={createForm.contact_email}
                    onChange={(e) => setCreateForm({ ...createForm, contact_email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_phone">Contact Phone (admin only)</Label>
                  <Input
                    id="contact_phone"
                    placeholder="Phone for internal use"
                    value={createForm.contact_phone}
                    onChange={(e) => setCreateForm({ ...createForm, contact_phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="is_published">Show on public site</Label>
                  <div className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
                    <Switch
                      id="is_published"
                      checked={createForm.is_published}
                      onCheckedChange={(checked) => setCreateForm({ ...createForm, is_published: checked })}
                    />
                    <span className="text-sm text-muted-foreground">
                      {createForm.is_published ? "Visible" : "Hidden"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Description / Highlights</Label>
                <Textarea
                  id="bio"
                  rows={4}
                  placeholder="Short description for the internship alumni card"
                  value={createForm.bio}
                  onChange={(e) => setCreateForm({ ...createForm, bio: e.target.value })}
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={createMutation.isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={createMutation.isPending}>
                  {createMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save profile"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4 flex-wrap">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Find people"
                placeholder="Search by name, university, or batch..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select
              value={universityFilter ?? "all"}
              onValueChange={(v) => setUniversityFilter(v === "all" ? null : v)}
            >
              <SelectTrigger aria-label="University" className="w-full sm:w-56">
                <SelectValue placeholder="Filter by university" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Universities</SelectItem>
                {universities.map((uni) => (
                  <SelectItem key={uni} value={uni}>
                    {uni}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={batchFilter ?? "all"} onValueChange={(v) => setBatchFilter(v === "all" ? null : v)}>
              <SelectTrigger aria-label="Batch" className="w-full sm:w-52">
                <SelectValue placeholder="Filter by batch" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Batches</SelectItem>
                {batches.map((batch) => (
                  <SelectItem key={batch} value={batch}>
                    {batch}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {selected.length > 0 && (
            <div className="bg-muted p-3 flex flex-wrap gap-3 items-center rounded-lg mb-4">
              <strong>{selected.length} selected in these results</strong>
              <select
                className="field max-w-xs"
                disabled={move.isPending}
                aria-label="Destination batch"
                value={destination}
                onChange={(e) => moveTo(e.target.value)}
              >
                <option value="">Choose destination batch</option>
                {batches.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
              <Button
                disabled={!destination || move.isPending}
                onClick={() => {
                  if (confirm("Move " + selected.length + " selected profiles to " + destination + "?"))
                    move.mutate();
                }}
              >
                {move.isPending ? "Moving…" : "Move profiles"}
              </Button>
              <Button variant="outline" disabled={move.isPending} onClick={() => selectPeople([])}>
                Clear selection
              </Button>
            </div>
          )}
          {isLoading && <p className="text-sm text-muted-foreground">Loading alumni...</p>}
          {isError && <p className="text-sm text-destructive">Failed to load alumni.</p>}
          {!isLoading && alumni && (
            <>
              <div className="flex items-center justify-between gap-2 mb-3 text-sm">
                <label className="flex gap-2 items-center">
                  <input
                    className="w-4 h-4 accent-primary"
                    type="checkbox"
                    disabled={!alumni.length || move.isPending}
                    checked={!!alumni.length && selected.length === alumni.length}
                    onChange={(e) => selectPeople(e.target.checked ? alumni.map((x) => x.id) : [])}
                  />
                  Select all results
                </label>
                <span role="status">
                  {alumni.length} of {allProfiles?.length} profiles
                </span>
              </div>
              {!alumni.length && <p className="text-muted-foreground">No profiles found.</p>}
              <ul
                className="grid gap-3"
                style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,15.5rem),1fr))" }}
              >
                {alumni.map((item) => {
                  const active = checked.includes(item.id);
                  return (
                    <li
                      key={item.id}
                      className={
                        "min-w-0 rounded-xl border p-3 transition-colors " +
                        (active ? "border-primary bg-accent" : "bg-white hover:border-primary/50")
                      }
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          aria-label={"Select " + item.full_name}
                          className="w-4 h-4 accent-primary"
                          checked={active}
                          disabled={move.isPending}
                          onChange={(e) =>
                            selectPeople(
                              e.target.checked ? [...checked, item.id] : checked.filter((id) => id !== item.id),
                            )
                          }
                        />
                        <Badge
                          className={
                            item.is_published
                              ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-50"
                              : "bg-muted text-muted-foreground hover:bg-muted"
                          }
                        >
                          {item.is_published ? (
                            <>
                              <Check size={13} className="mr-1" />
                              Published
                            </>
                          ) : (
                            <>
                              <EyeOff size={13} className="mr-1" />
                              Hidden
                            </>
                          )}
                        </Badge>
                        <Button
                          className="ml-auto h-8 w-8"
                          variant="ghost"
                          size="icon"
                          title="Edit profile"
                          aria-label={"Edit " + item.full_name}
                          onClick={() => startEdit(item)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          className="text-destructive h-8 w-8"
                          variant="ghost"
                          size="icon"
                          title="Remove profile"
                          aria-label={"Remove " + item.full_name}
                          onClick={() => handleDelete(item.id)}
                          disabled={deleteMutation.isPending || move.isPending}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                      <button
                        className="flex items-center w-full gap-3 text-left my-2 min-h-[4rem] rounded"
                        onClick={() => startEdit(item)}
                        aria-label={"Open profile for " + item.full_name}
                      >
                        {item.profile_photo_url ? (
                          <img
                            loading="lazy"
                            decoding="async"
                            className="w-14 h-14 shrink-0 object-cover rounded-lg"
                            alt=""
                            src={item.profile_photo_url}
                          />
                        ) : (
                          <span className="grid place-items-center bg-muted w-14 h-14 shrink-0 rounded-lg font-bold text-lg">
                            {item.full_name
                              .trim()
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((n) => n[0])
                              .join("")}
                          </span>
                        )}
                        <span className="min-w-0">
                          <strong className="block truncate text-base" title={item.full_name}>
                            {item.full_name}
                          </strong>
                          <span
                            className="text-muted-foreground text-sm line-clamp-2 break-words leading-4"
                            title={item.university}
                          >
                            {item.university}
                          </span>
                        </span>
                      </button>
                      <p className="border-t pt-2 text-sm leading-4 min-h-[2.6rem] break-words">{item.batch}</p>
                      {(item.bio || item.contact_email || item.contact_phone) && (
                        <details className="mt-2 text-sm break-words">
                          <summary className="cursor-pointer font-semibold">Profile details</summary>
                          {item.bio && <p className="my-2">{item.bio}</p>}
                          {item.contact_email && (
                            <p className="flex gap-2 items-center break-all">
                              <Mail className="shrink-0" size={14} />
                              {item.contact_email}
                            </p>
                          )}
                          {item.contact_phone && (
                            <p className="flex gap-2 items-center">
                              <Phone size={14} />
                              {item.contact_phone}
                            </p>
                          )}
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleUpdateSubmit}>
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center overflow-hidden">
                {editPhoto ? (
                  <img src={URL.createObjectURL(editPhoto)} alt="Preview" className="w-full h-full object-cover" />
                ) : editForm.profile_photo_url ? (
                  <img
                    src={editForm.profile_photo_url}
                    alt={editForm.full_name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Upload className="h-6 w-6 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1">
                <Label htmlFor="edit-photo">Profile Photo</Label>
                <Input
                  id="edit-photo"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditPhoto(e.target.files?.[0] ?? null)}
                />
                <p className="text-xs text-muted-foreground mt-1">Upload to replace existing photo.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit_full_name">Full Name</Label>
                <Input
                  id="edit_full_name"
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_university">University</Label>
                <Input
                  id="edit_university"
                  value={editForm.university}
                  onChange={(e) => setEditForm({ ...editForm, university: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_batch">Internship Batch</Label>
                <Input
                  id="edit_batch"
                  list="internship-rosters"
                  value={editForm.batch}
                  onChange={(e) => setEditForm({ ...editForm, batch: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_contact_email">Contact Email</Label>
                <Input
                  id="edit_contact_email"
                  type="email"
                  value={editForm.contact_email}
                  onChange={(e) => setEditForm({ ...editForm, contact_email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_contact_phone">Contact Phone</Label>
                <Input
                  id="edit_contact_phone"
                  value={editForm.contact_phone}
                  onChange={(e) => setEditForm({ ...editForm, contact_phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit_is_published">Show on public site</Label>
                <div className="flex items-center gap-3 rounded-md border border-border px-3 py-2">
                  <Switch
                    id="edit_is_published"
                    checked={editForm.is_published}
                    onCheckedChange={(checked) => setEditForm({ ...editForm, is_published: checked })}
                  />
                  <span className="text-sm text-muted-foreground">
                    {editForm.is_published ? "Visible" : "Hidden"}
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit_bio">Description / Highlights</Label>
              <Textarea
                id="edit_bio"
                rows={4}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setIsEditOpen(false)}
                disabled={updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AlumniManagement;
