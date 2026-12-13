import type { AnnouncementItem, SiteSettings } from "@/types/settings";

export function announcementItems(settings?: Partial<SiteSettings> | null): AnnouncementItem[] {
  if (Array.isArray(settings?.announcements)) return settings.announcements;
  if (!settings?.announcement_message?.trim()) return [];
  return [
    {
      id: "original",
      message: settings.announcement_message,
      label: settings.announcement_label ?? "",
      url: settings.announcement_url ?? "",
      enabled: true,
    },
  ];
}

export function visibleAnnouncements(settings?: Partial<SiteSettings> | null) {
  return settings?.announcement_enabled
    ? announcementItems(settings).filter((item) => item.enabled && item.message.trim())
    : [];
}

export function announcementError(item: AnnouncementItem) {
  if (!item.message.trim()) return "Enter a message or remove this announcement.";
  if (item.url.trim() && !announcementLink(item.url))
    return "Use a link starting with https:// or a page path starting with /.";
  return "";
}

export function announcementLink(value?: string) {
  const url = value?.trim();
  if (!url || /[\s\\]/.test(url)) return "";
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (!/^https?:\/\//i.test(url)) return "";
  try {
    const parsed = new URL(url);
    return parsed.username || parsed.password ? "" : parsed.href;
  } catch {
    return "";
  }
}
