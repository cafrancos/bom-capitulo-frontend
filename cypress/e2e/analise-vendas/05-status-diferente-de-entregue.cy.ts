/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";
import { openChart, setPeriod, selectCategories, expectedSales, expectTable, screenshotChart, currentMonthPeriod, formatMoney } from "./helpers";

// Roteiro 5 - Compra com status diferente de ENTREGUE não é contabilizada no gráfico
describe("5. Compra não ENTREGUE fica fora do gráfico", () => {
  let customer: SeededCustomer;
  let addressId: number;
  let cardId: number;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Análise 5" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id).then((address) => { addressId = address.id; });
      cy.seedCreditCard(seeded.id).then((card) => { cardId = card.id; });
    });
  });

  it("Uma compra EM TRANSPORTE no mês não altera o valor do mês", () => {
    const period = currentMonthPeriod();
    const cell = `[data-testid="sales-table"] tr[data-month="${period.monthKey}"] td[data-category="Ficção"]`;

    openChart();
    setPeriod(period.start, period.end);
    selectCategories(["Ficção"]);
    cy.get(cell).invoke("text").then((before) => {
      // Compra com 2 The Great Gatsby (Ficção, R$ 65,00), aprovada e despachada, mas não entregue
      cy.seedOrder(customer.id, { addressId, creditCardId: cardId }).then((order) => {
        cy.advanceOrder(order.id, "IN_TRANSIT");

        openChart();
        setPeriod(period.start, period.end);
        selectCategories(["Ficção"]);
        cy.get(cell).should("have.text", before);
        // e o valor continua sendo a soma só das compras ENTREGUE
        expectedSales(period.start, period.end, ["Ficção"]).then((expected) => {
          expectTable(expected);
          cy.get(cell).should("have.text", formatMoney(expected.values["Ficção"][0]));
        });
        screenshotChart("05-compra-em-transporte-nao-contabilizada");
      });
    });
  });
});
