/// <reference types="cypress" />

describe('RF0021 - Cadastrar Cliente', () => {

  const baseUrl = 'http://localhost:3000';

  // Dados válidos para reuso
  const validCustomer = {
    name: 'João Teste',
    email: `joao_${Date.now()}@email.com`,
    cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
    gender: 'Masculino',
    birthDate: '1990-05-15',
    password: 'Senha@123',
    confirmPassword: 'Senha@123',
  };

  // RF0021 + RN0026 - Cadastro com dados válidos
  it('RN0026 - deve cadastrar cliente com todos os dados obrigatórios', () => {
    cy.request('POST', `${baseUrl}/customers`, validCustomer)
      .then((response) => {
        expect(response.status).to.eq(201);
        expect(response.body).to.have.property('id');
        expect(response.body.name).to.eq(validCustomer.name);
        expect(response.body.email).to.eq(validCustomer.email);
        expect(response.body.isActive).to.eq(true);
      });
  });

  // RNF0033 - Senha deve ser criptografada
  it('RNF0033 - senha nao deve ser salva em texto puro', () => {
    cy.request('POST', `${baseUrl}/customers`, {
      ...validCustomer,
      email: `hash_${Date.now()}@email.com`,
      cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
    }).then((response) => {
        expect(response.body).to.have.property('passwordHash');
        expect(response.body.passwordHash).to.not.eq('Senha@123');
      });
  });

  // RNF0031 - Senha fraca deve ser rejeitada
  it('RNF0031 - deve rejeitar senha fraca', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/customers`,
      body: { ...validCustomer, password: '123456', confirmPassword: '123456' },
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(400);
      });
  });

  // RNF0032 - Senhas diferentes devem ser rejeitadas
  it('RNF0032 - deve rejeitar quando senhas nao conferem', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/customers`,
      body: { ...validCustomer, confirmPassword: 'Senha@456' },
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(400);
        expect(response.body.message).to.eq('As senhas não conferem');
      });
  });

  // RN0026 - CPF duplicado deve ser rejeitado
  it('RN0026 - deve rejeitar CPF ja cadastrado', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/customers`,
      body: validCustomer,
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(409);
        expect(response.body.message).to.eq('CPF já cadastrado');
      });
  });

  // RN0026 - Email duplicado deve ser rejeitado
  it('RN0026 - deve rejeitar email ja cadastrado', () => {
    cy.request({
      method: 'POST',
      url: `${baseUrl}/customers`,
      body: { ...validCustomer, cpf: '99999999999' },
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(409);
        expect(response.body.message).to.eq('E-mail já cadastrado');
      });
  });

});
