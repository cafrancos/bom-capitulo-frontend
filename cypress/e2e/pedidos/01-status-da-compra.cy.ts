/// <reference types="cypress" />
import type { SeededCustomer, SeededOrder } from "../../support/commands";

// Compra após a finalização: validação do pagamento, transporte e entrega
// (a finalização da compra pelo checkout está em create-order.cy.ts)
describe("Status da compra", () => {
  let customer: SeededCustomer;
  let addressId: number;
  let order: SeededOrder;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Compra UI" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id, { identifierName: "Entrega" }).then((address) => { addressId = address.id; });
      cy.seedCreditCard(seeded.id, { brand: "Visa", cardNumber: "4111111111111111" }).then((card) => {
        cy.seedOrder(seeded.id, { addressId, creditCardId: card.id }).then((seededOrder) => { order = seededOrder; });
      });
    });
  });

  function loginAsCustomer() {
    cy.loginAndOpenCatalog(customer);
  }

  function orderStatusInApi() {
    return cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/orders/${order.id}`).its("body.status");
  }

  // RN0037 - o sistema valida a forma de pagamento após a finalização
  // RN0038 - APROVADA quando a validação tem sucesso, REPROVADA caso contrário
  describe("1. Validação do pagamento pelo sistema", () => {

    it("O sistema aprova automaticamente o pagamento de uma compra EM PROCESSAMENTO", () => {
      cy.openAdminTab("Pedidos");
      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Em Processamento").should("be.visible");
        cy.contains("Aguardando a validação automática do pagamento pelo sistema.").should("be.visible");
        cy.contains("button", "Validar pagamento").should("not.exist");
      });
      cy.adminOrderCard(order.id).screenshotCard("compra-aguardando-validacao");
      cy.readingPause();

      // Validação 2 s após a compra (o padrão dos testes é 10 s), para não alongar a espera
      cy.setSettings({ paymentValidationDelaySeconds: 2 });
      cy.waitForOrderStatus(order.id, "APPROVED");
      cy.openAdminTab("Pedidos");
      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Aprovada").should("be.visible");
        cy.contains("button", "Despachar para entrega").should("be.visible");
      });
      cy.adminOrderCard(order.id).screenshotCard("compra-pagamento-aprovado");
      cy.readingPause();
      orderStatusInApi().should("eq", "APPROVED");
    });

    // RN0038 - REPROVADA quando a operadora recusa o cartão (simulação: cartões com final 0000)
    it("O sistema reprova o pagamento quando a operadora recusa o cartão", () => {
      cy.seedCreditCard(customer.id, { brand: "Visa", cardNumber: "4111222233330000" }).then((declinedCard) => {
        cy.seedOrder(customer.id, { addressId, creditCardId: declinedCard.id }).then((rejected) => {
          cy.setSettings({ paymentValidationDelaySeconds: 2 });
          cy.waitForOrderStatus(rejected.id, "REJECTED");

          // Compra reprovada mostra o motivo e não segue para entrega
          cy.openAdminTab("Pedidos");
          cy.adminOrderCard(rejected.id).within(() => {
            cy.contains("Reprovada").should("be.visible");
            cy.contains("Motivo da reprovação: Cartão final 0000 recusado pela operadora").should("be.visible");
            cy.contains("button", "Despachar para entrega").should("not.exist");
          });
          cy.adminOrderCard(rejected.id).screenshotCard("compra-pagamento-reprovado");
          cy.readingPause();

          // O cliente vê a reprovação no detalhe do pedido
          loginAsCustomer();
          cy.visit(`/pedido/${rejected.id}`);
          cy.contains("Reprovada").should("be.visible");
          cy.contains("Pagamento reprovado: Cartão final 0000 recusado pela operadora").should("be.visible");
          cy.screenshot("compra-reprovada-visao-cliente");
          cy.readingPause();
        });
      });
    });
  });

  // RF0039 - despachar compras aprovadas
  // RN0039 - status EM TRANSPORTE
  describe("2. Despacho da compra para entrega", () => {

    it("Despachar uma compra APROVADA", () => {
      cy.advanceOrder(order.id, "APPROVED");

      cy.openAdminTab("Pedidos");
      cy.adminOrderCard(order.id).within(() => {
        cy.contains("button", "Despachar para entrega").click();
      });
      cy.confirmAdminAction();

      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Em Transporte").should("be.visible");
        cy.contains("button", "Confirmar entrega").should("be.visible");
      });
      cy.adminOrderCard(order.id).screenshotCard("compra-em-transporte");
      cy.readingPause();
      orderStatusInApi().should("eq", "IN_TRANSIT");
    });
  });

  // RF0040 - confirmar a entrega
  // RN0040 - status ENTREGUE
  describe("3. Confirmação da entrega", () => {

    it("Confirmar a entrega de uma compra EM TRANSPORTE e o cliente vê ENTREGUE", () => {
      cy.advanceOrder(order.id, "IN_TRANSIT");

      cy.openAdminTab("Pedidos");
      cy.adminOrderCard(order.id).within(() => {
        cy.contains("button", "Confirmar entrega").click();
      });
      cy.confirmAdminAction();

      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Entregue").should("be.visible");
        cy.contains("button", /Validar pagamento|Despachar para entrega|Confirmar entrega/).should("not.exist");
      });
      cy.adminOrderCard(order.id).screenshotCard("compra-entregue-admin");
      cy.readingPause();

      // Status nos pedidos do cliente
      loginAsCustomer();
      cy.visit("/meus-pedidos");
      cy.contains('[class*="orderCard"]', `Pedido #${order.id}`).should("contain", "Entregue");
      cy.screenshot("compra-entregue-cliente");
      cy.readingPause();
    });
  });

  // Consulta de compras pelo administrador
  describe("4. Consulta de compras pelo administrador", () => {

    it("Filtrar as compras por status e ver os detalhes", () => {
      cy.advanceOrder(order.id, "APPROVED");

      cy.openAdminTab("Pedidos");
      cy.intercept("GET", "**/admin/orders?status=APPROVED").as("approvedOrders");
      cy.get('select[aria-label="Filtrar pedidos por status"]').select("Aprovada");
      cy.wait("@approvedOrders");
      cy.adminOrderCard(order.id).should("be.visible");
      cy.get('[class*="orderCard"] [class*="statusBadge"]').each((badge) => {
        expect(badge.text()).to.eq("Aprovada");
      });

      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Cliente: Cliente Compra UI").should("be.visible");
        cy.contains("button", "Ver detalhes").click();
        cy.contains("Cartão Visa **** 1111 — R$ 117,00").should("be.visible");
        cy.contains("Subtotal: R$ 101,40 — Frete: R$ 15,60").should("be.visible");
      });
      cy.adminOrderCard(order.id).screenshotCard("compra-filtro-status");
      cy.readingPause();
    });

    it("Não permitir despachar uma compra que ainda não foi aprovada", () => {
      cy.openAdminTab("Pedidos");
      cy.adminOrderCard(order.id).within(() => {
        cy.contains("Em Processamento").should("be.visible");
        cy.contains("button", "Despachar para entrega").should("not.exist");
        cy.contains("button", "Confirmar entrega").should("not.exist");
      });
    });
  });
});
