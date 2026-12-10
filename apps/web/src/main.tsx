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
});
