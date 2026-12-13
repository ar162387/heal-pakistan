import { useEffect, useRef } from "react";
import type { SiteSettings } from "@/types/settings";
import { announcementLink, visibleAnnouncements } from "@/lib/announcement";

export function Announcement({ settings }: { settings?: SiteSettings | null }) {
  const items = visibleAnnouncements(settings);
  const track = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const viewport = node.parentElement;
    // Keep longer strips moving at reading speed and start with text in view.
    const resize = () => {
      const width = node.offsetWidth;
      node.style.animationDuration = (width + viewport.offsetWidth) / 60 + "s";
      node.style.animationDirection = items.length > 1 ? "reverse" : "normal";
      node.style.animationDelay = -(items.length > 1 ? viewport.offsetWidth : Math.min(width, viewport.offsetWidth)) / 60 + "s";
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [items.length]);
  if (!items.length) return null;
  return (
    <div className="site-announcement" role="region" aria-label="Announcements">
      <div className="site-announcement__viewport">
        <div className="site-announcement__item" ref={track}>
          {items.map((item) => {
            const href = announcementLink(item.url);
            return (
              <div key={item.id} className="site-announcement__message">
                <strong>{item.message.trim()}</strong>
                {href && (
                  <a className="site-text-link" href={href}>
                    {item.label.trim() || "Learn more"}
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
