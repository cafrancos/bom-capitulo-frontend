/// <reference types="cypress" />
import { prepareCustomer, loginAs, goToCheckout, selectCard, cardAmount, finishOrder, apiUrl, GATSBY, type Scenario } from "./helpers";

// Roteiro 1 - Compra aprovada com um cartão
// RF0033 a RF0038, RN0037/RN0038 (validação pelo sistema), RF0053/RN0028 (baixa no estoque), RNF0011, RNF0012
describe("1. Compra aprovada com um cartão", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 1", scenario);
  });

  it("Finaliza a compra, o sistema aprova o pagamento e dá baixa no estoque", () => {
    cy.settlePendingOrders(GATSBY.bookId);
    cy.stockOf(GATSBY.bookId).then((before) => {
      loginAs(scenario.customer!);
      cy.addBookToCart(GATSBY.title, 1);
      goToCheckout();

      // RF0034/RF0035 - frete pelo endereço cadastrado; RF0036 - cartão cadastrado
      cy.contains("Frete para São Paulo").should("contain", "R$ 12,00");
      selectCard("Visa **** 1111");
      cardAmount("Visa", "1111").should("have.value", "44,50");
      cy.screenshot("01-checkout-um-cartao");
      cy.readingPause();

      // RF0038 - compra finalizada EM PROCESSAMENTO; itens bloqueados, ainda sem baixa no estoque
      finishOrder();
      cy.screenshot("01-compra-em-processamento");
      cy.readingPause();
      cy.stockOf(GATSBY.bookId).should((processing) => {
        expect(processing.quantity).to.eq(before.quantity);
        expect(processing.blocked).to.be.at.least(1);
      });

      // RN0037/RN0038 - o sistema valida o pagamento e aprova
      cy.setSettings({ paymentValidationDelaySeconds: 2 });
      cy.lastOrderId(scenario.customer!.id).then((orderId) => {
        cy.waitForOrderStatus(orderId, "APPROVED");

        // RF0053/RN0028 - baixa no estoque somente após a aprovação
        cy.stockOf(GATSBY.bookId).its("quantity").should("eq", before.quantity - 1);

        cy.contains("a", "Ver meus pedidos").click();
        cy.contains('[class*="orderCard"]', `Pedido #${orderId}`).should("contain", "Aprovada");
        cy.screenshot("01-compra-aprovada");
        cy.readingPause();

        // RNF0012 - log de transação: inclusão pelo cliente e aprovação pelo sistema
        cy.request(apiUrl(`/admin/transaction-logs?entity=orders&entityId=${orderId}`)).its("body")
          .should((logs: { user: string; operation: string }[]) => {
            expect(logs.map(log => `${log.user} ${log.operation}`)).to.include.members([
              `cliente #${scenario.customer!.id} INSERT`,
              "sistema UPDATE",
            ]);
          });

        // RNF0011 - consulta de pedidos em até 1 segundo
        cy.request(apiUrl(`/customers/${scenario.customer!.id}/orders`)).its("duration").should("be.lessThan", 1000);
      });
    });
  });
});
