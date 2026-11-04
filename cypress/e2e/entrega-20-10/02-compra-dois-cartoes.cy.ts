/// <reference types="cypress" />
import {
  prepareCustomer, loginAs, goToCheckout, selectCard, cardAmount, addNewCard, finishOrder,
  GATSBY, VERITY, PEQUENO_PRINCIPE, MASTERCARD, ELO, type Scenario,
} from "./helpers";

// Roteiro 2 - Compra com dois ou mais cartões e tentativa de pagar menos de R$ 10,00 em um deles
// RF0036, RN0034
describe("2. Compra com dois cartões", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 2", scenario);
  });

  it("Paga a compra com dois cartões, cada um com R$ 10,00 ou mais", () => {
    loginAs(scenario.customer!);
    cy.addBookToCart(GATSBY.title, 2);
    cy.addBookToCart(VERITY.title, 2); // R$ 137,80 + frete R$ 17,20 = R$ 155,00
    goToCheckout();

    cy.contains("R$ 155,00").should("be.visible");
    selectCard("Visa **** 1111");
    cardAmount("Visa", "1111").clear().type("100");
    addNewCard(MASTERCARD);
    cardAmount("Mastercard", "4444").should("have.value", "55,00");
    cy.screenshot("02-dois-cartoes");
    cy.readingPause();

    finishOrder();
  });

  it("RN0034 - bloqueia o pagamento de menos de R$ 10,00 em um dos cartões", () => {
    loginAs(scenario.customer!);
    cy.addBookToCart(PEQUENO_PRINCIPE.title, 1); // R$ 19,50 + frete R$ 11,00 = R$ 30,50
    goToCheckout();

    selectCard("Visa **** 1111");
    cardAmount("Visa", "1111").clear().type("25");
    addNewCard(ELO);
    cardAmount("Elo", "7013").should("have.value", "5,50");

    cy.contains("button", "Finalizar pedido").click();
    cy.contains("O valor mínimo por cartão é R$ 10,00.").should("be.visible");
    cy.screenshot("02-cartao-abaixo-de-10-bloqueado");
    cy.readingPause();
    cy.contains("h1", "realizado!").should("not.exist");
  });
});
