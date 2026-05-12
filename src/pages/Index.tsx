import { Layout } from "@/components/layout/Layout";
import { HeroSection } from "@/components/home/HeroSection";
import { AboutPreview } from "@/components/home/AboutPreview";
import { ActivitiesSection } from "@/components/home/ActivitiesSection";
import { ChaptersSection } from "@/components/home/ChaptersSection";
import { AlumniPreview } from "@/components/home/AlumniPreview";
import { JoinSection } from "@/components/home/JoinSection";

const Index = () => {
  return (
    <Layout>
      <HeroSection />
      <AboutPreview />
      <ActivitiesSection />
      <ChaptersSection />
      <AlumniPreview />
      <JoinSection />
    </Layout>
  );
};

export default Index;
