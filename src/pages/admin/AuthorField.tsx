import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAuthor, listAuthors } from "@/api/publications";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

export function AuthorField({
  value,
  onChange,
}: {
  value: { author: string; author_id?: string | null };
  onChange: (author: string, author_id: string | null) => void;
}) {
  const [mode, setMode] = useState(value.author_id ? "profile" : "text");
  const [name, setName] = useState(""),
    [bio, setBio] = useState(""),
    [file, setFile] = useState<File>();
  const client = useQueryClient();
  const profiles = useQuery({ queryKey: ["authors"], queryFn: listAuthors });
  const save = useMutation({
    mutationFn: () => createAuthor(name.trim(), bio.trim(), file!),
    onSuccess: (profile) => {
      client.invalidateQueries({ queryKey: ["authors"] });
      onChange(profile.name, profile.id);
      setMode("profile");
      setName("");
      setBio("");
      setFile(undefined);
    },
  });
  return (
    <div className="grid gap-3 md:grid-cols-2 items-end">
      <label>
        Author
        <select
          className="block w-full border rounded-md p-2 bg-background"
          disabled={save.isPending}
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            onChange("", null);
          }}
        >
          <option value="text">Plain name</option>
          <option value="profile">Use profile</option>
          <option value="new">Create profile</option>
        </select>
      </label>
      {mode === "text" ? (
        <Input
          placeholder="Author name"
          required
          aria-label="Author name"
          value={value.author}
          onChange={(e) => onChange(e.target.value, null)}
        />
      ) : mode === "profile" ? (
        <>
          <select
            aria-label="Choose author"
            required
            className="w-full border rounded-md p-2 bg-background"
            value={value.author_id || ""}
            onChange={(e) => {
              const a = profiles.data?.find((x) => x.id === e.target.value);
              onChange(a?.name || "", a?.id || null);
            }}
          >
            <option value="">Choose author</option>
            {profiles.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {profiles.isError && <p role="alert">Cannot load profiles.</p>}
        </>
      ) : (
        <>
          <Input
            placeholder="Full name"
            aria-label="Profile name"
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Textarea className="md:col-span-2"
            placeholder="Short biography"
            aria-label="Biography"
            maxLength={3000}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <label>
            Portrait
            <Input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0])} />
          </label>
          <Button
            type="button"
            disabled={save.isPending || !file || !name.trim() || !bio.trim()}
            onClick={() => save.mutate()}
          >
            {save.isPending ? "Saving…" : "Save profile"}
          </Button>
          {save.isError && <p role="alert">Couldn’t save the profile. Please retry.</p>}
        </>
      )}
    </div>
  );
}
