import { useEffect, useRef, useState, type ReactNode } from "react";
import { Facebook, Instagram, Linkedin, LockKeyhole, Menu, MessageCircle, Phone, X } from "lucide-react";
import type { SiteSettings } from "@/types/settings";
import { programmes, publicLink, whatsappLink } from "../data";
import { Announcement } from "./Announcement";
import crest from "../assets/crest.webp";
import wordmark from "../assets/wordmark.webp";
import sdg03 from "../assets/sdg-03.webp";
import sdg04 from "../assets/sdg-04.webp";
import sdg05 from "../assets/sdg-05.webp";
import sdg10 from "../assets/sdg-10.webp";
import sdg11 from "../assets/sdg-11.webp";
import sdg13 from "../assets/sdg-13.webp";
import sdg16 from "../assets/sdg-16.webp";
import sdg17 from "../assets/sdg-17.webp";

const goals = [
  [sdg03, "3 · Good health and well-being"],
  [sdg04, "4 · Quality education"],
  [sdg05, "5 · Gender equality"],
  [sdg10, "10 · Reduced inequalities"],
  [sdg11, "11 · Sustainable cities and communities"],
  [sdg13, "13 · Climate action"],
  [sdg16, "16 · Peace, justice and strong institutions"],
  [sdg17, "17 · Partnerships for the goals"],
];

export type HomePanel = "gallery" | "articles" | "reports" | "chapter";
export type SitePage = "home" | "about" | "alumni" | "team";

export function SiteHeader({ page, internshipHref, openPanel }: {
  page: SitePage;
  internshipHref: string;
  openPanel: (panel: HomePanel) => void;
}) {
  const nav = useRef<HTMLElement>(null);
  const navStart = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenus() {
    nav.current?.querySelectorAll("details[open]").forEach((menu) => menu.removeAttribute("open"));
    setMenuOpen(false);
  }

  useEffect(() => {
    const marker = navStart.current;
    if (!marker) return;
    const observer = new IntersectionObserver(([entry]) => {
      setStuck(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function onOutsideClick(event: PointerEvent) {
      if (!nav.current?.contains(event.target as Node)) closeMenus();
    }

    document.addEventListener("pointerdown", onOutsideClick);
    return () => document.removeEventListener("pointerdown", onOutsideClick);
  }, []);

  const dropdown = (label: string, children: ReactNode) => (
    <details className="v2-nav-dropdown" name="v2-navigation">
      <summary>{label}<span aria-hidden="true">+</span></summary>
      <div className="v2-nav-dropdown__links">{children}</div>
    </details>
  );

  return (
    <>
      <header className="v2-masthead v2-shell">
        <a className="v2-skip" href="#v2-main">Skip to content</a>
        <a href="/v2/" className="v2-brand" aria-label="HEAL Pakistan home">
          <img src={crest} alt="" width="116" height="116" />
          <span>
            <strong>HEAL Pakistan</strong>
            <span>Reach the Unreached</span>
          </span>
        </a>
        <div className="v2-goals">
          <span>SDGs we support</span>
          <ul>
            {goals.map(([src, name]) => (
              <li key={name}><img src={src} alt={name} width="68" height="68" /></li>
            ))}
          </ul>
        </div>
      </header>
      <div className="v2-nav-start" ref={navStart} aria-hidden="true" />
      <div className="v2-navbar" data-stuck={stuck}>
        <nav
          ref={nav}
          className="v2-shell v2-nav"
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            const details = event.currentTarget.querySelector("details[open]");
            if (details) details.querySelector("summary")?.focus();
            else event.currentTarget.querySelector<HTMLButtonElement>(".v2-nav__toggle")?.focus();
            closeMenus();
          }}
        >
          <button
            className="v2-nav__toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="v2-primary-links"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />} Menu
          </button>
          <div
            className="v2-nav__links"
            id="v2-primary-links"
            data-open={menuOpen}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a, button")) closeMenus();
            }}
          >
            <a href="/v2/" aria-current={page === "home" ? "page" : undefined}>Home</a>
            <a href="/v2/about/" aria-current={page === "about" ? "page" : undefined}>About</a>
            {dropdown("What we do", programmes.map(({ title, href }) => (
              <a key={title} href={href === "#internship" ? internshipHref : href.startsWith("#") ? `/v2/${href}` : href}>{title}</a>
            )))}
            <a href={internshipHref}>Internship programme</a>
            {dropdown("Publications", <>
              <button type="button" onClick={() => openPanel("articles")}>Opinion articles</button>
              <button type="button" onClick={() => openPanel("reports")}>Reports</button>
              <a href="/publications">All publications</a>
            </>)}
            <a href="/activities">News &amp; events</a>
            <button type="button" onClick={() => openPanel("gallery")}>Gallery</button>
            <a href="/contact">Contact</a>
          </div>
          <a className="v2-button v2-button--white v2-nav__join" href="/join">Join us</a>
          <a className="v2-nav__login" href="/admin/login" aria-label="Member login">
            <LockKeyhole size={16} aria-hidden="true" />
          </a>
        </nav>
      </div>
      <Announcement internshipHref={internshipHref} />
    </>
  );
}

const footerLinks = [
  { title: "Explore", links: [["About", "/v2/about/"], ["What we do", "/v2/#what-we-do"], ["Publications", "/publications"]] },
  { title: "Our network", links: [["Alumni", "/v2/alumni/"], ["Team", "/v2/team/"], ["Collaborators", "/collaborators"], ["Testimonials", "/testimonials"]] },
  { title: "Get involved", links: [["Internship programme", "/v2/#internship"], ["Join HEAL Pakistan", "/join"], ["Contact", "/contact"]] },
];

export function SiteFooter({ openGallery }: { openGallery: () => void }) {
  return (
    <footer className="v2-footer">
      <div className="v2-shell">
        <div className="v2-footer__main">
          <a href="/v2/"><img src={wordmark} alt="HEAL Pakistan · Reach the Unreached" width="328" height="62" loading="lazy" /></a>
          {footerLinks.map(({ title, links }) => (
            <div key={title}>
              <h2 className="v2-eyebrow">{title}</h2>
              <ul>
                {links.map(([text, href]) => <li key={text}><a href={href}>{text}</a></li>)}
                {title === "Explore" && <li><button className="v2-inline" type="button" onClick={openGallery}>Gallery</button></li>}
              </ul>
            </div>
          ))}
        </div>
        <div className="v2-footer__bottom">
          <span>© {new Date().getFullYear()} HEAL Pakistan</span>
          <a href="https://sdgs.un.org/goals">United Nations Sustainable Development Goals</a>
        </div>
      </div>
    </footer>
  );
}

export function FloatingLinks({ settings }: { settings?: SiteSettings | null }) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const onScroll = () => setRevealed(window.scrollY > 225);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const profiles = [
    { label: "Instagram", url: publicLink(settings?.social_instagram) || "https://www.instagram.com/heal.pk/", Icon: Instagram, theme: "instagram" },
    { label: "Facebook", url: publicLink(settings?.social_facebook), Icon: Facebook, theme: "facebook" },
    { label: "LinkedIn", url: publicLink(settings?.social_linkedin), Icon: Linkedin, theme: "linkedin" },
    { label: "X", url: publicLink(settings?.social_twitter), Icon: X, theme: "x" },
  ];
  const whatsapp = whatsappLink(settings?.contact_phone);

  return (
    <>
      <aside className="v2-social-dock" aria-label="Social media" data-revealed={revealed}>
        {profiles.filter(({ url }) => url).map(({ label, url, Icon, theme }) => (
          <a key={label} href={url} className={`v2-social--${theme}`} aria-label={label} target="_blank" rel="noreferrer">
            <Icon size={17} aria-hidden="true" />
          </a>
        ))}
      </aside>
      {whatsapp && (
        <a className="v2-whatsapp" href={whatsapp} target="_blank" rel="noreferrer" aria-label="Contact HEAL Pakistan on WhatsApp">
          <MessageCircle size={28} aria-hidden="true" />
          <Phone size={13} aria-hidden="true" />
        </a>
      )}
    </>
  );
}
