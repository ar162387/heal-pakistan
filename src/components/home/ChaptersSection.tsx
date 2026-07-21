import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Building2 } from "lucide-react";
import { fetchPublicChapters } from "@/api/chapters";
import { useScrollAnimation } from "@/hooks/use-scroll-animation";
import { ChapterAvatar } from "@/components/chapters/ChapterAvatar";
import { PublicChapter } from "@/types/chapters";

const ChapterTile = ({ chapter }: { chapter: PublicChapter }) => {
  return (
    <Link
      to={`/chapters/${chapter.slug}`}
      className="flex flex-col items-center text-center group min-w-[150px] flex-shrink-0"
    >
      <div className="mb-3">
        <ChapterAvatar
          src={chapter.logo_url}
          alt={chapter.name}
          icon={Building2}
          size={96}
          shape="square"
          className="border-4 border-primary-foreground/20 group-hover:border-primary-foreground transition-all duration-300 group-hover:scale-110"
        />
      </div>
      <h4 className="font-medium text-primary-foreground text-sm group-hover:underline transition-colors line-clamp-2">
        {chapter.name}
      </h4>
    </Link>
  );
};

export const ChaptersSection = () => {
  const { data, isLoading } = useQuery({
    queryKey: ["public-chapters"],
    queryFn: fetchPublicChapters,
  });

  const chapters = data ?? [];
  const headerAnimation = useScrollAnimation({ threshold: 0.2 });

  if (!isLoading && chapters.length === 0) {
    return null;
  }

  // Below this count, duplicating rows for the seamless-loop marquee trick just
  // reads as "the same chapter shown four times" instead of a scrolling wall —
  // fall back to a plain static row of the actual unique chapters.
  const MARQUEE_THRESHOLD = 4;
  const useMarquee = chapters.length >= MARQUEE_THRESHOLD;
  const rowOne = chapters;
  const rowTwo = [...chapters].reverse();

  return (
    <section className="py-16 lg:py-24 bg-primary text-primary-foreground overflow-hidden">
      <div className="container mx-auto px-4">
        <div
          ref={headerAnimation.ref as React.RefObject<HTMLDivElement>}
          className={`text-center mb-12 transition-all duration-700 ${
            headerAnimation.isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <p className="text-primary-foreground/80 font-medium mb-2">Our Network</p>
          <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">University Chapters</h2>
          <p className="text-primary-foreground/80 max-w-2xl mx-auto">
            HEAL Pakistan operates through dedicated chapters across leading universities in Pakistan,
            empowering students to lead change in their communities.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary-foreground/70" />
          </div>
        ) : useMarquee ? (
          <div className="space-y-8">
            <div className="relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-primary to-transparent z-10 pointer-events-none" />
              <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-primary to-transparent z-10 pointer-events-none" />
              <div className="overflow-hidden pb-2">
                <div className="flex gap-6 animate-scroll-left">
                  {rowOne.map((chapter) => (
                    <ChapterTile key={`row1-a-${chapter.id}`} chapter={chapter} />
                  ))}
                  {rowOne.map((chapter) => (
                    <ChapterTile key={`row1-b-${chapter.id}`} chapter={chapter} />
                  ))}
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden">
              <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-primary to-transparent z-10 pointer-events-none" />
              <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-primary to-transparent z-10 pointer-events-none" />
              <div className="overflow-hidden pb-2">
                <div className="flex gap-6 animate-scroll-right">
                  {rowTwo.map((chapter) => (
                    <ChapterTile key={`row2-a-${chapter.id}`} chapter={chapter} />
                  ))}
                  {rowTwo.map((chapter) => (
                    <ChapterTile key={`row2-b-${chapter.id}`} chapter={chapter} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-center gap-x-10 gap-y-8">
            {chapters.map((chapter) => (
              <ChapterTile key={chapter.id} chapter={chapter} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
