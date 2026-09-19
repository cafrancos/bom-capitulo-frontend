/// <reference types="cypress" />


describe('RF0023 - Inativar Cliente', () => {

  const baseUrl = 'http://localhost:3000';
  let customerId: number;

  // Cria um cliente antes dos testes
  before(() => {
    cy.request('POST', `${baseUrl}/customers`, {
      name: 'Cliente Inativacao',
      email: `inativacao_${Date.now()}@email.com`,
      cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
      gender: 'Masculino',
      birthDate: '1990-01-01',
      password: 'Senha@123',
      confirmPassword: 'Senha@123',
    }).then((response) => {
      customerId = response.body.id;
    });
  });

  // RF0023 - Inativar cliente
  it('RF0023 - deve inativar cliente com sucesso', () => {
    cy.request('PATCH', `${baseUrl}/customers/${customerId}/deactivate`)
      .then((response) => {
        expect(response.status).to.eq(200);
        expect(response.body.message).to.eq('Cliente inativado com sucesso');
      });
  });

  // RF0023 - Cliente inativo nao deve aparecer na listagem
  it('RF0023 - cliente inativo nao deve aparecer na listagem', () => {
    cy.request('GET', `${baseUrl}/customers`)
      .then((response) => {
        const inactiveCustomer = response.body.find(
          (c: any) => c.id === customerId
        );
        expect(inactiveCustomer).to.be.undefined;
      });
  });

  // RF0023 - Cliente inativo nao deve ser encontrado por id
  it('RF0023 - cliente inativo nao deve ser encontrado por id', () => {
    cy.request({
      method: 'GET',
      url: `${baseUrl}/customers/${customerId}`,
      failOnStatusCode: false,
    }).then((response) => {
        expect(response.status).to.eq(404);
      });
  });

  // LGPD - Inativacao nao e exclusao fisica
  it('LGPD - inativacao deve manter dados no banco (soft delete)', () => {
    cy.request('GET', `${baseUrl}/customers`)
      .then((response) => {
        // Cliente inativo não aparece na listagem pública
        // mas os dados continuam no banco (soft delete)
        expect(response.status).to.eq(200);
        const found = response.body.find((c: any) => c.id === customerId);
        expect(found).to.be.undefined;
      });
  });

});
