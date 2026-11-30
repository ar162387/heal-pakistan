import { useState } from "react";
import { Pause, Play } from "lucide-react";

export function Announcement({ internshipHref }: { internshipHref: string }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="v2-announcement" data-paused={paused}>
      <div className="v2-announcement__viewport">
        <div className="v2-announcement__item">
          <strong>Hybrid Internship Programme</strong>
          <a className="v2-text-link" href={internshipHref}>Explore programme</a>
        </div>
      </div>
      <button
        type="button"
        className="v2-announcement__toggle"
        onClick={() => setPaused(!paused)}
        aria-label={paused ? "Resume announcement" : "Pause announcement"}
      >
        {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
      </button>
    </div>
  );
}
