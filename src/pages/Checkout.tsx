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

  const pricingGroup = mockPricingGroups.find(
    group => group.id === book.pricingGroup
  );
  if (!pricingGroup) return 0;

  const entriesForBook = mockStockEntries.filter(
    entry => entry.bookId === bookId
  );
  if (entriesForBook.length === 0) return 0;

  const costValues = entriesForBook.map(entry => entry.costValue);
  const highestCost = Math.max(...costValues);

  return highestCost + (highestCost * pricingGroup.percentage / 100);
}

function Checkout() {
  const { items } = useCart();
  const customer = mockCustomers[0];

  const [extraAddresses, setExtraAddresses] = useState<Address[]>([]);

  const allAddresses = [
    customer.residentialAddress,
    ...customer.deliveryAddresses,
    ...extraAddresses
  ];

  const [selectedAddressId, setSelectedAddressId] = useState<number>(
    allAddresses[0].id
  );

  const selectedAddress = allAddresses.find(
    a => a.id === selectedAddressId
  );

  const [showNewAddress, setShowNewAddress] = useState(false);

  const [newAddress, setNewAddress] = useState({
    identifierName: "",
    residenceType: "",
    streetType: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    country: "Brasil",
    zipCode: "",
    notes: "",
  });

  const [saveToProfile, setSaveToProfile] = useState(false);

  const [extraCards, setExtraCards] = useState<CreditCard[]>([]);
  const allCards = [...customer.creditCards, ...extraCards];

  const [showNewCard, setShowNewCard] = useState(false);

  const [newCard, setNewCard] = useState({
    cardNumber: "",
    holderName: "",
    brand: "",
    expirationMonth: "",
    expirationYear: "",
  });

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupons, setAppliedCoupons] = useState<Coupon[]>([]);
  const [couponError, setCouponError] = useState<string | null>(null);

  const [cardPayments, setCardPayments] = useState<Record<number, number>>({});

  const subtotal = items.reduce(
    (sum, item) =>
      sum + calculatePrice(item.bookId) * item.quantity,
    0
  );

  const frete = 20;

  const couponDiscount = appliedCoupons.reduce(
    (sum, coupon) => sum + coupon.couponValue,
    0
  );

  const totalAfterCoupons = subtotal + frete - couponDiscount;

  const totalCardPayments = Object.values(cardPayments).reduce(
    (sum, val) => sum + val,
    0
  );

  const remaining = totalAfterCoupons - totalCardPayments;

  function handleSaveAddress() {
    if (
      !newAddress.street ||
      !newAddress.number ||
      !newAddress.city ||
      !newAddress.zipCode
    ) {
      alert("Preencha os campos obrigatórios do endereço.");
      return;
    }

    const addressToAdd: Address = {
      id: Date.now(),
      identifierName:
        newAddress.identifierName || "Novo endereço",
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

    setExtraAddresses([
      ...extraAddresses,
      addressToAdd
    ]);

    setSelectedAddressId(addressToAdd.id);
    setShowNewAddress(false);

    setNewAddress({
      identifierName: "",
      residenceType: "",
      streetType: "",
      street: "",
      number: "",
      complement: "",
      neighborhood: "",
      city: "",
      state: "",
      country: "Brasil",
      zipCode: "",
      notes: ""
    });

    if (saveToProfile) {
      alert("Endereço salvo no perfil do cliente.");
    }
  }

  function handleSaveCard() {
    if (
      !newCard.cardNumber ||
      !newCard.holderName ||
      !newCard.brand ||
      !newCard.expirationMonth ||
      !newCard.expirationYear
    ) {
      alert("Preencha todos os campos do cartão.");
      return;
    }

    const allowedBrands = [
      "Visa",
      "Mastercard",
      "Elo",
      "American Express"
    ];

    if (!allowedBrands.includes(newCard.brand)) {
      alert(
        "Bandeira não permitida. Aceitas: " +
        allowedBrands.join(", ")
      );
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
    };

    setExtraCards([
      ...extraCards,
      cardToAdd
    ]);

    setShowNewCard(false);

    setNewCard({
      cardNumber: "",
      holderName: "",
      brand: "",
      expirationMonth: "",
      expirationYear: ""
    });
  }

  function handleApplyCoupon() {
    const foundCoupon = mockCoupons.find(
      c => c.couponCode === couponCode
    );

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

    if (
      appliedCoupons.some(
        c => c.id === foundCoupon.id
      )
    ) {
      setCouponError(
        "Cupom já aplicado nesta compra."
      );
      setTimeout(() => setCouponError(null), 3000);
      return;
    }

    // Verifica limite de 2 cupons de troca
    if (foundCoupon.type === "EXCHANGE") {
      const exchangeCount = appliedCoupons.filter(
        c => c.type === "EXCHANGE"
      ).length;

      if (exchangeCount >= 2) {
        setCouponError(
          "Máximo de 2 cupons de troca por pedido."
        );

        setTimeout(
          () => setCouponError(null),
          3000
        );

        return;
      }
    }

    setAppliedCoupons([
      ...appliedCoupons,
      foundCoupon
    ]);

    setCouponCode("");
    setCouponError(null);
  }

  // Exclui um cupom que já foi aplicado
  function handleRemoveCoupon(couponId: number) {
    setAppliedCoupons(
      appliedCoupons.filter(
        coupon => coupon.id !== couponId
      )
    );

    setCouponError(null);
  }

  function handleToggleCard(cardId: number) {
    const newPayments = {
      ...cardPayments
    };

    if (newPayments[cardId] !== undefined) {
      delete newPayments[cardId];
    } else {
      newPayments[cardId] = 0;
    }

    setCardPayments(newPayments);
  }

  function handleCardAmountChange(
    cardId: number,
    amount: number
  ) {
    setCardPayments({
      ...cardPayments,
      [cardId]: amount
    });
  }

  function handleFinishOrder() {
    const selectedCards = Object.keys(cardPayments);

    if (
      selectedCards.length === 0 &&
      totalAfterCoupons > 0
    ) {
      alert("Selecione pelo menos um cartão.");
      return;
    }

    if (remaining > 0.01) {
      alert(
        `Falta R$${remaining.toFixed(2)} para completar.`
      );
      return;
    }

    for (const cardId of selectedCards) {
      const amount =
        cardPayments[Number(cardId)];

      if (
        amount > 0 &&
        amount < 10 &&
        couponDiscount === 0
      ) {
        alert(
          "Mínimo R$10,00 por cartão (exceto com cupons)."
        );
        return;
      }
    }

    alert("Pedido finalizado com sucesso!");
  }

  return (
    <div className={styles.checkout}>
      <h3 className={styles.checkoutTitle}>
        Checkout
      </h3>

      <h4 className={styles.sectionTitle}>
        Endereço de entrega
      </h4>

      <div className={styles.addressList}>
        {allAddresses.map(address => (
          <label
            key={address.id}
            className={styles.addressLabel}
          >
            <input
              type="radio"
              name="address"
              checked={
                selectedAddressId === address.id
              }
              onChange={() =>
                setSelectedAddressId(address.id)
              }
            />

            {address.identifierName} -{" "}
            {address.streetType}{" "}
            {address.street},{" "}
            {address.number}
          </label>
        ))}
      </div>

      <button
        className={styles.actionButton}
        onClick={() =>
          setShowNewAddress(true)
        }
      >
        Novo endereço
      </button>

      {showNewAddress && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo endereço</h3>

            <input
              className={styles.modalInput}
              placeholder="Nome (ex: Casa, Trabalho)"
              value={newAddress.identifierName}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  identifierName: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Tipo de residência"
              value={newAddress.residenceType}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  residenceType: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Tipo logradouro (Rua, Av...)"
              value={newAddress.streetType}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  streetType: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Logradouro"
              value={newAddress.street}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  street: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Número"
              value={newAddress.number}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  number: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Complemento"
              value={newAddress.complement}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  complement: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Bairro"
              value={newAddress.neighborhood}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  neighborhood: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Cidade"
              value={newAddress.city}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  city: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Estado"
              value={newAddress.state}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  state: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="País"
              value={newAddress.country}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  country: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="CEP"
              value={newAddress.zipCode}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  zipCode: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Observações"
              value={newAddress.notes}
              onChange={e =>
                setNewAddress({
                  ...newAddress,
                  notes: e.target.value
                })
              }
            />

            <label className={styles.modalCheckbox}>
              <input
                type="checkbox"
                checked={saveToProfile}
                onChange={() =>
                  setSaveToProfile(
                    !saveToProfile
                  )
                }
              />

              Salvar no meu perfil
            </label>

            <button
              className={styles.modalButton}
              onClick={handleSaveAddress}
            >
              Salvar
            </button>

            <button
              className={styles.modalButtonCancel}
              onClick={() =>
                setShowNewAddress(false)
              }
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <h4 className={styles.sectionTitle}>
        Resumo do pedido
      </h4>

      {items.map(item => {
        const book = mockBooks.find(
          b => b.id === item.bookId
        );

        if (!book) return null;

        return (
          <div
            key={item.bookId}
            className={styles.orderItem}
          >
            <p>
              {book.title} - Qtd:{" "}
              {item.quantity} - Subtotal: R$
              {(
                calculatePrice(item.bookId) *
                item.quantity
              ).toFixed(2)}
            </p>
          </div>
        );
      })}

      {selectedAddress && (
        <div className={styles.deliveryInfo}>
          Entregar em:{" "}
          {selectedAddress.streetType}{" "}
          {selectedAddress.street},{" "}
          {selectedAddress.number} -{" "}
          {selectedAddress.city}
        </div>
      )}

      <h4 className={styles.sectionTitle}>
        Cupons
      </h4>

      <div className={styles.couponRow}>
        <input
          className={styles.couponInput}
          type="text"
          placeholder="Digite o código do cupom"
          value={couponCode}
          onChange={e =>
            setCouponCode(e.target.value)
          }
        />

        <button
          className={styles.actionButton}
          onClick={handleApplyCoupon}
        >
          Aplicar
        </button>
      </div>

      {couponError && (
        <p className={styles.couponError}>
          {couponError}
        </p>
      )}

      {/* Cupons aplicados */}
      {appliedCoupons.map(coupon => (
        <div
          key={coupon.id}
          className={styles.couponApplied}
        >
          <span>
            {coupon.couponCode} - R$
            {coupon.couponValue.toFixed(2)}
          </span>

          <button
            type="button"
            onClick={() =>
              handleRemoveCoupon(coupon.id)
            }
          >
            Excluir
          </button>
        </div>
      ))}

      <h4 className={styles.sectionTitle}>
        Pagamento com cartão
      </h4>

      {allCards.length === 0 && (
        <p>Nenhum cartão cadastrado.</p>
      )}

      {allCards.map(card => (
        <div
          key={card.id}
          className={styles.cardItem}
        >
          <label>
            <input
              type="checkbox"
              checked={
                cardPayments[card.id] !== undefined
              }
              onChange={() =>
                handleToggleCard(card.id)
              }
            />

            {card.brand} ****{" "}
            {card.lastFourDigits} -{" "}
            {card.holderName}

            {card.isPreferred && (
              <span
                className={styles.preferred}
              >
                Preferencial
              </span>
            )}
          </label>

          {cardPayments[card.id] !==
            undefined && (
            <input
              className={
                styles.cardAmountInput
              }
              type="number"
              min={0}
              step={0.01}
              placeholder="Valor"
              value={
                cardPayments[card.id]
              }
              onChange={e =>
                handleCardAmountChange(
                  card.id,
                  Number(e.target.value)
                )
              }
            />
          )}
        </div>
      ))}

      <button
        className={styles.actionButton}
        onClick={() =>
          setShowNewCard(true)
        }
      >
        Novo cartão
      </button>

      {showNewCard && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo cartão</h3>

            <input
              className={styles.modalInput}
              placeholder="Número do cartão"
              value={newCard.cardNumber}
              onChange={e =>
                setNewCard({
                  ...newCard,
                  cardNumber: e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Nome impresso"
              value={newCard.holderName}
              onChange={e =>
                setNewCard({
                  ...newCard,
                  holderName: e.target.value
                })
              }
            />

            <select
              className={styles.modalSelect}
              value={newCard.brand}
              onChange={e =>
                setNewCard({
                  ...newCard,
                  brand: e.target.value
                })
              }
            >
              <option value="">
                Selecione a bandeira
              </option>

              <option value="Visa">
                Visa
              </option>

              <option value="Mastercard">
                Mastercard
              </option>

              <option value="Elo">
                Elo
              </option>

              <option value="American Express">
                American Express
              </option>
            </select>

            <input
              className={styles.modalInput}
              placeholder="Mês (ex: 12)"
              value={
                newCard.expirationMonth
              }
              onChange={e =>
                setNewCard({
                  ...newCard,
                  expirationMonth:
                    e.target.value
                })
              }
            />

            <input
              className={styles.modalInput}
              placeholder="Ano (ex: 2027)"
              value={
                newCard.expirationYear
              }
              onChange={e =>
                setNewCard({
                  ...newCard,
                  expirationYear:
                    e.target.value
                })
              }
            />

            <button
              className={styles.modalButton}
              onClick={handleSaveCard}
            >
              Salvar
            </button>

            <button
              className={
                styles.modalButtonCancel
              }
              onClick={() =>
                setShowNewCard(false)
              }
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className={styles.paymentSummary}>
        <h4 className={styles.sectionTitle}>
          Resumo do pagamento
        </h4>

        <p>
          Subtotal: R$
          {subtotal.toFixed(2)}
        </p>

        <p>
          Frete: R$
          {frete.toFixed(2)}
        </p>

        {couponDiscount > 0 && (
          <p>
            Desconto dos cupons: -R$
            {couponDiscount.toFixed(2)}
          </p>
        )}

        <p className={styles.totalPrice}>
          Total: R$
          {totalAfterCoupons.toFixed(2)}
        </p>

        {totalCardPayments > 0 && (
          <p>
            Pago com cartões: R$
            {totalCardPayments.toFixed(2)}
          </p>
        )}

        {remaining > 0.01 && (
          <p
            className={
              styles.remainingWarning
            }
          >
            Restante: R$
            {remaining.toFixed(2)}
          </p>
        )}
      </div>

      <button
        className={styles.finishButton}
        onClick={handleFinishOrder}
      >
        Finalizar pedido
      </button>
    </div>
  );
}

export default Checkout;