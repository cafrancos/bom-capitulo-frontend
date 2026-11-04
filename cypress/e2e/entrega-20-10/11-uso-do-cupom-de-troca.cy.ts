/// <reference types="cypress" />
import {
  prepareCustomer, loginAs, deliveredOrder, goToCheckout, selectCard, cardAmount, finishOrder, selectExchangeCoupon,
  apiUrl, GATSBY, type Scenario,
} from "./helpers";

// Roteiro 11 - Uso do cupom de troca gerado em uma nova compra
// RF0045, RF0037
describe("11. Uso do cupom de troca em uma nova compra", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 11", scenario);
  });

  it("O cupom gerado pela troca paga parte da nova compra e é consumido", () => {
    // Arranjo: troca de 1 The Great Gatsby concluída, gerando cupom de R$ 32,50
    deliveredOrder(scenario).then((orderId) => {
      cy.seedExchange(scenario.customer!.id, orderId, { items: [{ bookId: GATSBY.bookId, quantity: 1 }] })
        .then((exchangeId) => {
          cy.authorizeExchange(exchangeId);
          cy.request("PATCH", apiUrl(`/admin/exchanges/${exchangeId}/receive`), { returnToStock: true })
            .its("body.generatedCoupon.code")
            .then((couponCode: string) => {
              loginAs(scenario.customer!);
              cy.addBookToCart(GATSBY.title, 1); // R$ 32,50 + frete R$ 12,00 = R$ 44,50
              goToCheckout();

              selectExchangeCoupon(couponCode);
              selectCard("Visa **** 1111");
              cardAmount("Visa", "1111").should("have.value", "12,00");
              cy.screenshot("11-cupom-de-troca-na-nova-compra");
              cy.readingPause();
              finishOrder();

              cy.contains("a", "Ver meus pedidos").click();
              cy.contains("Ver detalhes").click();
              cy.contains(`Cupom de troca ${couponCode} — R$ 32,50`).should("be.visible");
              cy.contains("Cartão Visa **** 1111 — R$ 12,00").should("be.visible");
              cy.screenshot("11-pedido-pago-com-cupom-de-troca");
              cy.readingPause();

              // Cupom de troca é de uso único
              cy.request(apiUrl(`/customers/${scenario.customer!.id}/coupons`)).its("body")
                .should((coupons: { code: string }[]) => {
                  expect(coupons.some(c => c.code === couponCode)).to.eq(false);
                });
            });
        });
    });
  });
});
