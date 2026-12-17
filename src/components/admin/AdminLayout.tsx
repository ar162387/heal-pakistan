import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  CommandDialog,
  CommandGroup,
  CommandEmpty,
  CommandInput,
  CommandList,
  CommandItem,
} from "@/components/ui/command";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, Search, ArrowUpRight } from "lucide-react";
import { useLocation, Navigate, Outlet, useNavigate } from "react-router-dom";
import { navigation } from "./navigation";

import AdminSidebar from "./AdminSidebar";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

const AdminLayout = () => {
  const { role, profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const userRole = role ?? "member";

  const client = useQueryClient();
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState(false);
  const { pathname } = useLocation();
  const groups = navigation(userRole);
  const current = groups.flatMap((g) => g.items).find((i) => i.path === pathname.replace(/\/$/, ""));
  useEffect(() => {
    document.title = (current?.title || "Admin") + " · HEAL Pakistan";
    const key = (e: KeyboardEvent) => {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !(e.target as HTMLElement)?.isContentEditable
      ) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [current?.title]);
  const handleLogout = async () => {
    await signOut();
    client.clear();
    navigate("/admin/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Loading admin workspace...
      </div>
    );
  }

  if (!role || (profile?.status && profile.status !== "active")) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-2">
          <h2 className="text-xl font-semibold">Access Restricted</h2>
          <p className="text-muted-foreground text-sm">
            Your workspace access is unavailable. Please contact a HEAL Pakistan administrator.
          </p>
          <Button onClick={handleLogout} variant="outline" className="mt-2">
            Back to login
          </Button>
        </div>
      </div>
    );
  }

  if (!current && pathname !== "/admin/events") return <Navigate to="/admin" replace />;
  return (
    <div className="desk">
      <AdminSidebar userRole={role} onLogout={handleLogout} />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 text-white w-72">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <AdminSidebar userRole={role} close={() => setOpen(false)} onLogout={handleLogout} />
        </SheetContent>
      </Sheet>
      <div className="min-w-0 flex flex-col">
        <header className="bg-white border-b flex gap-4 px-4 sm:px-8 items-center h-[72px]">
          <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <button
            className="flex items-center gap-3 mr-auto text-muted-foreground text-sm border rounded-lg p-2 sm:w-64"
            aria-label="Find a section"
            onClick={() => setSearch(true)}
          >
            <Search size={18} />
            <span className="hidden sm:block">Find a section</span>
            <kbd className="hidden sm:block ml-auto text-xs">⌘ / Ctrl K</kbd>
          </button>
          <a className="flex gap-1 items-center font-bold text-sm" href="/" target="_blank" rel="noreferrer">
            View site
            <ArrowUpRight size={15} />
          </a>
          <div className="border-l pl-4 text-sm truncate">
            <strong>{profile?.name}</strong>
            <div className="capitalize text-muted-foreground">{role.replace("_", " ")}</div>
          </div>
        </header>
        <CommandDialog open={search} onOpenChange={setSearch}>
          <CommandInput placeholder="Find a section…" />
          <CommandList>
            <CommandEmpty>No matching sections</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g.group} heading={g.group}>
                {g.items.map((i) => (
                  <CommandItem
                    key={i.path}
                    onSelect={() => {
                      setSearch(false);
                      navigate(i.path);
                    }}
                  >
                    <i.icon className="mr-2" size={16} />
                    {i.title}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </CommandDialog>
        <main className="flex-1 w-full">
          <Outlet context={{ userRole }} />
        </main>
        <footer className="text-center text-sm text-muted-foreground p-4">
          Website by{" "}
          <a className="underline" href="https://www.vibecoderzz.com/" target="_blank" rel="noreferrer">
            Vibecoderzz
          </a>
        </footer>
      </div>
    </div>
  );
};
export default AdminLayout;
