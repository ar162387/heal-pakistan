import { useEffect, useRef, useState, type CSSProperties } from "react";
import { programmes } from "../data";

function useReveal() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { rootMargin: "0px 0px -12% 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function ImpactNumber({ value, visible }: { value: number | string; visible: boolean }) {
  const target = Number.parseInt(String(value), 10);
  const [count, setCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(motion.matches);
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!visible || reducedMotion || !target) return;
    let frame: number;
    let start: number | undefined;
    function tick(now: number) {
      start ??= now;
      const progress = Math.min((now - start) / 1200, 1);
      setCount(progress === 1 ? target : Math.floor(target * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [visible, reducedMotion, target]);

  const displayed = reducedMotion ? value : count === target ? value : count;
  return <><span aria-hidden="true">{displayed}</span><span className="site-sr-only">{value}</span></>;
}

export function Impact({ totals }: {
  totals: { label: string; value: number | string | undefined; href: string }[];
}) {
  const { ref, visible } = useReveal();

  return (
    <section className="site-shell site-impact" ref={ref} aria-labelledby="site-impact-heading">
      <div>
        <h2 className="site-section-title" id="site-impact-heading">Our impact</h2>
        <p>Across our programmes and chapters.</p>
      </div>
      <dl>
        {totals.map(({ label, value, href }) => (
          <div key={label}>
            <dt><a href={href}>{label}</a></dt>
            <dd>{value === undefined ? "—" : <ImpactNumber value={value} visible={visible} />}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Programmes() {
  const { ref, visible } = useReveal();

  return (
    <section className="site-shell site-programmes" id="what-we-do" ref={ref} data-revealed={visible} aria-labelledby="site-programmes-heading">
      <h2 className="site-section-title" id="site-programmes-heading">What we do</h2>
      <div className="site-programmes__grid">
        {programmes.map(({ title, description, href, Icon, color }, index) => (
          <a key={title} href={href}>
            <span className="site-programmes__icon" style={{ color, "--site-icon-delay": `${index * 65}ms` } as CSSProperties}>
              <Icon size={54} strokeWidth={1.65} aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{description}</p>
          </a>
        ))}
      </div>
    </section>
  );
}
