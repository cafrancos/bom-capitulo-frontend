import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173",
    expose: {
      apiUrl: "http://localhost:3000",
    },
    setupNodeEvents() {
      // implement node event listeners here
    },
  },
});
