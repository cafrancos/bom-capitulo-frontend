/// <reference types="cypress" />

export interface RegisterFormData {
  gender: string;
  name: string;
  birthDate: string; // dígitos, ex: "15051990" -> 15/05/1990
  cpf: string; // dígitos, 11 caracteres
  email: string;
  phoneType: string;
  ddd: string; // dígitos, 2 caracteres
  phoneNumber: string; // dígitos, 9 caracteres
  password: string;
  confirmPassword: string;
  residenceType: string;
  streetType: string;
  street: string;
  number: string;
  neighborhood: string;
  zipCode: string; // dígitos, 8 caracteres
  city: string;
  state: string;
}

export interface SeededCustomer {
  id: number;
  name: string;
  email: string;
  cpf: string;
  password: string;
}

export interface SeededAddress {
  id: number;
  identifierName: string;
  city: string;
}

export interface SeededCreditCard {
  id: number;
  brand: string;
  lastFourDigits: string;
  isPreferred: boolean;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      fillPersonalDataSection(data: RegisterFormData): Chainable<void>;
      fillPhoneSection(data: RegisterFormData): Chainable<void>;
      fillPasswordSection(data: RegisterFormData): Chainable<void>;
      fillBillingAddressSection(data: RegisterFormData): Chainable<void>;
      useSameAddressForDelivery(): Chainable<void>;
      fillRegisterForm(data: RegisterFormData): Chainable<void>;
      submitRegisterForm(): Chainable<void>;
      loginAsCustomer(clientCode: string, password: string): Chainable<void>;
      seedCustomer(overrides?: Partial<Record<string, unknown>>): Chainable<SeededCustomer>;
      seedAddress(customerId: number, overrides?: Partial<Record<string, unknown>>): Chainable<SeededAddress>;
      seedCreditCard(customerId: number, overrides?: Partial<Record<string, unknown>>): Chainable<SeededCreditCard>;
      readingPause(): Chainable<void>;
    }
  }
}

// RN0026 - dados pessoais obrigatórios
Cypress.Commands.add("fillPersonalDataSection", (data: RegisterFormData) => {
  cy.contains("h4", "Dados Pessoais")
    .next()
    .within(() => {
      cy.get("select").select(data.gender);
      cy.get('input[placeholder="Nome completo"]').type(data.name);
      cy.get('input[placeholder="Data de nascimento (DD/MM/AAAA)"]').type(data.birthDate);
      cy.get('input[placeholder="CPF"]').type(data.cpf);
      cy.get('input[placeholder="E-mail"]').type(data.email);
    });
});

// RN0026 - telefone (tipo, DDD e número)
Cypress.Commands.add("fillPhoneSection", (data: RegisterFormData) => {
  cy.contains("h4", "Telefone")
    .next()
    .within(() => {
      cy.get("select").select(data.phoneType);
      cy.get('input[placeholder="DDD"]').type(data.ddd);
      cy.get('input[placeholder="Número"]').type(data.phoneNumber);
    });
});

// RNF0031/RNF0032 - senha e confirmação
Cypress.Commands.add("fillPasswordSection", (data: RegisterFormData) => {
  cy.get('input[placeholder="Insira sua senha"]').type(data.password);
  cy.get('input[placeholder="Confirmar senha"]').type(data.confirmPassword);
});

// RN0021/RN0023 - endereço de cobrança
Cypress.Commands.add("fillBillingAddressSection", (data: RegisterFormData) => {
  cy.contains("h4", "Endereço de Cobrança")
    .next()
    .within(() => {
      cy.get('input[placeholder="Tipo de residência (ex: Casa, Apartamento)"]').type(data.residenceType);
      cy.get("select").select(data.streetType);
      cy.get('input[placeholder="Logradouro"]').type(data.street);
      cy.get('input[placeholder="Número"]').type(data.number);
      cy.get('input[placeholder="Bairro"]').type(data.neighborhood);
      cy.get('input[placeholder="CEP"]').type(data.zipCode);
      cy.get('input[placeholder="Cidade"]').type(data.city);
      cy.get('input[placeholder="Estado"]').type(data.state);
    });
});

// RN0022 - usa o mesmo endereço de cobrança para entrega, evitando duplicar o preenchimento
Cypress.Commands.add("useSameAddressForDelivery", () => {
  cy.contains("Usar o mesmo endereço de cobrança para entrega").click();
});

// RF0021 - preenche o formulário completo de cadastro de cliente pela tela
Cypress.Commands.add("fillRegisterForm", (data: RegisterFormData) => {
  cy.fillPersonalDataSection(data);
  cy.fillPhoneSection(data);
  cy.fillPasswordSection(data);
  cy.fillBillingAddressSection(data);
  cy.useSameAddressForDelivery();
});

Cypress.Commands.add("submitRegisterForm", () => {
  cy.contains("button", "Cadastrar").click();
});

// Pausa só para acompanhar a suíte rodando ao vivo (apresentação). Duração
// controlada por um único valor em cypress.config.ts (expose.readingPauseMs).
Cypress.Commands.add("readingPause", () => {
  cy.wait(Number(Cypress.expose("readingPauseMs")) || 0);
});

// RF0025 - login do cliente pela tela
Cypress.Commands.add("loginAsCustomer", (clientCode: string, password: string) => {
  cy.visit("/");
  cy.get("select").select("Cliente");
  cy.get('input[placeholder="Código de cliente (ex:41)"]').type(clientCode);
  cy.get('input[placeholder="Senha"]').type(password);

  // Aguarda a requisição de login terminar (sucesso ou falha) antes de seguir,
  // evitando que um cy.visit() subsequente chegue antes do sessionStorage
  // ser preenchido (a navegação pós-login é assíncrona).
  cy.intercept("POST", "**/customers/login").as("loginRequest");
  cy.contains("button", "Entrar").click();
  cy.wait("@loginRequest");
});

// Cria um cliente direto na API (arranjo de cenário) para testes que exigem
// um cliente já existente antes de exercitar a tela (consultar/alterar/inativar)
Cypress.Commands.add("seedCustomer", (overrides = {}) => {
  const timestamp = Date.now();
  const password = (overrides.password as string) ?? "Senha@123";
  const payload = {
    name: "Cliente Seed",
    email: `seed_${timestamp}@email.com`,
    cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
    gender: "Feminino",
    birthDate: "1995-03-20",
    password,
    confirmPassword: password,
    ...overrides,
  };

  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers`, payload)
    .then((response) => ({
      id: response.body.id,
      name: response.body.name,
      email: response.body.email,
      cpf: response.body.cpf,
      password,
    }));
});

// RN0021/RN0022 - cria um endereço direto na API (arranjo de cenário) para
// testes que precisam de um endereço já existente antes de exercitar a tela
Cypress.Commands.add("seedAddress", (customerId: number, overrides = {}) => {
  const payload = {
    identifierName: "Cobrança",
    residenceType: "Casa",
    streetType: "Rua",
    street: "Rua das Flores",
    number: "123",
    neighborhood: "Centro",
    zipCode: "01001000",
    city: "São Paulo",
    state: "SP",
    country: "Brasil",
    ...overrides,
  };

  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers/${customerId}/addresses`, payload)
    .then((response) => ({
      id: response.body.id,
      identifierName: response.body.identifierName,
      city: response.body.city,
    }));
});

// RF0027 - cria um cartão de crédito direto na API (arranjo de cenário) para
// testes que precisam de um cartão já existente antes de exercitar a tela
Cypress.Commands.add("seedCreditCard", (customerId: number, overrides = {}) => {
  const payload = {
    cardNumber: "4111111111111111",
    holderName: "Cliente Teste",
    brand: "Visa",
    cvv: "123",
    expirationMonth: "12",
    expirationYear: "2030",
    ...overrides,
  };

  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers/${customerId}/credit-cards`, payload)
    .then((response) => ({
      id: response.body.id,
      brand: response.body.brand,
      lastFourDigits: response.body.lastFourDigits,
      isPreferred: response.body.isPreferred,
    }));
});

export {};
