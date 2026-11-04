import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import styles from "../styles/MyOrders.module.css";
import { translateStatus, getOrder, apiErrorMessage } from "../services/orderService";
import { getMyExchanges, requestExchange } from "../services/exchangeService";
import { getStatusClass } from "../services/statusStyleService";
import { brl, formatOrderDate } from "../services/orderFormat";
import type { PlacedOrder } from "../types/order/PlacedOrder";
import type { ExchangeRequest } from "../types/order/Exchange";

function Order() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customerId] = useState<number | null>(() => {
    const stored = sessionStorage.getItem("customer");
    return stored ? JSON.parse(stored).id : null;
  });
  const [order, setOrder] = useState<PlacedOrder | null>(null);
  const [exchanges, setExchanges] = useState<ExchangeRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // solicitação de troca (RF0041): quantidade a trocar por livro
  const [exchangeQuantities, setExchangeQuantities] = useState<Record<number, number>>({});
  const [exchangeReason, setExchangeReason] = useState("");
  const [exchangeError, setExchangeError] = useState<string | null>(null);
  const [exchangeSuccess, setExchangeSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  // Pedido e trocas desta compra (recarrega após uma nova solicitação de troca)
  useEffect(() => {
    if (!customerId) {
      navigate("/");
      return;
    }

    async function loadOrder(loggedId: number) {
      try {
        const [loadedOrder, myExchanges] = await Promise.all([
          getOrder(loggedId, Number(id)),
          getMyExchanges(loggedId),
        ]);
        setOrder(loadedOrder);
        setExchanges(myExchanges.filter(exchange => exchange.orderId === loadedOrder.id));
      } catch {
        setOrder(null);
      } finally {
        setLoading(false);
      }
    }
    loadOrder(customerId);
  }, [id, customerId, navigate, reloadKey]);

  // Quantidade de cada livro ainda disponível para troca
  function availableToExchange(bookId: number, purchased: number): number {
    const requested = exchanges
      .flatMap(exchange => exchange.items)
      .filter(item => item.bookId === bookId)
      .reduce((sum, item) => sum + item.quantity, 0);
    return purchased - requested;
  }

  // Sem itens: devolução da compra inteira (RN0041)
  async function handleRequestExchange(wholeOrder: boolean) {
    if (!order || !customerId) return;
    setExchangeError(null);
    setExchangeSuccess(null);

    const items = Object.entries(exchangeQuantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([bookId, quantity]) => ({ bookId: Number(bookId), quantity }));
    if (!wholeOrder && items.length === 0) {
      setExchangeError("Selecione a quantidade de ao menos um item para trocar.");
      return;
    }

    setSubmitting(true);
    try {
      const exchange = await requestExchange(customerId, order.id, {
        ...(wholeOrder ? {} : { items }),
        ...(exchangeReason.trim() ? { reason: exchangeReason.trim() } : {}),
      });
      setExchangeSuccess(
        `${exchange.wholeOrder ? "Devolução" : "Troca"} #${exchange.id} solicitada. ` +
        "Aguarde a autorização: você será notificado.",
      );
      setExchangeQuantities({});
      setExchangeReason("");
      setReloadKey(key => key + 1);
    } catch (err) {
      setExchangeError(apiErrorMessage(err, "Não foi possível solicitar a troca."));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className={styles.ordersPage}><p className={styles.orderDate}>Carregando...</p></div>;
  }

  if (!order) {
    return (
      <div className={styles.ordersPage}>
        <Link to="/meus-pedidos" className={styles.backLink}>← Voltar aos pedidos</Link>
        <div className={styles.noOrders}>
          <p className={styles.noOrdersTitle}>Pedido não encontrado</p>
        </div>
      </div>
    );
  }

  const address = order.deliveryAddress;
  const couponTotal = order.payments.filter(p => p.method === "COUPON").reduce((sum, p) => sum + p.amount, 0);

  return (
    <div className={styles.ordersPage}>
      <Link to="/meus-pedidos" className={styles.backLink}>← Voltar aos pedidos</Link>

      <div className={styles.orderCard}>
        <div className={styles.orderHeader}>
          <span className={styles.orderId}>Pedido #{order.id}</span>
          <span className={`${styles.statusBadge} ${getStatusClass(order.status, styles)}`}>
            {translateStatus(order.status)}
          </span>
        </div>
        <p className={styles.orderDate}>Realizado em {formatOrderDate(order)}</p>
        {order.status === "REJECTED" && order.statusReason && (
          <p className={styles.alertBox}>Pagamento reprovado: {order.statusReason}</p>
        )}

        <p className={styles.sectionTitle}>Itens</p>
        {order.items.map(item => (
          <div key={item.bookId} className={styles.itemRow}>
            <span>
              <span className={styles.itemName}>{item.title}</span>{" "}
              <span className={styles.itemMeta}>× {item.quantity} ({brl(item.unitPrice)} cada)</span>
            </span>
            <span className={styles.itemPrice}>{brl(item.unitPrice * item.quantity)}</span>
          </div>
        ))}

        <p className={styles.sectionTitle}>Endereço de entrega</p>
        <p className={styles.infoText}>{address.streetType} {address.street}, {address.number}{address.complement ? ` — ${address.complement}` : ""}</p>
        <p className={styles.infoText}>{address.neighborhood} — {address.city}/{address.state}</p>
        <p className={styles.infoText}>CEP {address.zipCode} — {address.country}</p>

        <p className={styles.sectionTitle}>Pagamento</p>
        {order.payments.map((payment, index) => (
          <p key={index} className={styles.infoText}>
            {payment.method === "CREDIT_CARD"
              ? `Cartão ${payment.brand} **** ${payment.lastFourDigits}`
              : `Cupom ${payment.couponType === "PROMOTIONAL" ? "promocional" : "de troca"} ${payment.couponCode}`}
            {" — "}{brl(payment.amount)}
          </p>
        ))}

        <div className={styles.totals}>
          <p className={styles.totalRow}><span>Subtotal</span><span>{brl(order.subtotal)}</span></p>
          <p className={styles.totalRow}><span>Frete</span><span>{brl(order.freight)}</span></p>
          {couponTotal > 0 && <p className={styles.totalRow}><span>Cupons</span><span>− {brl(couponTotal)}</span></p>}
          <p className={styles.totalFinal}><span>Total</span><span className={styles.orderTotal}>{brl(order.total)}</span></p>
        </div>

        {order.generatedCouponCode && (
          <div className={styles.couponBox}>
            Cupom de troca gerado com a diferença dos cupons: <strong>{order.generatedCouponCode}</strong>
          </div>
        )}

        {/* Trocas e devoluções desta compra */}
        {exchanges.length > 0 && (
          <>
            <p className={styles.sectionTitle}>Trocas solicitadas</p>
            {exchanges.map(exchange => (
              <div key={exchange.id} className={styles.exchangeCard}>
                <div className={styles.orderHeader}>
                  <span className={styles.itemName}>
                    {exchange.wholeOrder ? "Devolução" : "Troca"} #{exchange.id}
                  </span>
                  <span className={`${styles.statusBadge} ${getStatusClass(exchange.status, styles)}`}>
                    {translateStatus(exchange.status)}
                  </span>
                </div>
                <p className={styles.infoText}>
                  {exchange.items.map(item => `${item.title} × ${item.quantity}`).join(", ")} — {brl(exchange.value)}
                </p>
                {exchange.reason && <p className={styles.itemMeta}>Motivo: {exchange.reason}</p>}
                {exchange.generatedCouponCode && (
                  <div className={styles.couponBox}>
                    Cupom de troca gerado: <strong>{exchange.generatedCouponCode}</strong> — {brl(exchange.value)}
                  </div>
                )}
              </div>
            ))}
          </>
        )}

        {/* RF0041/RN0043 - troca só para compras entregues */}
        {order.status === "DELIVERED" && order.items.some(item => availableToExchange(item.bookId, item.quantity) > 0) && (
          <div className={styles.exchangeForm}>
            <p className={styles.sectionTitle}>Solicitar troca</p>
            {order.items.map(item => {
              const available = availableToExchange(item.bookId, item.quantity);
              if (available <= 0) return null;
              return (
                <label key={item.bookId} className={styles.itemRow}>
                  <span>
                    <span className={styles.itemName}>{item.title}</span>{" "}
                    <span className={styles.itemMeta}>(até {available})</span>
                  </span>
                  <select
                    className={styles.exchangeInput}
                    aria-label={`Quantidade de ${item.title} para troca`}
                    value={exchangeQuantities[item.bookId] ?? 0}
                    onChange={(e) => setExchangeQuantities({ ...exchangeQuantities, [item.bookId]: Number(e.target.value) })}
                  >
                    {Array.from({ length: available + 1 }, (_, quantity) => (
                      <option key={quantity} value={quantity}>{quantity}</option>
                    ))}
                  </select>
                </label>
              );
            })}
            <textarea
              className={styles.exchangeInput}
              placeholder="Motivo da troca (opcional)"
              maxLength={500}
              value={exchangeReason}
              onChange={(e) => setExchangeReason(e.target.value)}
            />
            {exchangeError && <p className={styles.alertBox}>{exchangeError}</p>}
            <div className={styles.exchangeActions}>
              <button className={styles.primaryButton} disabled={submitting} onClick={() => handleRequestExchange(false)}>
                Trocar itens selecionados
              </button>
              {exchanges.length === 0 && (
                <button className={styles.secondaryButton} disabled={submitting} onClick={() => handleRequestExchange(true)}>
                  Devolver compra inteira
                </button>
              )}
            </div>
          </div>
        )}
        {exchangeSuccess && <div className={styles.couponBox}>{exchangeSuccess}</div>}
      </div>
    </div>
  );
}

export default Order;
