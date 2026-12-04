/// <reference types="cypress" />
import type { SeededCustomer, SeededOrder } from "../../support/commands";

// Geração de cupons de troca: RF0045 (itens trocados) e RN0036 (cupons acima do valor da compra),
// e uso do cupom gerado em uma nova compra
describe("Geração de cupons", () => {
  let customer: SeededCustomer;
  let addressId: number;
  let creditCardId: number;
  let order: SeededOrder;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Cupons UI" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id, { identifierName: "Entrega", city: "São Paulo", state: "SP" }).then((address) => { addressId = address.id; });
      cy.seedCreditCard(seeded.id, { brand: "Visa", cardNumber: "4111111111111111" }).then((card) => {
        creditCardId = card.id;
        cy.seedOrder(seeded.id, { addressId, creditCardId: card.id }).then((seededOrder) => { order = seededOrder; });
      });
    });
  });

  function loginAsCustomer() {
    cy.loginAndOpenCatalog(customer);
  }

  function customerCoupons() {
    return cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/coupons`).its("body");
  }

  // Troca de 1 The Great Gatsby autorizada e recebida pelo administrador na tela: gera cupom de R$ 32,50
  function receiveExchangeOfOneGatsby() {
    cy.advanceOrder(order.id, "DELIVERED");
    return cy.seedExchange(customer.id, order.id, { items: [{ bookId: 1, quantity: 1 }] }).then((exchangeId) => {
      cy.authorizeExchange(exchangeId);
      cy.openAdminTab("Trocas");
      cy.adminExchangeCard(exchangeId).within(() => {
        cy.contains("button", "Confirmar recebimento dos itens").click();
      });
      cy.confirmItemsReceived(true);
      return cy.wrap(exchangeId);
    });
  }

  // RF0045 - cupom de troca gerado quando o administrador confirma o recebimento dos itens
  describe("1. Cupom de troca gerado no recebimento dos itens trocados", () => {

    it("Gerar o cupom com o valor dos itens e disponibilizá-lo ao cliente", () => {
      receiveExchangeOfOneGatsby().then((exchangeId) => {
        cy.contains("h3", "Troca concluída").should("be.visible");
        cy.contains(/Cupom de troca gerado: TROCA-[0-9A-F]{8} — R\$ 32,50/).should("be.visible");
        cy.adminExchangeCard(exchangeId).should("contain", "Cupom de troca gerado!").screenshotCard("cupom-gerado-admin");
        cy.readingPause();
        cy.contains("button", "ok").click();

        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("Cupom de troca gerado!").should("be.visible");
          cy.contains(/Código: TROCA-[0-9A-F]{8} — Valor: R\$ 32,50/).should("be.visible");
        });

        // O cliente é avisado e vê o cupom na troca
        loginAsCustomer();
        cy.visit("/meus-pedidos");
        cy.contains('[class*="notificationBox"]', /O cupom de troca TROCA-[0-9A-F]{8} de R\$ 32,50 já está disponível/)
          .should("be.visible");
        cy.visit(`/pedido/${order.id}`);
        cy.contains('[class*="exchangeCard"]', `Troca #${exchangeId}`)
          .should("contain", "Trocado")
          .and("contain", "Cupom de troca gerado: TROCA-");
        cy.screenshot("cupom-gerado-cliente");
        cy.readingPause();

        customerCoupons().should((coupons: { code: string; value: number }[]) => {
          expect(coupons.some(coupon => coupon.code.startsWith("TROCA-") && coupon.value === 32.5)).to.eq(true);
        });
      });
    });

    // RF0037 - o cupom gerado paga parte de uma nova compra e é consumido
    it("Usar o cupom gerado em uma nova compra", () => {
      receiveExchangeOfOneGatsby();
      cy.contains("button", "ok").click();

      customerCoupons().then((coupons: { code: string }[]) => {
        const couponCode = coupons[0].code;

        loginAsCustomer();
        cy.addBookToCart("The Great Gatsby", 1); // 32,50 + frete SP 12,00 = 44,50
        cy.contains("a", "Carrinho").click();
        cy.contains("a", "Finalizar compra").click();

        cy.contains("label", couponCode).find('input[type="checkbox"]').check();
        cy.contains("label", "Visa **** 1111").find('input[type="checkbox"]').check();
        cy.get('input[aria-label="Valor no cartão Visa final 1111"]').should("have.value", "12,00");
        cy.screenshot("cupom-gerado-em-nova-compra");
        cy.readingPause();

        cy.contains("button", "Finalizar pedido").click();
        cy.contains("h1", "realizado!").should("be.visible");

        // Cupom de troca é de uso único
        customerCoupons().should((remaining: { code: string }[]) => {
          expect(remaining.some(coupon => coupon.code === couponCode)).to.eq(false);
        });
      });
    });
  });

  // RN0036 - cupom de troca com a diferença quando os cupons superam a compra
  describe("2. Cupom de troca gerado com a diferença dos cupons", () => {

    it("Mostrar ao cliente e ao administrador o cupom gerado com a diferença", () => {
      cy.seedExchangeCoupon(customer.id, 150).then((couponCode) => {
        // Compra de R$ 117,00 paga com cupom de R$ 150,00: diferença de R$ 33,00
        cy.seedOrder(customer.id, { addressId, creditCardId, couponCodes: [couponCode], cardAmount: 0 }).then((paid) => {
          loginAsCustomer();
          cy.visit(`/pedido/${paid.id}`);
          cy.contains(`Cupom de troca ${couponCode} — R$ 117,00`).should("be.visible");
          cy.contains("Cupom de troca gerado com a diferença dos cupons: TROCA-").should("be.visible");
          cy.screenshot("cupom-diferenca-cliente");
          cy.readingPause();

          cy.openAdminTab("Pedidos");
          cy.adminOrderCard(paid.id).within(() => {
            cy.contains("button", "Ver detalhes").click();
            cy.contains("Cupom de troca gerado com a diferença dos cupons: TROCA-").should("be.visible");
          });

          customerCoupons().should((coupons: { value: number }[]) => {
            expect(coupons.some(coupon => coupon.value === 33)).to.eq(true);
          });
        });
      });
    });
  });

  // RN0038 - compra reprovada devolve ao cliente o cupom de troca usado
  describe("3. Cupom devolvido quando a compra é reprovada", () => {

    it("Reprovar a compra e o cupom de troca volta a ficar disponível", () => {
      cy.seedCreditCard(customer.id, { brand: "Visa", cardNumber: "4111222233330000" }).then((declinedCard) => {
        cy.seedExchangeCoupon(customer.id, 20).then((couponCode) => {
          cy.seedOrder(customer.id, {
            addressId, creditCardId: declinedCard.id, couponCodes: [couponCode], cardAmount: 97,
          }).then((rejected) => {
            customerCoupons().should((coupons: { code: string }[]) => {
              expect(coupons.some(coupon => coupon.code === couponCode)).to.eq(false);
            });

            // O sistema reprova a compra (operadora simulada recusa o cartão final 0000), 2 s após a compra
            cy.setSettings({ paymentValidationDelaySeconds: 2 });
            cy.waitForOrderStatus(rejected.id, "REJECTED");
            cy.openAdminTab("Pedidos");
            cy.adminOrderCard(rejected.id).should("contain", "Reprovada").screenshotCard("cupom-devolvido-reprovacao");
            cy.readingPause();

            customerCoupons().should((coupons: { code: string }[]) => {
              expect(coupons.some(coupon => coupon.code === couponCode)).to.eq(true);
            });
          });
        });
      });
    });
  });
});
