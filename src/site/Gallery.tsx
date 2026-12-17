import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listAlbums } from "@/api/gallery";
import type { Album } from "@/api/gallery";
import { Modal } from "./components/Dialogs";
import { HealLoader } from "./components/Loader";

const root = "/gallery/";
function preview(src: string, width = 720) {
  return src.replace(
    "res.cloudinary.com/" + import.meta.env.VITE_CLOUDINARY_CLOUD_NAME + "/image/upload/",
    (m) => m + "f_auto,q_auto,c_limit,w_" + width + "/",
  );
}
function FullPhoto({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <>
      {!loaded && <HealLoader label="Loading photo" />}
      <img src={src} className="lib-full" alt={alt} style={loaded ? undefined : { display: "none" }} onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
    </>
  );
}

export function Board({ photos, title }: { photos: string[]; title: string }) {
  const [index, setIndex] = useState<number>();
  const move = useCallback(
    (by: number) => setIndex((i) => (i === undefined ? i : (i + by + photos.length) % photos.length)),
    [photos.length],
  );
  useEffect(() => {
    if (index === undefined) return;
    function keys(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") move(-1);
      if (e.key === "ArrowRight") move(1);
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [index, move]);
  return (
    <div className="lib-board" data-single={photos.length === 1}>
      {photos.map((src, i) => (
        <button key={src + i} onClick={() => setIndex(i)}>
          <img loading="lazy" src={preview(src)} alt={title + " · " + (i + 1)} />
        </button>
      ))}
      {index !== undefined && (
        <Modal onClose={() => setIndex(undefined)} title={`Photo ${index + 1} of ${photos.length}`}>
          <FullPhoto key={photos[index]} src={photos[index]} alt={title} />
          <div className="lib-controls">
            {photos.length > 1 && <button onClick={() => move(-1)}>← Previous</button>}
            <a href={photos[index]} target="_blank" rel="noreferrer">
              Open original
            </a>
            {photos.length > 1 && <button onClick={() => move(1)}>Next →</button>}
          </div>
        </Modal>
      )}
    </div>
  );
}

function shuffled<T>(list: T[]) {
  const result = list.slice();
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
// A Cloudinary transformation or version changes the delivery URL, not the photo.
function photoKey(src: string) {
  const path = src.split(/[?#]/)[0];
  return path.replace(/(\/image\/upload\/)(?:[^/]+\/)*v\d+\//, "$1");
}

function Strips({ albums }: { albums: Album[] }) {
  const rows = useMemo(() => {
    const pool = shuffled(albums).map((a) => shuffled(a.photos));
    const unique = new Map<string, string>();
    // Sample across albums, then deal each photo to exactly one lane.
    for (let i = 0; unique.size < 32 && pool.some((row) => row.length > i); i++) {
      for (const row of pool) {
        if (row[i]) unique.set(photoKey(row[i]), row[i]);
        if (unique.size === 32) break;
      }
    }
    const photos = Array.from(unique.values());
    return [0, 1].map((lane) => photos.filter((_, i) => i % 2 === lane)).filter((row) => row.length);
  }, [albums]);
  return (
    <div className="lib-strips" aria-hidden="true">
      {rows.map((row, i) => (
        <div key={i} style={{ animationDuration: Math.max(14, row.length * 6) + "s" }}>
          {row.map((src) => (
            <img key={src} src={preview(src, 720)} alt="" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Gallery({ id }: { id?: string }) {
  const query = useQuery({ queryKey: ["albums"], queryFn: () => listAlbums() });
  const albums = query.data ?? [];
  if (query.isError)
    return (
      <p role="alert">
        Unable to load gallery albums right now.{" "}
        <button className="site-button" onClick={() => query.refetch()}>
          Retry
        </button>
      </p>
    );
  if (query.isPending) return <HealLoader label="Loading albums" />;
  if (id) {
    const album = albums.find((a) => a.slug === id || a.id === id);
    if (!album)
      return (
        <a className="lib-back" href={root}>
          Album unavailable. View all albums →
        </a>
      );
    return (
      <>
        <a href={root} className="lib-back">
          ← All albums
        </a>
        <div className="lib-layout">
          <section>
            <div className="lib-label">{count(album)}</div>
            <h1>{album.title}</h1>
            <p>{album.description}</p>
            <Board photos={album.photos} title={album.title} />
          </section>
          {albums.length > 1 && (
            <aside>
              <h2>Other albums</h2>
              {albums
                .filter((a) => a !== album)
                .slice(0, 5)
                .map((a) => (
                  <a className="lib-side" key={a.id} href={root + encodeURIComponent(a.slug || a.id)}>
                    <img src={preview(a.photos[0], 240)} alt="" />
                    <div>
                      <small>{count(a)}</small>
                      {a.title}
                    </div>
                  </a>
                ))}
            </aside>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <header className="lib-head">
        <h1>Gallery</h1>
        {!!albums.length && (
          <a href="#albums" className="site-text-link">
            Browse albums ↓
          </a>
        )}
      </header>
      {albums.length > 0 && <Strips albums={albums} />}
      <h2 id="albums" className="lib-section">
        Photo albums
      </h2>
      {!albums.length && <p>No albums published yet.</p>}
      <div className="lib-albums">
        {albums.map((a) => (
          <a key={a.id} href={root + encodeURIComponent(a.slug || a.id)}>
            <img src={preview(a.photos[0])} alt="" loading="lazy" />
            <div className="lib-label">{count(a)}</div>
            <h3>{a.title}</h3>
            <p>{a.description}</p>
          </a>
        ))}
      </div>
    </>
  );
}
const count = (a: Album) => a.photos.length + (a.photos.length === 1 ? " photo" : " photos");
