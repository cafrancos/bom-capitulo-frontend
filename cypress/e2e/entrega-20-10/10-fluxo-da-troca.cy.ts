/// <reference types="cypress" />
import { prepareCustomer, loginAs, deliveredOrder, showStock, apiUrl, GATSBY, type Scenario } from "./helpers";

// Roteiro 10 - Fluxo da troca: solicitação, visualização pelo administrador, autorização com notificação
// ao cliente, confirmação do recebimento, emissão do cupom e reentrada no estoque
// RF0041 a RF0045, RN0041, RN0042, RN0046, RF0054
describe("10. Fluxo da troca", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 10", scenario);
  });

  it("Da solicitação do cliente ao cupom de troca e reentrada no estoque", () => {
    deliveredOrder(scenario).then((orderId) => {
      // RF0041 - o cliente solicita a troca de 1 The Great Gatsby
      loginAs(scenario.customer!);
      cy.visit(`/pedido/${orderId}`);
      cy.get('select[aria-label="Quantidade de The Great Gatsby para troca"]').select("1");
      cy.contains("button", "Trocar itens selecionados").click();
      cy.contains(/Troca #\d+ solicitada\./).invoke("text").then((text) => {
        const exchangeId = Number(/#(\d+)/.exec(text)![1]);

        // RF0043 - o administrador visualiza os pedidos de troca EM TROCA
        cy.openAdminTab("Trocas");
        cy.get('select[aria-label="Filtrar trocas por status"]').select("Em Troca");
        cy.adminExchangeCard(exchangeId)
          .should("contain", `Pedido #${orderId}`)
          .and("contain", "⟲ The Great Gatsby — Qtd: 1 — R$ 32,50")
          .screenshotCard("10-troca-pendente-admin");
        cy.readingPause();

        // RF0042 - autoriza: TROCA AUTORIZADA, com notificação ao cliente (RN0046)
        cy.adminExchangeCard(exchangeId).contains("button", "Autorizar troca").click();
        cy.confirmAdminAction();
        cy.contains("O cliente foi notificado da autorização.").should("be.visible");
        cy.contains("button", "ok").click();

        loginAs(scenario.customer!);
        cy.visit("/meus-pedidos");
        cy.contains('[class*="notificationBox"]', `Sua troca #${exchangeId} da compra #${orderId} foi autorizada.`)
          .should("be.visible");
        cy.screenshot("10-cliente-notificado");
        cy.readingPause();

        // RF0044 - o administrador confirma o recebimento e indica o retorno ao estoque
        cy.settlePendingOrders(GATSBY.bookId);
        cy.stockOf(GATSBY.bookId).then((before) => {
          // Estoque antes do recebimento dos itens trocados
          showStock(GATSBY, { quantity: before.quantity, available: before.available }, "10-estoque-antes-do-recebimento");

          cy.openAdminTab("Trocas");
          cy.adminExchangeCard(exchangeId).contains("button", "Confirmar recebimento dos itens").click();
          cy.confirmItemsReceived(true);

          // RF0045 - cupom de troca emitido com o valor do item
          cy.contains("h3", "Troca concluída").should("be.visible");
          cy.contains(/Cupom de troca gerado: TROCA-[0-9A-F]{8} — R\$ 32,50/).should("be.visible");
          cy.contains("button", "ok").click();
          // RN0042 - pedido de troca TROCADO
          cy.adminExchangeCard(exchangeId)
            .should("contain", "Trocado")
            .and("contain", "Itens retornaram ao estoque")
            .screenshotCard("10-troca-concluida-cupom-emitido");
          cy.readingPause();

          // RF0054 - reentrada do item trocado no estoque: físico e disponível +1
          showStock(
            GATSBY,
            { quantity: before.quantity + 1, available: before.available + 1 },
            "10-reentrada-no-estoque",
          );
        });

        // O cupom fica disponível para o cliente
        cy.request(apiUrl(`/customers/${scenario.customer!.id}/coupons`)).its("body")
          .should((coupons: { code: string; value: number }[]) => {
            expect(coupons.some(c => c.code.startsWith("TROCA-") && c.value === 32.5)).to.eq(true);
          });
      });
    });
  });
});
