import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { mockOrders } from "../mocks/order";
import { mockCustomers } from "../mocks/customer";
import type { OrderStatus } from "../types/order/OrderStatus";
import styles from "../styles/myOrders.module.css";

function translateStatus(status: OrderStatus): string {
  const translations: Record<OrderStatus, string> = {
    OPEN: "Em Aberto",
    PROCESSING: "Em Processamento",
    PAYMENT_COMPLETED: "Pagamento Realizado",
    IN_TRANSIT: "Em Trânsito",
    DELIVERED: "Entregue",
    CANCELED: "Cancelado",
    EXCHANGE_REQUESTED: "Troca Solicitada",
    EXCHANGE_ACCEPTED: "Troca Aceita",
    EXCHANGE_DENIED: "Troca Negada",
    ITEM_SHIPPED: "Item Enviado",
    ITEM_RECEIVED: "Item Recebido",
    EXCHANGE_PROCESSED: "Troca Processada",
  };
  return translations[status] || status;
}

function getStatusClass(status: OrderStatus): string {
  const classes: Record<string, string> = {
    OPEN: styles.statusOpen,
    PROCESSING: styles.statusProcessing,
    PAYMENT_COMPLETED: styles.statusPayment,
    IN_TRANSIT: styles.statusTransit,
    DELIVERED: styles.statusDelivered,
    CANCELED: styles.statusCancelled,
    EXCHANGE_REQUESTED: styles.statusExchangeRequested,
    EXCHANGE_ACCEPTED: styles.statusExchangeAccepted,
    EXCHANGE_DENIED: styles.statusExchangeDenied,
    ITEM_SHIPPED: styles.statusItemShipped,
    ITEM_RECEIVED: styles.statusItemReceived,
    EXCHANGE_PROCESSED: styles.statusExchangeProcessed,
  };
  return classes[status] || "";
}

function Order() {
  const { id } = useParams();
  const orderId = Number(id);
  const [orders, setOrders] = useState(mockOrders);
  const order = orders.find(o => o.id === orderId);
  const customer = mockCustomers.find(c => c.id === order?.customerId);

  // modal de confirmação simples
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<{
    newStatus: OrderStatus;
    title: string;
    message: string;
    isDanger: boolean;
  } | null>(null);

  // modal de troca
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [selectedExchangeItems, setSelectedExchangeItems] = useState<number[]>([]);
  const [exchangeQuantities, setExchangeQuantities] = useState<Record<number, number>>({});
  const [exchangeReason, setExchangeReason] = useState("");

  function openConfirmation(newStatus: OrderStatus, title: string, message: string, isDanger: boolean = false) {
    setModalAction({ newStatus, title, message, isDanger });
    setShowModal(true);
  }

  function handleConfirmAction() {
    if (!modalAction) return;
    setOrders(orders.map(o =>
      o.id === orderId
        ? { ...o, orderStatus: modalAction.newStatus }
        : o
    ));
    setShowModal(false);
    setModalAction(null);
  }

  function openExchangeModal() {
    setSelectedExchangeItems([]);
    setExchangeQuantities({});
    setExchangeReason("");
    setShowExchangeModal(true);
  }

  function toggleExchangeItem(itemId: number) {
    if (selectedExchangeItems.includes(itemId)) {
      setSelectedExchangeItems(selectedExchangeItems.filter(id => id !== itemId));
      const newQtd = { ...exchangeQuantities };
      delete newQtd[itemId];
      setExchangeQuantities(newQtd);
    } else {
      setSelectedExchangeItems([...selectedExchangeItems, itemId]);
      setExchangeQuantities({ ...exchangeQuantities, [itemId]: 1 });
    }
  }

  function handleSubmitExchange() {
    if (selectedExchangeItems.length === 0) {
      alert("Selecione pelo menos um item para troca.");
      return;
    }
    if (!exchangeReason.trim()) {
      alert("Informe o motivo da troca.");
      return;
    }
    setOrders(orders.map(o =>
      o.id === orderId
        ? {
            ...o,
            orderStatus: "EXCHANGE_REQUESTED" as OrderStatus,
            exchangeItems: selectedExchangeItems,
            exchangeReason: exchangeReason,
          }
        : o
    ));
    setShowExchangeModal(false);
  }

  if (!order) {
    return (
      <div className={styles.ordersPage}>
        <p>Pedido não encontrado.</p>
        <Link to="/meus-pedidos" className={styles.backLink}>← Voltar aos pedidos</Link>
      </div>
    );
  }

  return (
    <div className={styles.ordersPage}>
      <Link to="/meus-pedidos" className={styles.backLink}>← Voltar aos pedidos</Link>

      <div className={styles.orderCard}>
        <div className={styles.orderHeader}>
          <span className={styles.orderId}>Pedido #{order.id}</span>
          <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>
            {translateStatus(order.orderStatus)}
          </span>
        </div>

        <p className={styles.orderDate}>Data: {order.date.split("-").reverse().join("/")} às {order.hour}</p>

        {customer && (
          <p className={styles.deliveryInfo}>Cliente: {customer.name} — {customer.email}</p>
        )}

        <h4 className={styles.sectionTitle}>Itens do pedido</h4>
        <div className={styles.orderItems}>
          {order.orderItems.map(item => (
            <p key={item.id} className={styles.orderItem}>
              {item.title} — Qtd: {item.quantity} — Unitário: R${item.unitPrice.toFixed(2)} — Subtotal: R${(item.unitPrice * item.quantity).toFixed(2)}
            </p>
          ))}
        </div>

        <h4 className={styles.sectionTitle}>Endereço de entrega</h4>
        <p className={styles.deliveryInfo}>
          {order.deliveryAddress.identifierName} — {order.deliveryAddress.streetType} {order.deliveryAddress.street}, {order.deliveryAddress.number}
        </p>
        <p className={styles.deliveryInfo}>
          {order.deliveryAddress.neighborhood} — {order.deliveryAddress.city}, {order.deliveryAddress.state}
        </p>
        <p className={styles.deliveryInfo}>CEP: {order.deliveryAddress.zipCode}</p>

        <h4 className={styles.sectionTitle}>Pagamento</h4>
        {order.paymentEntries.map(entry => (
          <p key={entry.id} className={styles.deliveryInfo}>
            {entry.method === "CREDIT_CARD" ? "Cartão de crédito" : "Cupom"} — R${entry.amount.toFixed(2)}
          </p>
        ))}

        <p className={styles.deliveryInfo}>Frete: R$20,00</p>
        <p className={styles.orderTotal}>Total: R${(order.totalAmount + 20).toFixed(2)}</p>

        {order.exchangeReason && (
          <div>
            <h4 className={styles.sectionTitle}>Informações da troca</h4>
            <p className={styles.exchangeInfo}>Motivo: {order.exchangeReason}</p>
            {order.exchangeItems && order.exchangeItems.length > 0 && (
              <div>
                <p className={styles.deliveryInfo}>Itens solicitados para troca:</p>
                {order.orderItems
                  .filter(item => order.exchangeItems?.includes(item.id))
                  .map(item => (
                    <p key={item.id} className={styles.orderItem}>• {item.title}</p>
                  ))
                }
              </div>
            )}
          </div>
        )}

        <div className={styles.actionRow}>
          {order.orderStatus === "OPEN" && (
            <button
              className={styles.cancelButton}
              onClick={() => openConfirmation("CANCELED", "Cancelar pedido", "Tem certeza que deseja cancelar este pedido?", true)}
            >
              Cancelar pedido
            </button>
          )}

          {order.orderStatus === "IN_TRANSIT" && (
            <button
              className={styles.actionButton}
              onClick={() => openConfirmation("DELIVERED", "Confirmar recebimento", "Confirma que você recebeu este pedido?")}
            >
              Confirmar recebimento
            </button>
          )}

          {order.orderStatus === "DELIVERED" && (
            <button
              className={styles.actionButton}
              onClick={openExchangeModal}
            >
              Solicitar troca
            </button>
          )}

          {order.orderStatus === "EXCHANGE_ACCEPTED" && (
            <button
              className={styles.actionButton}
              onClick={() => openConfirmation("ITEM_SHIPPED", "Informar despacho", "Confirma que você enviou o item para troca?")}
            >
              Informar despacho
            </button>
          )}
        </div>
      </div>

      {/* Modal de confirmação simples */}
      {showModal && modalAction && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>{modalAction.title}</h3>
            <p>{modalAction.message}</p>
            <button
              className={modalAction.isDanger ? styles.modalButtonDanger : styles.modalButton}
              onClick={handleConfirmAction}
            >
              Confirmar
            </button>
            <button className={styles.modalButtonCancel} onClick={() => setShowModal(false)}>
              Voltar
            </button>
          </div>
        </div>
      )}

      {/* Modal de troca com seleção de itens e quantidade */}
      {showExchangeModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Solicitar troca</h3>
            <p>Selecione os itens que deseja trocar:</p>
            {order.orderItems.map(item => (
              <div key={item.id} className={styles.exchangeItemLabel}>
                <label>
                  <input
                    type="checkbox"
                    checked={selectedExchangeItems.includes(item.id)}
                    onChange={() => toggleExchangeItem(item.id)}
                  />
                  {item.title} (máx: {item.quantity})
                </label>
                {selectedExchangeItems.includes(item.id) && (
                  <div className={styles.quantityControl}>
                    <button
                      className={styles.quantityButton}
                      onClick={() => {
                        const current = exchangeQuantities[item.id] || 1;
                        if (current > 1) setExchangeQuantities({ ...exchangeQuantities, [item.id]: current - 1 });
                      }}
                    >
                      −
                    </button>
                    <span className={styles.quantityValue}>{exchangeQuantities[item.id] || 1}</span>
                    <button
                      className={styles.quantityButton}
                      onClick={() => {
                        const current = exchangeQuantities[item.id] || 1;
                        if (current < item.quantity) setExchangeQuantities({ ...exchangeQuantities, [item.id]: current + 1 });
                      }}
                    >
                      +
                    </button>
                  </div>
                )}
              </div>
            ))}
            <textarea
              className={styles.exchangeTextarea}
              placeholder="Informe o motivo da troca..."
              value={exchangeReason}
              onChange={(e) => setExchangeReason(e.target.value)}
              rows={3}
            />
            <button className={styles.modalButton} onClick={handleSubmitExchange}>
              Solicitar troca
            </button>
            <button className={styles.modalButtonCancel} onClick={() => setShowExchangeModal(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Order;