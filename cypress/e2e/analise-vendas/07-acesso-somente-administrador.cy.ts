/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

// Roteiro 7 - Acesso ao gráfico permitido ao administrador e negado a outros perfis
describe("7. Acesso somente do administrador", () => {
  const api = () => Cypress.expose("apiUrl");
  const historyUrl = () => `${api()}/admin/analytics/sales-history?start=2026-01-01&end=2026-06-30&categories=Ficção`;

  it("O administrador entra pelo login e vê o gráfico", () => {
    cy.intercept("GET", "**/admin/analytics/sales-history*").as("salesHistory");
    cy.visit("/");
    cy.get("select").select("Administrador");
    cy.get('input[placeholder="Usuário"]').should("be.enabled").type(Cypress.expose("adminUser") ?? "admin", { force: true });
    cy.get('input[placeholder="Senha"]').should("be.enabled").type(Cypress.expose("adminPassword") ?? "Admin@123", { force: true });
    cy.contains("button", "Entrar").click();

    cy.location("pathname").should("eq", "/admin");
    cy.get("nav").contains("button", "Gráfico de Análise").click();
    cy.wait("@salesHistory").its("response.statusCode").should("eq", 200);
    cy.get('[data-testid="sales-chart"] svg').should("exist");
    cy.get('[data-testid="sales-chart"]').screenshotCard("07-1-administrador-ve-o-grafico");
    cy.readingPause();
  });

  // force: o campo de senha nunca é desabilitado pela tela (ver loginAsCustomer em commands.ts)
  it("Senha de administrador errada não entra", () => {
    cy.visit("/");
    cy.get("select").select("Administrador");
    cy.get('input[placeholder="Usuário"]').should("be.enabled").type("admin", { force: true });
    cy.get('input[placeholder="Senha"]').should("be.enabled").type("senha-errada", { force: true });
    cy.contains("button", "Entrar").click();

    cy.contains("Usuário ou senha de administrador incorretos.").should("be.visible");
    cy.location("pathname").should("eq", "/");
    cy.screenshot("07-2-senha-de-admin-errada");
    cy.readingPause();
  });

  describe("Perfil cliente", () => {
    let customer: SeededCustomer;

    beforeEach(() => {
      cy.seedCustomer({ name: "Cliente Análise 7" }).then((seeded) => { customer = seeded; });
    });

    it("O cliente logado não acessa o painel nem a consulta (403)", () => {
      cy.loginAsCustomer(String(customer.id), customer.password);
      cy.location("pathname").should("eq", "/catalog");

      // tela: sem login de administrador, o painel volta para o login
      cy.visit("/admin");
      cy.location("pathname").should("eq", "/");
      cy.contains("Gráfico de Análise").should("not.exist");
      cy.screenshot("07-3-cliente-redirecionado-para-o-login");
      cy.readingPause();

      // API: o token do cliente é recusado
      cy.request("POST", `${api()}/customers/login`, { id: customer.id, password: customer.password })
        .its("body.token")
        .then((customerToken) => {
          cy.request({ url: historyUrl(), headers: { Authorization: `Bearer ${customerToken}` }, failOnStatusCode: false })
            .then((response) => {
              expect(response.status).to.eq(403);
              expect(response.body.message).to.eq("Acesso permitido somente ao administrador");
            });
        });
    });

    it("Sem login, a consulta é negada (401)", () => {
      cy.request({ url: historyUrl(), failOnStatusCode: false }).then((response) => {
        expect(response.status).to.eq(401);
        expect(response.body.message).to.eq("Faça login como administrador para acessar");
      });
    });
  });
});
