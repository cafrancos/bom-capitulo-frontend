/// <reference types="cypress" />
import type { SeededCustomer } from "../../support/commands";

describe("Criação de pedido", () => {
  let customer: SeededCustomer;

  beforeEach(() => {
    cy.seedCustomer({ name: "Cliente Pedido UI" }).then((seeded) => {
      customer = seeded;
      cy.seedAddress(seeded.id, { identifierName: "Entrega", city: "São Paulo", state: "SP" });
      cy.seedCreditCard(seeded.id, { brand: "Visa", cardNumber: "4111111111111111" });
      cy.loginAsCustomer(String(seeded.id), seeded.password);
      cy.location("pathname").should("eq", "/catalog");
    });
  });

  function goToCheckout() {
    cy.contains("a", "Carrinho").click();
    cy.contains("a", "Finalizar compra").click();
    cy.contains("h1", "Finalizar compra").should("be.visible");
  }

  function cartItem(title: string) {
    return cy.contains("a", title).parents('[class*="itemCard"]').first();
  }

  function selectCard(label: string) {
    cy.contains("label", label).find('input[type="checkbox"]').check();
  }

  function cardAmount(brand: string, lastFour: string) {
    return cy.get(`input[aria-label="Valor no cartão ${brand} final ${lastFour}"]`);
  }

  //cadastra um novo cartão durante a compra
  function addNewCard(card: { number: string; brand: string; month: string; year: string; cvv: string; saveToProfile?: boolean }) {
    cy.contains("button", "Novo cartão").click();
    cy.get('input[placeholder="Número do cartão"]').type(card.number);
    cy.get('input[placeholder="Nome impresso no cartão"]').type("Cliente Pedido UI");
    cy.get("select").select(card.brand);
    cy.get('input[placeholder="Mês de validade (ex: 12)"]').type(card.month);
    cy.get('input[placeholder="Ano de validade (ex: 2030)"]').type(card.year);
    cy.get('input[placeholder="Código de segurança (CVV)"]').type(card.cvv);
    if (card.saveToProfile) {
      cy.contains("Salvar este cartão no meu perfil").click();
    }
    cy.contains("button", "Usar cartão").click();
  }

  const MASTERCARD = { number: "5555555555554444", brand: "Mastercard", month: "12", year: "2031", cvv: "123" };
  const ELO = { number: "6362970000457013", brand: "Elo", month: "10", year: "2030", cvv: "321" };

  function finishOrder() {
    cy.contains("button", "Finalizar pedido").click();
    cy.contains("h1", "realizado!").should("be.visible");
    cy.contains("Em Processamento").should("be.visible");
  }

  // RF0031 - adicionar itens ao carrinho
  // RF0032 - alterar a quantidade de itens no carrinho
  // RN0031 - quantidade limitada ao estoque disponível
  describe("1. Inclusão de mais de um livro no carrinho e alteração da quantidade de itens", () => {

    // RF0031 / RF0032 - adicionar, alterar, excluir e visualizar itens no carrinho
    it("Incluir mais de um livro, alterar a quantidade e excluir itens do carrinho", () => {
      cy.addBookToCart("The Great Gatsby", 2);
      cy.addBookToCart("Verity", 1);
      cy.addBookToCart("O Pequeno Príncipe", 1);
      cy.screenshot("carrinho-itens-adicionados");
      cy.readingPause();

      cy.contains("a", "Carrinho").click();
      cy.contains("The Great Gatsby").should("be.visible");
      cy.contains("Verity").should("be.visible");
      cy.contains("O Pequeno Príncipe").should("be.visible");

      // RF0032 - editar a quantidade na visualização do carrinho
      cartItem("Verity").within(() => {
        cy.contains("button", "+").click();
        cy.contains("span", /^2$/).should("be.visible");
      });

      // RF0031 - excluir item
      cartItem("O Pequeno Príncipe").within(() => {
        cy.contains("button", "Remover").click();
      });
      cy.contains("O Pequeno Príncipe").should("not.exist");
      cy.screenshot("carrinho-quantidade-alterada");
      cy.readingPause();

      cy.contains("Subtotal (4 item(ns))").should("be.visible");
      cy.contains("R$ 137,80").should("be.visible");
    });

    // RN0031 - não permite adicionar além do estoque disponível
    it("RN0031 - não deve permitir adicionar quantidade acima do estoque", () => {
      const title = "Mulheres que Correm com os Lobos"; // 7 unidades em estoque
      cy.addBookToCart(title, 7);
      cy.contains(`"${title}" adicionado ao carrinho!`).should("be.visible");

      cy.contains("h2", title).parents('[class*="bookCard"]').first().within(() => {
        cy.contains("button", "+").should("be.disabled");
        cy.contains("button", "Adicionar ao carrinho").click();
      });
      cy.contains("Você já tem no carrinho todas as 7 unidades disponíveis.").should("be.visible");
      cy.screenshot("estoque-insuficiente");
      cy.readingPause();
    });
  });

  // RF0033 - realizar compra
  // RF0034 - calcular frete
  // RF0035 - selecionar endereço de entrega já cadastrado
  // RF0036 - selecionar cartão de crédito já cadastrado
  describe("2. Uma compra com endereço e cartão previamente cadastrados", () => {

    // compra só com dados já cadastrados no perfil
    it("Finalizar a compra com endereço e cartão previamente cadastrados", () => {
      cy.addBookToCart("The Great Gatsby", 1); 
      goToCheckout();

      // endereço de entrega já cadastrado
      cy.contains("label", "Entrega").find('input[type="radio"]').should("be.checked");
      cy.contains("Frete para São Paulo").should("contain", "R$ 12,00");
      cy.contains("R$ 44,50").should("be.visible");

      //cartão cadastrado
      selectCard("Visa **** 1111");
      cardAmount("Visa", "1111").should("have.value", "44,50");
      cy.screenshot("compra-endereco-cartao-cadastrados");
      cy.readingPause();

      finishOrder();
    });
  });

  // RF0035 - cadastrar novo endereço de entrega durante a compra, com opção de salvar no perfil
  // RN0023 - composição obrigatória do endereço
  // RF0036 - cadastrar novo cartão durante a compra, com opção de salvar no perfil
  // RN0024 - composição obrigatória do cartão de crédito
  // RN0025 - bandeiras de cartão permitidas
  describe("3. Uma compra com novo endereço e novo cartão cadastrados durante o processo, incorporados ao perfil do cliente", () => {

    //novo endereço e novo cartão salvos no perfil durante a compra
    it("Finalizar a compra com novo endereço e novo cartão incorporados ao perfil", () => {
      cy.addBookToCart("Verity", 1); // 36,40 + frete Sudeste (15,00 + 0,4 kg x 4) 16,60 = 53,00
      goToCheckout();

      // novo endereço de entrega, salvo no perfil
      cy.contains("button", "Novo endereço").click();
      cy.get('input[placeholder="Tipo de residência (ex: Casa, Apartamento)"]').type("Apartamento");
      cy.get("select").select("Avenida");
      cy.get('input[placeholder="Logradouro"]').type("Rio Branco");
      cy.get('input[placeholder="Número"]').type("156");
      cy.get('input[placeholder="Bairro"]').type("Centro");
      cy.get('input[placeholder="CEP"]').type("20040002");
      cy.get('input[placeholder="Cidade"]').type("Rio de Janeiro");
      cy.get('input[placeholder="Estado (ex: SP)"]').type("RJ");
      cy.contains("Salvar este endereço no meu perfil").click();
      cy.contains("button", "Usar endereço").click();

      //frete recalculado para a nova região
      cy.contains("Frete para Sudeste").should("contain", "R$ 16,60");
      cy.contains("R$ 53,00").should("be.visible");

      //novo cartão, salvo no perfil
      addNewCard({ ...MASTERCARD, saveToProfile: true });
      cardAmount("Mastercard", "4444").should("have.value", "53,00");
      cy.screenshot("compra-novo-endereco-novo-cartao");
      cy.readingPause();

      finishOrder();

      // Endereço e cartão foram incorporados ao perfil do cliente
      cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/addresses`)
        .its("body")
        .should((addresses: { city: string }[]) => {
          expect(addresses.some(address => address.city === "Rio de Janeiro")).to.eq(true);
        });
      cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/credit-cards`)
        .its("body")
        .should((cards: { lastFourDigits: string }[]) => {
          expect(cards.some(card => card.lastFourDigits === "4444")).to.eq(true);
        });
    });

    //composição obrigatória do novo endereço
    it("Exigir todos os campos obrigatórios do novo endereço", () => {
      cy.addBookToCart("O Pequeno Príncipe", 1);
      goToCheckout();

      cy.contains("button", "Novo endereço").click();
      cy.contains("button", "Usar endereço").click();
      cy.contains("Preencha todos os campos obrigatórios do endereço.").should("be.visible");
      cy.screenshot("novo-endereco-obrigatorios");
      cy.readingPause();
    });

    // composição obrigatória do novo cartão
    it("Exigir todos os campos do novo cartão", () => {
      cy.addBookToCart("O Pequeno Príncipe", 1);
      goToCheckout();

      cy.contains("button", "Novo cartão").click();
      cy.contains("button", "Usar cartão").click();
      cy.contains("Preencha todos os campos do cartão.").should("be.visible");
      cy.screenshot("novo-cartao-obrigatorios");
      cy.readingPause();
    });
  });

  // RF0036 - pagamento com mais de um cartão de crédito
  // RN0034 - valor mínimo de R$ 10,00 por cartão
  describe("4. Pagamento com mais de um cartão de crédito, respeitando o valor mínimo de cada cartão", () => {

    // dois cartões, cada um com R$ 10,00 ou mais
    it("Finalizar a compra pagando com dois cartões de crédito", () => {
      cy.addBookToCart("The Great Gatsby", 2);
      cy.addBookToCart("Verity", 2); // 137,80 + frete SP 17,20 = 155,00
      goToCheckout();

      cy.contains("R$ 155,00").should("be.visible");

      selectCard("Visa **** 1111");
      cardAmount("Visa", "1111").clear().type("100");
      addNewCard(MASTERCARD);
      cardAmount("Mastercard", "4444").should("have.value", "55,00");
      cy.screenshot("pagamento-dois-cartoes");
      cy.readingPause();

      finishOrder();
    });

    //Sem cupom, nenhum cartão pode ficar abaixo de R$ 10,00
    it("Recusar cartão com valor abaixo de R$ 10,00", () => {
      cy.addBookToCart("O Pequeno Príncipe", 1); // 19,50 + frete SP 11,00 = 30,50
      goToCheckout();

      selectCard("Visa **** 1111");
      cardAmount("Visa", "1111").clear().type("25");
      addNewCard(ELO);
      cardAmount("Elo", "7013").should("have.value", "5,50");

      cy.contains("button", "Finalizar pedido").click();
      cy.contains("O valor mínimo por cartão é R$ 10,00.").should("be.visible");
      cy.screenshot("cartao-minimo-10");
      cy.readingPause();
    });
  });

  // RF0037 - pagamento com cupons
  // RN0033 - apenas um cupom promocional por compra
  // RN0034 - valor mínimo de R$ 10,00 por cartão
  // RN0035 - com cupons, restante abaixo de R$ 10,00 pago em um único cartão
  describe("5. Pagamento com cartão de crédito e cupons, incluindo o caso de valor inferior a R$ 10,00 no cartão previsto na RN0035", () => {

    //Cupom promocional junto com cartões
    it("Finalizar a compra com cupom promocional e cartões de crédito", () => {
      cy.addBookToCart("The Great Gatsby", 2);
      cy.addBookToCart("Verity", 2); // total 155,00 - PROMO10 = 145,00 nos cartões
      goToCheckout();

      cy.get('input[placeholder="Código do cupom promocional"]').type("PROMO10");
      cy.contains("button", "Aplicar").click();
      cy.contains("PROMO10 — R$ 10,00").should("be.visible");

      selectCard("Visa **** 1111");
      cardAmount("Visa", "1111").clear().type("100");
      addNewCard(MASTERCARD);
      cardAmount("Mastercard", "4444").should("have.value", "45,00");
      cy.screenshot("pagamento-cupom-e-cartoes");
      cy.readingPause();

      finishOrder();

      // Detalhe do pedido mostra como foi pago
      cy.contains("a", "Ver meus pedidos").click();
      cy.contains("Ver detalhes").click();
      cy.contains("Cupom promocional PROMO10 — R$ 10,00").should("be.visible");
      cy.contains("Cartão Visa **** 1111 — R$ 100,00").should("be.visible");
      cy.contains("Cartão Mastercard **** 4444 — R$ 45,00").should("be.visible");
      cy.screenshot("pedido-detalhe-pagamento");
      cy.readingPause();
    });

    // Com cupom, o restante abaixo de R$ 10,00 pode ser pago em um único cartão
    it("RN0035 - deve aceitar cupom de troca com valor abaixo de R$ 10,00 no cartão", () => {
      cy.seedExchangeCoupon(customer.id, 25).then((couponCode) => {
        cy.addBookToCart("O Pequeno Príncipe", 1); // total 30,50 - cupom 25,00 = 5,50 no cartão
        goToCheckout();

        cy.contains("label", couponCode).find('input[type="checkbox"]').check();
        selectCard("Visa **** 1111");
        cardAmount("Visa", "1111").should("have.value", "5,50");
        cy.screenshot("cupom-troca-cartao-abaixo-10");
        cy.readingPause();

        finishOrder();
      });
    });

    // Restante abaixo de R$ 10,00 não pode ser dividido em mais de um cartão
    it("Exigir um único cartão quando o restante após os cupons é menor que R$ 10,00", () => {
      cy.seedExchangeCoupon(customer.id, 25).then((couponCode) => {
        cy.addBookToCart("O Pequeno Príncipe", 1); // restante 5,50
        goToCheckout();

        cy.contains("label", couponCode).find('input[type="checkbox"]').check();
        selectCard("Visa **** 1111");
        cardAmount("Visa", "1111").clear().type("3");
        addNewCard(ELO);
        cardAmount("Elo", "7013").should("have.value", "2,50");

        cy.contains("button", "Finalizar pedido").click();
        cy.contains("Com cupons, o restante abaixo de R$ 10,00 deve ser pago em um único cartão.").should("be.visible");
        cy.screenshot("cupom-restante-um-cartao");
        cy.readingPause();
      });
    });

    //  com cupom, mas restante de R$ 10,00 ou mais: volta o mínimo por cartão
    it("Exigir R$ 10,00 por cartão quando o restante após os cupons é R$ 10,00 ou mais", () => {
      cy.seedExchangeCoupon(customer.id, 25).then((couponCode) => {
        cy.addBookToCart("The Great Gatsby", 2); // 79,00 - cupom 25,00 = 54,00
        goToCheckout();

        cy.contains("label", couponCode).find('input[type="checkbox"]').check();
        selectCard("Visa **** 1111");
        cardAmount("Visa", "1111").clear().type("50");
        addNewCard(ELO);
        cardAmount("Elo", "7013").should("have.value", "4,00");

        cy.contains("button", "Finalizar pedido").click();
        cy.contains("O valor mínimo por cartão é R$ 10,00.").should("be.visible");
        cy.screenshot("cupom-restante-alto-minimo-10");
        cy.readingPause();
      });
    });

    // Apenas um cupom promocional por compra
    it("Permitir apenas um cupom promocional por compra", () => {
      cy.addBookToCart("The Great Gatsby", 2);
      goToCheckout();

      cy.get('input[placeholder="Código do cupom promocional"]').type("PROMO10");
      cy.contains("button", "Aplicar").click();
      cy.contains("PROMO10 — R$ 10,00").should("be.visible");

      cy.get('input[placeholder="Código do cupom promocional"]').type("PROMO15");
      cy.contains("button", "Aplicar").click();
      cy.contains("Apenas um cupom promocional pode ser utilizado por compra.").should("be.visible");
      cy.screenshot("cupom-promocional-unico");
      cy.readingPause();
    });
  });

  // RF0037 - pagamento com cupons
  // RN0036 - cupom de troca para a diferença quando os cupons superam o valor da compra
  describe("6. Uso de cupons cujo valor supere o da compra, com a emissão de cupom de troca para a diferença", () => {

    // Cupons acima do valor da compra geram um cupom de troca com a diferença
    it("Emitir cupom de troca quando os cupons superam o valor da compra", () => {
      cy.seedExchangeCoupon(customer.id, 50).then((couponCode) => {
        cy.addBookToCart("O Pequeno Príncipe", 1); // total 30,50 -> diferença de 19,50
        goToCheckout();

        cy.contains("label", couponCode).find('input[type="checkbox"]').check();
        cy.contains("A pagar com cartões").parent().should("contain", "R$ 0,00");
        cy.screenshot("cupom-maior-que-compra");
        cy.readingPause();

        finishOrder();
        cy.contains("Geramos um cupom de troca com a diferença").should("contain", "R$ 19,50");
        cy.screenshot("cupom-troca-emitido");
        cy.readingPause();

        // O cupom usado foi consumido e o novo cupom de troca está disponível para o cliente
        cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/coupons`)
          .its("body")
          .should((coupons: { code: string; value: number }[]) => {
            expect(coupons.some(coupon => coupon.code === couponCode)).to.eq(false);
            expect(coupons.some(coupon => coupon.value === 19.5)).to.eq(true);
          });
      });
    });
  });

  // RF0038 - finalizar compra com status EM PROCESSAMENTO
  describe("7. O pedido finalizado foi registrado com status EM PROCESSAMENTO", () => {

    // Após a finalização, o status da compra deve ser EM PROCESSAMENTO
    it("Deve registrar o pedido finalizado com status EM PROCESSAMENTO", () => {
      cy.addBookToCart("The Great Gatsby", 1);
      goToCheckout();
      selectCard("Visa **** 1111");
      finishOrder();
      cy.screenshot("pedido-em-processamento");
      cy.readingPause();

      // Status nos pedidos do cliente
      cy.contains("a", "Ver meus pedidos").click();
      cy.contains("Em Processamento").should("be.visible");
      cy.contains("R$ 44,50").should("be.visible");

      // Status no detalhe do pedido
      cy.contains("Ver detalhes").click();
      cy.contains("Em Processamento").should("be.visible");
      cy.screenshot("pedido-detalhe-em-processamento");
      cy.readingPause();

      // Status registrado no backend
      cy.request(`${Cypress.expose("apiUrl")}/customers/${customer.id}/orders`)
        .its("body")
        .should((orders: { status: string }[]) => {
          expect(orders).to.have.length(1);
          expect(orders[0].status).to.eq("PROCESSING");
        });
    });
  });
});
