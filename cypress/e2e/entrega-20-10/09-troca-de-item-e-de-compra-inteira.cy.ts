/// <reference types="cypress" />
import { prepareCustomer, loginAs, deliveredOrder, type Scenario } from "./helpers";

// Roteiro 9 - Troca de um item de um pedido e troca de uma compra inteira
// RF0041, RN0041, RN0043
describe("9. Troca de um item e troca da compra inteira", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 9", scenario);
  });

  it("Troca de um item: gera o pedido de troca EM TROCA e a compra continua ENTREGUE", () => {
    deliveredOrder(scenario).then((orderId) => {
      loginAs(scenario.customer!);
      cy.visit("/meus-pedidos");
      cy.contains(`Pedido #${orderId}`).click();

      cy.get('select[aria-label="Quantidade de The Great Gatsby para troca"]').select("1");
      cy.get('textarea[placeholder="Motivo da troca (opcional)"]').type("Capa danificada");
      cy.screenshot("09-troca-de-um-item");
      cy.readingPause();
      cy.contains("button", "Trocar itens selecionados").click();

      cy.contains(/Troca #\d+ solicitada\./).should("be.visible");
      cy.contains('[class*="exchangeCard"]', "Troca #")
        .should("contain", "Em Troca")
        .and("contain", "The Great Gatsby × 1");
      cy.get('[class*="orderHeader"]').first().should("contain", "Entregue");
      cy.screenshot("09-troca-de-item-solicitada");
      cy.readingPause();
    });
  });

  it("Troca da compra inteira (devolução): a compra fica EM TROCA", () => {
    deliveredOrder(scenario).then((orderId) => {
      loginAs(scenario.customer!);
      cy.visit(`/pedido/${orderId}`);

      cy.get('textarea[placeholder="Motivo da troca (opcional)"]').type("Desisti da compra");
      cy.contains("button", "Devolver compra inteira").click();

      cy.contains(/Devolução #\d+ solicitada\./).should("be.visible");
      cy.get('[class*="orderHeader"]').first().should("contain", "Em Troca");
      cy.contains('[class*="exchangeCard"]', "Devolução #")
        .should("contain", "The Great Gatsby × 2, Verity × 1");
      cy.contains("Solicitar troca").should("not.exist");
      cy.screenshot("09-troca-da-compra-inteira");
      cy.readingPause();
    });
  });
});
