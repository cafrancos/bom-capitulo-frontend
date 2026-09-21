/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("RF0023 - Inativar Cliente (UI)", () => {
  let customer: SeededCustomer;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Inativação UI" }).then((seeded) => {
      customer = seeded;
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");
    });
  });

  // RF0023 - inativar a conta pela tela
  it("RF0023 - deve inativar a conta do cliente pela tela", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.contains("h3", "Inativar conta").should("be.visible");
    cy.contains("button", "Sim, inativar").click();

    cy.contains("Conta Inativada").should("be.visible");
    cy.contains("Sua conta foi inativada com sucesso.").should("be.visible");
  });

  // RF0023 - cancelar a inativação não deve afetar a conta
  it("RF0023 - deve cancelar a inativação sem afetar a conta", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.contains("h3", "Inativar conta").should("be.visible");
    cy.contains("button", "Cancelar").click();

    cy.contains("h3", "Inativar conta").should("not.exist");
    cy.contains("Minha conta").should("be.visible");
  });

  // LGPD/RN - inativação é soft delete: distinta de exclusão física.
  // O registro continua existindo, mas o login passa a ser recusado.
  it("LGPD - cliente inativado não deve conseguir fazer login novamente", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.contains("button", "Sim, inativar").click();
    cy.contains("Conta Inativada").should("be.visible");

    cy.loginAsCustomer(String(customer.id), customer.password);

    cy.contains("Esta conta está inativa. Entre em contato com o suporte.").should("be.visible");
    cy.location("pathname").should("eq", "/");
  });
});
