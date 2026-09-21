/// <reference types="cypress" />
import type { RegisterFormData } from "../../support/commands";

describe("RF0021 - Cadastrar Cliente (UI)", () => {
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

  // RF0021 + RN0026 - cadastro completo pela tela, com geração do código de cliente
  it("RF0021/RN0026 - deve cadastrar um cliente preenchendo o formulário e exibir o código gerado", () => {
    cy.fillRegisterForm(validData());
    cy.submitRegisterForm();

    cy.contains("Cadastro realizado com sucesso!").should("be.visible");
    cy.contains(/^CLI-\d+$/).should("be.visible");
  });

  // RN0026 - dados pessoais obrigatórios
  it("RN0026 - deve exibir erro ao tentar cadastrar sem preencher os dados pessoais", () => {
    cy.submitRegisterForm();
    cy.contains("Preencha todos os dados pessoais obrigatórios.").should("be.visible");
  });

  // Regra interna do sistema (não prevista no DRS) - idade mínima de 18 anos
  it("deve rejeitar cadastro de menor de 18 anos (regra interna, não presente no DRS)", () => {
    cy.fillRegisterForm(validData({ birthDate: "01012015" }));
    cy.submitRegisterForm();
    cy.contains("É necessário ter pelo menos 18 anos para se cadastrar.").should("be.visible");
  });

  // RN0021 - endereço de cobrança obrigatório
  it("RN0021 - deve exibir erro ao tentar cadastrar sem o endereço de cobrança", () => {
    const data = validData();
    cy.fillPersonalDataSection(data);
    cy.fillPhoneSection(data);
    cy.fillPasswordSection(data);
    cy.submitRegisterForm();

    cy.contains("Preencha todos os campos obrigatórios do endereço de cobrança.").should("be.visible");
  });

  // RNF0031 - senha forte
  it("RNF0031 - deve rejeitar senha fraca informada na tela", () => {
    cy.fillRegisterForm(validData({ password: "12345678", confirmPassword: "12345678" }));
    cy.submitRegisterForm();
    cy.contains("A senha deve ter no mínimo 8 caracteres").should("be.visible");
  });

  // RNF0032 - confirmação de senha
  it("RNF0032 - deve rejeitar quando a confirmação de senha não confere", () => {
    cy.fillRegisterForm(validData({ confirmPassword: "OutraSenha@456" }));
    cy.submitRegisterForm();
    cy.contains("As senhas não coincidem.").should("be.visible");
  });

  // RN0026 - CPF único (integra com o backend real via seedCustomer)
  it("RN0026 - deve rejeitar cadastro com CPF já existente", () => {
    cy.seedCustomer().then((seeded) => {
      cy.fillRegisterForm(validData({ cpf: seeded.cpf }));
      cy.submitRegisterForm();
      cy.contains("Este CPF já está cadastrado no sistema.").should("be.visible");
    });
  });

  // RN0026 - e-mail único
  it("RN0026 - deve rejeitar cadastro com e-mail já existente", () => {
    cy.seedCustomer().then((seeded) => {
      cy.fillRegisterForm(validData({ email: seeded.email }));
      cy.submitRegisterForm();
      cy.contains("Este e-mail já está cadastrado no sistema.").should("be.visible");
    });
  });
});
