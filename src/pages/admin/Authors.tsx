import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { listAuthors, listPublications, createAuthor, editAuthor } from "@/api/publications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Author } from "@/types/publications";
export function Authors() {
  const authors = useQuery({ queryKey: ["authors"], queryFn: listAuthors });
  const items = useQuery({ queryKey: ["publications", "library"], queryFn: () => listPublications() });
  const client = useQueryClient();
  const [search, filter] = useState(""),
    [editing, set] = useState<Partial<Author> | null>(null);
  const save = useMutation({
    mutationFn: (form: FormData) => {
      const name = String(form.get("name")).trim(),
        bio = String(form.get("bio")).trim(),
        photo = form.get("photo") as File;
      if (!name || !bio) throw Error("Enter a name and biography.");
      return editing.id
        ? editAuthor(editing.id, name, bio, photo.size ? photo : undefined)
        : createAuthor(name, bio, photo);
    },
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["authors"] });
      set(null);
    },
  });
  const show = (a: Partial<Author>) => {
    save.reset();
    set(a);
  };
  const matches = authors.data?.filter((a) =>
    (a.name + " " + a.bio).toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <div className="flex justify-between items-center">
        <h1 className="font-bold">Authors</h1>
        <Button onClick={() => show({})}>Add author</Button>
      </div>
      <p>Choose a profile to start writing. Profile edits appear on every linked publication.</p>
      <Input
        aria-label="Find an author"
        placeholder="Search names or biographies"
        value={search}
        onChange={(e) => filter(e.target.value)}
      />
      {authors.isPending
        ? "Loading profiles…"
        : authors.isError
          ? "Unable to load profiles."
          : !matches.length
            ? "No matching profiles."
            : null}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {matches?.map((a) => (
          <article className="paper flex flex-col gap-4" key={a.id}>
            <div className="flex items-center gap-4">
              <img className="rounded-full object-cover w-16 h-16" alt="" src={a.photo_url} />
              <div>
                <h2 className="font-bold text-xl break-words">{a.name}</h2>
                <Link className="underline" to={"/admin/publications?author=" + a.id}>
                  {items.data?.filter((x) => x.author_id === a.id).length} publications
                </Link>
              </div>
            </div>
            <p className="line-clamp-3 text-muted-foreground break-words">{a.bio}</p>
            <div className="flex flex-wrap gap-2 mt-auto">
              <Button asChild>
                <Link to={"/admin/publications?edit=new&author=" + a.id}>Write as author</Link>
              </Button>
              <Button variant="outline" onClick={() => show(a)}>
                Edit profile
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Dialog
        open={!!editing}
        onOpenChange={(open) => {
          if (!open && !save.isPending) set(null);
        }}
      >
        <DialogContent aria-describedby={undefined} className="max-h-[90vh] overflow-auto">
          <DialogTitle>{editing?.id ? "Edit author" : "New author"}</DialogTitle>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(new FormData(e.currentTarget));
            }}
          >
            <label>
              Full name
              <Input name="name" required maxLength={160} defaultValue={editing?.name} />
            </label>
            <label>
              Biography
              <textarea
                className="field"
                rows={5}
                name="bio"
                required
                maxLength={3000}
                defaultValue={editing?.bio}
              />
            </label>
            <label>
              {editing?.id ? "Replace portrait (optional)" : "Portrait"}
              <Input name="photo" type="file" accept="image/*" required={!editing?.id} />
            </label>
            {save.isError && (
              <p role="alert">Unable to save. Check the name, biography and portrait, then try again.</p>
            )}
            <Button disabled={save.isPending}>{save.isPending ? "Saving…" : "Save profile"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
