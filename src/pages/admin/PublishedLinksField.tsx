import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublishedLink } from "@/types/publications";

export function PublishedLinksField({
  links,
  onChange,
}: {
  links: PublishedLink[];
  onChange: (links: PublishedLink[]) => void;
}) {
  const edit = (index: number, values: Partial<PublishedLink>) =>
    onChange(links.map((link, i) => (i === index ? { ...link, ...values } : link)));
  return (
    <fieldset className="grid gap-3 min-w-0">
      <legend className="mb-1 font-bold">Also published in (optional)</legend>
      {links.map((link, i) => (
        <div className="grid gap-2 border-l-2 pl-3" key={i}>
          <div className="flex gap-2">
            <Input
              aria-label={"Publication name " + (i + 1)}
              placeholder="Name, e.g. Dawn"
              value={link.name}
              onChange={(e) => edit(i, { name: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="text-destructive shrink-0"
              aria-label={"Remove " + (link.name || "link " + (i + 1))}
              onClick={() => onChange(links.filter((_, index) => index !== i))}
            >
              <Trash2 />
            </Button>
          </div>
          <Input
            type="url"
            aria-label={"Publication link " + (i + 1)}
            placeholder="https://"
            value={link.url}
            onChange={(e) => edit(i, { url: e.target.value })}
          />
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...links, { name: "", url: "" }])}>
        <Plus />
        {links.length ? "Add another link" : "Add link"}
      </Button>
    </fieldset>
  );
}
