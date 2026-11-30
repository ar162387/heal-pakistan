import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRoot } from "react-dom/client";
import "./styles.css";

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

const pages = {
  "/v2/about": async () => (await import("./About")).About,
  "/v2/alumni": async () => (await import("./Alumni")).Alumni,
  "/v2/team": async () => (await import("./Team")).Team,
};

async function renderPage() {
  const path = window.location.pathname.replace(/\/$/, "");
  const loadPage = pages[path as keyof typeof pages];
  const Page = loadPage ? await loadPage() : (await import("./Home")).Home;
  createRoot(document.getElementById("heal-v2")!).render(
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>,
  );
}

void renderPage();
