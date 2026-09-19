/// <reference types="cypress" />

describe('RF0024 - Consultar Cliente', () => {

  const baseUrl = 'http://localhost:3000';
  let customerId: number;

  // Cria um cliente antes dos testes
  before(() => {
    cy.request('POST', `${baseUrl}/customers`, {
      name: 'Cliente Consulta',
      email: `consulta_${Date.now()}@email.com`,
      cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
      gender: 'Feminino',
      birthDate: '1995-03-20',
      password: 'Senha@123',
      confirmPassword: 'Senha@123',
    }).then((response) => {
      customerId = response.body.id;
    });
  });

  // RF0024 - Listar clientes ativos
  it('RF0024 - deve listar apenas clientes ativos', () => {
    cy.request('GET', `${baseUrl}/customers`)
      .then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body).to.be.an('array');
        response.body.forEach((customer: any) => {
          expect(customer.isActive).to.eq(true);
        });
      });
  });

  // RF0024 - Consultar cliente por id
  it('RF0024 - deve consultar cliente por id', () => {
    cy.request('GET', `${baseUrl}/customers/${customerId}`)
      .then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.id).to.eq(customerId);
        expect(response.body.name).to.eq('Cliente Consulta');
      });
  });

  // RF0024 - Cliente inexistente deve retornar 404
  it('RF0024 - deve retornar 404 para cliente inexistente', () => {
    cy.request({
      method: 'GET',
      url: `${baseUrl}/customers/999999`,
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(404);
        expect(response.body.message).to.eq('Cliente não encontrado');
      });
  });

});
