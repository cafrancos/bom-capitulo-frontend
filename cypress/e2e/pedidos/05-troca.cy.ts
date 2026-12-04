/// <reference types="cypress" />
import type { SeededCustomer, SeededOrder } from "../../support/commands";

// Troca de itens de uma compra entregue: solicitação pelo cliente,
// autorização e recebimento pelo administrador
describe("Troca", () => {
  let customer: SeededCustomer;
  let addressId: number;
  let creditCardId: number;
  let order: SeededOrder;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Troca UI" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id, { identifierName: "Entrega" }).then((address) => { addressId = address.id; });
      cy.seedCreditCard(seeded.id, { brand: "Visa", cardNumber: "4111111111111111" }).then((card) => {
        creditCardId = card.id;
        cy.seedOrder(seeded.id, { addressId, creditCardId: card.id }).then((seededOrder) => {
          order = seededOrder;
          cy.advanceOrder(seededOrder.id, "DELIVERED");
        });
      });
    });
  });

  function loginAsCustomer() {
    cy.loginAndOpenCatalog(customer);
  }

  function exchangeOneGatsby() {
    return cy.seedExchange(customer.id, order.id, {
      items: [{ bookId: 1, quantity: 1 }], reason: "Capa danificada",
    });
  }

  // RF0041 - o cliente solicita a troca de um item pela visualização das compras
  // RN0041 - o pedido de troca fica EM TROCA
  describe("1. Solicitação de troca pelo cliente", () => {

    it("Solicitar a troca de um item de uma compra ENTREGUE", () => {
      loginAsCustomer();
      cy.visit("/meus-pedidos");
      cy.contains(`Pedido #${order.id}`).click();

      cy.contains("Solicitar troca").should("be.visible");
      cy.get('select[aria-label="Quantidade de The Great Gatsby para troca"]').select("1");
      cy.get('textarea[placeholder="Motivo da troca (opcional)"]').type("Capa danificada");
      cy.screenshot("troca-solicitacao");
      cy.readingPause();
      cy.contains("button", "Trocar itens selecionados").click();

      cy.contains(/Troca #\d+ solicitada\. Aguarde a autorização: você será notificado\./).should("be.visible");
      cy.contains('[class*="exchangeCard"]', "Troca #").within(() => {
        cy.contains("Em Troca").should("be.visible");
        cy.contains("The Great Gatsby × 1 — R$ 32,50").should("be.visible");
        cy.contains("Motivo: Capa danificada").should("be.visible");
      });
      cy.screenshot("troca-solicitada");
      cy.readingPause();

      // Troca de um item: a compra continua ENTREGUE
      cy.get('[class*="orderHeader"]').first().should("contain", "Entregue");
    });

    it("Exigir a seleção de ao menos um item para trocar", () => {
      loginAsCustomer();
      cy.visit(`/pedido/${order.id}`);

      cy.contains("button", "Trocar itens selecionados").click();
      cy.contains("Selecione a quantidade de ao menos um item para trocar.").should("be.visible");
      cy.screenshot("troca-sem-itens");
      cy.readingPause();
    });

    it("Oferecer para nova troca apenas a quantidade ainda não trocada", () => {
      exchangeOneGatsby();
      loginAsCustomer();
      cy.visit(`/pedido/${order.id}`);

      // Comprou 2 e já pediu troca de 1
      cy.contains("label", "The Great Gatsby").should("contain", "(até 1)");
      cy.get('select[aria-label="Quantidade de The Great Gatsby para troca"] option').should("have.length", 2);
      // Após uma troca parcial, a devolução da compra inteira não é mais oferecida
      cy.contains("button", "Devolver compra inteira").should("not.exist");
      cy.screenshot("troca-quantidade-restante");
      cy.readingPause();
    });

    // RN0043 - somente compras ENTREGUES podem ter troca
    it("Não oferecer troca para compra que ainda não foi entregue", () => {
      cy.seedOrder(customer.id, { addressId, creditCardId }).then((notDelivered) => {
        cy.advanceOrder(notDelivered.id, "IN_TRANSIT");
        loginAsCustomer();
        cy.visit(`/pedido/${notDelivered.id}`);

        cy.contains("Em Transporte").should("be.visible");
        cy.contains("Solicitar troca").should("not.exist");
        cy.screenshot("troca-compra-nao-entregue");
        cy.readingPause();
      });
    });
  });

  // RF0043 - o administrador visualiza os pedidos de troca
  // RF0042 - o administrador autoriza a troca: TROCA AUTORIZADA
  describe("2. Autorização da troca pelo administrador", () => {

    it("Visualizar e autorizar a troca", () => {
      exchangeOneGatsby().then((exchangeId) => {
        cy.openAdminTab("Trocas");
        cy.get('select[aria-label="Filtrar trocas por status"]').select("Em Troca");

        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains(`Troca #${exchangeId} — Pedido #${order.id}`).should("be.visible");
          cy.contains("Cliente: Cliente Troca UI").should("be.visible");
          cy.contains("⟲ The Great Gatsby — Qtd: 1 — R$ 32,50").should("be.visible");
          cy.contains("Motivo: Capa danificada").should("be.visible");
          cy.contains("Cartão Visa **** 1111 — R$ 117,00").should("be.visible");
        });
        cy.adminExchangeCard(exchangeId).screenshotCard("troca-admin-pendente");
        cy.readingPause();
        cy.adminExchangeCard(exchangeId).contains("button", "Autorizar troca").click();
        cy.confirmAdminAction();

        cy.contains("h3", "Troca autorizada").should("be.visible");
        cy.contains("O cliente foi notificado da autorização.").should("be.visible");
        cy.contains("button", "ok").click();

        cy.get('select[aria-label="Filtrar trocas por status"]').select("Todas as trocas");
        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("Troca Autorizada").should("be.visible");
          cy.contains("button", "Confirmar recebimento dos itens").should("be.visible");
        });
        cy.adminExchangeCard(exchangeId).screenshotCard("troca-autorizada");
        cy.readingPause();
      });
    });

    // RN0046 - notificação ao cliente quando a troca é autorizada
    it("Notificar o cliente quando a troca é autorizada", () => {
      exchangeOneGatsby().then((exchangeId) => {
        cy.authorizeExchange(exchangeId);
        loginAsCustomer();
        cy.visit("/meus-pedidos");

        const message = `Sua troca #${exchangeId} da compra #${order.id} foi autorizada.`;
        cy.contains('[class*="notificationBox"]', "Avisos").should("contain", message);
        cy.screenshot("troca-notificacao-cliente");
        cy.readingPause();

        cy.contains('[class*="notificationItem"]', message).contains("button", "Marcar como lida").click();
        cy.contains(message).should("not.exist");

        // No detalhe da compra, a troca aparece como autorizada
        cy.visit(`/pedido/${order.id}`);
        cy.contains('[class*="exchangeCard"]', `Troca #${exchangeId}`).should("contain", "Troca Autorizada");
      });
    });
  });

  // RF0044 - confirmar o recebimento dos itens, informando o retorno ao estoque
  // RN0042 - o pedido de troca fica TROCADO
  describe("3. Recebimento dos itens trocados", () => {

    it("Confirmar o recebimento com retorno dos itens ao estoque", () => {
      exchangeOneGatsby().then((exchangeId) => {
        cy.authorizeExchange(exchangeId);

        cy.openAdminTab("Trocas");
        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("button", "Confirmar recebimento dos itens").click();
        });
        cy.contains("h3", "Confirmar recebimento dos itens").parent()
          .contains("label", "Retornar itens ao estoque").find('input[type="checkbox"]').check();
        cy.adminExchangeCard(exchangeId).screenshotCard("troca-confirmar-recebimento");
        cy.readingPause();
        cy.contains("h3", "Confirmar recebimento dos itens").parent()
          .contains("button", /^Confirmar recebimento$/).click();

        cy.contains("h3", "Troca concluída").should("be.visible");
        cy.contains("Retorno dos itens ao estoque registrado.").should("be.visible");
        cy.contains("button", "ok").click();

        cy.adminExchangeCard(exchangeId).within(() => {
          cy.contains("Trocado").should("be.visible");
          cy.contains("Itens retornaram ao estoque").should("be.visible");
          cy.contains("button", "Confirmar recebimento dos itens").should("not.exist");
        });
        cy.adminExchangeCard(exchangeId).screenshotCard("troca-concluida");
        cy.readingPause();

        cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/exchanges`)
          .its("body")
          .should((exchanges: { id: number; status: string; returnToStock: boolean }[]) => {
            const exchange = exchanges.find(e => e.id === exchangeId);
            expect(exchange?.status).to.eq("EXCHANGED");
            expect(exchange?.returnToStock).to.eq(true);
          });
      });
    });
  });
});
