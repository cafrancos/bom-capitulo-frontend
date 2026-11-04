/// <reference types="cypress" />
import { openChart, setPeriod, selectCategories, screenshotChart, SEED_PERIOD } from "./helpers";

// Roteiro 3 - Resultado em gráfico de linhas, com valores em reais agrupados por mês (RNF0043)
describe("3. Gráfico de linhas", () => {

  it("Mostra uma linha por categoria, eixo de meses e eixo de valores em reais", () => {
    openChart();
    setPeriod(SEED_PERIOD.start, SEED_PERIOD.end);
    selectCategories(["Ficção", "Suspense"]);

    const chart = '[data-testid="sales-chart"] svg';
    cy.get(chart).should("contain.text", "Vendas mensais por categoria (R$)");
    // eixo horizontal: meses do período (mês/ano)
    cy.get(chart).should("contain.text", "Mês/ano");
    for (const month of ["jan/2026", "mar/2026", "jun/2026"]) {
      cy.get(chart).should("contain.text", month);
    }
    // eixo vertical: valores em reais
    cy.get(chart).should("contain.text", "Vendas (R$)");
    cy.get(`${chart} text`).then((texts) => {
      expect([...texts].some(text => /^R\$\s?\d/.test(text.textContent ?? ""))).to.eq(true);
    });
    // legenda com as categorias e as linhas desenhadas
    cy.get(chart).should("contain.text", "Ficção").and("contain.text", "Suspense");
    cy.get(`${chart} path`).should("have.length.at.least", 2);

    // a tabela abaixo mostra os mesmos valores mês a mês
    cy.get('[data-testid="sales-table"] tr[data-month="2026-01"] td').first().should("have.text", "jan/2026");
    screenshotChart("03-grafico-de-linhas");
  });
});
