import {
  Home,
  Newspaper,
  PenLine,
  Images,
  CalendarDays,
  Quote,
  GraduationCap,
  Users,
  Building2,
  Inbox,
  ClipboardList,
  History,
  Settings,
  UserCog,
} from "lucide-react";
import type { AdminRole } from "@/types/admin";
const sections: [string, [string, string, typeof Home, boolean?][]][] = [
  [
    "Workspace",
    [
      ["", "Home", Home],
      ["messages", "Messages", Inbox],
      ["membership", "Applications", ClipboardList, true],
    ],
  ],
  [
    "Publishing",
    [
      ["publications", "Publications", Newspaper],
      ["authors", "Authors", PenLine],
      ["activities", "News & events", CalendarDays],
      ["gallery", "Photo albums", Images],
      ["testimonials", "Testimonials", Quote],
    ],
  ],
  [
    "Community",
    [
      ["alumni", "Internships", GraduationCap],
      ["team", "Team & partners", Users],
      ["chapters", "University chapters", Building2],
    ],
  ],
  [
    "Administration",
    [
      ["activity", "Activity log", History, true],
      ["users", "Staff accounts", UserCog, true],
      ["settings", "Site settings", Settings, true],
    ],
  ],
];
export function navigation(role: AdminRole) {
  return sections
    .map(([group, links]) => ({
      group,
      items: links
        .map(([path, title, icon, restricted = false]) => ({
          path: path ? "/admin/" + path : "/admin",
          title,
          icon,
          restricted,
        }))
        .filter(
          (item) =>
            role === "super_admin" || item.path === "/admin" || (role === "content_manager" && !item.restricted),
        ),
    }))
    .filter((section) => section.items.length);
}
