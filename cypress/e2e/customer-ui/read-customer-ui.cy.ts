/// <reference types="cypress" />

describe("RF0024 - Consultar Cliente (UI)", () => {
  // RF0024 - dados do cliente logado devem aparecer em "Minha conta"
  it("RF0024 - deve exibir os dados do cliente logado na tela Minha conta", () => {
    cy.seedCustomer({ name: "Cliente Consulta UI", gender: "Feminino" }).then((seeded) => {
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");

      cy.contains("Minha conta").should("be.visible");
      cy.contains(seeded.name).should("be.visible");
      cy.contains(seeded.email).should("be.visible");
    });
  });

  // RF0024/RN - acesso à conta exige autenticação
  it("RF0024 - deve redirecionar para o login ao acessar a conta sem estar autenticado", () => {
    cy.visit("/conta");
    cy.location("pathname").should("eq", "/");
  });
});
