import { mockPricingGroups } from "../mocks/princingGroup";
import { mockBooks } from "../mocks/books";
import { mockStockEntries } from "../mocks/stockEntry";
import { mockCustomers } from "../mocks/customer";
import { mockCoupons } from "../mocks/coupons";
import { useCart } from "../hooks/useCart";
import { useState } from "react";
import type { Coupon } from "../types/order/Coupon";
import type { Address } from "../types/customer/Address";
import type { CreditCard } from "../types/customer/CreditCard";
import styles from "../styles/checkout.module.css";

function calculatePrice(bookId: number): number {
  const book = mockBooks.find(book => book.id === bookId);
  if (!book) return 0;

  const pricingGroup = mockPricingGroups.find(group => group.id === book.pricingGroup);
  if (!pricingGroup) return 0;

  const entriesForBook = mockStockEntries.filter(entry => entry.bookId === bookId);
  if (entriesForBook.length === 0) return 0;

  const costValues = entriesForBook.map(entry => entry.costValue);
  const highestCost = Math.max(...costValues);

  return highestCost + (highestCost * pricingGroup.percentage / 100);
}

function Checkout() {
  const { items } = useCart();
  const customer = mockCustomers[0];

  // endereços
  const [extraAddresses, setExtraAddresses] = useState<Address[]>([]);
  const allAddresses = [customer.residentialAddress, ...customer.deliveryAddresses, ...extraAddresses];
  const [selectedAddressId, setSelectedAddressId] = useState<number>(allAddresses[0].id);
  const selectedAddress = allAddresses.find(a => a.id === selectedAddressId);

  // formulário de novo endereço
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    identifierName: "", residenceType: "", streetType: "", street: "",
    number: "", complement: "", neighborhood: "", city: "",
    state: "", country: "Brasil", zipCode: "", notes: "",
  });
  const [saveToProfile, setSaveToProfile] = useState(false);

  // cartões
  const [extraCards, setExtraCards] = useState<CreditCard[]>([]);
  const allCards = [...customer.creditCards, ...extraCards];

  // formulário de novo cartão
  const [showNewCard, setShowNewCard] = useState(false);
  const [newCard, setNewCard] = useState({
    cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "",
  });

  // cupons
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupons, setAppliedCoupons] = useState<Coupon[]>([]);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [generatedCoupon, setGeneratedCoupon] = useState<{ code: string; value: number } | null>(null);

  // pagamento com cartão
  const [cardPayments, setCardPayments] = useState<Record<number, number>>({});

  // cálculos de valor
  const subtotal = items.reduce((sum, item) => sum + calculatePrice(item.bookId) * item.quantity, 0);
  const frete = 20;
  const couponDiscount = appliedCoupons.reduce((sum, coupon) => sum + coupon.couponValue, 0);
  const totalWithFrete = subtotal + frete;
  const totalAfterCoupons = totalWithFrete - couponDiscount > 0 ? totalWithFrete - couponDiscount : 0;
  const totalCardPayments = Object.values(cardPayments).reduce((sum, val) => sum + val, 0);
  const remaining = totalAfterCoupons - totalCardPayments;

  // salvar novo endereço
  function handleSaveAddress() {
    if (!newAddress.street || !newAddress.number || !newAddress.city || !newAddress.zipCode) {
      alert("Preencha os campos obrigatórios do endereço.");
      return;
    }

    const addressToAdd: Address = {
      id: Date.now(),
      identifierName: newAddress.identifierName || "Novo endereço",
      residenceType: newAddress.residenceType,
      streetType: newAddress.streetType,
      street: newAddress.street,
      number: newAddress.number,
      complement: newAddress.complement || undefined,
      neighborhood: newAddress.neighborhood,
      city: newAddress.city,
      state: newAddress.state,
      country: newAddress.country,
      zipCode: newAddress.zipCode,
      notes: newAddress.notes || undefined,
    };

    setExtraAddresses([...extraAddresses, addressToAdd]);
    setSelectedAddressId(addressToAdd.id);
    setShowNewAddress(false);
    setNewAddress({
      identifierName: "", residenceType: "", streetType: "", street: "",
      number: "", complement: "", neighborhood: "", city: "",
      state: "", country: "Brasil", zipCode: "", notes: "",
    });

    if (saveToProfile) {
      alert("Endereço salvo no perfil do cliente.");
    }
    setSaveToProfile(false);
  }

  // salvar novo cartão
  function handleSaveCard() {
    if (!newCard.cardNumber || !newCard.holderName || !newCard.brand || !newCard.expirationMonth || !newCard.expirationYear || !newCard.cvv) {
      alert("Preencha todos os campos do cartão.");
      return;
    }

    const allowedBrands = ["Visa", "Mastercard", "Elo", "American Express"];
    if (!allowedBrands.includes(newCard.brand)) {
      alert("Bandeira não permitida. Aceitas: " + allowedBrands.join(", "));
      return;
    }

    const cardToAdd: CreditCard = {
      id: Date.now(),
      token: "tok_" + Date.now(),
      lastFourDigits: newCard.cardNumber.slice(-4),
      brand: newCard.brand,
      holderName: newCard.holderName,
      expirationMonth: newCard.expirationMonth,
      expirationYear: newCard.expirationYear,
      isPreferred: false,
      billingAddressId: selectedAddressId,
      cvv: Number(newCard.cvv),
    };

    setExtraCards([...extraCards, cardToAdd]);

    if (saveToProfile) {
      alert("Cartão salvo no perfil do cliente.");
    }

    setSaveToProfile(false);
    setShowNewCard(false);
    setNewCard({ cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "" });
  }

  // aplicar cupom promocional por código
  function handleApplyCoupon() {
    const foundCoupon = mockCoupons.find(c => c.couponCode === couponCode);

    if (!foundCoupon) {
      setCouponError("Cupom não encontrado.");
      setTimeout(() => setCouponError(null), 3000);
      return;
    }

    if (foundCoupon.isUsed) {
      setCouponError("Este cupom já foi utilizado.");
      setTimeout(() => setCouponError(null), 3000);
      return;
    }

    if (appliedCoupons.some(c => c.id === foundCoupon.id)) {
      setCouponError("Cupom já aplicado nesta compra.");
      setTimeout(() => setCouponError(null), 3000);
      return;
    }

    if (foundCoupon.type === "PROMOTIONAL") {
      const promoCount = appliedCoupons.filter(c => c.type === "PROMOTIONAL").length;
      if (promoCount >= 1) {
        setCouponError("Apenas um cupom promocional pode ser utilizado por compra.");
        setTimeout(() => setCouponError(null), 3000);
        return;
      }
    }

    if (foundCoupon.type === "EXCHANGE") {
      const exchangeCount = appliedCoupons.filter(c => c.type === "EXCHANGE").length;
      if (exchangeCount >= 2) {
        setCouponError("Máximo de 2 cupons de troca por pedido.");
        setTimeout(() => setCouponError(null), 3000);
        return;
      }
    }

    setAppliedCoupons([...appliedCoupons, foundCoupon]);
    setCouponCode("");
    setCouponError(null);
  }

  // toggle cupom de troca via checkbox
  function handleToggleExchangeCoupon(coupon: Coupon) {
    const isApplied = appliedCoupons.some(c => c.id === coupon.id);

    if (isApplied) {
      setAppliedCoupons(appliedCoupons.filter(c => c.id !== coupon.id));
      setGeneratedCoupon(null);
    } else {
      const exchangeCount = appliedCoupons.filter(c => c.type === "EXCHANGE").length;
      if (exchangeCount >= 2) {
        setCouponError("Máximo de 2 cupons de troca por pedido.");
        setTimeout(() => setCouponError(null), 3000);
        return;
      }
      setAppliedCoupons([...appliedCoupons, coupon]);
    }
  }

  // cartão toggle
  function handleToggleCard(cardId: number) {
    const newPayments = { ...cardPayments };
    if (newPayments[cardId] !== undefined) {
      delete newPayments[cardId];
    } else {
      newPayments[cardId] = 0;
    }
    setCardPayments(newPayments);
  }

  function handleCardAmountChange(cardId: number, amount: number) {
    setCardPayments({ ...cardPayments, [cardId]: amount });
  }

  // finalizar pedido com RN0036
  function handleFinishOrder() {
    const selectedCards = Object.keys(cardPayments);

    // RN0036: verifica se cupons excedem o valor da compra
    if (couponDiscount > totalWithFrete) {
      const difference = couponDiscount - totalWithFrete;
      const newCouponCode = "TROCA-" + Date.now().toString().slice(-6);
      setGeneratedCoupon({ code: newCouponCode, value: difference });
      alert(`Pedido finalizado! Um cupom de troca no valor de R$${difference.toFixed(2)} foi gerado: ${newCouponCode}`);
      return;
    }

    if (totalAfterCoupons > 0) {
      if (selectedCards.length === 0) {
        alert("Selecione pelo menos um cartão para pagamento.");
        return;
      }

      if (remaining > 0.01) {
        alert(`Falta R$${remaining.toFixed(2)} para completar o pagamento.`);
        return;
      }

      for (const cardId of selectedCards) {
        const amount = cardPayments[Number(cardId)];
        if (amount > 0 && amount < 10 && couponDiscount === 0) {
          alert("Pagamento mínimo por cartão é R$10,00 (exceto quando combinado com cupons).");
          return;
        }
      }
    }

    alert("Pedido finalizado com sucesso!");
  }

  return (
    <div className={styles.checkout}>
      <h3 className={styles.checkoutTitle}>Checkout</h3>

      {/* ENDEREÇO DE ENTREGA */}
      <h4 className={styles.sectionTitle}>Endereço de entrega</h4>
      <div className={styles.addressList}>
        {allAddresses.map(address => (
          <label key={address.id} className={styles.addressLabel}>
            <input type="radio" name="address" checked={selectedAddressId === address.id} onChange={() => setSelectedAddressId(address.id)} />
            {address.identifierName} - {address.streetType} {address.street}, {address.number}
          </label>
        ))}
      </div>
      <button className={styles.actionButton} onClick={() => setShowNewAddress(true)}>Novo endereço</button>

      {showNewAddress && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo endereço</h3>
            <input className={styles.modalInput} placeholder="Nome (ex: Casa, Trabalho)" value={newAddress.identifierName} onChange={(e) => setNewAddress({ ...newAddress, identifierName: e.target.value })} />
            <input className={styles.modalInput} placeholder="Tipo de residência" value={newAddress.residenceType} onChange={(e) => setNewAddress({ ...newAddress, residenceType: e.target.value })} />
            <input className={styles.modalInput} placeholder="Tipo logradouro (Rua, Av...)" value={newAddress.streetType} onChange={(e) => setNewAddress({ ...newAddress, streetType: e.target.value })} />
            <input className={styles.modalInput} placeholder="Logradouro" value={newAddress.street} onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })} />
            <input className={styles.modalInput} placeholder="Número" value={newAddress.number} onChange={(e) => setNewAddress({ ...newAddress, number: e.target.value })} />
            <input className={styles.modalInput} placeholder="Complemento" value={newAddress.complement} onChange={(e) => setNewAddress({ ...newAddress, complement: e.target.value })} />
            <input className={styles.modalInput} placeholder="Bairro" value={newAddress.neighborhood} onChange={(e) => setNewAddress({ ...newAddress, neighborhood: e.target.value })} />
            <input className={styles.modalInput} placeholder="Cidade" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
            <input className={styles.modalInput} placeholder="Estado" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} />
            <input className={styles.modalInput} placeholder="País" value={newAddress.country} onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })} />
            <input className={styles.modalInput} placeholder="CEP" value={newAddress.zipCode} onChange={(e) => setNewAddress({ ...newAddress, zipCode: e.target.value })} />
            <input className={styles.modalInput} placeholder="Observações" value={newAddress.notes} onChange={(e) => setNewAddress({ ...newAddress, notes: e.target.value })} />
            <label className={styles.modalCheckbox}>
              <input type="checkbox" checked={saveToProfile} onChange={() => setSaveToProfile(!saveToProfile)} />
              Salvar no meu perfil
            </label>
            <button className={styles.modalButton} onClick={handleSaveAddress}>Salvar</button>
            <button className={styles.modalButtonCancel} onClick={() => setShowNewAddress(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {/* RESUMO DO PEDIDO */}
      <h4 className={styles.sectionTitle}>Resumo do pedido</h4>
      {items.map(item => {
        const book = mockBooks.find(b => b.id === item.bookId);
        if (!book) return null;
        return (
          <div key={item.bookId} className={styles.orderItem}>
            <p>{book.title} - Qtd: {item.quantity} - Subtotal: R${(calculatePrice(item.bookId) * item.quantity).toFixed(2)}</p>
          </div>
        );
      })}

      {selectedAddress && (
        <div className={styles.deliveryInfo}>
          Entregar em: {selectedAddress.streetType} {selectedAddress.street}, {selectedAddress.number} - {selectedAddress.city}
        </div>
      )}

      {/* CUPONS DE TROCA (CHECKBOX) */}
      <h4 className={styles.sectionTitle}>Cupons de Troca</h4>
      {(() => {
        const customerExchangeCoupons = mockCoupons.filter(
          c => c.customerId === customer.id && c.type === "EXCHANGE" && !c.isUsed
        );
        if (customerExchangeCoupons.length === 0) {
          return <p style={{ fontSize: "13px", color: "#5A4436", fontStyle: "italic" }}>Nenhum cupom de troca disponível.</p>;
        }
        return customerExchangeCoupons.map(coupon => (
          <label key={coupon.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", backgroundColor: "white", border: "1px solid #ddd", borderRadius: "6px", marginBottom: "8px", cursor: "pointer", fontSize: "14px", color: "#3E2A20" }}>
            <input
              type="checkbox"
              checked={appliedCoupons.some(c => c.id === coupon.id)}
              onChange={() => handleToggleExchangeCoupon(coupon)}
            />
            {coupon.couponCode} — R${coupon.couponValue.toFixed(2)}
          </label>
        ));
      })()}

      {/* CUPOM PROMOCIONAL (INPUT) */}
      <h4 className={styles.sectionTitle}>Cupom Promocional</h4>
      <div className={styles.couponRow}>
        <input className={styles.couponInput} type="text" placeholder="Digite o código do cupom promocional" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} />
        <button className={styles.actionButton} onClick={handleApplyCoupon}>Aplicar</button>
      </div>
      {couponError && <p className={styles.couponError}>{couponError}</p>}

      {appliedCoupons.length > 0 && (
        <div>
          <p style={{ fontWeight: "bold", color: "#1B4965", marginTop: "12px" }}>Cupons aplicados:</p>
          {appliedCoupons.map(coupon => (
            <p key={coupon.id} className={styles.couponApplied}>
              {coupon.couponCode} ({coupon.type === "PROMOTIONAL" ? "Promocional" : "Troca"}) — R${coupon.couponValue.toFixed(2)}
            </p>
          ))}
        </div>
      )}

      {generatedCoupon && (
        <div style={{ padding: "12px", backgroundColor: "#388e3c", color: "#F5EFE0", borderRadius: "6px", marginTop: "12px", textAlign: "center" }}>
          <p style={{ margin: "0", fontWeight: "bold" }}>Cupom de troca gerado!</p>
          <p style={{ margin: "4px 0 0" }}>Código: {generatedCoupon.code} — Valor: R${generatedCoupon.value.toFixed(2)}</p>
        </div>
      )}

      {/* PAGAMENTO COM CARTÃO */}
      <h4 className={styles.sectionTitle}>Pagamento com cartão</h4>
      {allCards.length === 0 && <p>Nenhum cartão cadastrado.</p>}
      {allCards.map(card => (
        <div key={card.id} className={styles.cardItem}>
          <label>
            <input type="checkbox" checked={cardPayments[card.id] !== undefined} onChange={() => handleToggleCard(card.id)} />
            {card.brand} **** {card.lastFourDigits} - {card.holderName}
            {card.isPreferred && <span className={styles.preferred}>Preferencial</span>}
          </label>
          {cardPayments[card.id] !== undefined && (
            <input className={styles.cardAmountInput} type="number" min={0} step={0.01} placeholder="Valor" value={cardPayments[card.id]} onChange={(e) => handleCardAmountChange(card.id, Number(e.target.value))} />
          )}
        </div>
      ))}
      <button className={styles.actionButton} onClick={() => setShowNewCard(true)}>Novo cartão</button>

      {showNewCard && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo cartão</h3>
            <input className={styles.modalInput} placeholder="Número do cartão" value={newCard.cardNumber} onChange={(e) => setNewCard({ ...newCard, cardNumber: e.target.value })} />
            <input className={styles.modalInput} placeholder="Nome impresso" value={newCard.holderName} onChange={(e) => setNewCard({ ...newCard, holderName: e.target.value })} />
            <select className={styles.modalSelect} value={newCard.brand} onChange={(e) => setNewCard({ ...newCard, brand: e.target.value })}>
              <option value="">Selecione a bandeira</option>
              <option value="Visa">Visa</option>
              <option value="Mastercard">Mastercard</option>
              <option value="Elo">Elo</option>
              <option value="American Express">American Express</option>
            </select>
            <input className={styles.modalInput} placeholder="Mês (ex: 12)" value={newCard.expirationMonth} onChange={(e) => setNewCard({ ...newCard, expirationMonth: e.target.value })} />
            <input className={styles.modalInput} placeholder="Ano (ex: 2027)" value={newCard.expirationYear} onChange={(e) => setNewCard({ ...newCard, expirationYear: e.target.value })} />
            <label style={{ display: "flex", alignItems: "center", gap: "8px", margin: "12px 0", fontSize: "13px", color: "#3E2A20" }}>
              <input type="checkbox" checked={saveToProfile} onChange={() => setSaveToProfile(!saveToProfile)} />
              Salvar este cartão no meu perfil
            </label>

            <input className={styles.modalInput} placeholder="Código de segurança (CVV)" value={newCard.cvv} onChange={(e) => setNewCard({ ...newCard, cvv: e.target.value })} />
            <button className={styles.modalButton} onClick={handleSaveCard}>Salvar</button>
            <button className={styles.modalButtonCancel} onClick={() => setShowNewCard(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {/* RESUMO DO PAGAMENTO */}
      <div className={styles.paymentSummary}>
        <h4 className={styles.sectionTitle}>Resumo do pagamento</h4>
        <p>Subtotal: R${subtotal.toFixed(2)}</p>
        <p>Frete: R${frete.toFixed(2)}</p>
        {couponDiscount > 0 && <p>Desconto dos cupons: -R${couponDiscount.toFixed(2)}</p>}
        <p className={styles.totalPrice}>Total: R${totalAfterCoupons.toFixed(2)}</p>
        {totalCardPayments > 0 && <p>Pago com cartões: R${totalCardPayments.toFixed(2)}</p>}
        {remaining > 0.01 && totalAfterCoupons > 0 && <p className={styles.remainingWarning}>Restante: R${remaining.toFixed(2)}</p>}
      </div>

      <button className={styles.finishButton} onClick={handleFinishOrder}>Finalizar pedido</button>
    </div>
  );
}

export default Checkout;