import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "./library.css";
import { hidePageLoader, PageReady, watchNavigation } from "./components/Loader";

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

const pages = {
  "/collaborators": async () => (await import("./Collaborators")).Collaborators,
  "/testimonials": async () => (await import("./Testimonials")).Testimonials,
  "/internship": async () => (await import("./Internship")).Internship,
  "/about": async () => (await import("./About")).About,
  "/alumni": async () => (await import("./Alumni")).Alumni,
  "/team": async () => (await import("./Team")).Team,
};

async function renderPage() {
  const path = window.location.pathname.replace(/\/$/, "");
  const section = path.split("/")[1];
  const loadPage = ["publications", "authors", "gallery", "activities", "chapters", "contact"].includes(section)
    ? async () => (await import("./Library")).Library
    : pages[path as keyof typeof pages];
  const Page = loadPage ? await loadPage() : (await import("./Home")).Home;
  createRoot(document.getElementById("heal-site")!).render(
    <QueryClientProvider client={client}>
      <Page />
      <PageReady client={client} />
    </QueryClientProvider>,
  );
}

watchNavigation();
void renderPage().catch((error) => {
  hidePageLoader();
  throw error;
});
