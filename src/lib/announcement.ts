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
