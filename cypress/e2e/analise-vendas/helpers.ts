/// <reference types="cypress" />

// Passos comuns dos cenários da análise de vendas (RF0055 / RNF0043 / RNF0011)

// Período coberto pela massa de dados (npm run seed:vendas no back): só vendas históricas
export const SEED_PERIOD = { start: "2026-01-01", end: "2026-06-30" };

const pad = (value: number) => String(value).padStart(2, "0");

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Período do mês atual: do dia 1 até hoje
export function currentMonthPeriod() {
  const today = new Date();
  return {
    start: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`,
    end: toIsoDate(today),
    monthKey: `${today.getFullYear()}-${pad(today.getMonth() + 1)}`,
  };
}

// Mesmo formato da tela: R$ 1.234,50
export function formatMoney(value: number): string {
  return `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Abre a aba do gráfico logado como administrador e espera a primeira consulta
export function openChart() {
  cy.intercept("GET", "**/admin/analytics/sales-history*").as("salesHistory");
  cy.openAdminTab("Gráfico de Análise");
  cy.wait("@salesHistory");
}

// Digita a data no calendário da tela (formato dd/mm/aaaa) e fecha o calendário
export function typeDate(selector: string, isoDate: string) {
  const [year, month, day] = isoDate.split("-");
  cy.get(selector).clear().type(`${day}/${month}/${year}{esc}`);
}

// RF0055 - informa a data de início e a de fim
export function setPeriod(start: string, end: string) {
  typeDate("#chart-start", start);
  typeDate("#chart-end", end);
}

// RF0055 - deixa selecionadas somente as categorias informadas
// (a caixa de seleção fica escondida pelo estilo da etiqueta colorida, por isso o force)
export function selectCategories(categories: string[]) {
  for (const category of categories) {
    cy.contains("label", category).find('input[type="checkbox"]').check({ force: true });
  }
  cy.get('[class*="categoryChip"]').each((chip) => {
    if (!categories.includes(chip.text().trim())) {
      cy.wrap(chip).find('input[type="checkbox"]').uncheck({ force: true });
    }
  });
}

export interface ExpectedSales {
  months: string[];                       // "AAAA-MM"
  values: Record<string, number[]>;       // por categoria, um valor por mês
}

// Soma das vendas ENTREGUE registradas na base, calculada aqui a partir das compras e das categorias
// (caminho independente da consulta do gráfico): preço x quantidade por mês da compra e categoria do livro
export function expectedSales(start: string, end: string, categories: string[]): Cypress.Chainable<ExpectedSales> {
  const api = Cypress.expose("apiUrl");
  return cy.request(`${api}/admin/stock`).its("body").then((stock: { bookId: number; category: string }[]) => {
    const categoryOf = new Map(stock.map(book => [book.bookId, book.category]));
    return cy.request(`${api}/admin/orders?status=DELIVERED`).its("body").then((orders: {
      createdAt: string; items: { bookId: number; unitPrice: number; quantity: number }[];
    }[]) => {
      const months: string[] = [];
      let [year, month] = start.slice(0, 7).split("-").map(Number);
      const [endYear, endMonth] = end.slice(0, 7).split("-").map(Number);
      while (year < endYear || (year === endYear && month <= endMonth)) {
        months.push(`${year}-${pad(month)}`);
        month++;
        if (month > 12) { month = 1; year++; }
      }

      const values: Record<string, number[]> = Object.fromEntries(categories.map(category => [category, months.map(() => 0)]));
      for (const order of orders) {
        const created = new Date(order.createdAt);
        const day = toIsoDate(created);
        if (day < start || day > end) continue;
        const monthIndex = months.indexOf(`${created.getFullYear()}-${pad(created.getMonth() + 1)}`);
        for (const item of order.items) {
          const category = categoryOf.get(item.bookId);
          if (category && values[category]) values[category][monthIndex] += item.unitPrice * item.quantity;
        }
      }
      for (const category of categories) {
        values[category] = values[category].map(value => Math.round(value * 100) / 100);
      }
      return { months, values };
    });
  });
}

// Confere a tabela de valores do gráfico, mês a mês e categoria a categoria
export function expectTable(expected: ExpectedSales) {
  cy.get('[data-testid="sales-table"] tbody tr[data-month]:not([data-month="total"])')
    .should("have.length", expected.months.length);
  expected.months.forEach((month, index) => {
    for (const [category, values] of Object.entries(expected.values)) {
      cy.get(`[data-testid="sales-table"] tr[data-month="${month}"] td[data-category="${category}"]`)
        .should("have.text", formatMoney(values[index]));
    }
  });
}

// Fotografa o gráfico (e a tabela abaixo dele) depois de desenhado
export function screenshotChart(name: string) {
  cy.get('[data-testid="sales-chart"] svg').should("exist");
  cy.get('[data-testid="sales-chart"]').screenshotCard(name);
  cy.readingPause();
}
