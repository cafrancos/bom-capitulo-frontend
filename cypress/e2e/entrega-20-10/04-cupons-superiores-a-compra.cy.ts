/// <reference types="cypress" />
import {
  prepareCustomer, loginAs, goToCheckout, finishOrder, selectExchangeCoupon, apiUrl, PEQUENO_PRINCIPE, type Scenario,
} from "./helpers";

// Roteiro 4 - Compra paga com cupons de troca de valor superior ao da compra, com emissão do cupom de diferença
// RF0037, RN0036
describe("4. Cupons de troca superiores ao valor da compra", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 4", scenario);
  });

  it("RN0036 - emite um cupom de troca com a diferença", () => {
    cy.seedExchangeCoupon(scenario.customer!.id, 20).then((coupon20) => {
      cy.seedExchangeCoupon(scenario.customer!.id, 15).then((coupon15) => {
        loginAs(scenario.customer!);
        cy.addBookToCart(PEQUENO_PRINCIPE.title, 1); // total R$ 30,50
        goToCheckout();

        // R$ 20,00 + R$ 15,00 = R$ 35,00: os dois cupons são necessários e sobram R$ 4,50
        selectExchangeCoupon(coupon20);
        selectExchangeCoupon(coupon15);
        cy.contains("A pagar com cartões").parent().should("contain", "R$ 0,00");
        cy.screenshot("04-cupons-superiores-a-compra");
        cy.readingPause();

        finishOrder();
        cy.contains("Geramos um cupom de troca com a diferença").should("contain", "R$ 4,50");
        cy.screenshot("04-cupom-de-diferenca-emitido");
        cy.readingPause();

        // Os cupons usados foram consumidos e o cupom da diferença está disponível
        cy.request(apiUrl(`/customers/${scenario.customer!.id}/coupons`)).its("body")
          .should((coupons: { code: string; value: number }[]) => {
            expect(coupons.some(c => c.code === coupon20 || c.code === coupon15)).to.eq(false);
            expect(coupons.some(c => c.value === 4.5)).to.eq(true);
          });
      });
    });
  });
});
