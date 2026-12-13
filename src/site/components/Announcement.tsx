import type { SiteSettings } from "@/types/settings";
import { announcementLink } from "@/lib/announcement";

export function Announcement({ settings }: { settings?: SiteSettings | null }) {
  const message = settings?.announcement_message?.trim();
  if (!settings?.announcement_enabled || !message) return null;
  const href = announcementLink(settings.announcement_url);
  return (
    <div className="site-announcement">
      <div className="site-announcement__viewport">
        <div className="site-announcement__item">
          <strong>{message}</strong>
          {href && <a className="site-text-link" href={href}>
            {settings.announcement_label?.trim() || "Learn more"}
          </a>}
        </div>
      </div>
    </div>
  );
}
