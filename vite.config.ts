import { defineConfig, loadEnv, type Connect, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";
import { readFile } from "node:fs/promises";
import { renderPublic } from "./server/public-pages.mjs";

function publicRoutes(env: Record<string, string>, dev?: ViteDevServer): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (/^\/admin(\/|$)/.test(url.pathname)) {
      req.url = "/admin.html" + url.search;
      return next();
    }
    if (
      /^\/(src|@|node_modules|assets|aroundyou|server)\b|^\/@|\.(js|mjs|css|ts|tsx|webp|png|jpg|svg|ico|woff2|txt|map)$|^\/admin\.html$/.test(
        url.pathname,
      )
    )
      return next();
    try {
      const result = await renderPublic(url, env, async () =>
        dev
          ? dev.transformIndexHtml("/site.html", await readFile("site.html", "utf8"))
          : readFile("dist/site.html", "utf8"),
      );
      res.writeHead(result.status, result.headers);
      res.end(result.body);
    } catch (error) {
      console.error(error);
      res.statusCode = 503;
      res.end("Temporarily unavailable. Please try again.");
    }
  };
}
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  return {
    server: { host: "::", port: 8080 },
    plugins: [
      react(),
      {
        name: "public-pages",
        configureServer(server) {
          server.middlewares.use(publicRoutes(env, server));
        },
        configurePreviewServer(server) {
          server.middlewares.use(publicRoutes(env));
        },
      },
    ],
    build: {
      rollupOptions: {
        input: { admin: path.resolve(__dirname, "admin.html"), site: path.resolve(__dirname, "site.html") },
      },
    },
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  };
});
