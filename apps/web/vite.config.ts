import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import release from "./release.json";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Resolve only public build metadata. No environment dump or credentials enter the bundle.
function revision() {
  const provided = process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA;
  if (provided && /^[a-f0-9]{7,40}$/i.test(provided)) return provided.slice(0,12);
  try {
    const sha = execFileSync("git", ["rev-parse", "--short=12", "HEAD"], { encoding:"utf8", stdio:["ignore","pipe","ignore"] }).trim();
    const dirty = execFileSync("git", ["status","--porcelain","--untracked-files=no"], { encoding:"utf8", stdio:["ignore","pipe","ignore"] }).trim();
    return /^[a-f0-9]{7,12}$/i.test(sha) ? sha + (dirty ? "-dirty" : "") : "unidentified";
  } catch { return "unidentified"; }
}
const hosting = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8")) as {headers:{source:string;headers:{key:string;value:string}[]}[]};
const securityHeaders = Object.fromEntries(hosting.headers[0]!.headers.map(h=>[h.key,h.value]));
const routeHeaders = new Map(hosting.headers.slice(1).map(rule => [rule.source, rule.headers]));

export default defineConfig(({command}) => ({
  define: { __SWADHAN_BUILD__: JSON.stringify({ ...release, revision: command==="serve"?"dev":revision(), builtAt: command==="serve"?null:new Date().toISOString() }) },
  preview: { headers: securityHeaders },
  plugins: [
    {
      name: "swadhan-preview-cache-headers",
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          const path = request.url?.split("?")[0] ?? "/";
          for (const header of routeHeaders.get(path) ?? []) response.setHeader(header.key, header.value);
          next();
        });
      },
    },
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["icon.svg"],
      workbox: { globPatterns: ["**/*.{js,css,html,svg,woff2}"], maximumFileSizeToCacheInBytes: 5_000_000, navigateFallback: "/index.html" },
      manifest: {
        name: "Swadhan",
        short_name: "Swadhan",
        description: "Private, offline-first personal and family wealth management",
        theme_color: "#2f6fed",
        background_color: "#f7fafd",
        display: "standalone",
        start_url: "/",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
      },
    }),
  ],
  server: { port: 5173 },
}));
