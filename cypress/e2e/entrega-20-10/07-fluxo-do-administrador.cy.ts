/// <reference types="cypress" />
import { prepareCustomer, loginAs, type Scenario } from "./helpers";

// Roteiro 7 - Fluxo do administrador: APROVADA, EM TRANSPORTE, ENTREGUE
// RN0038 (aprovação pelo sistema), RF0039/RN0039, RF0040/RN0040
describe("7. Fluxo do administrador", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 7", scenario);
  });

  it("A compra aprovada pelo sistema é despachada e entregue pelo administrador", () => {
    cy.setSettings({ paymentValidationDelaySeconds: 2 });
    cy.then(() => cy.seedOrder(scenario.customer!.id, { addressId: scenario.addressId!, creditCardId: scenario.cardId! }))
      .then((order) => {
        // APROVADA pelo sistema
        cy.waitForOrderStatus(order.id, "APPROVED");
        cy.openAdminTab("Pedidos");
        cy.adminOrderCard(order.id).should("contain", "Aprovada").screenshotCard("07-aprovada");
        cy.readingPause();

        // RF0039/RN0039 - o administrador despacha: EM TRANSPORTE
        cy.adminOrderCard(order.id).contains("button", "Despachar para entrega").click();
        cy.confirmAdminAction();
        cy.contains("h3", "Status atualizado").should("be.visible");
        cy.adminOrderCard(order.id).should("contain", "Em Transporte").screenshotCard("07-em-transporte");
        cy.readingPause();
        cy.contains("button", "ok").click();

        // RF0040/RN0040 - o administrador confirma a entrega: ENTREGUE
        cy.adminOrderCard(order.id).contains("button", "Confirmar entrega").click();
        cy.confirmAdminAction();
        cy.adminOrderCard(order.id).should("contain", "Entregue").screenshotCard("07-entregue");
        cy.readingPause();
        cy.contains("button", "ok").click();

        // O cliente acompanha o status nos seus pedidos
        loginAs(scenario.customer!);
        cy.visit("/meus-pedidos");
        cy.contains('[class*="orderCard"]', `Pedido #${order.id}`).should("contain", "Entregue");
        cy.screenshot("07-cliente-ve-entregue");
        cy.readingPause();
      });
  });
});
