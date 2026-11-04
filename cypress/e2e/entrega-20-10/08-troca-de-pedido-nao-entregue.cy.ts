/// <reference types="cypress" />
import { prepareCustomer, loginAs, apiUrl, type Scenario } from "./helpers";

// Roteiro 8 - Tentativa de solicitar a troca de um pedido que não está ENTREGUE (deve ser bloqueada)
// RN0043
describe("8. Troca de pedido não entregue", () => {
  const scenario: Partial<Scenario> = {};

  beforeEach(() => {
    prepareCustomer("Cliente Roteiro 8", scenario);
  });

  it("RN0043 - só pedidos ENTREGUES podem ter troca", () => {
    cy.then(() => cy.seedOrder(scenario.customer!.id, { addressId: scenario.addressId!, creditCardId: scenario.cardId! }))
      .then((order) => {
        cy.advanceOrder(order.id, "IN_TRANSIT");

        // A opção de troca não é oferecida na tela do pedido
        loginAs(scenario.customer!);
        cy.visit(`/pedido/${order.id}`);
        cy.contains("Em Transporte").should("be.visible");
        cy.contains("Solicitar troca").should("not.exist");
        cy.contains("button", "Devolver compra inteira").should("not.exist");
        cy.screenshot("08-pedido-em-transporte-sem-troca");
        cy.readingPause();

        // E o sistema recusa a solicitação
        cy.request({
          method: "POST",
          url: apiUrl(`/customers/${scenario.customer!.id}/orders/${order.id}/exchanges`),
          body: { items: [{ bookId: 1, quantity: 1 }] },
          failOnStatusCode: false,
        }).then((response) => {
          expect(response.status).to.eq(400);
          expect(response.body.message).to.eq(
            "Não é possível solicitar troca: o status atual é EM TRANSPORTE e deveria ser ENTREGUE",
          );
        });
      });
  });
});
