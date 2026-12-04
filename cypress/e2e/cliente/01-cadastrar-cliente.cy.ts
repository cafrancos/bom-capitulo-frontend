/// <reference types="cypress" />
import type { RegisterFormData } from "../../support/commands";

describe("RF0021 - Cadastrar cliente", () => {
  function validData(overrides: Partial<RegisterFormData> = {}): RegisterFormData {
    const timestamp = Date.now();
    return {
      gender: "Masculino",
      name: "João Teste UI",
      birthDate: "15051990",
      cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
      email: `joao_ui_${timestamp}@email.com`,
      phoneType: "Celular",
      ddd: "11",
      phoneNumber: "987654321",
      password: "Senha@123",
      confirmPassword: "Senha@123",
      residenceType: "Casa",
      streetType: "Rua",
      street: "Rua das Flores",
      number: "123",
      neighborhood: "Centro",
      zipCode: "01001000",
      city: "São Paulo",
      state: "SP",
      ...overrides,
    };
  }

  beforeEach(() => {
    cy.visit("/cadastro");
  });

  // cadastro cliente
  it("deve cadastrar um cliente preenchendo o formulário e exibir o código gerado", () => {
    cy.fillRegisterForm(validData());
    cy.screenshot("formulario-preenchido");
    cy.readingPause();
    cy.submitRegisterForm();
    cy.readingPause();
    cy.contains("Cadastro realizado com sucesso!").should("be.visible");
    cy.screenshot("modal-sucesso");
    cy.readingPause();
    cy.contains(/^\d+$/).should("be.visible");
  });

  //  dados pessoais obrigatórios
  it("deve exibir erro ao tentar cadastrar sem preencher os dados pessoais", () => {
    cy.submitRegisterForm();
    cy.screenshot("erro-dados-pessoais");
    cy.readingPause();
    cy.contains("Preencha todos os dados pessoais obrigatórios.").should("be.visible");
  });

  // Rendereço de cobrança obrigatório
  it("deve exibir erro ao tentar cadastrar sem o endereço de cobrança", () => {
    const data = validData();
    cy.fillPersonalDataSection(data);
    cy.screenshot("dados-pessoais-preenchidos");
    cy.readingPause();
    cy.fillPhoneSection(data);
    cy.screenshot("telefone-preenchido");
    cy.readingPause();
    cy.fillPasswordSection(data);
    cy.screenshot("senha-preenchida");
    cy.readingPause();
    cy.submitRegisterForm();
    cy.screenshot("erro-endereco-cobranca");
    cy.readingPause();
    cy.contains("Preencha todos os campos obrigatórios do endereço de cobrança.").should("be.visible");
  });

  // senha forte
  it("deve rejeitar senha fraca informada na tela", () => {
    cy.fillRegisterForm(validData({ password: "12345678", confirmPassword: "12345678" }));
    cy.screenshot("senha-fraca-preenchida");
    cy.readingPause();
    cy.submitRegisterForm();
    cy.screenshot("erro-senha-fraca");
    cy.readingPause();
    cy.contains("A senha deve ter no mínimo 8 caracteres").should("be.visible");
  });

  // RNF0032 - confirmação de senha
  it("deve rejeitar quando a confirmação de senha não confere", () => {
    cy.fillRegisterForm(validData({ confirmPassword: "OutraSenha@456" }));
    cy.screenshot("senhas-diferentes-preenchidas");
    cy.readingPause();
    cy.submitRegisterForm();
    cy.screenshot("erro-senhas-nao-conferem");
    cy.readingPause();
    cy.contains("As senhas não coincidem.").should("be.visible");
  });

  // CPF único (integra com o backend real via seedCustomer)
  it("deve rejeitar cadastro com CPF já existente", () => {
    cy.seedCustomer().then((seeded) => {
      cy.fillRegisterForm(validData({ cpf: seeded.cpf }));
      cy.screenshot("cpf-duplicado-preenchido");
      cy.readingPause();
      cy.submitRegisterForm();
      cy.screenshot("erro-cpf-duplicado");
      cy.readingPause();
      cy.contains("Este CPF já está cadastrado no sistema.").should("be.visible");
    });
  });

  // e-mail único
  it("deve rejeitar cadastro com e-mail já existente", () => {
    cy.seedCustomer().then((seeded) => {
      cy.fillRegisterForm(validData({ email: seeded.email }));
      cy.screenshot("email-duplicado-preenchido");
      cy.readingPause();
      cy.submitRegisterForm();
      cy.screenshot("erro-email-duplicado");
      cy.readingPause();
      cy.contains("Este e-mail já está cadastrado no sistema.").should("be.visible");
    });
  });
});
