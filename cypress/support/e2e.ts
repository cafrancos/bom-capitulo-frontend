// ***********************************************************
// This example support/e2e.ts is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

// Import commands.js using ES2015 syntax:

/// <reference types="cypress" />
import { useAdminTokenForSetup } from './commands'

// Livros comprados nos testes: o estoque é reposto quando fica baixo, para que as vendas
// aprovadas em execuções anteriores (baixa no estoque, RF0053) não esgotem os livros.
// "Mulheres que Correm com os Lobos" (9) fica de fora: o teste da RN0031 usa o estoque original dele.
const BOOKS_SOLD_IN_TESTS = [1, 2, 3, 4, 5, 11];

before(() => {
  // Login do administrador usado pelos arranjos que chamam as rotas /admin (ver commands.ts)
  cy.adminToken().then((token) => useAdminTokenForSetup(token));
  cy.replenishStock(BOOKS_SOLD_IN_TESTS);
});

// Cada teste começa com os parâmetros padrão e sem itens bloqueados por clientes de testes anteriores
afterEach(() => {
  cy.clearSeededCarts();
  cy.setSettings({ cartReservationSeconds: 1800, cartExpirationWarningSeconds: 300, paymentValidationDelaySeconds: 10 });
});
