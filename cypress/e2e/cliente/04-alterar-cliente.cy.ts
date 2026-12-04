/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("RF0022 - Alterar cliente", () => {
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

    cy.contains("button", "Salvar").click();
    cy.screenshot("apos-salvar");
    cy.readingPause();

    cy.contains("h3", "Sucesso").should("be.visible");
    cy.contains("Dados atualizados com sucesso!").should("be.visible");
    cy.contains("button", "ok").click();

    cy.contains("Nome Atualizado UI").should("be.visible");
  });

  // nome e e-mail são obrigatórios ao salvar
  it("deve alertar quando nome ou e-mail obrigatórios ficam em branco", () => {
    cy.contains("button", "Editar dados").click();
    cy.contains("p", "Nome").next("input").clear();
    cy.screenshot("nome-em-branco");
    cy.readingPause();

    cy.contains("button", "Salvar").click();
    cy.screenshot("alerta-campo-obrigatorio");
    cy.readingPause();

    cy.contains("h3", "Atenção").should("be.visible");
    cy.contains("Preencha todos os campos obrigatórios.").should("be.visible");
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

  // RNF0034 - alterar endereço sem precisar editar os demais dados cadastrais
  it("deve alterar o endereço do cliente pela tela", () => {
    cy.seedAddress(customer.id, { city: "São Paulo" }).then(() => {
      cy.visit("/conta");

      // match exato: "Editar" (endereço) e não "Editar dados" (dados pessoais)
      cy.contains(/^Editar$/).click();
      cy.screenshot("modal-editar-endereco-aberto");
      cy.readingPause();

      cy.get('input[placeholder="Cidade"]').clear().type("Rio de Janeiro");
      cy.screenshot("cidade-editada");
      cy.readingPause();

      cy.contains("button", "Salvar").click();
      cy.screenshot("endereco-atualizado");
      cy.readingPause();

      cy.contains("Rio de Janeiro").should("be.visible");
    });
  });

  // RN0021 - não deve permitir excluir o único endereço de cobrança do cliente
  it("deve bloquear a exclusão do único endereço de cobrança", () => {
    cy.seedAddress(customer.id, { identifierName: "Cobrança", city: "São Paulo" }).then(() => {
      cy.visit("/conta");

      cy.contains("button", "Excluir").click();
      cy.screenshot("modal-bloqueio-exclusao");
      cy.readingPause();

      cy.contains("h3", "Não é possível excluir").should("be.visible");
      cy.contains("É obrigatório manter ao menos um endereço de cobrança cadastrado.").should("be.visible");
      cy.contains("button", "ok").click();

      cy.contains("São Paulo").should("be.visible");
    });
  });

  // exclusão de um endereço não obrigatório passa pelo modal de confirmação
  it("deve excluir um endereço extra após confirmar no modal", () => {
    cy.seedAddress(customer.id, { identifierName: "Trabalho", city: "Curitiba" }).then(() => {
      cy.visit("/conta");

      // O cliente também tem os endereços obrigatórios de cobrança e de entrega: exclui o de Curitiba
      cy.contains('[class*="addressCard"]', "Curitiba").contains("button", "Excluir").click();
      cy.screenshot("modal-confirmacao-exclusao");
      cy.readingPause();

      cy.contains("h3", "Confirmar ação").should("be.visible");
      cy.contains("Deseja excluir este endereço?").should("be.visible");
      cy.contains("button", "Sim, excluir").click();
      cy.screenshot("endereco-excluido");
      cy.readingPause();

      cy.contains("Curitiba").should("not.exist");
    });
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

    // Único botão "Salvar" na tela neste momento, pois é o único modal aberto
    cy.contains("button", "Salvar").click();
    cy.screenshot("senha-salva");
    cy.readingPause();

    cy.contains("h3", "Sucesso").should("be.visible");
    cy.contains("Senha alterada com sucesso!").should("be.visible");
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

  // RF0027 - cadastro de cartão de crédito pela tela
  it("deve cadastrar um cartão de crédito pela tela", () => {
    cy.contains("button", "Novo cartão").click();
    cy.screenshot("modal-novo-cartao-aberto");
    cy.readingPause();

    cy.get('input[placeholder="Número do cartão"]').type("4111111111111111");
    cy.get('input[placeholder="Nome impresso"]').type("Cliente Teste UI");
    cy.get("select").select("Visa");
    cy.get('input[placeholder="Mês (ex: 12)"]').type("12");
    cy.get('input[placeholder="Ano (ex: 2027)"]').type("2030");
    cy.get('input[placeholder="CVV"]').type("123");
    cy.screenshot("cartao-preenchido");
    cy.readingPause();

    cy.contains("button", "Salvar").click();
    cy.screenshot("cartao-cadastrado");
    cy.readingPause();

    cy.contains("Visa **** 1111").should("be.visible");
  });

  // RN0024 - campos obrigatórios do cartão de crédito
  it("deve alertar quando campos obrigatórios do cartão ficam em branco", () => {
    cy.contains("button", "Novo cartão").click();
    cy.contains("button", "Salvar").click();
    cy.screenshot("alerta-cartao-obrigatorio");
    cy.readingPause();

    cy.contains("h3", "Atenção").should("be.visible");
    cy.contains("Preencha todos os campos do cartão.").should("be.visible");
  });

  // RF0027 - deve haver um cartão configurado como preferencial
  it("deve definir um cartão como preferencial", () => {
    cy.seedCreditCard(customer.id, { brand: "Visa", cardNumber: "4111111111111111" }).then(() => {
      cy.seedCreditCard(customer.id, { brand: "Mastercard", cardNumber: "5555555555554444" }).then(() => {
        cy.visit("/conta");

        cy.contains("button", "Definir como preferencial").click();
        cy.screenshot("cartao-definido-preferencial");
        cy.readingPause();

        cy.contains("Preferencial").should("be.visible");
      });
    });
  });
});
