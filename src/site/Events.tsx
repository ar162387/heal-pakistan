import { useEffect, useState } from "react";
import type { PublicActivity as Event } from "@/types/activities";
import { activityHref, activityImage, eventPhase } from "./data";
import { Board } from "./Gallery";

const date = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium" });
const time = new Intl.DateTimeFormat("en-PK", { timeZone: "Asia/Karachi", timeStyle: "short" });
const stamp = (value: string) => date.format(new Date(value)) + " · " + time.format(new Date(value));
const groups = ["Upcoming", "Ongoing", "Past"] as const;
export function Events({ items, id }: { items: Event[]; id?: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  if (id) {
    const item = items.find((a) => a.slug === id || a.id === id);
    if (!item)
      return (
        <a className="lib-back" href="/activities/">
          Event unavailable. View all events →
        </a>
      );
    const image = activityImage(item);
    const photos = (item.gallery || [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((a) => a.image_url);
    return (
      <>
        <a className="lib-back" href="/activities/">
          ← News &amp; events
        </a>
        <div className="lib-layout lib-event">
          <article>
            <div className="lib-label">{eventPhase(item, now)} event</div>
            <h1>{item.title}</h1>
            <dl className="lib-facts">
              <div>
                <dt>Starts (PKT)</dt>
                <dd>{stamp(item.starts_at)}</dd>
              </div>
              {item.ends_at && (
                <div>
                  <dt>Ends (PKT)</dt>
                  <dd>{stamp(item.ends_at)}</dd>
                </div>
              )}
              {item.location && (
                <div>
                  <dt>Location</dt>
                  <dd>{item.location}</dd>
                </div>
              )}
            </dl>
            <p className="lib-body">
              {item.description.split(/(https?:\/\/[^\s]+)/g).map((v, i) =>
                i % 2 ? (
                  <a key={i} href={v}>
                    {v}
                  </a>
                ) : (
                  v
                ),
              )}
            </p>
            {!!photos.length && <Board photos={photos} title={item.title} />}
          </article>
          <aside>
            {image && (
              <a href={image} target="_blank" rel="noreferrer">
                <img className="lib-poster" alt={item.title + " poster"} src={image} />
              </a>
            )}
            {items.length > 1 && (
              <>
                <h2>More events</h2>
                {items
                  .filter((a) => a.id !== item.id)
                  .reverse()
                  .slice(0, 3)
                  .map((a) => (
                    <a className="lib-side" key={a.id} href={activityHref(a)}>
                      <div>
                        <small>{date.format(new Date(a.starts_at))}</small>
                        {a.title}
                      </div>
                    </a>
                  ))}
              </>
            )}
          </aside>
        </div>
      </>
    );
  }
  return (
    <>
      <header className="lib-head">
        <h1>News &amp; events</h1>
        <nav className="lib-jumps">
          {groups.map((g) => (
            <a key={g} href={"#" + g}>
              {g}
            </a>
          ))}
        </nav>
      </header>
      {groups.map((group) => {
        const events = items.filter((a) => eventPhase(a, now) === group);
        if (group === "Past") events.reverse();
        return (
          <section className="lib-schedule" key={group} id={group}>
            <h2>{group} events</h2>
            <div>
              {!events.length && <p>No {group.toLowerCase()} events at the moment.</p>}
              {events.map((item) => (
                <a className="lib-event-row" href={activityHref(item)} key={item.id}>
                  <div className="lib-date">
                    <strong>{date.format(new Date(item.starts_at)).split(" ")[0]}</strong>
                    {date.format(new Date(item.starts_at)).slice(3)}
                  </div>
                  {activityImage(item) && <img src={activityImage(item)} alt="" loading="lazy" />}
                  <div>
                    <h3>{item.title}</h3>
                    <p>
                      {time.format(new Date(item.starts_at))} PKT{item.ends_at && " – " + stamp(item.ends_at)}
                      {item.location && " · " + item.location}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
