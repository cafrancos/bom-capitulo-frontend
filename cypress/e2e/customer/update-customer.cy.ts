/// <reference types="cypress" />

describe('RF0022 - Alterar Cliente', () => {

  const baseUrl = 'http://localhost:3000';
  let customerId: number;

  // Cria um cliente antes dos testes
  before(() => {
    cy.request('POST', `${baseUrl}/customers`, {
      name: 'Cliente Alteracao',
      email: `alteracao_${Date.now()}@email.com`,
      cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
      gender: 'Masculino',
      birthDate: '1988-07-10',
      password: 'Senha@123',
      confirmPassword: 'Senha@123',
    }).then((response) => {
      customerId = response.body.id;
    });
  });

  // RF0022 - Alterar nome do cliente
  it('RF0022 - deve alterar nome do cliente', () => {
    cy.request('PATCH', `${baseUrl}/customers/${customerId}`, {
      name: 'Nome Atualizado',
    }).then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.name).to.eq('Nome Atualizado');
      });
  });

  // RF0028 - Alterar apenas senha
  it('RF0028 - deve alterar apenas a senha sem alterar outros dados', () => {
    cy.request('PATCH', `${baseUrl}/customers/${customerId}`, {
      password: 'NovaSenha@456',
      confirmPassword: 'NovaSenha@456',
    }).then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.passwordHash).to.not.eq('NovaSenha@456');
      });
  });

  // RF0028 - Senhas diferentes na alteração
  it('RF0028 - deve rejeitar alteracao de senha quando nao conferem', () => {
    cy.request({
      method: 'PATCH',
      url: `${baseUrl}/customers/${customerId}`,
      body: {
        password: 'NovaSenha@456',
        confirmPassword: 'SenhaErrada@789',
      },
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(400);
        expect(response.body.message).to.eq('As senhas não conferem');
      });
  });

  // RF0022 - Alterar cliente inexistente
  it('RF0022 - deve retornar 404 ao alterar cliente inexistente', () => {
    cy.request({
      method: 'PATCH',
      url: `${baseUrl}/customers/999999`,
      body: { name: 'Teste' },
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(404);
      });
  });

});
