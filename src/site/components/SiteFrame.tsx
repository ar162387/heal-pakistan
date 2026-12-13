import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { type useSiteData } from "../data";
import { FloatingLinks, SiteFooter, SiteHeader, type HomePanel, type SitePage } from "./Chrome";
import { HomeDialog } from "./Dialogs";
import community from "../assets/community.webp";

export function SiteFrame({
  page,
  data,
  children,
}: {
  page: SitePage;
  data: ReturnType<typeof useSiteData>;
  children: ReactNode | ((navigation: { openPanel: (panel: HomePanel) => void }) => ReactNode);
}) {
  const [panel, setPanel] = useState<HomePanel | null>(() =>
    new URLSearchParams(location.search).has("join") ? "join" : null,
  );

  useEffect(() => {
    const sectionId = window.location.hash.slice(1);
    if (sectionId) document.getElementById(sectionId)?.scrollIntoView();
  }, []);

  return (
    <div
      className="heal-site"
      onClick={(event) => {
        if ((event.target as Element).closest('a[href="/join"]')) {
          event.preventDefault();
          setPanel("join");
        }
      }}
    >
      <SiteHeader settings={data.settings.data} page={page} openPanel={setPanel} />
      <main id="site-main">{typeof children === "function" ? children({ openPanel: setPanel }) : children}</main>
      <SiteFooter settings={data.settings.data} />
      <FloatingLinks settings={data.settings.data} />
      {panel && <HomeDialog key={panel} panel={panel} onClose={() => setPanel(null)} />}
    </div>
  );
}

export function GetInvolved() {
  return (
    <section className="site-involve" style={{ "--site-hero-image": `url("${community}")` } as CSSProperties}>
      <div className="site-shell">
        <div>
          <h2 className="site-section-title">Get involved with HEAL Pakistan</h2>
          <p>Membership, volunteering and partnership opportunities.</p>
        </div>
        <a className="site-text-link" href="/contact/?partnership#message">
          Partner with us
        </a>
        <a className="site-button" href="/join">
          Join HEAL Pakistan
        </a>
      </div>
    </section>
  );
}
