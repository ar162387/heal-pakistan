import { useEffect, useRef, useState } from "react";
import type { PublicTestimonial } from "@/types/testimonials";
import { Photo } from "./Photo";
import "../voices.css";
import { HealLoader } from "./Loader";

export function Voices({
  testimonials,
  pending,
  failed,
}: {
  testimonials: PublicTestimonial[];
  pending: boolean;
  failed: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(0);

  const [visible, setVisible] = useState(false);
  const person = testimonials[index] ?? testimonials[0];
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || testimonials.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(
      () => setIndex((i) => (i + 1) % testimonials.length),
      9000 + Math.random() * 7000,
    );
    return () => window.clearTimeout(timer);
  }, [visible, choice, person, testimonials.length]);
  const start = Math.floor(index / 6) * 6;
  return (
    <section id="testimonials" ref={section} className="voices" aria-labelledby="voices-heading">
      <div className="site-shell voices-stage">
        <h2 id="voices-heading">Community voices</h2>
        {person ? (
          <>
            <div className="voices-faces">
              {testimonials.slice(start, start + 6).map((p, i) => (
                <button
                  key={p.id}
                  aria-label={p.name}
                  title={p.name}
                  aria-pressed={p.id === person.id}
                  onClick={() => {
                    setIndex(start + i);
                    setChoice((c) => c + 1);
                  }}
                >
                  <span className="voice-bubble">
                    <Photo src={p.photo_url} />
                  </span>
                </button>
              ))}
            </div>
            <figure key={person.id}>
              <blockquote>{person.quote}</blockquote>
              <figcaption>
                <strong>{person.name}</strong>
                {person.role || person.university || person.institute}
              </figcaption>
            </figure>
            <a href="/testimonials/">Explore all testimonials</a>
          </>
        ) : pending ? (
          <HealLoader label="Loading testimonials" />
        ) : (
          <p>
            {failed
                ? "Testimonials are unavailable right now."
                : "No testimonials have been published yet."}
          </p>
        )}
      </div>
    </section>
  );
}
