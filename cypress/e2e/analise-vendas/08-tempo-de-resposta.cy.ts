/// <reference types="cypress" />
import { openChart, setPeriod, selectCategories, screenshotChart } from "./helpers";

// Roteiro 8 - Tempo de resposta da consulta de até 1 segundo (RNF0011)
describe("8. Tempo de resposta", () => {
  const ALL_CATEGORIES = ["Autoajuda", "Clássico", "Ficção", "Finanças", "Suspense"];

  it("A consulta na tela responde em até 1 segundo", () => {
    openChart();
    setPeriod("2025-11-01", "2026-10-31");
    selectCategories(ALL_CATEGORIES);

    cy.contains('[data-testid="response-time"]', /Consulta respondida em \d+ ms/).invoke("text").then((text) => {
      const ms = Number(/(\d+) ms/.exec(text)![1]);
      expect(ms).to.be.lessThan(1000);
    });
    screenshotChart("08-tempo-de-resposta");
  });

  it("A consulta mais pesada (24 meses, todas as categorias) responde em até 1 segundo na API", () => {
    cy.adminToken().then((token) => {
      cy.request({
        url: `${Cypress.expose("apiUrl")}/admin/analytics/sales-history`,
        qs: { start: "2024-11-01", end: "2026-10-31", categories: ALL_CATEGORIES.join(",") },
        headers: { Authorization: `Bearer ${token}` },
      }).then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.months).to.have.length(24);
        expect(response.duration).to.be.lessThan(1000);
      });
    });
  });
});
