/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("RF0023 - Inativar cliente", () => {
  let customer: SeededCustomer;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Inativação" }).then((seeded) => {
      customer = seeded;
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");
    });
  });

  // inativar a conta
  it("deve inativar a conta do cliente", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.screenshot("modal-confirmacao-aberto");
    cy.readingPause();
    cy.contains("h3", "Inativar conta").should("be.visible");
    cy.contains("button", "Sim, inativar").click();
    cy.screenshot("conta-inativada");
    cy.readingPause();

    cy.contains("Conta Inativada").should("be.visible");
    cy.contains("Sua conta foi inativada com sucesso.").should("be.visible");
  });

  //cancelar a inativação não deve afetar a conta
  it("deve cancelar a inativação sem afetar a conta", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.contains("h3", "Inativar conta").should("be.visible");
    cy.screenshot("modal-confirmacao-aberto");
    cy.readingPause();
    cy.contains("button", "Cancelar").click();
    cy.readingPause();

    cy.contains("h3", "Inativar conta").should("not.exist");
    cy.contains("Minha conta").should("be.visible");
  });


  it("Soft Delete", () => {
    cy.contains("button", "Inativar minha conta").click();
    cy.contains("button", "Sim, inativar").click();
    cy.contains("Conta Inativada").should("be.visible");
    cy.screenshot("conta-inativada-soft-delete");
    cy.readingPause();

    cy.loginAsCustomer(String(customer.id), customer.password);
    cy.screenshot("login-recusado-conta-inativa");
    cy.readingPause();

    cy.contains("Esta conta está inativa. Entre em contato com o suporte.").should("be.visible");
    cy.location("pathname").should("eq", "/");
  });
});
