import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173",
    expose: {
      apiUrl: "http://localhost:3000",
      // Pausa entre passos para acompanhar a suíte rodando ao vivo (apresentação).
      // Ajuste esse único valor para mudar o ritmo em todos os specs de interface.
      readingPauseMs: 10000,
    },
    setupNodeEvents() {
      // implement node event listeners here
    },
  },
});
