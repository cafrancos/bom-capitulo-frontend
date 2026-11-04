/// <reference types="cypress" />
import {
  prepareCustomer, loginAs, goToCheckout, selectCard, cardAmount, finishOrder, showStock, PEQUENO_PRINCIPE, type Scenario,
} from "./helpers";

// Roteiro 5 - Compra REPROVADA, com itens desbloqueados e sem baixa de estoque
// RN0037/RN0038 (operadora simulada recusa cartões com final 0000), RN0028, RF0053
describe("5. Compra reprovada", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 5", scenario);
    cy.then(() => cy.seedCreditCard(scenario.customer!.id, { brand: "Visa", cardNumber: "4111222233330000" }));
  });

  it("RN0028 - a compra reprovada libera os itens bloqueados e não dá baixa no estoque", () => {
    cy.settlePendingOrders(PEQUENO_PRINCIPE.bookId);
    cy.stockOf(PEQUENO_PRINCIPE.bookId).then((before) => {
      // 1) Estoque antes da compra
      showStock(PEQUENO_PRINCIPE, { quantity: before.quantity, reserved: 0, blocked: 0, available: before.available }, "05-1-estoque-antes-da-compra");

      loginAs(scenario.customer!);
      cy.addBookToCart(PEQUENO_PRINCIPE.title, 2);
      goToCheckout();
      selectCard("Visa **** 0000");
      cardAmount("Visa", "0000").invoke("val").should("not.be.empty");
      cy.screenshot("05-2-checkout-cartao-recusado");
      cy.readingPause();
      finishOrder();

      // 2) EM PROCESSAMENTO: os 2 itens ficam bloqueados pela compra, sem baixa no estoque físico
      showStock(
        PEQUENO_PRINCIPE,
        { quantity: before.quantity, reserved: 0, blocked: 2, available: before.available - 2 },
        "05-3-itens-bloqueados-em-processamento",
      );

      // RN0038 - o sistema valida e a operadora (simulada) recusa o cartão: REPROVADA
      cy.setSettings({ paymentValidationDelaySeconds: 2 });
      cy.lastOrderId(scenario.customer!.id).then((orderId) => {
        cy.waitForOrderStatus(orderId, "REJECTED");

        // 3) RN0028 - itens desbloqueados e mantidos em estoque; RF0053 - sem baixa no estoque físico
        showStock(
          PEQUENO_PRINCIPE,
          { quantity: before.quantity, reserved: 0, blocked: 0, available: before.available },
          "05-4-itens-desbloqueados-sem-baixa",
        );

        loginAs(scenario.customer!);
        cy.visit(`/pedido/${orderId}`);
        cy.contains("Reprovada").should("be.visible");
        cy.contains("Pagamento reprovado: Cartão final 0000 recusado pela operadora").should("be.visible");
        cy.screenshot("05-5-compra-reprovada");
        cy.readingPause();
      });
    });
  });
});
