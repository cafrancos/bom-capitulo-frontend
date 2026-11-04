/// <reference types="cypress" />
import { openChart, setPeriod, selectCategories, expectedSales, expectTable, screenshotChart, SEED_PERIOD } from "./helpers";

// Roteiro 1 - Consulta de uma categoria em um período válido, com valores mensais iguais
// à soma das vendas ENTREGUE registradas na base (RF0055)
describe("1. Consulta de uma categoria", () => {

  it("Os valores mensais de Ficção são a soma das vendas ENTREGUE no período", () => {
    openChart();
    setPeriod(SEED_PERIOD.start, SEED_PERIOD.end);
    selectCategories(["Ficção"]);

    cy.get('[data-testid="sales-table"] thead th').should("have.length", 2).last().should("have.text", "Ficção");
    expectedSales(SEED_PERIOD.start, SEED_PERIOD.end, ["Ficção"]).then((expected) => {
      expectTable(expected);
      // há vendas no período (a massa de dados foi carregada)
      expect(expected.values["Ficção"].some(value => value > 0)).to.eq(true);
    });
    screenshotChart("01-ficcao-jan-a-jun-2026");
  });
});
