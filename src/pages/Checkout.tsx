import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IMaskInput } from "react-imask";
import { useCart } from "../hooks/useCart";
import styles from "../styles/Checkout.module.css";
import { useBooks } from "../hooks/useBooks";
import { calculateFreight, isValidState, PRICE_PER_KG } from "../services/freightService";
import { getAddresses, createAddress } from "../services/addressService";
import { getCreditCards, createCreditCard } from "../services/creditCardService";
import { getExchangeCoupons, getPromotionalCoupon, type ApiCoupon } from "../services/couponService";
import { createOrder, apiErrorMessage } from "../services/orderService";
import type { Address } from "../types/customer/Address";
import type { PlacedOrder, PlacedOrderAddress } from "../types/order/PlacedOrder";

// RN0025 - bandeiras registradas no sistema
const ALLOWED_BRANDS = ["Visa", "Mastercard", "Elo", "American Express"];
// RN0034 - valor mínimo por cartão
const MIN_CARD_AMOUNT = 10;

interface PaymentCard {
  key: string;
  creditCardId?: number;
  brand: string;
  lastFourDigits: string;
  holderName: string;
  isPreferred?: boolean;
  isTemporary?: boolean;
}

const EMPTY_ADDRESS = {
  residenceType: "", streetType: "", street: "", number: "", complement: "",
  neighborhood: "", zipCode: "", city: "", state: "", country: "Brasil", notes: "",
};

const EMPTY_CARD = {
  cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "",
};

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function brl(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

// Valor exibido no campo do cartão no formato brasileiro 
function toInputAmount(value: number): string {
  return value.toFixed(2).replace(".", ",");
}


function parseAmount(text: string): number {
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

function Checkout() {
  const navigate = useNavigate();
  const { items, removedItems, alerts, clearCart, refreshCart } = useCart();
  const { books, bookById } = useBooks();
  // RF0052 - valor de venda vindo do cadastro do livro
  const priceOf = (bookId: number) => bookById(bookId)?.price ?? 0;

  const [customerId, setCustomerId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  //endereços de entrega
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [tempAddress, setTempAddress] = useState<PlacedOrderAddress | null>(null);
  const [selectedAddressKey, setSelectedAddressKey] = useState<string>("");
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [addressForm, setAddressForm] = useState(EMPTY_ADDRESS);
  const [saveAddressToProfile, setSaveAddressToProfile] = useState(false);
  const [addressAttempted, setAddressAttempted] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  //cartões
  const [savedCards, setSavedCards] = useState<PaymentCard[]>([]);
  const [tempCards, setTempCards] = useState<PaymentCard[]>([]);
  const [cardAmounts, setCardAmounts] = useState<Record<string, string>>({});
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState(EMPTY_CARD);
  const [saveCardToProfile, setSaveCardToProfile] = useState(false);
  const [cardAttempted, setCardAttempted] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  //cupons
  const [exchangeCoupons, setExchangeCoupons] = useState<ApiCoupon[]>([]);
  const [selectedExchange, setSelectedExchange] = useState<ApiCoupon[]>([]);
  const [promoCoupon, setPromoCoupon] = useState<ApiCoupon | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  // finalização
  const [submitting, setSubmitting] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);

  // carregar dados do cliente logado
  useEffect(() => {
    const stored = sessionStorage.getItem("customer");
    if (!stored) {
      navigate("/");
      return;
    }
    const logged = JSON.parse(stored);

    async function loadData() {
      try {
        const [addressData, cardData, couponData] = await Promise.all([
          getAddresses(logged.id),
          getCreditCards(logged.id),
          getExchangeCoupons(logged.id),
          // RN0032 - revalida o estoque dos itens do carrinho antes da finalização
          refreshCart(),
        ]);
        setCustomerId(logged.id);
        setAddresses(addressData);
        setSavedCards(cardData.map(toPaymentCard));
        setExchangeCoupons(couponData);

        const firstDelivery = deliveryOptions(addressData)[0];
        if (firstDelivery) setSelectedAddressKey(`saved-${firstDelivery.id}`);
      } catch {
        navigate("/");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [navigate, refreshCart]);

  // ── valores ────────────────────────────────────────────────────────
  const deliveryAddresses = deliveryOptions(addresses);
  const selectedAddress: PlacedOrderAddress | null = selectedAddressKey === "temp"
    ? tempAddress
    : deliveryAddresses.find(a => `saved-${a.id}` === selectedAddressKey) ?? null;

  const subtotal = round(items.reduce((sum, item) => sum + priceOf(item.bookId) * item.quantity, 0));
  //frete pelos itens e pelo endereço
  const freightQuote = selectedAddress ? calculateFreight(items, selectedAddress.state, books) : null;
  const freight = freightQuote?.value ?? 0;
  const total = round(subtotal + freight);

  const appliedCoupons = promoCoupon ? [...selectedExchange, promoCoupon] : selectedExchange;
  const couponTotal = round(appliedCoupons.reduce((sum, coupon) => sum + coupon.value, 0));
  const couponApplied = Math.min(couponTotal, total);
  const toPayWithCards = round(total - couponApplied);

  const allCards = [...savedCards, ...tempCards];
  const selectedCardKeys = Object.keys(cardAmounts);
  const cardTotal = round(selectedCardKeys.reduce((sum, key) => sum + parseAmount(cardAmounts[key]), 0));
  const remaining = round(toPayWithCards - cardTotal);

  // ── cupons ─────────────────────────────────────────────────────────
  function showCouponError(message: string) {
    setCouponError(message);
    setTimeout(() => setCouponError(null), 4000);
  }

  function handleToggleExchange(coupon: ApiCoupon) {
    if (selectedExchange.some(c => c.id === coupon.id)) {
      setSelectedExchange(selectedExchange.filter(c => c.id !== coupon.id));
      return;
    }
   
    if (couponTotal >= total) {
      showCouponError("Os cupons selecionados já cobrem o valor da compra.");
      return;
    }
    setSelectedExchange([...selectedExchange, coupon]);
  }

  async function handleApplyPromo() {
    const code = promoCode.trim();
    if (!code) return;
    //apenas um cupom promocional por compra
    if (promoCoupon) {
      showCouponError("Apenas um cupom promocional pode ser utilizado por compra.");
      return;
    }
    if (couponTotal >= total) {
      showCouponError("Os cupons selecionados já cobrem o valor da compra.");
      return;
    }
    try {
      const coupon = await getPromotionalCoupon(code);
      setPromoCoupon(coupon);
      setPromoCode("");
    } catch (err) {
      showCouponError(apiErrorMessage(err, "Cupom promocional inválido."));
    }
  }

  //cartões 
  function handleToggleCard(key: string) {
    if (cardAmounts[key] !== undefined) {
      const next = { ...cardAmounts };
      delete next[key];
      setCardAmounts(next);
    } else {
      //sugere o valor que falta pagar
      const suggestion = remaining > 0 ? toInputAmount(remaining) : "";
      setCardAmounts({ ...cardAmounts, [key]: suggestion });
    }
  }

  function handleFillRemaining(key: string) {
    const current = parseAmount(cardAmounts[key] ?? "");
    setCardAmounts({ ...cardAmounts, [key]: toInputAmount(round(current + remaining)) });
  }

  function openCardModal() {
    setCardForm(EMPTY_CARD);
    setSaveCardToProfile(false);
    setCardAttempted(false);
    setCardError(null);
    setShowCardModal(true);
  }

  async function handleSaveCard() {
    setCardAttempted(true);
    setCardError(null);
    
    if (!cardForm.cardNumber || !cardForm.holderName || !cardForm.brand ||
        !cardForm.expirationMonth || !cardForm.expirationYear || !cardForm.cvv) {
      setCardError("Preencha todos os campos do cartão.");
      return;
    }
    if (cardForm.cardNumber.length !== 16) {
      setCardError("O número do cartão deve ter 16 dígitos.");
      return;
    }
   
    if (!ALLOWED_BRANDS.includes(cardForm.brand)) {
      setCardError(`Bandeira não permitida. Aceitas: ${ALLOWED_BRANDS.join(", ")}`);
      return;
    }
    const month = Number(cardForm.expirationMonth);
    if (month < 1 || month > 12) {
      setCardError("Mês de validade inválido.");
      return;
    }
    if (cardForm.cvv.length < 3) {
      setCardError("O código de segurança deve ter 3 ou 4 dígitos.");
      return;
    }

    let key: string;
    if (saveCardToProfile && customerId) {
      try {
        const created = await createCreditCard(customerId, cardForm);
        setSavedCards([...savedCards, toPaymentCard(created)]);
        key = `saved-${created.id}`;
      } catch (err) {
        setCardError(apiErrorMessage(err, "Erro ao salvar o cartão."));
        return;
      }
    } else {
      key = `temp-${tempCards.length + 1}`;
      setTempCards([...tempCards, {
        key,
        brand: cardForm.brand,
        lastFourDigits: cardForm.cardNumber.slice(-4),
        holderName: cardForm.holderName,
        isTemporary: true,
      }]);
    }
    setCardAmounts({ ...cardAmounts, [key]: remaining > 0 ? toInputAmount(remaining) : "" });
    setShowCardModal(false);
  }

  //endereço
  function openAddressModal() {
    setAddressForm(EMPTY_ADDRESS);
    setSaveAddressToProfile(false);
    setAddressAttempted(false);
    setAddressError(null);
    setShowAddressModal(true);
  }

  async function handleSaveAddress() {
    setAddressAttempted(true);
    setAddressError(null);
    
    const { residenceType, streetType, street, number, neighborhood, zipCode, city, state, country } = addressForm;
    if (!residenceType || !streetType || !street || !number || !neighborhood || !zipCode || !city || !state || !country) {
      setAddressError("Preencha todos os campos obrigatórios do endereço.");
      return;
    }
    if (zipCode.replace(/\D/g, "").length !== 8) {
      setAddressError("CEP inválido.");
      return;
    }
    if (!isValidState(state)) {
      setAddressError("Estado inválido. Use a sigla, ex: SP, RJ, MG.");
      return;
    }

    const payload = {
      ...addressForm,
      identifierName: "Entrega",
      state: state.trim().toUpperCase(),
      zipCode: zipCode.replace(/\D/g, ""),
    };

    if (saveAddressToProfile && customerId) {
      try {
        const created = await createAddress(customerId, payload);
        setAddresses([...addresses, created]);
        setSelectedAddressKey(`saved-${created.id}`);
      } catch (err) {
        setAddressError(apiErrorMessage(err, "Erro ao salvar o endereço."));
        return;
      }
    } else {
      setTempAddress(payload);
      setSelectedAddressKey("temp");
    }
    setShowAddressModal(false);
  }

  // finalizar compra
  async function handleFinish() {
    setFinishError(null);

    if (!selectedAddress) {
      setFinishError("Selecione um endereço de entrega.");
      return;
    }
    if (!freightQuote) {
      setFinishError("Não foi possível calcular o frete: o estado do endereço é inválido.");
      return;
    }
    if (toPayWithCards > 0 && selectedCardKeys.length === 0) {
      setFinishError(`Selecione ao menos um cartão para pagar ${brl(toPayWithCards)}.`);
      return;
    }
    if (selectedCardKeys.some(key => parseAmount(cardAmounts[key]) <= 0)) {
      setFinishError("Informe o valor de cada cartão selecionado.");
      return;
    }
    if (remaining > 0.009) {
      setFinishError(`Ainda faltam ${brl(remaining)} para completar o pagamento.`);
      return;
    }
    if (remaining < -0.009) {
      setFinishError(`O valor nos cartões ultrapassa o total em ${brl(-remaining)}.`);
      return;
    }
    // RN0035 - com cupons, restante abaixo de R$ 10,00 é pago em um único cartão
    const smallRemainderWithCoupons = appliedCoupons.length > 0 && toPayWithCards < MIN_CARD_AMOUNT;
    if (smallRemainderWithCoupons && selectedCardKeys.length > 1) {
      setFinishError(`Com cupons, o restante abaixo de ${brl(MIN_CARD_AMOUNT)} deve ser pago em um único cartão.`);
      return;
    }
    // RN0034 - nos demais casos, mínimo de R$ 10,00 por cartão
    if (!smallRemainderWithCoupons && selectedCardKeys.some(key => parseAmount(cardAmounts[key]) < MIN_CARD_AMOUNT)) {
      setFinishError(`O valor mínimo por cartão é ${brl(MIN_CARD_AMOUNT)}.`);
      return;
    }
    if (!customerId) return;

    setSubmitting(true);
    try {
      const order = await createOrder(customerId, {
        items: items.map(item => ({
          bookId: item.bookId,
          title: bookById(item.bookId)?.title ?? `Livro ${item.bookId}`,
          unitPrice: round(priceOf(item.bookId)),
          quantity: item.quantity,
        })),
        freight,
        deliveryAddress: toAddressSnapshot(selectedAddress),
        cardPayments: selectedCardKeys.map(key => {
          const card = allCards.find(c => c.key === key)!;
          return {
            creditCardId: card.creditCardId,
            brand: card.brand,
            lastFourDigits: card.lastFourDigits,
            amount: round(parseAmount(cardAmounts[key])),
          };
        }),
        couponCodes: appliedCoupons.map(coupon => coupon.code),
      });
      clearCart();
      setPlacedOrder(order);
    } catch (err) {
      setFinishError(apiErrorMessage(err, "Erro ao finalizar o pedido. Tente novamente."));
      // RN0032 - o estoque pode ter mudado: atualiza o carrinho com os avisos
      refreshCart();
    } finally {
      setSubmitting(false);
    }
  }

  
  if (placedOrder) {
    return (
      <div className={styles.checkoutPage}>
        <div className={styles.centerCard}>
          <div className={styles.successIcon}>✓</div>
          <h1 className={styles.centerTitle}>Pedido #{placedOrder.id} realizado!</h1>
          <p className={styles.centerText}>Total pago: {brl(placedOrder.total)}</p>
          <span className={styles.statusBadge}>Em Processamento</span>
          {placedOrder.generatedCoupon && (
            <div className={styles.couponBox}>
              Seus cupons superaram o valor da compra. Geramos um cupom de troca com a diferença:{" "}
              <strong>{placedOrder.generatedCoupon.code}</strong> — {brl(placedOrder.generatedCoupon.value)}
            </div>
          )}
          <div className={styles.centerActions}>
            <Link to="/meus-pedidos" className={styles.linkAction}>Ver meus pedidos</Link>
            <Link to="/catalog" className={styles.linkGhost}>Continuar comprando</Link>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className={styles.checkoutPage}><p className={styles.noData}>Carregando...</p></div>;
  }

  if (items.length === 0) {
    return (
      <div className={styles.checkoutPage}>
        <div className={styles.centerCard}>
          <h1 className={styles.centerTitle}>Seu carrinho está vazio</h1>
          <p className={styles.centerText}>Adicione livros ao carrinho para finalizar uma compra.</p>
          <div className={styles.centerActions}>
            <Link to="/catalog" className={styles.linkAction}>Ver catálogo</Link>
          </div>
        </div>
      </div>
    );
  }

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div className={styles.checkoutPage}>
      <h1 className={styles.checkoutTitle}>Finalizar compra</h1>
      <p className={styles.checkoutSubtitle}>Confira os itens, escolha a entrega e a forma de pagamento</p>

      {/* RN0032 - itens ajustados ou retirados porque o estoque mudou */}
      {alerts.map(alert => <p key={alert} className={styles.errorMessage} role="alert">{alert}</p>)}
      {/* RNF0042 - itens retirados por expiração do bloqueio impedem a compra */}
      {removedItems.length > 0 && (
        <p className={styles.errorMessage} role="alert">
          O prazo de reserva de alguns itens terminou. <Link to="/carrinho">Volte ao carrinho</Link> para adicioná-los novamente.
        </p>
      )}

      <div className={styles.layout}>
        <div className={styles.steps}>

          {/* 1. ITENS */}
          <section className={styles.step}>
            <div className={styles.stepHeader}>
              <h2 className={styles.stepTitle}><span className={styles.stepNumber}>1</span>Itens do pedido</h2>
              <Link to="/carrinho" className={styles.linkButton}>Editar carrinho</Link>
            </div>
            {items.map(item => {
              const book = bookById(item.bookId);
              if (!book) return null;
              return (
                <div key={item.bookId} className={styles.itemRow}>
                  <span><span className={styles.itemName}>{book.title}</span> <span className={styles.itemQty}>× {item.quantity}</span></span>
                  <span className={styles.itemPrice}>{brl(priceOf(item.bookId) * item.quantity)}</span>
                </div>
              );
            })}
          </section>

          {/* 2. ENDEREÇO DE ENTREGA */}
          <section className={styles.step}>
            <div className={styles.stepHeader}>
              <h2 className={styles.stepTitle}><span className={styles.stepNumber}>2</span>Endereço de entrega</h2>
              <button className={styles.ghostButton} onClick={openAddressModal}>Novo endereço</button>
            </div>
            {deliveryAddresses.length === 0 && !tempAddress && (
              <p className={styles.noData}>Nenhum endereço de entrega cadastrado. Cadastre um novo endereço.</p>
            )}
            <div className={styles.optionList}>
              {deliveryAddresses.map(address => {
                const key = `saved-${address.id}`;
                return (
                  <label key={key} className={`${styles.option} ${selectedAddressKey === key ? styles.optionSelected : ""}`}>
                    <input type="radio" name="address" checked={selectedAddressKey === key} onChange={() => setSelectedAddressKey(key)} />
                    <span className={styles.optionBody}>
                      <span className={styles.optionTitle}>{address.identifierName}</span>
                      <span className={styles.optionText}>{address.streetType} {address.street}, {address.number} — {address.neighborhood}</span>
                      <span className={styles.optionText}>{address.city}/{address.state} — CEP {address.zipCode}</span>
                    </span>
                  </label>
                );
              })}
              {tempAddress && (
                <label className={`${styles.option} ${selectedAddressKey === "temp" ? styles.optionSelected : ""}`}>
                  <input type="radio" name="address" checked={selectedAddressKey === "temp"} onChange={() => setSelectedAddressKey("temp")} />
                  <span className={styles.optionBody}>
                    <span className={styles.optionTitle}>Novo endereço<span className={`${styles.tag} ${styles.tagMuted}`}>só neste pedido</span></span>
                    <span className={styles.optionText}>{tempAddress.streetType} {tempAddress.street}, {tempAddress.number} — {tempAddress.neighborhood}</span>
                    <span className={styles.optionText}>{tempAddress.city}/{tempAddress.state} — CEP {tempAddress.zipCode}</span>
                  </span>
                </label>
              )}
            </div>
            {freightQuote && (
              <p className={styles.freightInfo}>
                Frete para {freightQuote.region}: {brl(freightQuote.baseRate)} (taxa da região)
                {" + "}{brl(freightQuote.weightCost)} ({freightQuote.totalWeight.toString().replace(".", ",")} kg × {brl(PRICE_PER_KG)}/kg)
                {" = "}<strong>{brl(freightQuote.value)}</strong>
              </p>
            )}
            {selectedAddress && !freightQuote && (
              <p className={styles.errorMessage}>Não foi possível calcular o frete para o estado "{selectedAddress.state}".</p>
            )}
          </section>

          {/* 3. CUPONS */}
          <section className={styles.step}>
            <div className={styles.stepHeader}>
              <h2 className={styles.stepTitle}><span className={styles.stepNumber}>3</span>Cupons</h2>
            </div>

            <p className={styles.subTitle}>Cupons de troca</p>
            {exchangeCoupons.length === 0 && <p className={styles.noData}>Nenhum cupom de troca disponível.</p>}
            <div className={styles.optionList}>
              {exchangeCoupons.map(coupon => {
                const checked = selectedExchange.some(c => c.id === coupon.id);
                return (
                  <label key={coupon.id} className={`${styles.option} ${checked ? styles.optionSelected : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => handleToggleExchange(coupon)} />
                    <span className={styles.optionBody}>
                      <span className={styles.optionTitle}>{coupon.code}</span>
                      <span className={styles.optionText}>{brl(coupon.value)}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            <p className={styles.subTitle}>Cupom promocional</p>
            <div className={styles.couponRow}>
              <input
                className={styles.couponInput}
                placeholder="Código do cupom promocional"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
              />
              <button className={styles.actionButton} onClick={handleApplyPromo}>Aplicar</button>
            </div>
            {promoCoupon && (
              <div className={styles.appliedCoupon}>
                <span>{promoCoupon.code} — {brl(promoCoupon.value)}</span>
                <button className={styles.linkButton} onClick={() => setPromoCoupon(null)}>Remover</button>
              </div>
            )}
            {couponError && <p className={styles.errorMessage}>{couponError}</p>}
          </section>

          {/* 4. PAGAMENTO */}
          <section className={styles.step}>
            <div className={styles.stepHeader}>
              <h2 className={styles.stepTitle}><span className={styles.stepNumber}>4</span>Pagamento com cartão</h2>
              <button className={styles.ghostButton} onClick={openCardModal}>Novo cartão</button>
            </div>
            <p className={styles.stepHint}>
              Você pode dividir o valor entre mais de um cartão, com mínimo de {brl(MIN_CARD_AMOUNT)} por cartão.
              Usando cupons, se o restante for menor que {brl(MIN_CARD_AMOUNT)}, ele deve ser pago em um único cartão.
            </p>
            {allCards.length === 0 && <p className={styles.noData}>Nenhum cartão cadastrado. Cadastre um novo cartão.</p>}
            <div className={styles.optionList}>
              {allCards.map(card => {
                const checked = cardAmounts[card.key] !== undefined;
                return (
                  <label key={card.key} className={`${styles.option} ${styles.cardOption} ${checked ? styles.optionSelected : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => handleToggleCard(card.key)} />
                    <span className={styles.optionBody}>
                      <span className={styles.optionTitle}>
                        {card.brand} **** {card.lastFourDigits}
                        {card.isPreferred && <span className={styles.tag}>Preferencial</span>}
                        {card.isTemporary && <span className={`${styles.tag} ${styles.tagMuted}`}>só neste pedido</span>}
                      </span>
                      <span className={styles.optionText}>{card.holderName}</span>
                    </span>
                    {checked && (
                      <span className={styles.cardAmount} onClick={(e) => e.preventDefault()}>
                        <input
                          className={styles.amountInput}
                          inputMode="decimal"
                          placeholder="Valor"
                          aria-label={`Valor no cartão ${card.brand} final ${card.lastFourDigits}`}
                          value={cardAmounts[card.key]}
                          onChange={(e) => setCardAmounts({ ...cardAmounts, [card.key]: e.target.value })}
                        />
                        {remaining > 0.009 && (
                          <button type="button" className={styles.linkButton} onClick={() => handleFillRemaining(card.key)}>
                            + restante ({brl(remaining)})
                          </button>
                        )}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* RESUMO */}
        <aside className={styles.summary}>
          <p className={styles.summaryTitle}>Resumo do pedido</p>
          <p className={styles.summaryRow}><span>Subtotal</span><span>{brl(subtotal)}</span></p>
          <p className={styles.summaryRow}><span>Frete</span><span>{freightQuote ? brl(freight) : "—"}</span></p>
          {couponApplied > 0 && (
            <p className={`${styles.summaryRow} ${styles.summaryDiscount}`}><span>Cupons</span><span>− {brl(couponApplied)}</span></p>
          )}
          <p className={styles.summaryTotal}><span>Total</span><span className={styles.totalPrice}>{brl(total)}</span></p>
          <p className={styles.summaryRow}><span>A pagar com cartões</span><span>{brl(toPayWithCards)}</span></p>
          <p className={styles.summaryRow}><span>Informado nos cartões</span><span>{brl(cardTotal)}</span></p>
          <p className={styles.summaryRow}>
            <span>{remaining >= 0 ? "Restante" : "Excedente"}</span>
            <span className={Math.abs(remaining) <= 0.009 ? styles.paid : styles.remaining}>{brl(Math.abs(remaining))}</span>
          </p>
          <button className={styles.finishButton} onClick={handleFinish} disabled={submitting || removedItems.length > 0}>
            {submitting ? "Finalizando..." : "Finalizar pedido"}
          </button>
          {finishError && <p className={styles.errorMessage}>{finishError}</p>}
        </aside>
      </div>

      {/* MODAL NOVO ENDEREÇO (RF0035 / RN0023) */}
      {showAddressModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo endereço de entrega</h3>
            <input className={styles.modalInput} placeholder="Tipo de residência (ex: Casa, Apartamento)" value={addressForm.residenceType} onChange={(e) => setAddressForm({ ...addressForm, residenceType: e.target.value })} />
            {addressAttempted && !addressForm.residenceType && <p className={styles.fieldError}>Campo obrigatório</p>}
            <select className={styles.modalInput} value={addressForm.streetType} onChange={(e) => setAddressForm({ ...addressForm, streetType: e.target.value })}>
              <option value="">Tipo logradouro</option>
              <option value="Rua">Rua</option>
              <option value="Avenida">Avenida</option>
              <option value="Travessa">Travessa</option>
              <option value="Alameda">Alameda</option>
            </select>
            {addressAttempted && !addressForm.streetType && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Logradouro" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} />
            {addressAttempted && !addressForm.street && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Número" value={addressForm.number} onChange={(e) => setAddressForm({ ...addressForm, number: e.target.value })} />
            {addressAttempted && !addressForm.number && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Complemento (opcional)" value={addressForm.complement} onChange={(e) => setAddressForm({ ...addressForm, complement: e.target.value })} />
            <input className={styles.modalInput} placeholder="Bairro" value={addressForm.neighborhood} onChange={(e) => setAddressForm({ ...addressForm, neighborhood: e.target.value })} />
            {addressAttempted && !addressForm.neighborhood && <p className={styles.fieldError}>Campo obrigatório</p>}
            <IMaskInput
              mask="00000-000"
              className={styles.modalInput}
              placeholder="CEP"
              value={addressForm.zipCode}
              onAccept={(value: string) => setAddressForm({ ...addressForm, zipCode: value })}
            />
            {addressAttempted && !addressForm.zipCode && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Cidade" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
            {addressAttempted && !addressForm.city && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Estado (ex: SP)" maxLength={2} value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value.toUpperCase() })} />
            {addressAttempted && !addressForm.state && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="País" value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} />
            {addressAttempted && !addressForm.country && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Observações (opcional)" value={addressForm.notes} onChange={(e) => setAddressForm({ ...addressForm, notes: e.target.value })} />
            <label className={styles.modalCheckbox}>
              <input type="checkbox" checked={saveAddressToProfile} onChange={() => setSaveAddressToProfile(!saveAddressToProfile)} />
              Salvar este endereço no meu perfil
            </label>
            {addressError && <p className={styles.errorMessage}>{addressError}</p>}
            <div className={styles.modalActions}>
              <button className={styles.ghostButton} onClick={() => setShowAddressModal(false)}>Cancelar</button>
              <button className={styles.actionButton} onClick={handleSaveAddress}>Usar endereço</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOVO CARTÃO (RF0036 / RN0024 / RN0025) */}
      {showCardModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo cartão de crédito</h3>
            <IMaskInput
              mask="0000 0000 0000 0000"
              className={styles.modalInput}
              placeholder="Número do cartão"
              value={cardForm.cardNumber}
              onAccept={(value: string) => setCardForm({ ...cardForm, cardNumber: value.replace(/\s/g, "") })}
            />
            {cardAttempted && !cardForm.cardNumber && <p className={styles.fieldError}>Campo obrigatório</p>}
            <input className={styles.modalInput} placeholder="Nome impresso no cartão" value={cardForm.holderName} onChange={(e) => setCardForm({ ...cardForm, holderName: e.target.value })} />
            {cardAttempted && !cardForm.holderName && <p className={styles.fieldError}>Campo obrigatório</p>}
            <select className={styles.modalInput} value={cardForm.brand} onChange={(e) => setCardForm({ ...cardForm, brand: e.target.value })}>
              <option value="">Selecione a bandeira</option>
              {ALLOWED_BRANDS.map(brand => <option key={brand} value={brand}>{brand}</option>)}
            </select>
            {cardAttempted && !cardForm.brand && <p className={styles.fieldError}>Campo obrigatório</p>}
            <IMaskInput
              mask="00"
              className={styles.modalInput}
              placeholder="Mês de validade (ex: 12)"
              value={cardForm.expirationMonth}
              onAccept={(value: string) => setCardForm({ ...cardForm, expirationMonth: value })}
            />
            {cardAttempted && !cardForm.expirationMonth && <p className={styles.fieldError}>Campo obrigatório</p>}
            <IMaskInput
              mask="0000"
              className={styles.modalInput}
              placeholder="Ano de validade (ex: 2030)"
              value={cardForm.expirationYear}
              onAccept={(value: string) => setCardForm({ ...cardForm, expirationYear: value })}
            />
            {cardAttempted && !cardForm.expirationYear && <p className={styles.fieldError}>Campo obrigatório</p>}
            <IMaskInput
              mask="0000"
              className={styles.modalInput}
              type="password"
              placeholder="Código de segurança (CVV)"
              value={cardForm.cvv}
              onAccept={(value: string) => setCardForm({ ...cardForm, cvv: value })}
            />
            {cardAttempted && !cardForm.cvv && <p className={styles.fieldError}>Campo obrigatório</p>}
            <label className={styles.modalCheckbox}>
              <input type="checkbox" checked={saveCardToProfile} onChange={() => setSaveCardToProfile(!saveCardToProfile)} />
              Salvar este cartão no meu perfil
            </label>
            {cardError && <p className={styles.errorMessage}>{cardError}</p>}
            <div className={styles.modalActions}>
              <button className={styles.ghostButton} onClick={() => setShowCardModal(false)}>Cancelar</button>
              <button className={styles.actionButton} onClick={handleSaveCard}>Usar cartão</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Cópia do endereço enviada no pedido: só os campos de endereço, sem id nem dados do cadastro
function toAddressSnapshot(address: PlacedOrderAddress): PlacedOrderAddress {
  return {
    identifierName: address.identifierName,
    residenceType: address.residenceType,
    streetType: address.streetType,
    street: address.street,
    number: address.number,
    complement: address.complement || undefined,
    neighborhood: address.neighborhood,
    zipCode: address.zipCode,
    city: address.city,
    state: address.state,
    country: address.country,
    notes: address.notes || undefined,
  };
}

// RF0035 - endereços que podem receber a entrega (os de cobrança ficam de fora)
function deliveryOptions(addresses: Address[]): Address[] {
  const delivery = addresses.filter(address => address.identifierName !== "Cobrança");
  return delivery.length > 0 ? delivery : addresses;
}

function toPaymentCard(card: { id: number; brand: string; lastFourDigits: string; holderName: string; isPreferred: boolean }): PaymentCard {
  return {
    key: `saved-${card.id}`,
    creditCardId: card.id,
    brand: card.brand,
    lastFourDigits: card.lastFourDigits,
    holderName: card.holderName,
    isPreferred: card.isPreferred,
  };
}

export default Checkout;
