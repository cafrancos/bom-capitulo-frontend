/// <reference types="cypress" />
import { prepareCustomer, loginAs, GATSBY, type Scenario } from "./helpers";

// Roteiro 6 - Expiração do bloqueio no carrinho, com remoção dos itens e desativação do botão de compra
// RN0044 (bloqueio temporário, prazo parametrizado e aviso antes de expirar), RN0045, RNF0042
describe("6. Expiração do bloqueio no carrinho", () => {
  const scenario: Partial<Scenario> = {};
  const RESERVATION_SECONDS = 8;

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 6", scenario);
    // Prazo de bloqueio parametrizado: 8 segundos para a demonstração (padrão: 30 minutos)
    cy.setSettings({ cartReservationSeconds: RESERVATION_SECONDS, cartExpirationWarningSeconds: 300 });
  });

  it("Ao expirar o prazo, os itens saem do carrinho, são desbloqueados e a compra fica desabilitada", () => {
    cy.stockOf(GATSBY.bookId).then((before) => {
      loginAs(scenario.customer!);
      cy.addBookToCart(GATSBY.title, 1);
      cy.contains("a", "Carrinho").click();

      // RN0044 - item bloqueado no estoque, com aviso de que a reserva está expirando
      cy.contains("Atenção: a reserva dos seus itens expira em").should("be.visible");
      cy.stockOf(GATSBY.bookId).its("reserved").should("eq", before.reserved + 1);
      cy.contains("a", "Finalizar compra").should("be.visible");
      cy.screenshot("06-item-bloqueado-aviso-de-expiracao");
      cy.readingPause();

      // RN0045/RNF0042 - prazo expirado: item retirado do carrinho e desbloqueado
      cy.wait(RESERVATION_SECONDS * 1000 + 1500);
      cy.contains("Itens retirados do carrinho").should("be.visible");
      cy.contains('[class*="removedItem"]', "The Great Gatsby — Qtd: 1").should("be.visible");
      cy.contains("button", "Finalizar compra").should("be.disabled");
      cy.contains("Readicione ou descarte os itens retirados para finalizar a compra.").should("be.visible");
      cy.contains("Carrinho (0)").should("be.visible");
      cy.stockOf(GATSBY.bookId).its("reserved").should("eq", before.reserved);
      cy.screenshot("06-itens-retirados-compra-desabilitada");
      cy.readingPause();

      // Os itens precisam ser adicionados novamente para comprar
      cy.setSettings({ cartReservationSeconds: 1800 });
      cy.contains("button", "Adicionar novamente").click();
      cy.contains("Itens retirados do carrinho").should("not.exist");
      cy.contains("Carrinho (1)").should("be.visible");
      cy.contains("a", "Finalizar compra").should("be.visible");
      cy.screenshot("06-item-adicionado-novamente");
      cy.readingPause();
    });
  });
});
