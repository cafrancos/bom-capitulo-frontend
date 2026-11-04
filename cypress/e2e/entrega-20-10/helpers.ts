/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

// Passos comuns dos cenários da entrega de 20/10 (caso de uso de venda)

export interface Scenario {
  customer: SeededCustomer;
  addressId: number;
  cardId: number;
}

// Livros do catálogo (mock do front) usados nos cenários
export const GATSBY = { bookId: 1, title: "The Great Gatsby" };          // R$ 32,50 — frete SP R$ 12,00
export const VERITY = { bookId: 3, title: "Verity" };                    // R$ 36,40
export const PEQUENO_PRINCIPE = { bookId: 11, title: "O Pequeno Príncipe" }; // R$ 19,50 — frete SP R$ 11,00

export const MASTERCARD = { number: "5555555555554444", brand: "Mastercard", month: "12", year: "2031", cvv: "123" };
export const ELO = { number: "6362970000457013", brand: "Elo", month: "10", year: "2030", cvv: "321" };

// Cliente com endereço de entrega em São Paulo e cartão Visa final 1111 cadastrados
export function prepareCustomer(name: string, scenario: Partial<Scenario>) {
  cy.seedCustomer({ name }).then((customer) => {
    scenario.customer = customer;
    cy.seedAddress(customer.id, { identifierName: "Entrega", city: "São Paulo", state: "SP" })
      .then((address) => { scenario.addressId = address.id; });
    cy.seedCreditCard(customer.id, { brand: "Visa", cardNumber: "4111111111111111" })
      .then((card) => { scenario.cardId = card.id; });
  });
}

export function loginAs(customer: SeededCustomer) {
  cy.loginAndOpenCatalog(customer);
}

export function goToCheckout() {
  cy.contains("a", "Carrinho").click();
  cy.contains("a", "Finalizar compra").click();
  cy.contains("h1", "Finalizar compra").should("be.visible");
}

export function selectCard(label: string) {
  cy.contains("label", label).find('input[type="checkbox"]').check();
}

export function cardAmount(brand: string, lastFour: string) {
  return cy.get(`input[aria-label="Valor no cartão ${brand} final ${lastFour}"]`);
}

export function addNewCard(card: typeof MASTERCARD) {
  cy.contains("button", "Novo cartão").click();
  cy.get('input[placeholder="Número do cartão"]').type(card.number);
  cy.get('input[placeholder="Nome impresso no cartão"]').type("Cliente Entrega");
  cy.get("select").select(card.brand);
  cy.get('input[placeholder="Mês de validade (ex: 12)"]').type(card.month);
  cy.get('input[placeholder="Ano de validade (ex: 2030)"]').type(card.year);
  cy.get('input[placeholder="Código de segurança (CVV)"]').type(card.cvv);
  cy.contains("button", "Usar cartão").click();
}

// RF0038 - finaliza a compra: o pedido fica EM PROCESSAMENTO
export function finishOrder() {
  cy.contains("button", "Finalizar pedido").click();
  cy.contains("h1", "realizado!").should("be.visible");
  cy.contains("Em Processamento").should("be.visible");
}

// Usa um cupom de troca disponível no checkout
export function selectExchangeCoupon(code: string) {
  cy.contains("label", code).find('input[type="checkbox"]').check();
}

// Compra entregue (arranjo pela API): finalizada, aprovada, despachada e entregue
export function deliveredOrder(scenario: Partial<Scenario>) {
  return cy.seedOrder(scenario.customer!.id, { addressId: scenario.addressId!, creditCardId: scenario.cardId! })
    .then((order) => {
      cy.advanceOrder(order.id, "DELIVERED");
      return cy.wrap(order.id);
    });
}

// Colunas da aba Estoque do administrador (valores registrados no banco)
const STOCK_COLUMNS = { quantity: 1, reserved: 2, blocked: 3, available: 4 } as const;

// Mostra a linha do livro na aba Estoque, confere os valores informados e fotografa a tabela com a linha destacada
export function showStock(
  book: { bookId: number; title: string },
  expected: Partial<Record<keyof typeof STOCK_COLUMNS, number>>,
  screenshot: string,
) {
  cy.openAdminTab("Estoque");
  cy.adminStockRow(book.bookId).within(() => {
    cy.get("td").eq(0).should("have.text", book.title);
    for (const [column, value] of Object.entries(expected)) {
      cy.get("td").eq(STOCK_COLUMNS[column as keyof typeof STOCK_COLUMNS]).should("have.text", String(value));
    }
  });
  cy.adminStockRow(book.bookId).invoke("css", "outline", "3px solid #e65100");
  cy.get('[class*="stockTable"]').screenshotCard(screenshot);
  cy.readingPause();
}

export function apiUrl(path: string) {
  return `${Cypress.expose("apiUrl")}${path}`;
}
