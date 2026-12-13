import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { announcementError, announcementItems, announcementLink, visibleAnnouncements } from "@/lib/announcement";
import type { AnnouncementItem, SiteSettings } from "@/types/settings";

export function AnnouncementEditor({
  settings,
  disabled,
  change,
}: {
  settings: Partial<SiteSettings>;
  disabled: boolean;
  change: (patch: Pick<SiteSettings, "announcements" | "announcement_enabled">) => void;
}) {
  const items = announcementItems(settings);
  const visible = visibleAnnouncements(settings);
  function edit(id: string, patch: Partial<AnnouncementItem>) {
    change({ announcements: items.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }
  function move(index: number, delta: number) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    change({ announcements: next });
  }
  function add() {
    change({
      announcements: [...items, { id: crypto.randomUUID(), message: "", url: "", label: "", enabled: true }],
      ...(!items.length ? { announcement_enabled: true } : {}),
    });
  }
  return (
    <fieldset disabled={disabled} className="space-y-4 min-w-0">
      <div className="paper space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Announcement strip</h2>
          <div className="flex items-center gap-2">
            <Switch
              id="show-strip"
              checked={!!settings.announcement_enabled}
              onCheckedChange={(announcement_enabled) => change({ announcement_enabled })}
            />
            <label htmlFor="show-strip">Show strip on website</label>
          </div>
        </div>
        <p>
          Messages scroll below the navigation in the order shown. Remove all messages to leave the strip empty, or
          switch it off to keep them for later.
        </p>
        <h3 className="font-bold">Preview · {visible.length} visible</h3>
        <div className="bg-muted p-4 flex flex-wrap gap-5 break-words rounded-lg">
          {!visible.length
            ? "The strip will be hidden."
            : visible.map((item) => (
                <div className="min-w-0" key={item.id}>
                  <strong className="border-l-4 border-destructive pl-3">{item.message}</strong>
                  {announcementLink(item.url) && (
                    <a
                      className="ml-3 underline text-destructive font-bold"
                      href={announcementLink(item.url)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {item.label.trim() || "Learn more"}
                    </a>
                  )}
                </div>
              ))}
        </div>
      </div>
      {items.map((item, i) => (
        <fieldset className="paper space-y-3" aria-label={"Announcement " + (i + 1)} key={item.id}>
          <div className="flex flex-wrap gap-2 items-center">
            <h3 className="font-bold text-lg mr-auto">Announcement {i + 1}</h3>
            <label className="flex gap-2 items-center mr-3">
              <Switch
                checked={item.enabled}
                aria-label={"Show announcement " + (i + 1)}
                onCheckedChange={(enabled) => edit(item.id, { enabled })}
              />
              {item.enabled ? "Enabled" : "Hidden"}
            </label>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move up"
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Move down"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => change({ announcements: items.filter((x) => x.id !== item.id) })}
            >
              <Trash2 />
              Remove
            </Button>
          </div>
          <label className="block">
            Message
            <Input
              maxLength={240}
              value={item.message}
              placeholder="What would you like visitors to know?"
              onChange={(e) => edit(item.id, { message: e.target.value })}
            />
          </label>
          <div className="grid gap-4 md:grid-cols-2">
            <label>
              Link destination (optional)
              <Input
                value={item.url}
                placeholder="/internship/ or https://example.org"
                onChange={(e) => edit(item.id, { url: e.target.value })}
              />
            </label>
            <label>
              Link text
              <Input
                maxLength={60}
                value={item.label}
                placeholder="Learn more"
                onChange={(e) => edit(item.id, { label: e.target.value })}
              />
            </label>
          </div>
          {announcementError(item) && (
            <p role="alert" className="text-destructive">
              {announcementError(item)}
            </p>
          )}
        </fieldset>
      ))}
      <Button onClick={add} variant="outline">
        <Plus />
        Add announcement
      </Button>
    </fieldset>
  );
}
