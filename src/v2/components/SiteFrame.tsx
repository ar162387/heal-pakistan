import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { activityHref, getInternship, type useSiteData } from "../data";
import { FloatingLinks, SiteFooter, SiteHeader, type HomePanel, type SitePage } from "./Chrome";
import { HomeDialog } from "./Dialogs";
import community from "../assets/community.webp";

export function SiteFrame({ page, data, children }: {
  page: SitePage;
  data: ReturnType<typeof useSiteData>;
  children: ReactNode | ((navigation: { internshipHref: string; openPanel: (panel: HomePanel) => void }) => ReactNode);
}) {
  const [panel, setPanel] = useState<HomePanel | null>(null);

  useEffect(() => {
    const sectionId = window.location.hash.slice(1);
    if (sectionId) document.getElementById(sectionId)?.scrollIntoView();
  }, []);

  const activities = data.activities.data ?? [];
  const internship = getInternship(activities);
  const internshipHref = internship ? activityHref(internship) : "/v2/#internship";

  return (
    <div className="heal-v2">
      <SiteHeader page={page} internshipHref={internshipHref} openPanel={setPanel} />
      <main id="v2-main">{typeof children === "function" ? children({ internshipHref, openPanel: setPanel }) : children}</main>
      <SiteFooter openGallery={() => setPanel("gallery")} />
      <FloatingLinks settings={data.settings.data} />
      {panel && (
        <HomeDialog
          key={panel}
          panel={panel}
          email={data.settings.data?.contact_email?.trim() || ""}
          activities={activities}
          publications={data.publications.data ?? []}
          activityStatus={data.activities.isPending ? "Loading albums…" : data.activities.isError ? "Activity albums are unavailable right now." : undefined}
          publicationStatus={data.publications.isPending ? "Loading publications…" : data.publications.isError ? "Publications are unavailable right now." : undefined}
          onClose={() => setPanel(null)}
        />
      )}
    </div>
  );
}

export function GetInvolved() {
  return (
    <section className="v2-involve" style={{ "--v2-hero-image": `url("${community}")` } as CSSProperties}>
      <div className="v2-shell">
        <div>
          <h2 className="v2-section-title">Get involved with HEAL Pakistan</h2>
          <p>Membership, volunteering and partnership opportunities.</p>
        </div>
        <a className="v2-button" href="/join">Join HEAL Pakistan</a>
      </div>
    </section>
  );
}
