import { NavLink } from "react-router-dom";
import crest from "@/site/assets/crest.webp";
import { LogOut } from "lucide-react";
import type { AdminRole } from "@/types/admin";
import { navigation } from "./navigation";
export default function AdminSidebar({
  userRole,
  onLogout,
  close,
}: {
  userRole: AdminRole;
  onLogout: () => void;
  close?: () => void;
}) {
  return (
    <aside className="rail">
      <NavLink to="/admin" onClick={close} className="flex items-center gap-3 px-2 mb-3 font-bold text-xl">
        <img src={crest} alt="" width="44" height="44" className="bg-white rounded-full p-0.5" />
        HEAL Pakistan
      </NavLink>
      <nav className="flex-1 mb-6" aria-label="Workspace">
        {navigation(userRole).map(({ group, items }) => (
          <section key={group}>
            <h2>{group}</h2>
            {items.map(({ path, title, icon: Icon }) => (
              <NavLink end onClick={close} key={path} to={path}>
                <Icon size={18} />
                {title}
              </NavLink>
            ))}
          </section>
        ))}
      </nav>
      <button onClick={onLogout}>
        <LogOut size={18} />
        Sign out
      </button>
    </aside>
  );
}
