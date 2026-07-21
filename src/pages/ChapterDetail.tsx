import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { fetchPublicChapter } from "@/api/chapters";
import { ChapterAvatar } from "@/components/chapters/ChapterAvatar";
import { AnimatedCardBorder } from "@/components/chapters/AnimatedCardBorder";
import { ArrowLeft, Building2, Crown, ShieldCheck, FileText, Camera, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";

const LEADERSHIP_ROLES = [
  {
    defaultLabel: "President",
    icon: Crown,
    nameKey: "president_name",
    imageKey: "president_image_url",
    labelKey: "president_role_label",
  },
  {
    defaultLabel: "Vice President",
    icon: ShieldCheck,
    nameKey: "vice_president_name",
    imageKey: "vice_president_image_url",
    labelKey: "vice_president_role_label",
  },
  {
    defaultLabel: "General Secretary",
    icon: FileText,
    nameKey: "general_secretary_name",
    imageKey: "general_secretary_image_url",
    labelKey: "general_secretary_role_label",
  },
  {
    defaultLabel: "Media Head",
    icon: Camera,
    nameKey: "media_head_name",
    imageKey: "media_head_image_url",
    labelKey: "media_head_role_label",
  },
] as const;

const ChapterDetail = () => {
  const { slug } = useParams();

  const { data: chapter, isLoading, isError } = useQuery({
    queryKey: ["public-chapter", slug],
    queryFn: () => fetchPublicChapter(slug ?? ""),
    enabled: Boolean(slug),
  });

  const members = [...(chapter?.members ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const leadership = chapter
    ? LEADERSHIP_ROLES.filter((role) => chapter[role.nameKey])
    : [];

  return (
    <Layout>
      <section className="bg-primary py-6 relative">
        <div className="container mx-auto px-4 relative flex items-center justify-center min-h-[100px]">
          <div className="flex items-center gap-4">
            <ChapterAvatar
              src={chapter?.logo_url}
              alt={chapter?.name ?? "Chapter"}
              icon={Building2}
              size={100}
              shape="square"
              className="border-2 border-primary-foreground/20"
            />
            <h1 className="font-serif text-3xl font-bold text-primary-foreground">{chapter?.name ?? "Chapter"}</h1>
          </div>
          <Button asChild variant="secondary" className="absolute right-4 top-1/2 -translate-y-1/2">
            <Link to="/team">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Team
            </Link>
          </Button>
        </div>
      </section>

      <section className="relative py-12 overflow-hidden">
        {chapter?.background_image_url && (
          // This section's height grows with however many leadership/member rows exist
          // (bounded only by the Footer, which is a separate sibling outside it — never
          // overlapped). A plain bg-cover sized to that ever-growing element would zoom in
          // more and more as rows are added, cropping down to an unrecognizable sliver.
          // background-attachment: fixed sizes the image against the viewport instead, so
          // it reads as one consistent, undistorted photo no matter how tall the page gets.
          <>
            <div
              className="absolute inset-0 bg-cover bg-center bg-fixed opacity-80"
              style={{ backgroundImage: `url(${chapter.background_image_url})` }}
              aria-hidden="true"
            />
            <div className="absolute inset-0 bg-background/15" aria-hidden="true" />
          </>
        )}
        <div className="container relative mx-auto px-4 space-y-12">
          {isLoading && <p className="text-muted-foreground">Loading chapter…</p>}
          {isError && <p className="text-destructive">Could not load this chapter.</p>}
          {!isLoading && !chapter && !isError && (
            <p className="text-muted-foreground">Chapter not found or no longer published.</p>
          )}

          {chapter && (
            <>
              {leadership.length > 0 && (
                <div className="space-y-6">
                  <h2 className="font-serif text-2xl font-bold text-foreground">Leadership</h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
                    {leadership.map((role) => (
                      <div
                        key={role.defaultLabel}
                        className="relative bg-card/80 backdrop-blur-sm p-6 rounded-lg shadow-md text-center"
                      >
                        <AnimatedCardBorder />
                        <ChapterAvatar
                          src={chapter[role.imageKey]}
                          alt={chapter[role.nameKey] as string}
                          icon={role.icon}
                          size={96}
                          className="mx-auto mb-4"
                        />
                        <h3 className="font-semibold text-foreground mb-1">{chapter[role.nameKey]}</h3>
                        <p className="text-sm text-primary font-medium">{chapter[role.labelKey] || role.defaultLabel}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-6">
                <h2 className="font-serif text-2xl font-bold text-foreground">Members</h2>
                {members.length > 0 ? (
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
                    {members.map((member) => (
                      <div key={member.id} className="relative bg-card/80 backdrop-blur-sm p-6 rounded-lg shadow-md text-center">
                        <AnimatedCardBorder />
                        <ChapterAvatar src={member.image_url} alt={member.name} icon={User} size={80} className="mx-auto mb-4" />
                        <h3 className="font-semibold text-foreground">{member.name}</h3>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No members listed yet.</p>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ChapterDetail;
