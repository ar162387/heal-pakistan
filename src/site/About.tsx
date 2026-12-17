import { GetInvolved, SiteFrame } from "./components/SiteFrame";
import { Photo } from "./components/Photo";
import { usePublicTeam, useSiteData } from "./data";
import community from "./assets/community.webp";
import { HealLoader } from "./components/Loader";

const missionText = "At HEAL Pakistan, we inspire humanity and foster healing through our initiative to reach the unreached. We empower the youth with education and awareness, cultivating a compassionate generation dedicated to uplifting communities across our nation.";
const visionText = "To create a Pakistan where every community has access to education, healthcare, and opportunities for growth. We envision a nation led by compassionate, educated young leaders committed to positive change.";

const values = [
  { id: "humanity", word: "Humanity", description: "Serving those in need with compassion and dignity" },
  { id: "education", word: "Education", description: "Empowering minds through knowledge and skills" },
  { id: "awareness", word: "Awareness", description: "Creating informed and responsible citizens" },
  { id: "leadership", word: "Leadership", description: "Nurturing the leaders of tomorrow" },
];

export function About() {
  const site = useSiteData();
  const team = usePublicTeam();
  const founders = team.data?.filter(({ role }) => role === "founder" || role === "co-founder") ?? [];
  const settings = site.settings.data;

  return (
    <SiteFrame page="about" data={site}>
        <section className="site-shell site-about-hero" aria-labelledby="site-about-heading">
          <div className="site-about-hero__intro">
            <h1 id="site-about-heading">About HEAL Pakistan</h1>
            <p>{settings?.about_intro?.trim() || "Learn about our journey, mission, and the vision that drives us to reach the unreached."}</p>
          </div>
          <img src={community} alt="HEAL Pakistan community members" width="1440" height="897" />
        </section>

        <div className="site-shell site-about-purpose">
          {[
            { id: "mission", title: "Our mission", text: settings?.about_mission || missionText },
            { id: "vision", title: "Our vision", text: settings?.about_vision || visionText },
          ].map(({ id, title, text }) => (
            <section key={id} aria-labelledby={id}>
              <span className="site-about-illustration" data-subject={id} aria-hidden="true" />
              <h2 className="site-section-title" id={id}>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
        </div>

        <section className="site-about-values" aria-labelledby="site-values-heading">
          <div className="site-shell">
            <h2 className="site-section-title" id="site-values-heading">What HEAL stands for</h2>
            <ul>
              {values.map(({ id, word, description }) => (
                <li key={id}>
                  <span className="site-about-illustration" data-subject={id} aria-hidden="true" />
                  <h3>{word}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="site-shell site-about-founders" aria-labelledby="site-founders-heading">
          <h2 className="site-section-title" id="site-founders-heading">Our founders</h2>
          {founders.length ? (
            <div className="site-about-founders__grid">
              {founders.map((member) => (
                <article key={member.id}>
                  <Photo src={member.photo_url} />
                  <div>
                    <h3>{member.name}</h3>
                    <p className="site-about-founders__role">{member.designation || (member.role === "founder" ? "Founder" : "Co-Founder")}</p>
                    {member.description && <p>{member.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            team.isPending ? <HealLoader label="Loading founders" /> : <p role="status">{team.isError ? "Unable to load founders. Please try again later." : "Founder information will be available soon."}</p>
          )}
        </section>
        <GetInvolved />
    </SiteFrame>
  );
}
