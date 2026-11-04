/// <reference types="cypress" />
import { openChart, setPeriod, selectCategories, expectedSales, expectTable, screenshotChart, SEED_PERIOD } from "./helpers";

// Roteiro 2 - Comparação entre duas ou mais categorias no período (RF0055)
describe("2. Comparação entre categorias", () => {

  it("Compara Ficção, Suspense e Clássico no mesmo gráfico", () => {
    const categories = ["Ficção", "Suspense", "Clássico"];
    openChart();
    setPeriod(SEED_PERIOD.start, SEED_PERIOD.end);
    selectCategories(categories);

    // uma coluna por categoria na tabela e uma linha por categoria no gráfico (legenda)
    cy.get('[data-testid="sales-table"] thead th').should("have.length", categories.length + 1).then((headers) => {
      expect([...headers].slice(1).map(header => header.textContent)).to.have.members(categories);
    });
    for (const category of categories) {
      cy.get('[data-testid="sales-chart"] svg').should("contain.text", category);
    }
    expectedSales(SEED_PERIOD.start, SEED_PERIOD.end, categories).then(expectTable);
    screenshotChart("02-comparacao-ficcao-suspense-classico");
  });
});
