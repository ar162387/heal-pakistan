import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { createMembershipApplication } from "@/api/membership";
import { createMessage } from "@/api/messages";
import type { MembershipType } from "@/types/membership";
import type { HomePanel } from "./Chrome";

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog
      className="site-dialog"
      ref={dialog}
      aria-labelledby="site-dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <div className="site-dialog__inner">
        <div className="site-dialog__header">
          <h2 className="site-section-title" id="site-dialog-title">
            {title}
          </h2>
          <button type="button" aria-label="Close dialog" onClick={() => dialog.current?.close()}>
            <X size={23} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function SubmissionForm({ mode }: { mode: HomePanel | "contact" }) {
  const [state, setState] = useState<"idle" | "saving" | "done" | "failed">("idle");
  const contact = mode === "contact",
    chapter = mode === "chapter";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "saving") return;
    const form = new FormData(event.currentTarget);
    const read = (key: string) => String(form.get(key) || "").trim();
    const name = read("name"),
      email = read("email");
    setState("saving");
    try {
      if (contact) await createMessage({ name, email, subject: read("subject"), message: read("message") });
      else
        await createMembershipApplication({
          full_name: name,
          email,
          phone: read("phone"),
          city: read("city"),
          organization: read("organization"),
          department: chapter ? read("department") : undefined,
          join_as: chapter ? "chapter" : (read("join_as") as MembershipType),
          motivation: read("message"),
        });
      setState("done");
    } catch {
      setState("failed");
    }
  }
  if (state === "done")
    return (
      <p role="status">
        {contact
          ? "Message sent. Thank you for getting in touch."
          : "Application received. Our team will review your details."}
      </p>
    );
  return (
    <form className="site-application-form" onSubmit={submit}>
      <label>
        Full name
        <input name="name" autoComplete="name" required pattern=".*\S.*" maxLength={160} />
      </label>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required maxLength={254} />
      </label>
      {contact ? (
        <label>
          Subject
          <input name="subject" defaultValue={new URLSearchParams(location.search).has("partnership") ? "Partnership enquiry" : ""} required pattern=".*\S.*" maxLength={200} />
        </label>
      ) : (
        <>
          {!chapter && (
            <label>
              Join as
              <select name="join_as">
                <option value="member">Member</option>
                <option value="volunteer">Volunteer</option>
                <option value="donor">Donor</option>
              </select>
            </label>
          )}
          <label>
            {chapter ? "University or institution" : "Organization (optional)"}
            <input name="organization" required={chapter} pattern=".*\S.*" maxLength={160} />
          </label>
          {chapter && (
            <label>
              Department or field
              <input name="department" required pattern=".*\S.*" maxLength={160} />
            </label>
          )}
          <label>
            {chapter ? "WhatsApp number" : "Phone"}
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              required
              pattern=".*[0-9].*"
              minLength={5}
              maxLength={40}
            />
          </label>
          <label>
            City
            <input name="city" autoComplete="address-level2" required pattern=".*\S.*" maxLength={160} />
          </label>
        </>
      )}
      <label className="wide">
        {contact ? "Message" : "Why would you like to get involved? (optional)"}
        <textarea
          name="message"
          required={contact}
          onChange={(e) =>
            e.target.setCustomValidity(contact && !e.target.value.trim() ? "Please enter your message." : "")
          }
          rows={contact ? 6 : 3}
          maxLength={5000}
        />
      </label>
      {state === "failed" && (
        <p className="wide" role="alert">
          We couldn’t send your details. Please try again.
        </p>
      )}
      <button className="site-button wide" disabled={state === "saving"}>
        {state === "saving" ? "Sending…" : contact ? "Send message" : "Submit application"}
      </button>
    </form>
  );
}
export function HomeDialog({ panel, onClose }: { panel: HomePanel; onClose: () => void }) {
  return (
    <Modal title={panel === "chapter" ? "Start a chapter" : "Join HEAL Pakistan"} onClose={onClose}>
      <SubmissionForm mode={panel} />
    </Modal>
  );
}
