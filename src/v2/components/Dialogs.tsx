import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import type { PublicActivity } from "@/types/activities";
import type { PublicPublication } from "@/types/publications";
import { activityHref, activityImage } from "../data";
import type { HomePanel } from "./Chrome";

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return (
    <dialog
      className="v2-dialog"
      ref={dialog}
      aria-labelledby="v2-dialog-title"
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
    >
      <div className="v2-dialog__inner">
        <div className="v2-dialog__header">
          <h2 className="v2-section-title" id="v2-dialog-title">{title}</h2>
          <button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}><X size={23} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

const applicationFields = [
  { name: "fullName", label: "Full name", autoComplete: "name" },
  { name: "whatsapp", label: "WhatsApp contact", type: "tel", autoComplete: "tel" },
  { name: "university", label: "University or institution" },
  { name: "department", label: "Department or field" },
  { name: "city", label: "Hometown or city", autoComplete: "address-level2" },
];

function ChapterApplication({ email }: { email: string }) {
  const canEmail = /^[^\s@,;?]+@[^\s@,;?]+\.[^\s@,;?]+$/.test(email);

  function prepareApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canEmail) return;
    const values = new FormData(event.currentTarget);
    const body = applicationFields.map(({ name, label }) => `${label}: ${String(values.get(name)).trim()}`).join("\r\n");
    window.location.href = `mailto:${email}?subject=${encodeURIComponent("Start a HEAL Pakistan chapter")}&body=${encodeURIComponent(body)}`;
  }

  if (!canEmail) {
    return <p>Send your name, WhatsApp number, university, department and city through our <a href="/contact">contact page</a>.</p>;
  }

  return (
    <>
      <p>Fill in your details to prepare an application in your email app.</p>
      <form className="v2-application-form" onSubmit={prepareApplication}>
        {applicationFields.map(({ name, label, type, autoComplete }) => (
          <label key={name}>
            {label}
            <input name={name} type={type || "text"} autoComplete={autoComplete} required maxLength={140} />
          </label>
        ))}
        <button className="v2-button" type="submit">Continue by email</button>
      </form>
    </>
  );
}

function Gallery({ activities, status }: { activities: PublicActivity[]; status?: string }) {
  const [selected, setSelected] = useState<string>();
  const albums = activities.filter((item) => activityImage(item)).slice().reverse();
  const album = albums.find(({ id }) => id === selected);
  const photos = album && Array.from(new Set([
    album.hero_image_url, ...(album.gallery || []).map((item) => item.image_url),
  ].filter(Boolean)));

  if (album && photos) {
    return (
      <>
        <button type="button" className="v2-inline v2-text-link" onClick={() => setSelected(undefined)}>All albums</button>
        <h3>{album.title}</h3>
        <ul className="v2-gallery">
          {photos.map((url, i) => <li key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${album.title} · photo ${i + 1}`} loading="lazy" /></a></li>)}
        </ul>
        <a className="v2-text-link" href={activityHref(album)}>View activity</a>
      </>
    );
  }

  return albums.length ? (
    <ul className="v2-gallery">
      {albums.map((item) => (
        <li key={item.id}>
          <button type="button" onClick={() => setSelected(item.id)}>
            <img src={activityImage(item)} alt="" loading="lazy" />
            <strong>{item.title}</strong>
          </button>
        </li>
      ))}
    </ul>
  ) : <p>{status || "No activity albums are published yet."}</p>;
}

export function HomeDialog({ panel, activities, publications, email, activityStatus, publicationStatus, onClose }: {
  panel: HomePanel;
  activities: PublicActivity[];
  publications: PublicPublication[];
  email: string;
  activityStatus?: string;
  publicationStatus?: string;
  onClose: () => void;
}) {
  if (panel === "chapter") return <Modal title="Start a chapter" onClose={onClose}><ChapterApplication email={email} /></Modal>;
  if (panel === "gallery") return <Modal title="Gallery" onClose={onClose}><Gallery activities={activities} status={activityStatus} /></Modal>;

  const reports = panel === "reports";
  const title = reports ? "Reports" : "Opinion articles";
  const articles = publications.filter((publication) => reports ? /\breports?\b/i.test(publication.category) :
    publication.type === "article" && /\bopinion\b/i.test(publication.category));

  return (
    <Modal title={title} onClose={onClose}>
      {articles.length ? (
        <ul className="v2-publication-list">
          {articles.map((item) => (
            <li key={item.id}><a href={`/publications/${encodeURIComponent(item.id)}`}>{item.title}</a><span>{item.author}</span></li>
          ))}
        </ul>
      ) : <p>{publicationStatus || (reports ? "No reports are published in this category yet." : "No articles are listed in this category yet.")}</p>}
      <a className="v2-text-link" href="/publications">Browse all publications</a>
    </Modal>
  );
}
