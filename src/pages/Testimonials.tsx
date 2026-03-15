import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout/Layout";
import { Quote } from "lucide-react";
import { fetchPublicTestimonials } from "@/api/testimonials";
import { PublicTestimonial } from "@/types/testimonials";

const Testimonials = () => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-testimonials"],
    queryFn: () => fetchPublicTestimonials(),
  });

  const testimonials: PublicTestimonial[] = data ?? [];
  const supporters = useMemo(
    () => testimonials.filter((t) => t.category === "supporter"),
    [testimonials]
  );

  return (
    <Layout>
      <section className="bg-primary py-16 lg:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-primary-foreground mb-4">
            Testimonials
          </h1>
          <p className="text-primary-foreground/80 max-w-2xl mx-auto text-lg">
            Hear from leaders who have been part of the HEAL Pakistan journey.
          </p>
        </div>
      </section>

      {/* Supporter Testimonials */}
      <section className="py-16 lg:py-24 bg-background">
        <div className="container mx-auto px-4">
          <h2 className="font-serif text-3xl font-bold text-foreground text-center mb-12">From Our Supporters</h2>

          {isLoading && <p className="text-center text-muted-foreground">Loading testimonials...</p>}
          {isError && <p className="text-center text-destructive">Failed to load testimonials.</p>}

          {!isLoading && !isError && (
            <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
              {supporters.map((testimonial) => (
                <div key={testimonial.id} className="bg-card p-8 rounded-lg shadow-md relative">
                  <Quote className="absolute top-6 right-6 h-10 w-10 text-primary/20" />
                  <div className="flex items-center gap-4 mb-6">
                    {testimonial.photo_url && (
                      <img
                        src={testimonial.photo_url}
                        alt={testimonial.name}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                    )}
                    <div>
                      <h3 className="font-semibold text-foreground">{testimonial.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {[testimonial.role, testimonial.institute].filter(Boolean).join(", ")}
                      </p>
                    </div>
                  </div>
                  <p className="text-muted-foreground italic leading-relaxed">"{testimonial.quote}"</p>
                </div>
              ))}
            </div>
          )}

          {!isLoading && !isError && supporters.length === 0 && (
            <p className="text-center text-muted-foreground">No supporter testimonials yet.</p>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default Testimonials;
