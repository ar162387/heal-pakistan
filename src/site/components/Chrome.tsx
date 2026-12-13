import { useEffect, useRef, useState, type ReactNode } from "react";
import { Facebook, Instagram, Linkedin, LockKeyhole, Menu, X } from "lucide-react";
import type { SiteSettings } from "@/types/settings";
import { programmes, publicLink, whatsappLink } from "../data";
import { supabase } from "@/lib/supabaseClient";
import { Announcement } from "./Announcement";
// WhatsApp logo: https://commons.wikimedia.org/wiki/File:WhatsApp.svg
import whatsappLogo from "../assets/whatsapp.svg";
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

export type HomePanel = "join" | "chapter";
export type SitePage =
  | "home"
  | "collaborators"
  | "testimonials"
  | "internship"
  | "about"
  | "alumni"
  | "team"
  | "publications"
  | "activities"
  | "gallery"
  | "contact"
  | "chapters";

export function SiteHeader({
  page,
  openPanel,
  settings,
}: {
  settings?: SiteSettings | null;
  page: SitePage;
  openPanel: (panel: HomePanel) => void;
}) {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  const name = settings?.site_name.trim() || "HEAL Pakistan";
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
    <details className="site-nav-dropdown" name="site-navigation">
      <summary
        aria-current={
          (page === "publications" && label === "Publications") ||
          (label === "About" && ["about", "team", "testimonials", "alumni", "collaborators"].includes(page))
            ? "page"
            : undefined
        }
      >
        {label}
        <span aria-hidden="true">+</span>
      </summary>
      <div className="site-nav-dropdown__links">{children}</div>
    </details>
  );

  return (
    <>
      <header className="site-masthead site-shell">
        <a className="site-skip" href="#site-main">
          Skip to content
        </a>
        <a href="/" className="site-brand" aria-label={name + " home"}>
          <img
            src={publicLink(settings?.logo_url) || crest}
            onError={(e) => {
              if (e.currentTarget.src !== crest) e.currentTarget.src = crest;
            }}
            alt=""
            width="116"
            height="116"
          />
          <span>
            <strong data-long={name.length > 17}>{name}</strong>
            <span>{settings?.slogan || "Reach the Unreached"}</span>
          </span>
        </a>
        <div className="site-goals">
          <span>SDGs we support</span>
          <ul>
            {goals.map(([src, name]) => (
              <li key={name}>
                <img src={src} alt={name} width="68" height="68" />
              </li>
            ))}
          </ul>
        </div>
      </header>
      <div className="site-nav-start" ref={navStart} aria-hidden="true" />
      <div className="site-navbar" data-stuck={stuck}>
        <nav
          ref={nav}
          className="site-shell site-nav"
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            const details = event.currentTarget.querySelector("details[open]");
            if (details) details.querySelector("summary")?.focus();
            else event.currentTarget.querySelector<HTMLButtonElement>(".site-nav__toggle")?.focus();
            closeMenus();
          }}
        >
          <button
            className="site-nav__toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="site-primary-links"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />} Menu
          </button>
          <div
            className="site-nav__links"
            id="site-primary-links"
            data-open={menuOpen}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest("a, button")) closeMenus();
            }}
          >
            <a href="/" aria-current={page === "home" ? "page" : undefined}>
              Home
            </a>
            {dropdown(
              "About",
              <>
                <a href="/about/">About HEAL Pakistan</a>
                <strong className="site-eyebrow">Our network</strong>
                {footerLinks[1].links.map(([label, href]) => (
                  <a key={href} href={href}>
                    {label}
                  </a>
                ))}
              </>,
            )}
            {dropdown(
              "What we do",
              programmes.map(({ title, href }) => (
                <a key={title} href={href.startsWith("#") ? `/${href}` : href}>
                  {title}
                </a>
              )),
            )}
            <a href="/internship/" aria-current={page === "internship" ? "page" : undefined}>
              Internship programme
            </a>
            {dropdown(
              "Publications",
              <>
                <a href="/publications/?format=opinion">Opinion articles</a>
                <a href="/publications/?format=reports">Reports</a>
                <a href="/publications/">All publications</a>
              </>,
            )}
            <a aria-current={page === "activities" ? "page" : undefined} href="/activities/">
              News &amp; events
            </a>
            <a aria-current={page === "gallery" ? "page" : undefined} href="/gallery/">
              Gallery
            </a>
            <a aria-current={page === "contact" ? "page" : undefined} href="/contact/">
              Contact
            </a>
          </div>
          <button
            className="site-button site-button--white site-nav__join"
            onClick={() => {
              closeMenus();
              openPanel("join");
            }}
          >
            Join us
          </button>
          <a
            className="site-nav__login"
            href={signedIn ? "/admin" : "/admin/login"}
            aria-label={signedIn ? "Admin dashboard" : "Admin login"}
            title={signedIn ? "Admin dashboard" : "Admin login"}
          >
            <LockKeyhole size={16} aria-hidden="true" />
          </a>
        </nav>
      </div>
      <Announcement settings={settings} />
    </>
  );
}

const footerLinks = [
  {
    title: "Explore",
    links: [
      ["About", "/about/"],
      ["What we do", "/#what-we-do"],
      ["Publications", "/publications/"],
    ],
  },
  {
    title: "Our network",
    links: [
      ["Alumni", "/alumni/"],
      ["Team", "/team/"],
      ["Collaborators", "/collaborators/"],
      ["Testimonials", "/testimonials/"],
    ],
  },
  {
    title: "Get involved",
    links: [
      ["Internship programme", "/internship/"],
      ["Join HEAL Pakistan", "/join"],
      ["Partner with us", "/contact/?partnership#message"],
      ["Contact", "/contact/"],
    ],
  },
];

function socialProfiles(settings?: SiteSettings | null) {
  return [
    {
      label: "Instagram",
      url: publicLink(settings?.social_instagram) || "https://www.instagram.com/heal.pk/",
      Icon: Instagram,
      theme: "instagram",
    },
    { label: "Facebook", url: publicLink(settings?.social_facebook), Icon: Facebook, theme: "facebook" },
    { label: "LinkedIn", url: publicLink(settings?.social_linkedin), Icon: Linkedin, theme: "linkedin" },
    { label: "X", url: publicLink(settings?.social_twitter), Icon: X, theme: "x" },
  ].filter(({ url }) => url);
}

export function SiteFooter({ settings }: { settings?: SiteSettings | null }) {
  const phone = settings?.contact_phone?.replace(/[^+0-9]/g, "");
  const name = settings?.site_name.trim() || "HEAL Pakistan";
  return (
    <footer className="site-footer">
      <div className="site-shell">
        <div className="site-footer__main">
          <div className="network-contact">
            <a href="/">
              {settings?.logo_url ? (
                <>
                  <img src={publicLink(settings.logo_url)} alt="" width="56" height="56" />
                  <strong>
                    {name}
                    <small>{settings.slogan}</small>
                  </strong>
                </>
              ) : (
                <img src={wordmark} alt={name} width="328" height="62" loading="lazy" />
              )}
            </a>
            {settings?.contact_email && <a href={"mailto:" + settings.contact_email}>{settings.contact_email}</a>}
            {phone && <a href={"tel:" + phone}>{phone}</a>}
            {settings?.contact_address && <span>{settings.contact_address}</span>}
            <div className="footer-socials">
              {socialProfiles(settings).map(({ url, label, Icon }) => (
                <a key={label} href={url} aria-label={label} target="_blank" rel="noreferrer">
                  <Icon size={18} />
                </a>
              ))}
            </div>
          </div>
          {footerLinks.map(({ title, links }) => (
            <div key={title}>
              <h2 className="site-eyebrow">{title}</h2>
              <ul>
                {links.map(([text, href]) => (
                  <li key={text}>
                    <a href={href}>{text}</a>
                  </li>
                ))}
                {title === "Explore" && (
                  <li>
                    <a href="/gallery/">Gallery</a>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
        <div className="site-footer__bottom">
          <span>
            © {new Date().getFullYear()} {name}
          </span>
          <a
            className="site-footer__credit"
            href="https://www.vibecoderzz.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Powered by <strong>Vibe Coderzz</strong>
          </a>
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

  const whatsapp = whatsappLink(settings?.contact_phone);

  return (
    <>
      <aside className="site-social-dock" aria-label="Social media" data-revealed={revealed}>
        {socialProfiles(settings).map(({ label, url, Icon, theme }) => (
          <a
            key={label}
            href={url}
            className={`site-social--${theme}`}
            aria-label={label}
            target="_blank"
            rel="noreferrer"
          >
            <Icon size={17} aria-hidden="true" />
          </a>
        ))}
      </aside>
      {whatsapp && (
        <a
          className="site-whatsapp"
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          aria-label="Contact HEAL Pakistan on WhatsApp"
        >
          <img src={whatsappLogo} width="64" height="64" alt="" />
        </a>
      )}
    </>
  );
}
