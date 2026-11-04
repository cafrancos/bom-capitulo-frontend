/// <reference types="cypress" />
import { openChart, setPeriod, selectCategories, expectedSales, expectTable, screenshotChart, SEED_PERIOD } from "./helpers";

// Roteiro 4 - Alterar a data de início ou de fim gera um novo resultado no gráfico (RF0055)
describe("4. Alteração do período", () => {
  const categories = ["Ficção", "Suspense"];

  it("Mudar a data de início e depois a de fim atualiza meses e valores", () => {
    openChart();
    setPeriod(SEED_PERIOD.start, SEED_PERIOD.end);
    selectCategories(categories);
    expectedSales(SEED_PERIOD.start, SEED_PERIOD.end, categories).then(expectTable);
    screenshotChart("04-1-jan-a-jun-2026");

    // nova data de início: março
    cy.get("#chart-start").clear().type("2026-03-01");
    cy.get('[data-testid="sales-table"] tbody tr[data-month]').first().should("have.attr", "data-month", "2026-03");
    expectedSales("2026-03-01", SEED_PERIOD.end, categories).then(expectTable);
    screenshotChart("04-2-mar-a-jun-2026");

    // nova data de fim: abril
    cy.get("#chart-end").clear().type("2026-04-30");
    expectedSales("2026-03-01", "2026-04-30", categories).then(expectTable);
    screenshotChart("04-3-mar-a-abr-2026");
  });

  it("RF0056 - a data de fim não pode ser anterior à de início", () => {
    openChart();
    setPeriod("2026-05-01", "2026-04-01");

    cy.contains('[role="alert"]', "A data de fim não pode ser anterior à data de início").should("be.visible");
    cy.get('[data-testid="sales-table"]').should("not.exist");
  });
});
