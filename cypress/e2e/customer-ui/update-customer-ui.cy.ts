/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("RF0022 - Alterar Cliente (UI)", () => {
  let customer: SeededCustomer;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Alteração UI" }).then((seeded) => {
      customer = seeded;
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");
    });
  });

  // RF0022 - alterar dados pessoais pela tela
  it("RF0022 - deve alterar o nome do cliente pela tela", () => {
    cy.contains("button", "Editar dados").click();

    cy.contains("p", "Nome").next("input").clear().type("Nome Atualizado UI");

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    cy.contains("button", "Salvar").click();

    cy.get("@alertStub").should("have.been.calledWith", "Dados atualizados com sucesso!");
    cy.contains("Nome Atualizado UI").should("be.visible");
  });

  // RN0026 - nome e e-mail são obrigatórios ao salvar
  it("RN0026 - deve alertar quando nome ou e-mail obrigatórios ficam em branco", () => {
    cy.contains("button", "Editar dados").click();
    cy.contains("p", "Nome").next("input").clear();

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    cy.contains("button", "Salvar").click();

    cy.get("@alertStub").should("have.been.calledWith", "Preencha todos os campos obrigatórios.");
  });

  // RF0022 - cancelar edição não deve persistir alterações
  it("RF0022 - deve descartar a alteração ao clicar em Cancelar", () => {
    cy.contains("button", "Editar dados").click();
    cy.contains("p", "Nome").next("input").clear().type("Nome Que Nao Deve Salvar");
    cy.contains("button", "Cancelar").click();

    cy.contains("Nome Que Nao Deve Salvar").should("not.exist");
    cy.contains(customer.name).should("be.visible");
  });

  // RF0028 - alterar apenas a senha
  it("RF0028 - deve alterar a senha do cliente pela tela", () => {
    cy.contains("button", "Alterar senha").click();
    cy.get('input[placeholder="Nova senha"]').type("NovaSenha@456");
    cy.get('input[placeholder="Confirmar nova senha"]').type("NovaSenha@456");

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    // Único botão "Salvar" na tela neste momento, pois é o único modal aberto
    cy.contains("button", "Salvar").click();

    cy.get("@alertStub").should("have.been.calledWith", "Senha alterada com sucesso!");
  });

  // RNF0031 - senha forte também é exigida na troca de senha
  it("RNF0031 - deve rejeitar senha fraca ao alterar a senha", () => {
    cy.contains("button", "Alterar senha").click();
    cy.get('input[placeholder="Nova senha"]').type("12345678");
    cy.get('input[placeholder="Confirmar nova senha"]').type("12345678");
    cy.contains("button", "Salvar").click();

    cy.contains("A senha deve ter no mínimo 8 caracteres").should("be.visible");
  });

  // RNF0032 - confirmação de senha também é exigida na troca de senha
  it("RNF0032 - deve rejeitar quando a nova senha e a confirmação não conferem", () => {
    cy.contains("button", "Alterar senha").click();
    cy.get('input[placeholder="Nova senha"]').type("NovaSenha@456");
    cy.get('input[placeholder="Confirmar nova senha"]').type("OutraSenha@789");
    cy.contains("button", "Salvar").click();

    cy.contains("As senhas não coincidem.").should("be.visible");
  });
});
