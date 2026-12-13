import { Building2, UserRound } from "lucide-react";

export function Photo({ src, kind = "person" }: { src?: string | null; kind?: "person" | "chapter" }) {
  const Placeholder = kind === "person" ? UserRound : Building2;
  return (
    <span className={`site-photo site-photo--${kind}`}>
      <Placeholder aria-hidden="true" />
      {src && <img src={src} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />}
    </span>
  );
}
