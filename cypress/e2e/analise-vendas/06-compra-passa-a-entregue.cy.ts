/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";
import { openChart, setPeriod, selectCategories, screenshotChart, currentMonthPeriod, formatMoney } from "./helpers";

// Roteiro 6 - Compra que passa a ENTREGUE dentro do período é refletida na consulta seguinte
describe("6. Compra que passa a ENTREGUE", () => {
  let customer: SeededCustomer;
  let addressId: number;
  let cardId: number;

  beforeEach(() => {
    // O mês atual começa zerado: apaga as compras ENTREGUE deste mês feitas por testes anteriores
    cy.task("clearCurrentMonthTestSales");
    cy.seedCustomer({ name: "Cliente Análise 6" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id).then((address) => { addressId = address.id; });
      cy.seedCreditCard(seeded.id).then((card) => { cardId = card.id; });
    });
  });

  // Valor da célula "R$ 1.234,50" em número
  const toNumber = (text: string) => Number(text.replace("R$", "").trim().replace(/\./g, "").replace(",", "."));

  it("Ao confirmar a entrega, o valor do mês aumenta com os itens da compra", () => {
    const period = currentMonthPeriod();
    const ficcao = `[data-testid="sales-table"] tr[data-month="${period.monthKey}"] td[data-category="Ficção"]`;
    const suspense = `[data-testid="sales-table"] tr[data-month="${period.monthKey}"] td[data-category="Suspense"]`;

    // Compra com 2 The Great Gatsby (Ficção, R$ 65,00) + 1 Verity (Suspense, R$ 36,40), ainda EM TRANSPORTE
    cy.seedOrder(customer.id, { addressId, creditCardId: cardId }).then((order) => {
      cy.advanceOrder(order.id, "IN_TRANSIT");

      openChart();
      setPeriod(period.start, period.end);
      selectCategories(["Ficção", "Suspense"]);
      cy.get(ficcao).invoke("text").then((ficcaoBefore) => {
        cy.get(suspense).invoke("text").then((suspenseBefore) => {
          // Sem vendas entregues no mês, os dois valores ficam em R$ 0,00
          cy.log(`Antes da entrega: Ficção ${ficcaoBefore} | Suspense ${suspenseBefore}`);
          screenshotChart("06-1-antes-da-entrega");

          // O administrador confirma a entrega: a compra passa a ENTREGUE
          cy.openAdminTab("Pedidos");
          cy.adminOrderCard(order.id).contains("button", "Confirmar entrega").click();
          cy.confirmAdminAction();
          cy.adminOrderCard(order.id).should("contain", "Entregue");
          cy.contains("button", "ok").click();

          // Consulta seguinte já inclui a compra
          openChart();
          setPeriod(period.start, period.end);
          selectCategories(["Ficção", "Suspense"]);
          cy.get(ficcao).should("have.text", formatMoney(toNumber(ficcaoBefore) + 65));
          cy.get(suspense).should("have.text", formatMoney(Math.round((toNumber(suspenseBefore) + 36.4) * 100) / 100));
          screenshotChart("06-2-depois-da-entrega");
        });
      });
    });
  });
});
