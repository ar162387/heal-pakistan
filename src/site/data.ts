import { useQuery } from "@tanstack/react-query";
import { BriefcaseBusiness, BookOpen, MessagesSquare, Megaphone, UsersRound, University } from "lucide-react";
import { fetchPublicActivities } from "@/api/activities";
import { fetchPublicAlumni } from "@/api/alumni";
import { fetchPublicChapters } from "@/api/chapters";
import { listHeroSlides } from "@/api/hero";
import { fetchPublicPublications, readLibrary } from "@/api/publications";
import { fetchPublicTeamMembers } from "@/api/team";
import { fetchPublicTestimonials } from "@/api/testimonials";
import { useSiteSettings } from "@/hooks/use-site-settings";
import type { PublicActivity } from "@/types/activities";
import type { PublicChapter } from "@/types/chapters";
import type { PublicTeamMember } from "@/types/team";

export const programmes = [
  { title: "Internship programme", description: "Build practical skills through training and hands-on work.", href: "/internship/", Icon: BriefcaseBusiness, color: "#b4122c" },
  { title: "Research & publications", description: "Read our research, articles and reports.", href: "/publications/", Icon: BookOpen, color: "#27558d" },
  { title: "Advocacy", description: "We speak up on issues that affect communities.", href: "/activities/", Icon: MessagesSquare, color: "#1f6c56" },
  { title: "Awareness campaigns", description: "We help people understand important social issues.", href: "/activities/", Icon: Megaphone, color: "#ad5b19" },
  { title: "Community work", description: "We work with local partners to support communities.", href: "/activities/", Icon: UsersRound, color: "#b4122c" },
  { title: "University chapters", description: "Find a HEAL group at your university.", href: "/team/#chapters", Icon: University, color: "#27558d" },
];

const alumniPageSize = 100;
export const publicationLimit = 1000;

async function readAlumni() {
  const profiles = [];
  for (let offset = 0; ; offset += alumniPageSize) {
    const page = await fetchPublicAlumni({ limit: alumniPageSize, offset });
    profiles.push(...page);
    if (page.length < alumniPageSize) return profiles;
  }
}

export function useSiteData() {
  const settings = useSiteSettings();
  const activities = useQuery({ enabled: /^(?:\/?$|\/activities)/.test(location.pathname), queryKey: ["public-activities", "all"], queryFn: () => fetchPublicActivities() });
  const publications = useQuery({
    enabled: /^(?:\/?$|\/(publications|authors))/.test(location.pathname),
    queryKey: ["site", "publications"],
    queryFn: () => /^\/(publications|authors)/.test(location.pathname) ? readLibrary() : fetchPublicPublications(publicationLimit),
  });
  return { settings, activities, publications };
}

export function usePublicTeam() {
  return useQuery({ queryKey: ["public-team-members"], queryFn: fetchPublicTeamMembers });
}

export function usePublicChapters() {
  return useQuery({ queryKey: ["public-chapters"], queryFn: fetchPublicChapters });
}

export function usePublicAlumni() {
  return useQuery({ queryKey: ["site", "all-public-alumni"], queryFn: readAlumni });
}

export function useTestimonials() {
  return useQuery({ queryKey: ["site", "testimonials"], queryFn: () => fetchPublicTestimonials() });
}

export function useHomeData() {
  const site = useSiteData();
  const slides = useQuery({ queryKey: ["hero-slides"], queryFn: listHeroSlides });
  const chapters = usePublicChapters();
  const alumni = usePublicAlumni();
  const people = usePublicTeam();
  const testimonials = useTestimonials();
  return { ...site, slides, chapters, alumni, people, testimonials };
}

export const activityHref = (activity: PublicActivity) => `/activities/${encodeURIComponent(activity.slug)}`;

export const activityImage = (activity: PublicActivity) =>
  activity.hero_image_url || activity.gallery?.[0]?.image_url;

export const regions = [
  { id: "islamabad", name: "Islamabad" },
  { id: "punjab", name: "Punjab" },
  { id: "sindh", name: "Sindh" },
  { id: "ajk", name: "Azad Jammu & Kashmir" },
  { id: "other", name: "Other chapters" },
] as const;

export function getChapterRegion(chapter: PublicChapter) {
  const name = chapter.name.toLowerCase();
  if (/\bajk\b|azad jammu|azad kashmir/.test(name)) return "ajk";
  if (/\bhyderabad\b|\bsindh\b/.test(name)) return "sindh";
  if (/\brawalpindi\b|\bpunjab\b|pm[aá]s.*arid/.test(name)) return "punjab";
  if (/\bislamabad\b|national defen[cs]e university|quaid[-\s]*(?:i|e)?[-\s]*azam|national university of modern languages/.test(name)) return "islamabad";
  return "other";
}

const cabinetRoles = [
  { label: "President", matches: /^president\b/i },
  { label: "Vice President", matches: /^vice[\s-]+president\b/i },
  { label: "General Secretary", matches: /^general[\s-]+secretary\b/i },
  { label: "Coordinator", matches: /^(executive\s+)?co[\s-]?ordinator\b/i },
];

export function getCabinet(members: PublicTeamMember[]) {
  return cabinetRoles.flatMap(({ label, matches }) => {
    const person = members.find((member) => member.role !== "collaborator" && matches.test(member.designation?.trim() || ""));
    return person ? [{ ...person, label }] : [];
  });
}

export function publicLink(value?: string | null) {
  try {
    const url = new URL(value?.trim() || "");
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function whatsappLink(value?: string | null) {
  let number = value?.replace(/\D/g, "") || "";
  if (number.startsWith("00")) number = number.slice(2);
  if (/^03\d{9}$/.test(number)) number = `92${number.slice(1)}`;
  return /^923\d{9}$/.test(number) ? `https://wa.me/${number}` : undefined;
}

const localDay=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi"})
export function eventPhase(item:PublicActivity, now:number){
 const start=Date.parse(item.starts_at)
 if(start>now)return "Upcoming"
 const active=item.ends_at?Date.parse(item.ends_at)>now:localDay.format(start)===localDay.format(now)
 return active?"Ongoing":"Past"
}
