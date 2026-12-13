export interface AnnouncementItem {
  id: string;
  message: string;
  label: string;
  url: string;
  enabled: boolean;
}

export interface SiteSettings {
  id: string;
  site_name: string;
  announcements?: AnnouncementItem[] | null;
  announcement_enabled?: boolean;
  announcement_message?: string;
  announcement_label?: string;
  announcement_url?: string;
  slogan?: string | null;
  logo_url?: string | null;
  hero_title?: string | null;
  hero_subtitle?: string | null;
  hero_text?: string | null;
  about_intro?: string | null;
  about_mission?: string | null;
  about_vision?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  contact_address?: string | null;
  social_facebook?: string | null;
  social_instagram?: string | null;
  social_twitter?: string | null;
  social_linkedin?: string | null;
  updated_at?: string | null;
  updated_by?: string | null;
}
