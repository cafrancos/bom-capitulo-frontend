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

export interface SeededOrder {
  id: number;
  total: number;
}

export interface SeedOrderOptions {
  addressId: number;
  creditCardId: number;
  couponCodes?: string[];
  cardAmount?: number;
}

// Status até onde a compra é levada pelo administrador (via API)
export type OrderStage = "APPROVED" | "IN_TRANSIT" | "DELIVERED";

// Clientes criados no teste atual (seus carrinhos são esvaziados ao fim de cada teste)
export const seededCustomerIds: number[] = [];

export interface StockPosition {
  bookId: number;
  title: string;
  quantity: number;
  reserved: number;
  blocked: number;
  available: number;
}

// Compra padrão: 2 x The Great Gatsby (R$ 32,50) + 1 x Verity (R$ 36,40) = R$ 101,40.
// A API usa o preço do cadastro e calcula o frete: SP, R$ 10,00 + 1,4 kg x R$ 4,00 = R$ 15,60. Total: R$ 117,00
export const SEED_ORDER_ITEMS = [
  { bookId: 1, quantity: 2 },
  { bookId: 3, quantity: 1 },
];
export const SEED_ORDER_TOTAL = 117;

// Endereço padrão dos clientes criados pelos testes
const SEED_ADDRESS = {
  residenceType: "Casa",
  streetType: "Rua",
  street: "Rua das Flores",
  number: "123",
  neighborhood: "Centro",
  zipCode: "01001000",
  city: "São Paulo",
  state: "SP",
  country: "Brasil",
};

// Pedidos, trocas, estoque, parâmetros e log de transações exigem o login do administrador na API.
// Os arranjos de cenário que chamam essas rotas recebem o token do administrador (obtido no before
// global de e2e.ts); uma requisição que já informa Authorization é enviada como está.
const ADMIN_ROUTES = /\/admin\/(orders|exchanges|stock|settings|transaction-logs)(\/|\?|$)/;
let adminTokenForSetup: string | undefined;

export function useAdminTokenForSetup(token: string): void {
  adminTokenForSetup = token;
}

Cypress.Commands.overwrite("request", (originalFn, ...args: unknown[]) => {
  const options: Partial<Cypress.RequestOptions> =
    typeof args[0] === "object" ? { ...(args[0] as Partial<Cypress.RequestOptions>) }
      : args.length === 1 ? { url: args[0] as string }
        : { method: args[0] as Cypress.HttpMethod, url: args[1] as string, body: args[2] };
  const token = adminTokenForSetup;
  const headers = (options.headers ?? {}) as Record<string, string>;
  if (token && options.url && ADMIN_ROUTES.test(options.url) && !headers.Authorization) {
    options.headers = { ...headers, Authorization: `Bearer ${token}` };
  }
  return originalFn(options);
});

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
      seedExchangeCoupon(customerId: number, value: number): Chainable<string>;
      addBookToCart(title: string, quantity?: number): Chainable<void>;
      readingPause(): Chainable<void>;
      seedOrder(customerId: number, options: SeedOrderOptions): Chainable<SeededOrder>;
      advanceOrder(orderId: number, stage: OrderStage): Chainable<void>;
      seedExchange(customerId: number, orderId: number, body?: Record<string, unknown>): Chainable<number>;
      authorizeExchange(exchangeId: number): Chainable<void>;
      openAdminTab(tab: "Clientes" | "Pedidos" | "Trocas" | "Estoque" | "Gráfico de Análise"): Chainable<void>;
      adminToken(): Chainable<string>;
      adminStockRow(bookId: number): Chainable<JQuery<HTMLElement>>;
      adminOrderCard(orderId: number): Chainable<JQuery<HTMLElement>>;
      adminExchangeCard(exchangeId: number): Chainable<JQuery<HTMLElement>>;
      confirmAdminAction(): Chainable<void>;
      confirmItemsReceived(returnToStock: boolean): Chainable<void>;
      setSettings(settings: Record<string, number>): Chainable<void>;
      stockOf(bookId: number): Chainable<StockPosition>;
      replenishStock(bookIds: number[], minimum?: number): Chainable<void>;
      waitForOrderStatus(orderId: number, status: string): Chainable<void>;
      lastOrderId(customerId: number): Chainable<number>;
      settlePendingOrders(bookId: number): Chainable<void>;
      loginAndOpenCatalog(customer: SeededCustomer): Chainable<void>;
      clearSeededCarts(): Chainable<void>;
      screenshotCard(name: string): Chainable<void>;
    }
  }
}

//dados pessoais obrigatórios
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

//telefone (tipo, DDD e número)
Cypress.Commands.add("fillPhoneSection", (data: RegisterFormData) => {
  cy.contains("h4", "Telefone")
    .next()
    .within(() => {
      cy.get("select").select(data.phoneType);
      cy.get('input[placeholder="DDD"]').type(data.ddd);
      cy.get('input[placeholder="Número"]').type(data.phoneNumber);
    });
});

//senha e confirmação
Cypress.Commands.add("fillPasswordSection", (data: RegisterFormData) => {
  cy.get('input[placeholder="Insira sua senha"]').type(data.password);
  cy.get('input[placeholder="Confirmar senha"]').type(data.confirmPassword);
});

//ndereço de cobrança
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

Cypress.Commands.add("useSameAddressForDelivery", () => {
  cy.contains("Usar o mesmo endereço de cobrança para entrega").click();
});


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

Cypress.Commands.add("readingPause", () => {
  cy.wait(Number(Cypress.expose("readingPauseMs")) || 1);
});

// RF0025 - login do cliente pela tela
Cypress.Commands.add("loginAsCustomer", (clientCode: string, password: string) => {
  cy.visit("/");
  cy.get("select").select("Cliente");
  // Aguarda cada campo estar habilitado antes de digitar. Os campos de login nunca são desabilitados
  // pela tela, mas o Cypress às vezes acusa o campo de senha como desabilitado logo após confirmar que
  // está habilitado; por isso a digitação usa force (sem repetir a checagem de acionabilidade).
  cy.get('input[placeholder="Código de cliente (ex:41)"]').should("be.enabled").type(clientCode, { force: true });
  cy.get('input[placeholder="Senha"]').should("be.enabled").type(password, { force: true });

  // Aguarda a requisição de login terminar (sucesso ou falha) antes de seguir,
  // evitando que um cy.visit() subsequente chegue antes do sessionStorage
  // ser preenchido (a navegação pós-login é assíncrona).
  cy.intercept("POST", "**/customers/login").as("loginRequest");
  cy.contains("button", "Entrar").click();
  cy.wait("@loginRequest");
});


Cypress.Commands.add("seedCustomer", (overrides = {}) => {
  const timestamp = Date.now();
  const password = (overrides.password as string) ?? "Senha@123";
  // RN0021/RN0022/RN0026 - a API exige telefone e endereços de cobrança e de entrega no cadastro
  const payload = {
    name: "Cliente Seed",
    email: `seed_${timestamp}@email.com`,
    cpf: `${Math.floor(Math.random() * 90000000000) + 10000000000}`,
    gender: "Feminino",
    birthDate: "1995-03-20",
    password,
    confirmPassword: password,
    phone: { type: "Celular", areaCode: "11", number: "987654321" },
    billingAddress: SEED_ADDRESS,
    deliveryAddress: SEED_ADDRESS,
    ...overrides,
  };

  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers`, payload)
    .then((response) => {
      seededCustomerIds.push(response.body.id);
      return response;
    })
    .then((response) => ({
      id: response.body.id,
      name: response.body.name,
      email: response.body.email,
      cpf: response.body.cpf,
      password,
    }));
});


// Endereços de cobrança e de entrega: o cliente já é cadastrado com um de cada (seedCustomer), então
// o seedAddress atualiza o existente com esse nome; outros nomes ("Trabalho", ...) criam um endereço novo
Cypress.Commands.add("seedAddress", (customerId: number, overrides = {}) => {
  const { identifierName = "Cobrança", ...fields } = overrides as Record<string, unknown>;
  const api = `${Cypress.expose("apiUrl")}/customers/${customerId}/addresses`;
  const toSeeded = (response: Cypress.Response<{ id: number; identifierName: string; city: string }>) => ({
    id: response.body.id,
    identifierName: response.body.identifierName,
    city: response.body.city,
  });

  return cy.request(api).its("body").then((addresses: { id: number; identifierName: string }[]) => {
    const existing = addresses.find(address => address.identifierName === identifierName);
    if (existing && (identifierName === "Cobrança" || identifierName === "Entrega")) {
      return cy.request("PATCH", `${api}/${existing.id}`, { ...SEED_ADDRESS, ...fields }).then(toSeeded);
    }
    return cy.request("POST", api, { ...SEED_ADDRESS, identifierName, ...fields }).then(toSeeded);
  });
});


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

// RF0037 - cria um cupom de troca para o cliente direto na API (arranjo de cenário)
Cypress.Commands.add("seedExchangeCoupon", (customerId: number, value: number) => {
  const code = `TROCA-CY${Date.now()}`;
  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers/${customerId}/coupons`, { code, value })
    .then(() => code);
});

// RF0031/RF0032 - adiciona um livro ao carrinho pelo catálogo, já escolhendo a quantidade
Cypress.Commands.add("addBookToCart", (title: string, quantity = 1) => {
  cy.contains("h2", title)
    .parents('[class*="bookCard"]')
    .first()
    .within(() => {
      for (let i = 1; i < quantity; i++) {
        cy.contains("button", "+").click();
      }
      cy.contains("button", "Adicionar ao carrinho").click();
    });
});

// RF0038 - cria uma compra (EM PROCESSAMENTO) direto na API (arranjo de cenário).
// Sem cupons, o cartão paga o total; com cupons, informe o restante em cardAmount.
Cypress.Commands.add("seedOrder", (customerId: number, options: SeedOrderOptions) => {
  const cardAmount = options.cardAmount ?? SEED_ORDER_TOTAL;
  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers/${customerId}/orders`, {
      items: SEED_ORDER_ITEMS,
      addressId: options.addressId,
      couponCodes: options.couponCodes ?? [],
      cardPayments: cardAmount > 0 ? [{ creditCardId: options.creditCardId, amount: cardAmount }] : [],
    })
    .then((response) => ({ id: response.body.id, total: response.body.total }));
});

// RN0038/RF0039/RF0040 - leva a compra até o status informado, como o administrador faria
Cypress.Commands.add("advanceOrder", (orderId: number, stage: OrderStage) => {
  const api = Cypress.expose("apiUrl");
  // Dispara agora a validação do sistema (ela também roda sozinha após o atraso parametrizado)
  cy.request({ method: "POST", url: `${api}/admin/orders/${orderId}/payment-validation`, failOnStatusCode: false });
  cy.request(`${api}/admin/orders/${orderId}`).its("body.status").should("eq", "APPROVED");
  if (stage === "APPROVED") return;
  cy.request("PATCH", `${api}/admin/orders/${orderId}/dispatch`);
  if (stage === "IN_TRANSIT") return;
  cy.request("PATCH", `${api}/admin/orders/${orderId}/deliver`);
});

// RF0041 - cria um pedido de troca direto na API (sem body: devolução da compra inteira)
Cypress.Commands.add("seedExchange", (customerId: number, orderId: number, body = {}) => {
  return cy
    .request("POST", `${Cypress.expose("apiUrl")}/customers/${customerId}/orders/${orderId}/exchanges`, body)
    .its("body.id");
});

// RF0042 - autoriza a troca direto na API (arranjo de cenário)
Cypress.Commands.add("authorizeExchange", (exchangeId: number) => {
  cy.request("PATCH", `${Cypress.expose("apiUrl")}/admin/exchanges/${exchangeId}/authorize`);
});

// Login do administrador pela API (usuário e senha do .env do back; padrão admin / Admin@123)
Cypress.Commands.add("adminToken", () => {
  return cy.request("POST", `${Cypress.expose("apiUrl")}/admin/login`, {
    username: Cypress.expose("adminUser") ?? "admin",
    password: Cypress.expose("adminPassword") ?? "Admin@123",
  }).its("body.token");
});

// Abre uma aba do painel já logado como administrador (o painel exige o perfil administrador)
Cypress.Commands.add("openAdminTab", (tab) => {
  cy.adminToken().then((token) => {
    cy.visit("/admin", {
      onBeforeLoad(win) {
        win.sessionStorage.setItem("admin", JSON.stringify({ token, name: "Administrador" }));
      },
    });
  });
  cy.get("nav").contains("button", tab).click();
  cy.contains("h1", tab).should("be.visible");
});

// Cartão de uma compra na aba Pedidos ("#1" não casa com "#10").
// Busca cartão e texto juntos para o Cypress repetir a busca quando a lista recarrega.
Cypress.Commands.add("adminOrderCard", (orderId: number) => {
  return cy.contains('[class*="orderCard"]', new RegExp(`Pedido #${orderId}(?!\\d)`));
});

// Linha de um livro na aba Estoque (posição registrada no banco)
Cypress.Commands.add("adminStockRow", (bookId: number) => {
  return cy.get(`tr[data-book-id="${bookId}"]`);
});

// Cartão de um pedido de troca na aba Trocas
Cypress.Commands.add("adminExchangeCard", (exchangeId: number) => {
  return cy.contains('[class*="orderCard"]', new RegExp(`Troca #${exchangeId} — `));
});

// RF0044 - confirma o recebimento dos itens no modal da aba Trocas
Cypress.Commands.add("confirmItemsReceived", (returnToStock: boolean) => {
  cy.contains("h3", "Confirmar recebimento dos itens").parent().within(() => {
    if (returnToStock) {
      cy.contains("label", "Retornar itens ao estoque").find('input[type="checkbox"]').check();
    }
    cy.contains("button", /^Confirmar recebimento$/).click();
  });
});

// Screenshot só da área visível, com o cartão do pedido/troca em destaque
// (e o aviso aberto por cima, se houver), em vez da página inteira do painel
Cypress.Commands.add("screenshotCard", { prevSubject: "element" }, (subject, name: string) => {
  cy.wrap(subject).scrollIntoView({ offset: { top: -120, left: 0 } });
  cy.screenshot(name, { capture: "viewport" });
});

// Parâmetros do sistema (ex.: cartReservationSeconds, paymentValidationDelaySeconds)
Cypress.Commands.add("setSettings", (settings: Record<string, number>) => {
  cy.request("PATCH", `${Cypress.expose("apiUrl")}/admin/settings`, settings);
});

// Posição de estoque de um livro: físico, reservado em carrinhos, bloqueado em compras e disponível
Cypress.Commands.add("stockOf", (bookId: number) => {
  return cy.request(`${Cypress.expose("apiUrl")}/admin/stock`)
    .its("body")
    .then((positions: StockPosition[]) => positions.find(position => position.bookId === bookId)!);
});

// RF0051 - entrada em estoque quando o disponível estiver abaixo do mínimo (arranjo de cenário).
// RN0050 - a entrada exige custo, fornecedor e data; o custo de teste (R$ 1,00) fica abaixo dos custos
// do catálogo, para não alterar o valor de venda (RN0051 usa o maior custo).
Cypress.Commands.add("replenishStock", (bookIds: number[], minimum = 40) => {
  const today = new Date().toISOString().slice(0, 10);
  for (const bookId of bookIds) {
    cy.stockOf(bookId).then((position) => {
      if (position.available < minimum) {
        cy.request("POST", `${Cypress.expose("apiUrl")}/admin/stock/${bookId}/entries`, {
          quantity: 100, costValue: 1, supplierId: 1, entryDate: today,
        });
      }
    });
  }
});

// RN0037/RN0038 - aguarda o sistema validar o pagamento (consulta a cada 250 ms, até 30 s)
Cypress.Commands.add("waitForOrderStatus", (orderId: number, status: string) => {
  const check = (attemptsLeft: number): void => {
    cy.request(`${Cypress.expose("apiUrl")}/admin/orders/${orderId}`).its("body.status").then((current) => {
      if (current === status) return;
      if (attemptsLeft <= 0) throw new Error(`O pedido #${orderId} está ${current}; esperado ${status}`);
      cy.wait(250);
      check(attemptsLeft - 1);
    });
  };
  check(120);
});

// Login pela tela e espera o catálogo terminar de carregar o carrinho e o estoque,
// para que uma navegação logo em seguida não interrompa essas consultas
Cypress.Commands.add("loginAndOpenCatalog", (customer: SeededCustomer) => {
  cy.intercept("GET", "**/customers/*/cart").as("catalogCart");
  cy.intercept("GET", "**/stock*").as("catalogStock");
  cy.loginAsCustomer(String(customer.id), customer.password);
  cy.location("pathname").should("eq", "/catalog");
  cy.wait(["@catalogCart", "@catalogStock"]);
  cy.contains("livro(s)").should("be.visible");
});

// Antes de medir o estoque de um livro: o sistema valida já as compras pendentes dele
// (de cenários anteriores), para que essas baixas não se misturem com as do cenário atual
Cypress.Commands.add("settlePendingOrders", (bookId: number) => {
  cy.setSettings({ paymentValidationDelaySeconds: 0 });
  const check = (attemptsLeft: number): void => {
    cy.stockOf(bookId).its("blocked").then((blocked) => {
      if (blocked === 0) return;
      if (attemptsLeft <= 0) throw new Error(`Ainda há ${blocked} unidade(s) do livro ${bookId} em compras pendentes`);
      cy.wait(250);
      check(attemptsLeft - 1);
    });
  };
  check(80);
  cy.setSettings({ paymentValidationDelaySeconds: 10 });
});

// Compra mais recente do cliente
Cypress.Commands.add("lastOrderId", (customerId: number) => {
  return cy.request(`${Cypress.expose("apiUrl")}/customers/${customerId}/orders`).its("body.0.id");
});

// Esvazia os carrinhos de todos os clientes criados neste arquivo de teste, liberando os itens
// bloqueados (RN0044). É idempotente: os carrinhos já vazios são limpos de novo sem efeito.
Cypress.Commands.add("clearSeededCarts", () => {
  for (const id of [...seededCustomerIds]) {
    // 404: cliente inativado pelo próprio teste (não tem mais carrinho)
    cy.request({ method: "DELETE", url: `${Cypress.expose("apiUrl")}/customers/${id}/cart`, failOnStatusCode: false })
      .its("status").should("be.oneOf", [200, 404]);
  }
});

// Confirma o modal "Confirmar ação" do painel administrativo
Cypress.Commands.add("confirmAdminAction", () => {
  cy.contains("h3", "Confirmar ação").parent().contains("button", "Confirmar").click();
});

export {};
