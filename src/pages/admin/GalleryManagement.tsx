import {Visibility} from "@/components/admin/Visibility"
import { useState } from "react";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Album, listAlbums, saveAlbum, deleteAlbum } from "@/api/gallery";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { useToast } from "@/components/ui/use-toast";

export default function GalleryManagement() {
  const { role } = useAuth();
  const allowed = role === "super_admin" || role === "content_manager";
  const client = useQueryClient();
  const { toast } = useToast();
  const [visibility,change]=useState(""),[search,find]=useState("")
  const [album, setAlbum] = useState<Album | null>(null);
  const [progress, setProgress] = useState("");
  const [failed, setFailed] = useState<File[]>([]);
  const albums = useQuery({ queryKey: ["gallery-admin"], queryFn: () => listAlbums(false), enabled: allowed });
  const mutation = useMutation({
    mutationFn: (item: Album | string) => (typeof item === "string" ? deleteAlbum(item) : saveAlbum(item)),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["gallery-admin"] });
      setAlbum(null);
      toast({ title: "Gallery updated" });
    },
    onError: () => toast({ title: "Unable to update gallery", variant: "destructive" }),
  });
  if (!allowed) return <p>Gallery access requires content management permission.</p>;
  const busy = !!progress || mutation.isPending;
  async function upload(files: File[]) {
    if (!album || busy || !files.length) return;
    const uploaded: string[] = [],
      retry: File[] = [];
    let next = 0,
      done = 0;
    setProgress(`Uploading 0 of ${files.length}`);
    async function worker() {
      while (next < files.length) {
        const i = next++;
        try {
          uploaded[i] = await uploadImageToCloudinary(files[i]);
        } catch {
          retry.push(files[i]);
        }
        setProgress(`Uploading ${++done} of ${files.length}`);
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
    setAlbum(
      (current) =>
        current && { ...current, photos: [...new Set([...current.photos, ...uploaded.filter(Boolean)])] },
    );
    setFailed(retry);
    setProgress("");
  }
  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Photo albums</h1>
        <Button
          onClick={() => {
            setFailed([]);
            setAlbum({ id: "", title: "", description: "", photos: [], is_published: false });
          }}
        >
          New album
        </Button>
      </div>
<div className="flex flex-wrap gap-3"><Input className="max-w-sm" aria-label="Find albums" placeholder="Search photo albums" value={search} onChange={e=>find(e.target.value)}/><Visibility value={visibility} change={change}/></div>
      {albums.isPending
        ? "Loading albums…"
        : albums.isError
          ? "Could not load albums."
          : !albums.data.length
            ? "Create your first photo album."
            : albums.data.filter(a=>(!visibility||a.is_published===(visibility==="public"))&&a.title.toLowerCase().includes(search.trim().toLowerCase())).map((a) => (
                <div className="paper flex flex-wrap gap-4 items-center" key={a.id}>
                  <img className="w-24 h-20 object-cover" src={a.photos[0]} alt="" />
                  <div className="flex-1">
                    <h2 className="font-bold">{a.title}</h2>
                    {a.photos.length} photos · {a.is_published ? "Published" : "Draft"}
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setAlbum(a);
                      setFailed([]);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Delete this album? Images will remain in Cloudinary.")) mutation.mutate(a.id);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              ))}
      <Dialog
        open={!!album}
        onOpenChange={(open) => {
          if (!open && !busy) setAlbum(null);
        }}
      >
        {album && (
          <DialogContent aria-describedby={undefined} className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{album.id ? "Edit album" : "New album"}</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy && album.photos.length) mutation.mutate({ ...album, title: album.title.trim() });
              }}
            >
              <label className="block">
                Album title
                <Input
                  required
                  maxLength={200}
                  pattern=".*\S.*"
                  value={album.title}
                  onChange={(e) => setAlbum({ ...album, title: e.target.value })}
                />
              </label>
              <label className="block">
                Short description
                <Textarea
                  maxLength={800}
                  value={album.description}
                  onChange={(e) => setAlbum({ ...album, description: e.target.value })}
                />
              </label>
              <label className="block">
                Choose one or more photos
                <Input
                  type="file"
                  multiple
                  accept="image/*"
                  disabled={busy || !!failed.length}
                  onChange={(e) => {
                    void upload(Array.from(e.target.files || []));
                    e.target.value = "";
                  }}
                />
              </label>
              <p role="status">{progress || `${album.photos.length} photos · The first photo is the cover.`}</p>
              {!!failed.length && (
                <div role="alert">
                  Upload failed for {failed.map((f) => f.name).join(", ")}{" "}
                  <Button type="button" disabled={busy} onClick={() => upload(failed)}>
                    Retry
                  </Button>{" "}
                  <Button type="button" disabled={busy} variant="outline" onClick={() => setFailed([])}>
                    Skip failed photos
                  </Button>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {album.photos.map((src, i) => (
                  <div key={src}>
                    <img
                      className="aspect-square w-full object-cover"
                      src={src}
                      loading="lazy"
                      alt={`Photo ${i + 1}`}
                    />
                    {i > 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        className="text-sm underline mr-2"
                        onClick={() =>
                          setAlbum({ ...album, photos: [src, ...album.photos.filter((x) => x !== src)] })
                        }
                      >
                        Set cover
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      className="text-sm text-red-700"
                      onClick={() => setAlbum({ ...album, photos: album.photos.filter((x) => x !== src) })}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
              <label className="block">
                <input
                  type="checkbox"
                  checked={album.is_published}
                  onChange={(e) => setAlbum({ ...album, is_published: e.target.checked })}
                />{" "}
                Publish in Gallery
              </label>
              <Button disabled={busy || !!failed.length || !album.photos.length}>Save album</Button>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}
