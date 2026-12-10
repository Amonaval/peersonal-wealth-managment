import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@wealth/ui/src/tokens.css";
import { App } from "./App";
import { initDb } from "./db";
import { registerSW } from "virtual:pwa-register";

registerSW({ immediate: true });

initDb().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}).catch((error: unknown) => {
  const root = document.getElementById("root");
  if (root) root.textContent = "Unable to open local wealth storage. Check browser storage settings before retrying. " + (error instanceof Error ? error.message : "Unknown error");
});
