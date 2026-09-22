/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("Alterar Cliente", () => {
  let customer: SeededCustomer;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Alteração UI" }).then((seeded) => {
      customer = seeded;
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.visit("/conta");
    });
  });

  // alterar dados pessoais
  it("deve alterar o nome do cliente", () => {
    cy.contains("button", "Editar dados").click();
    cy.screenshot("modo-edicao-aberto");
    cy.readingPause();

    cy.contains("p", "Nome").next("input").clear().type("Nome Atualizado UI");
    cy.screenshot("nome-editado");
    cy.readingPause();

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    cy.contains("button", "Salvar").click();
    cy.screenshot("apos-salvar");
    cy.readingPause();

    cy.get("@alertStub").should("have.been.calledWith", "Dados atualizados com sucesso!");
    cy.contains("Nome Atualizado UI").should("be.visible");
  });

  // nome e e-mail são obrigatórios ao salvar
  it("deve alertar quando nome ou e-mail obrigatórios ficam em branco", () => {
    cy.contains("button", "Editar dados").click();
    cy.contains("p", "Nome").next("input").clear();
    cy.screenshot("nome-em-branco");
    cy.readingPause();

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    cy.contains("button", "Salvar").click();
    cy.screenshot("alerta-campo-obrigatorio");
    cy.readingPause();

    cy.get("@alertStub").should("have.been.calledWith", "Preencha todos os campos obrigatórios.");
  });

  // cancelar edição não deve persistir alterações
  it("deve descartar a alteração ao clicar em Cancelar", () => {
    cy.contains("button", "Editar dados").click();
    cy.contains("p", "Nome").next("input").clear().type("Nome Que Nao Deve Salvar");
    cy.screenshot("nome-editado-antes-de-cancelar");
    cy.readingPause();
    cy.contains("button", "Cancelar").click();
    cy.screenshot("apos-cancelar-edicao");
    cy.readingPause();

    cy.contains("Nome Que Nao Deve Salvar").should("not.exist");
    cy.contains(customer.name).should("be.visible");
  });

  // alterar apenas a senha
  it("deve alterar a senha do cliente pela tela", () => {
    cy.contains("button", "Alterar senha").click();
    cy.screenshot("modal-alterar-senha-aberto");
    cy.readingPause();
    cy.get('input[placeholder="Nova senha"]').type("NovaSenha@456");
    cy.get('input[placeholder="Confirmar nova senha"]').type("NovaSenha@456");
    cy.screenshot("nova-senha-preenchida");
    cy.readingPause();

    cy.window().then((win) => cy.stub(win, "alert").as("alertStub"));
    // Único botão "Salvar" na tela neste momento, pois é o único modal aberto
    cy.contains("button", "Salvar").click();
    cy.screenshot("senha-salva");
    cy.readingPause();

    cy.get("@alertStub").should("have.been.calledWith", "Senha alterada com sucesso!");
  });

  // senha forte também é exigida na troca de senha
  it("deve rejeitar senha fraca ao alterar a senha", () => {
    cy.contains("button", "Alterar senha").click();
    cy.get('input[placeholder="Nova senha"]').type("12345678");
    cy.get('input[placeholder="Confirmar nova senha"]').type("12345678");
    cy.contains("button", "Salvar").click();
    cy.screenshot("erro-senha-fraca");
    cy.readingPause();

    cy.contains("A senha deve ter no mínimo 8 caracteres").should("be.visible");
  });

  // confirmação de senha também é exigida na troca de senha
  it("deve rejeitar quando a nova senha e a confirmação não conferem", () => {
    cy.contains("button", "Alterar senha").click();
    cy.get('input[placeholder="Nova senha"]').type("NovaSenha@456");
    cy.get('input[placeholder="Confirmar nova senha"]').type("OutraSenha@789");
    cy.contains("button", "Salvar").click();
    cy.screenshot("erro-senhas-nao-conferem");
    cy.readingPause();

    cy.contains("As senhas não coincidem.").should("be.visible");
  });
});
