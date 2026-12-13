import {Visibility} from "@/components/admin/Visibility"
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/context/AuthContext";
import { deleteFromCloudinary } from "@/lib/cloudinary";
import { ChapterAvatar } from "@/components/chapters/ChapterAvatar";
import { Chapter, ChapterMember } from "@/types/chapters";
import {
  ChapterMemberInput,
  addChapterMembers,
  createChapter,
  deleteChapter,
  listChapters,
  removeChapterMember,
  updateChapter,
  updateChapterMember,
  uploadChapterImage,
} from "@/api/chapters";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  X,
  Building2,
  Crown,
  ShieldCheck,
  FileText,
  Camera,
  User,
  Users as UsersIcon,
  Image as ImageIcon,
} from "lucide-react";

type ChapterFormState = {
  name: string;
  slug: string;
  logo_url?: string | null;
  background_image_url?: string | null;
  president_name: string;
  president_image_url?: string | null;
  president_role_label: string;
  vice_president_name: string;
  vice_president_image_url?: string | null;
  vice_president_role_label: string;
  general_secretary_name: string;
  general_secretary_image_url?: string | null;
  general_secretary_role_label: string;
  media_head_name: string;
  media_head_image_url?: string | null;
  media_head_role_label: string;
  is_published: boolean;
};

const emptyForm: ChapterFormState = {
  name: "",
  slug: "",
  logo_url: "",
  background_image_url: "",
  president_name: "",
  president_image_url: "",
  president_role_label: "President",
  vice_president_name: "",
  vice_president_image_url: "",
  vice_president_role_label: "Vice President",
  general_secretary_name: "",
  general_secretary_image_url: "",
  general_secretary_role_label: "General Secretary",
  media_head_name: "",
  media_head_image_url: "",
  media_head_role_label: "Media Head",
  is_published: true,
};

type LeadershipRoleConfig = {
  key: string;
  defaultLabel: string;
  icon: typeof Crown;
  nameField: keyof ChapterFormState;
  imageField: keyof ChapterFormState;
  labelField: keyof ChapterFormState;
};

const LEADERSHIP_ROLES: LeadershipRoleConfig[] = [
  {
    key: "president",
    defaultLabel: "President",
    icon: Crown,
    nameField: "president_name",
    imageField: "president_image_url",
    labelField: "president_role_label",
  },
  {
    key: "vice_president",
    defaultLabel: "Vice President",
    icon: ShieldCheck,
    nameField: "vice_president_name",
    imageField: "vice_president_image_url",
    labelField: "vice_president_role_label",
  },
  {
    key: "general_secretary",
    defaultLabel: "General Secretary",
    icon: FileText,
    nameField: "general_secretary_name",
    imageField: "general_secretary_image_url",
    labelField: "general_secretary_role_label",
  },
  {
    key: "media_head",
    defaultLabel: "Media Head",
    icon: Camera,
    nameField: "media_head_name",
    imageField: "media_head_image_url",
    labelField: "media_head_role_label",
  },
];

const allowedRoles = ["super_admin", "content_manager"] as const;

type ImageSlot = { file: File | null; preview: string | null };
const emptySlot: ImageSlot = { file: null, preview: null };
const pickImage = (file: File | null): ImageSlot => ({
  file,
  preview: file ? URL.createObjectURL(file) : null,
});

type QueuedMember = {
  id: string;
  name: string;
  file: File | null;
  preview: string | null;
};

const makeId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

type ExistingMemberRow = {
  id: string;
  name: string;
  image_url?: string | null;
  pendingFile: File | null;
  pendingPreview: string | null;
};

const toExistingRows = (members: ChapterMember[] = []): ExistingMemberRow[] =>
  [...members]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => ({ id: m.id, name: m.name, image_url: m.image_url, pendingFile: null, pendingPreview: null }));

const ChaptersManagement = () => {
  const { role } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [visibility,change]=useState("")
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [createForm, setCreateForm] = useState<ChapterFormState>(emptyForm);
  const [editForm, setEditForm] = useState<ChapterFormState>(emptyForm);
  const [createLogo, setCreateLogo] = useState<ImageSlot>(emptySlot);
  const [editLogo, setEditLogo] = useState<ImageSlot>(emptySlot);
  const [createBackground, setCreateBackground] = useState<ImageSlot>(emptySlot);
  const [editBackground, setEditBackground] = useState<ImageSlot>(emptySlot);
  const [createLeaderFiles, setCreateLeaderFiles] = useState<Record<string, ImageSlot>>({});
  const [editLeaderFiles, setEditLeaderFiles] = useState<Record<string, ImageSlot>>({});
  const [createQueuedMembers, setCreateQueuedMembers] = useState<QueuedMember[]>([]);
  const [editQueuedMembers, setEditQueuedMembers] = useState<QueuedMember[]>([]);
  const [editExistingMembers, setEditExistingMembers] = useState<ExistingMemberRow[]>([]);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberFile, setNewMemberFile] = useState<File | null>(null);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);

  const isAllowed = role ? allowedRoles.includes(role as typeof allowedRoles[number]) : false;

  const { data: chapters, isLoading, isError } = useQuery({
    queryKey: ["chapters"],
    queryFn: listChapters,
    enabled: isAllowed,
  });

  const filteredChapters = useMemo(() => {
    if (!chapters) return [];
    const term = searchTerm.toLowerCase();
    return chapters.filter((chapter) => {
      if(visibility&&chapter.is_published!==(visibility==="public"))return false;
      if (!term) return true;
      return (
        chapter.name.toLowerCase().includes(term) ||
        (chapter.president_name?.toLowerCase().includes(term) ?? false)
      );
    });
  }, [chapters, searchTerm,visibility]);

  const resetCreateState = () => {
    setCreateForm(emptyForm);
    if (createLogo.preview) URL.revokeObjectURL(createLogo.preview);
    setCreateLogo(emptySlot);
    if (createBackground.preview) URL.revokeObjectURL(createBackground.preview);
    setCreateBackground(emptySlot);
    setCreateLeaderFiles((prev) => {
      Object.values(prev).forEach((slot) => slot.preview && URL.revokeObjectURL(slot.preview));
      return {};
    });
    setCreateQueuedMembers((prev) => {
      prev.forEach((m) => m.preview && URL.revokeObjectURL(m.preview));
      return [];
    });
  };

  const resetEditState = () => {
    setEditingChapter(null);
    if (editLogo.preview) URL.revokeObjectURL(editLogo.preview);
    setEditLogo(emptySlot);
    if (editBackground.preview) URL.revokeObjectURL(editBackground.preview);
    setEditBackground(emptySlot);
    setEditLeaderFiles((prev) => {
      Object.values(prev).forEach((slot) => slot.preview && URL.revokeObjectURL(slot.preview));
      return {};
    });
    setEditQueuedMembers((prev) => {
      prev.forEach((m) => m.preview && URL.revokeObjectURL(m.preview));
      return [];
    });
    setEditExistingMembers([]);
    setNewMemberName("");
    setNewMemberFile(null);
  };

  // Clears an image slot (pending file + preview) and, if a previously-saved Cloudinary
  // URL is being replaced/removed, best-effort deletes that old asset from Cloudinary so
  // storage doesn't accumulate orphaned files over time. Never blocks the UI on failure.
  const clearImageField = async (
    slot: ImageSlot,
    setSlot: (next: ImageSlot) => void,
    storedUrl: string | null | undefined,
    clearStoredUrl?: () => void
  ) => {
    if (slot.preview) URL.revokeObjectURL(slot.preview);
    setSlot(emptySlot);
    if (storedUrl) {
      clearStoredUrl?.();
      try {
        await deleteFromCloudinary(storedUrl);
      } catch {
        toast({
          title: "Image removed",
          description: "Cleared from the form, but it may still exist in Cloudinary storage.",
          variant: "destructive",
        });
      }
    }
  };

  const uploadLeadershipImages = async (form: ChapterFormState, slots: Record<string, ImageSlot>) => {
    const result: Record<string, string | null> = {};
    for (const roleConfig of LEADERSHIP_ROLES) {
      const file = slots[roleConfig.key]?.file;
      result[roleConfig.imageField] = file
        ? await uploadChapterImage(file)
        : ((form[roleConfig.imageField] as string | null | undefined) || null);
    }
    return result;
  };

  const createMutation = useMutation({
    mutationFn: async (payload: {
      form: ChapterFormState;
      logoFile: ImageSlot;
      backgroundFile: ImageSlot;
      leaderFiles: Record<string, ImageSlot>;
      queuedMembers: QueuedMember[];
    }) => {
      const { form, logoFile, backgroundFile, leaderFiles, queuedMembers } = payload;
      const logoUrl = logoFile.file ? await uploadChapterImage(logoFile.file) : form.logo_url || null;
      const backgroundUrl = backgroundFile.file
        ? await uploadChapterImage(backgroundFile.file)
        : form.background_image_url || null;
      const leaderUrls = await uploadLeadershipImages(form, leaderFiles);

      const memberInputs: ChapterMemberInput[] = await Promise.all(
        queuedMembers.map(async (m) => ({
          name: m.name,
          image_url: m.file ? await uploadChapterImage(m.file) : null,
        }))
      );

      return createChapter(
        {
          name: form.name,
          slug: form.slug || undefined,
          logo_url: logoUrl,
          background_image_url: backgroundUrl,
          president_name: form.president_name || null,
          president_image_url: leaderUrls.president_image_url,
          president_role_label: form.president_role_label || "President",
          vice_president_name: form.vice_president_name || null,
          vice_president_image_url: leaderUrls.vice_president_image_url,
          vice_president_role_label: form.vice_president_role_label || "Vice President",
          general_secretary_name: form.general_secretary_name || null,
          general_secretary_image_url: leaderUrls.general_secretary_image_url,
          general_secretary_role_label: form.general_secretary_role_label || "General Secretary",
          media_head_name: form.media_head_name || null,
          media_head_image_url: leaderUrls.media_head_image_url,
          media_head_role_label: form.media_head_role_label || "Media Head",
          is_published: form.is_published,
        },
        memberInputs
      );
    },
    onSuccess: () => {
      toast({ title: "Chapter created", description: "Chapter saved and ready for the site." });
      queryClient.invalidateQueries({ queryKey: ["chapters"] });
      setIsCreateOpen(false);
      resetCreateState();
    },
    onError: (error: unknown) => {
      toast({
        title: "Failed to create chapter",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      form: ChapterFormState;
      logoFile: ImageSlot;
      backgroundFile: ImageSlot;
      leaderFiles: Record<string, ImageSlot>;
      queuedMembers: QueuedMember[];
      existingMembers: ExistingMemberRow[];
    }) => {
      const { id, form, logoFile, backgroundFile, leaderFiles, queuedMembers, existingMembers } = payload;
      const logoUrl = logoFile.file ? await uploadChapterImage(logoFile.file) : form.logo_url || null;
      const backgroundUrl = backgroundFile.file
        ? await uploadChapterImage(backgroundFile.file)
        : form.background_image_url || null;
      const leaderUrls = await uploadLeadershipImages(form, leaderFiles);

      await updateChapter(id, {
        name: form.name,
        slug: form.slug || undefined,
        logo_url: logoUrl,
        background_image_url: backgroundUrl,
        president_name: form.president_name || null,
        president_image_url: leaderUrls.president_image_url,
        president_role_label: form.president_role_label || "President",
        vice_president_name: form.vice_president_name || null,
        vice_president_image_url: leaderUrls.vice_president_image_url,
        vice_president_role_label: form.vice_president_role_label || "Vice President",
        general_secretary_name: form.general_secretary_name || null,
        general_secretary_image_url: leaderUrls.general_secretary_image_url,
        general_secretary_role_label: form.general_secretary_role_label || "General Secretary",
        media_head_name: form.media_head_name || null,
        media_head_image_url: leaderUrls.media_head_image_url,
        media_head_role_label: form.media_head_role_label || "Media Head",
        is_published: form.is_published,
      });

      await Promise.all(
        existingMembers.map(async (row) => {
          const updates: { name?: string; image_url?: string } = { name: row.name };
          if (row.pendingFile) {
            updates.image_url = await uploadChapterImage(row.pendingFile);
          }
          await updateChapterMember(row.id, updates);
        })
      );

      if (queuedMembers.length) {
        const memberInputs: ChapterMemberInput[] = await Promise.all(
          queuedMembers.map(async (m) => ({
            name: m.name,
            image_url: m.file ? await uploadChapterImage(m.file) : null,
          }))
        );
        await addChapterMembers(id, memberInputs);
      }
    },
    onSuccess: () => {
      toast({ title: "Chapter updated", description: "Changes saved successfully." });
      queryClient.invalidateQueries({ queryKey: ["chapters"] });
      setIsEditOpen(false);
      resetEditState();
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
    mutationFn: async (chapter: Chapter) => {
      await deleteChapter(chapter.id);

      // Best-effort cleanup of every Cloudinary asset this chapter owned, so deleting
      // a chapter doesn't leave orphaned files behind in storage.
      const urls = [
        chapter.logo_url,
        chapter.background_image_url,
        chapter.president_image_url,
        chapter.vice_president_image_url,
        chapter.general_secretary_image_url,
        chapter.media_head_image_url,
        ...(chapter.members?.map((m) => m.image_url) ?? []),
      ].filter((url): url is string => Boolean(url));

      await Promise.allSettled(urls.map((url) => deleteFromCloudinary(url)));
    },
    onSuccess: () => {
      toast({ title: "Chapter deleted", description: "Chapter and its images were removed." });
      queryClient.invalidateQueries({ queryKey: ["chapters"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (row: ExistingMemberRow) => {
      await removeChapterMember(row.id);
      if (row.image_url) {
        try {
          await deleteFromCloudinary(row.image_url);
        } catch {
          // best-effort cleanup; the member row is already gone either way
        }
      }
    },
    onSuccess: (_data, row) => {
      toast({ title: "Member removed" });
      setEditExistingMembers((prev) => prev.filter((r) => r.id !== row.id));
      queryClient.invalidateQueries({ queryKey: ["chapters"] });
    },
    onError: (error: unknown) => {
      toast({
        title: "Failed to remove member",
        description: error instanceof Error ? error.message : "Unexpected error",
        variant: "destructive",
      });
    },
  });

  const startEdit = (chapter: Chapter) => {
    setEditingChapter(chapter);
    setEditLogo(emptySlot);
    setEditBackground(emptySlot);
    setEditLeaderFiles({});
    setEditQueuedMembers((prev) => {
      prev.forEach((m) => m.preview && URL.revokeObjectURL(m.preview));
      return [];
    });
    setEditExistingMembers(toExistingRows(chapter.members));
    setNewMemberName("");
    setNewMemberFile(null);
    setEditForm({
      name: chapter.name,
      slug: chapter.slug,
      logo_url: chapter.logo_url ?? "",
      background_image_url: chapter.background_image_url ?? "",
      president_name: chapter.president_name ?? "",
      president_image_url: chapter.president_image_url ?? "",
      president_role_label: chapter.president_role_label || "President",
      vice_president_name: chapter.vice_president_name ?? "",
      vice_president_image_url: chapter.vice_president_image_url ?? "",
      vice_president_role_label: chapter.vice_president_role_label || "Vice President",
      general_secretary_name: chapter.general_secretary_name ?? "",
      general_secretary_image_url: chapter.general_secretary_image_url ?? "",
      general_secretary_role_label: chapter.general_secretary_role_label || "General Secretary",
      media_head_name: chapter.media_head_name ?? "",
      media_head_image_url: chapter.media_head_image_url ?? "",
      media_head_role_label: chapter.media_head_role_label || "Media Head",
      is_published: chapter.is_published,
    });
    setIsEditOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      form: createForm,
      logoFile: createLogo,
      backgroundFile: createBackground,
      leaderFiles: createLeaderFiles,
      queuedMembers: createQueuedMembers,
    });
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter) return;
    updateMutation.mutate({
      id: editingChapter.id,
      form: editForm,
      logoFile: editLogo,
      backgroundFile: editBackground,
      leaderFiles: editLeaderFiles,
      queuedMembers: editQueuedMembers,
      existingMembers: editExistingMembers,
    });
  };

  const handleDelete = (chapter: Chapter) => {
    if (!confirm("Delete this chapter and all of its members? This cannot be undone.")) return;
    deleteMutation.mutate(chapter);
  };

  const addQueuedMember = (setQueued: React.Dispatch<React.SetStateAction<QueuedMember[]>>) => {
    if (!newMemberName.trim()) return;
    setQueued((prev) => [
      ...prev,
      {
        id: makeId(),
        name: newMemberName.trim(),
        file: newMemberFile,
        preview: newMemberFile ? URL.createObjectURL(newMemberFile) : null,
      },
    ]);
    setNewMemberName("");
    setNewMemberFile(null);
  };

  const removeQueuedMember = (setQueued: React.Dispatch<React.SetStateAction<QueuedMember[]>>, id: string) => {
    setQueued((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.preview) URL.revokeObjectURL(target.preview);
      return prev.filter((m) => m.id !== id);
    });
  };

  if (!isAllowed) {
    return (
      <div className="p-6 bg-card border border-border rounded-lg">
        <h2 className="text-xl font-semibold mb-2">Restricted</h2>
        <p className="text-muted-foreground text-sm">Only super admins or content managers can manage chapters.</p>
      </div>
    );
  }

  const renderLeadershipFields = (
    form: ChapterFormState,
    setForm: React.Dispatch<React.SetStateAction<ChapterFormState>>,
    leaderSlots: Record<string, ImageSlot>,
    setLeaderSlots: React.Dispatch<React.SetStateAction<Record<string, ImageSlot>>>,
    idPrefix: string
  ) => (
    <div className="grid md:grid-cols-2 gap-4">
      {LEADERSHIP_ROLES.map((roleConfig) => {
        const slot = leaderSlots[roleConfig.key] ?? emptySlot;
        const storedUrl = (form[roleConfig.imageField] as string | null | undefined) ?? null;
        const preview = slot.preview ?? storedUrl;

        return (
          <div key={roleConfig.key} className="space-y-2 p-3 border border-border rounded-lg">
            <Label htmlFor={`${idPrefix}-${roleConfig.key}-label`} className="flex items-center gap-2">
              <roleConfig.icon className="h-4 w-4 text-primary" />
              Role title
            </Label>
            <Input
              id={`${idPrefix}-${roleConfig.key}-label`}
              placeholder={roleConfig.defaultLabel}
              value={(form[roleConfig.labelField] as string) ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, [roleConfig.labelField]: e.target.value }))}
            />
            <Label htmlFor={`${idPrefix}-${roleConfig.key}-name`}>Full name</Label>
            <Input
              id={`${idPrefix}-${roleConfig.key}-name`}
              placeholder="Full name"
              value={(form[roleConfig.nameField] as string) ?? ""}
              onChange={(e) => setForm((prev) => ({ ...prev, [roleConfig.nameField]: e.target.value }))}
            />
            <div className="flex items-center gap-3">
              {preview && (
                <div className="relative shrink-0">
                  <ChapterAvatar src={preview} alt={roleConfig.defaultLabel} icon={roleConfig.icon} size={48} />
                  <Button
                    size="icon"
                    variant="secondary"
                    className="absolute -top-2 -right-2 h-5 w-5"
                    type="button"
                    onClick={() =>
                      clearImageField(
                        slot,
                        (next) => setLeaderSlots((prev) => ({ ...prev, [roleConfig.key]: next })),
                        storedUrl,
                        () => setForm((prev) => ({ ...prev, [roleConfig.imageField]: "" }))
                      )
                    }
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              )}
              <Input
                id={`${idPrefix}-${roleConfig.key}-image`}
                type="file"
                accept="image/*"
                onChange={(e) =>
                  setLeaderSlots((prev) => ({ ...prev, [roleConfig.key]: pickImage(e.target.files?.[0] ?? null) }))
                }
              />
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderMemberQueue = (
    queuedMembers: QueuedMember[],
    setQueued: React.Dispatch<React.SetStateAction<QueuedMember[]>>
  ) => (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2 items-end">
        <div className="space-y-1 flex-1 min-w-[160px]">
          <Label htmlFor="new-member-name">Member name</Label>
          <Input
            id="new-member-name"
            value={newMemberName}
            onChange={(e) => setNewMemberName(e.target.value)}
            placeholder="Member name"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="new-member-image">Photo (optional)</Label>
          <Input
            id="new-member-image"
            type="file"
            accept="image/*"
            onChange={(e) => setNewMemberFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button type="button" onClick={() => addQueuedMember(setQueued)} disabled={!newMemberName.trim()}>
          <Plus className="h-4 w-4 mr-1" />
          Add member
        </Button>
      </div>
      {queuedMembers.length > 0 && (
        <div className="flex flex-wrap gap-3 pt-2">
          {queuedMembers.map((m) => (
            <div key={m.id} className="relative flex flex-col items-center gap-1 border border-border rounded-lg p-2 w-24">
              <ChapterAvatar src={m.preview} alt={m.name} icon={User} size={48} />
              <p className="text-xs text-center line-clamp-2">{m.name}</p>
              <Button
                size="icon"
                variant="secondary"
                className="absolute -top-2 -right-2 h-6 w-6"
                type="button"
                onClick={() => removeQueuedMember(setQueued, m.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">University chapters</h1>
          <p className="text-muted-foreground">Create university chapters, manage leadership, and curate members.</p>
        </div>
        <Dialog
          open={isCreateOpen}
          onOpenChange={(open) => {
            setIsCreateOpen(open);
            if (!open) resetCreateState();
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Chapter
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Chapter</DialogTitle>
            </DialogHeader>
            <form className="space-y-4" onSubmit={handleCreateSubmit}>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Chapter Name</Label>
                  <Input
                    id="name"
                    value={createForm.name}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="slug">Custom URL ending (optional)</Label>
                  <Input
                    id="slug"
                    placeholder="Generated from the name"
                    value={createForm.slug}
                    onChange={(e) => setCreateForm((prev) => ({ ...prev, slug: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="logo" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    Chapter Logo
                  </Label>
                  <div className="flex items-center gap-3">
                    {createLogo.preview && (
                      <div className="relative shrink-0">
                        <ChapterAvatar src={createLogo.preview} alt="Logo preview" icon={Building2} size={48} shape="square" />
                        <Button
                          size="icon"
                          variant="secondary"
                          className="absolute -top-2 -right-2 h-5 w-5"
                          type="button"
                          onClick={() => clearImageField(createLogo, setCreateLogo, null)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                    <Input
                      id="logo"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCreateLogo(pickImage(e.target.files?.[0] ?? null))}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="background" className="flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    Background Image (optional)
                  </Label>
                  <div className="flex items-center gap-3">
                    {createBackground.preview && (
                      <div className="relative shrink-0">
                        <ChapterAvatar
                          src={createBackground.preview}
                          alt="Background preview"
                          icon={ImageIcon}
                          size={48}
                          shape="square"
                        />
                        <Button
                          size="icon"
                          variant="secondary"
                          className="absolute -top-2 -right-2 h-5 w-5"
                          type="button"
                          onClick={() => clearImageField(createBackground, setCreateBackground, null)}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                    <Input
                      id="background"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCreateBackground(pickImage(e.target.files?.[0] ?? null))}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">Shown faded behind the chapter's public page.</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Leadership</Label>
                {renderLeadershipFields(createForm, setCreateForm, createLeaderFiles, setCreateLeaderFiles, "create")}
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <UsersIcon className="h-4 w-4 text-primary" />
                  Members
                </Label>
                {renderMemberQueue(createQueuedMembers, setCreateQueuedMembers)}
              </div>

              <label className="flex items-center gap-2 text-sm">
                <Switch
                  checked={createForm.is_published}
                  onCheckedChange={(checked) => setCreateForm((prev) => ({ ...prev, is_published: checked }))}
                />
                <span className="flex items-center gap-1">
                  <Eye className="h-4 w-4" />
                  Visible to public
                </span>
              </label>

              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  Save Chapter
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search chapters..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div><Visibility value={visibility} change={change}/>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-40 bg-muted rounded-t-lg" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {isError && <p className="text-destructive">Failed to load chapters. Please refresh.</p>}

      {!isLoading && filteredChapters.length === 0 && (
        <p className="text-muted-foreground">No chapters found. Create one to get started.</p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredChapters.map((chapter) => (
          <Card key={chapter.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start gap-3">
                <ChapterAvatar src={chapter.logo_url} alt={chapter.name} icon={Building2} size={56} shape="square" />
                <div className="flex-1">
                  <CardTitle className="text-lg">{chapter.name}</CardTitle>{chapter.is_published&&<a target="_blank" rel="noreferrer" className="underline text-sm" href={"/chapters/"+encodeURIComponent(chapter.slug)}>View public page ↗</a>}
                  <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mt-1">
                    {chapter.president_name && <span>President: {chapter.president_name}</span>}
                  </div>
                </div>
                {!chapter.is_published && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <EyeOff className="h-3 w-3" />
                    Hidden
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                <span>{chapter.members?.length ?? 0} members</span>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => startEdit(chapter)}>
                  <Pencil className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive"
                  onClick={() => handleDelete(chapter)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog
        open={isEditOpen}
        onOpenChange={(open) => {
          setIsEditOpen(open);
          if (!open) resetEditState();
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Chapter</DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleUpdateSubmit}>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Chapter Name</Label>
                <Input
                  id="edit-name"
                  value={editForm.name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-slug">URL ending (changing this breaks existing links)</Label>
                <Input
                  id="edit-slug"
                  value={editForm.slug}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, slug: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-logo" className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  Chapter Logo
                </Label>
                <div className="flex items-center gap-3">
                  {(editLogo.preview ?? editForm.logo_url) && (
                    <div className="relative shrink-0">
                      <ChapterAvatar
                        src={editLogo.preview ?? editForm.logo_url}
                        alt={editForm.name}
                        icon={Building2}
                        size={48}
                        shape="square"
                      />
                      <Button
                        size="icon"
                        variant="secondary"
                        className="absolute -top-2 -right-2 h-5 w-5"
                        type="button"
                        onClick={() =>
                          clearImageField(editLogo, setEditLogo, editForm.logo_url, () =>
                            setEditForm((prev) => ({ ...prev, logo_url: "" }))
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                  <Input
                    id="edit-logo"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditLogo(pickImage(e.target.files?.[0] ?? null))}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-background" className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-primary" />
                  Background Image (optional)
                </Label>
                <div className="flex items-center gap-3">
                  {(editBackground.preview ?? editForm.background_image_url) && (
                    <div className="relative shrink-0">
                      <ChapterAvatar
                        src={editBackground.preview ?? editForm.background_image_url}
                        alt="Background preview"
                        icon={ImageIcon}
                        size={48}
                        shape="square"
                      />
                      <Button
                        size="icon"
                        variant="secondary"
                        className="absolute -top-2 -right-2 h-5 w-5"
                        type="button"
                        onClick={() =>
                          clearImageField(editBackground, setEditBackground, editForm.background_image_url, () =>
                            setEditForm((prev) => ({ ...prev, background_image_url: "" }))
                          )
                        }
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                  <Input
                    id="edit-background"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setEditBackground(pickImage(e.target.files?.[0] ?? null))}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Shown faded behind the chapter's public page.</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Leadership</Label>
              {renderLeadershipFields(editForm, setEditForm, editLeaderFiles, setEditLeaderFiles, "edit")}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <UsersIcon className="h-4 w-4 text-primary" />
                Existing Members
              </Label>
              {editExistingMembers.length ? (
                <div className="flex flex-wrap gap-3">
                  {editExistingMembers.map((row) => (
                    <div key={row.id} className="relative flex flex-col items-center gap-1 border border-border rounded-lg p-2 w-32">
                      <ChapterAvatar src={row.pendingPreview ?? row.image_url} alt={row.name} icon={User} size={48} />
                      <Input
                        value={row.name}
                        onChange={(e) =>
                          setEditExistingMembers((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, name: e.target.value } : r))
                          )
                        }
                        className="h-7 text-xs text-center"
                      />
                      <Input
                        type="file"
                        accept="image/*"
                        className="text-xs"
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          setEditExistingMembers((prev) =>
                            prev.map((r) => {
                              if (r.id !== row.id) return r;
                              if (r.pendingPreview) URL.revokeObjectURL(r.pendingPreview);
                              return { ...r, pendingFile: file, pendingPreview: file ? URL.createObjectURL(file) : null };
                            })
                          );
                        }}
                      />
                      <Button
                        size="icon"
                        variant="secondary"
                        className="absolute -top-2 -right-2 h-6 w-6"
                        type="button"
                        onClick={() => removeMemberMutation.mutate(row)}
                        disabled={removeMemberMutation.isPending}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No members yet.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Add Members</Label>
              {renderMemberQueue(editQueuedMembers, setEditQueuedMembers)}
            </div>

            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={editForm.is_published}
                onCheckedChange={(checked) => setEditForm((prev) => ({ ...prev, is_published: checked }))}
              />
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                Visible to public
              </span>
            </label>

            <div className="flex gap-3 pt-4">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ChaptersManagement;
