/// <reference types="cypress" />
import type { SeededCustomer, SeededOrder } from "../../support/commands";

// Devolução: troca de toda a compra (RN0041) — a compra acompanha os status da troca
describe("Devolução", () => {
  let customer: SeededCustomer;
  let order: SeededOrder;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Devolucao UI" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id, { identifierName: "Entrega" }).then((address) => {
        cy.seedCreditCard(seeded.id, { brand: "Visa", cardNumber: "4111111111111111" }).then((card) => {
          cy.seedOrder(seeded.id, { addressId: address.id, creditCardId: card.id }).then((seededOrder) => {
            order = seededOrder;
            cy.advanceOrder(seededOrder.id, "DELIVERED");
          });
        });
      });
    });
  });

  function loginAsCustomer() {
    cy.loginAndOpenCatalog(customer);
  }

  function orderStatusInApi() {
    return cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/orders/${order.id}`).its("body.status");
  }

  // RF0041 / RN0041 - troca de toda a compra: a compra fica EM TROCA
  describe("1. Solicitação de devolução pelo cliente", () => {

    it("Devolver a compra inteira", () => {
      loginAsCustomer();
      cy.visit(`/pedido/${order.id}`);

      cy.get('textarea[placeholder="Motivo da troca (opcional)"]').type("Desisti da compra");
      cy.screenshot("devolucao-solicitacao");
      cy.readingPause();
      cy.contains("button", "Devolver compra inteira").click();

      cy.contains(/Devolução #\d+ solicitada\./).should("be.visible");
      cy.get('[class*="orderHeader"]').first().should("contain", "Em Troca");
      cy.contains('[class*="exchangeCard"]', "Devolução #").within(() => {
        cy.contains("Em Troca").should("be.visible");
        cy.contains("The Great Gatsby × 2, Verity × 1 — R$ 101,40").should("be.visible");
      });
      // Compra em troca não aceita nova solicitação (RN0043)
      cy.contains("Solicitar troca").should("not.exist");
      cy.screenshot("devolucao-solicitada");
      cy.readingPause();

      orderStatusInApi().should("eq", "IN_EXCHANGE");
    });
  });

  // RF0042 / RF0044 / RN0042 - autorização e recebimento: a compra fica TROCADO
  describe("2. Autorização e recebimento da devolução pelo administrador", () => {

    it("A compra acompanha a devolução até TROCADO", () => {
      cy.seedExchange(customer.id, order.id, { reason: "Desisti da compra" }).then((exchangeId) => {
        cy.openAdminTab("Trocas");
        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("Devolução da compra inteira").should("be.visible");
          cy.contains("⟲ The Great Gatsby — Qtd: 2 — R$ 65,00").should("be.visible");
          cy.contains("⟲ Verity — Qtd: 1 — R$ 36,40").should("be.visible");
          cy.contains("Valor do cupom de troca: R$ 101,40").should("be.visible");
        });
        cy.adminExchangeCard(exchangeId).screenshotCard("devolucao-admin-pendente");
        cy.readingPause();
        cy.adminExchangeCard(exchangeId).contains("button", "Autorizar troca").click();
        cy.confirmAdminAction();
        cy.contains("button", "ok").click();
        orderStatusInApi().should("eq", "EXCHANGE_AUTHORIZED");

        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("button", "Confirmar recebimento dos itens").click();
        });
        cy.confirmItemsReceived(false);
        cy.contains("h3", "Troca concluída").should("be.visible");
        cy.contains("button", "ok").click();

        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("Trocado").should("be.visible");
          cy.contains("Itens não retornaram ao estoque").should("be.visible");
        });
        cy.adminExchangeCard(exchangeId).screenshotCard("devolucao-concluida-admin");
        cy.readingPause();
        orderStatusInApi().should("eq", "EXCHANGED");

        // O cliente vê a compra como TROCADO
        loginAsCustomer();
        cy.visit("/meus-pedidos");
        cy.contains('[class*="orderCard"]', `Pedido #${order.id}`).should("contain", "Trocado");
        cy.screenshot("devolucao-concluida-cliente");
        cy.readingPause();
      });
    });
  });
});
