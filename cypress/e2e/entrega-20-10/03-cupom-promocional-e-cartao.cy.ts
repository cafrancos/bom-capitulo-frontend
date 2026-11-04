/// <reference types="cypress" />
import { prepareCustomer, loginAs, goToCheckout, selectCard, cardAmount, finishOrder, PEQUENO_PRINCIPE, type Scenario } from "./helpers";

// Roteiro 3 - Compra com cupom promocional e cartão, com menos de R$ 10,00 no cartão (permitido)
// RF0037, RN0033, RN0035
describe("3. Cupom promocional e cartão com menos de R$ 10,00", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 3", scenario);
  });

  it("RN0035 - com cupom, o restante abaixo de R$ 10,00 é pago em um único cartão", () => {
    loginAs(scenario.customer!);
    cy.addBookToCart(PEQUENO_PRINCIPE.title, 1); // R$ 19,50 + frete R$ 11,00 = R$ 30,50
    goToCheckout();

    // Cupom promocional de R$ 30,00: restam R$ 0,50 para o cartão
    cy.get('input[placeholder="Código do cupom promocional"]').type("PROMO30");
    cy.contains("button", "Aplicar").click();
    cy.contains("PROMO30 — R$ 30,00").should("be.visible");

    selectCard("Visa **** 1111");
    cardAmount("Visa", "1111").should("have.value", "0,50");
    cy.screenshot("03-cupom-promocional-cartao-abaixo-de-10");
    cy.readingPause();

    finishOrder();

    cy.contains("a", "Ver meus pedidos").click();
    cy.contains("Ver detalhes").click();
    cy.contains("Cupom promocional PROMO30 — R$ 30,00").should("be.visible");
    cy.contains("Cartão Visa **** 1111 — R$ 0,50").should("be.visible");
    cy.screenshot("03-pedido-pago-com-cupom-e-cartao");
    cy.readingPause();
  });
});
