/// <reference types="cypress" />

describe("RF0024 - Consultar cliente", () => {

  it("RF0024 - deve exibir os dados do cliente logado na tela Minha conta", () => {
    cy.seedCustomer({ name: "Cliente Consulta UI", gender: "Feminino" }).then((seeded) => {
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");
      cy.screenshot("minha-conta-carregada");
      cy.readingPause();

      cy.contains("Minha conta").should("be.visible");
      cy.contains(seeded.name).should("be.visible");
      cy.screenshot("dados-do-cliente-visiveis");
      cy.readingPause();
      cy.contains(seeded.email).should("be.visible");
    });
  });

});
