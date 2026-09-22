import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { mockOrders } from "../mocks/order";
import type { OrderStatus } from "../types/order/OrderStatus";
import styles from "../styles/myOrders.module.css";
import { getStatusClass } from "../services/statusStyleService";
import { translateStatus} from "../services/orderService";

function MyOrders() {
  const navigate = useNavigate();

  // ── pedidos do cliente logado ──────────────────────────────────────
  const [orders, setOrders] = useState<typeof mockOrders>(() => {
    const stored = sessionStorage.getItem('customer');
    if (!stored) return [];
    const logged = JSON.parse(stored);
    return mockOrders.filter(o => o.customerId === logged.id);
  });

  // redireciona para o login se não houver cliente autenticado na sessão
  useEffect(() => {
    if (!sessionStorage.getItem('customer')) {
      navigate('/');
    }
  }, [navigate]);

  // modal de confirmação simples
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<{
    orderId: number;
    newStatus: OrderStatus;
    title: string;
    message: string;
    isDanger: boolean;
  } | null>(null);

  // modal de troca
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [exchangeOrderId, setExchangeOrderId] = useState<number | null>(null);
  const [selectedExchangeItems, setSelectedExchangeItems] = useState<number[]>([]);
  const [exchangeQuantities, setExchangeQuantities] = useState<Record<number, number>>({});
  const [exchangeReason, setExchangeReason] = useState("");

  function openConfirmation(orderId: number, newStatus: OrderStatus, title: string, message: string, isDanger: boolean = false) {
    setModalAction({ orderId, newStatus, title, message, isDanger });
    setShowModal(true);
  }

  function handleConfirmAction() {
    if (!modalAction) return;
    setOrders(orders.map(order =>
      order.id === modalAction.orderId
        ? { ...order, orderStatus: modalAction.newStatus }
        : order
    ));
    setShowModal(false);
    setModalAction(null);
  }

  function openExchangeModal(orderId: number) {
    setExchangeOrderId(orderId);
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

    setOrders(orders.map(order =>
      order.id === exchangeOrderId
        ? {
            ...order,
            orderStatus: "EXCHANGE_REQUESTED" as OrderStatus,
            exchangeItems: selectedExchangeItems,
            exchangeReason: exchangeReason,
          }
        : order
    ));

    setShowExchangeModal(false);
  }

  return (
    <div className={styles.ordersPage}>
      <h3 className={styles.ordersTitle}>Meus Pedidos</h3>

      {orders.length === 0 && (
        <p className={styles.noOrders}>Você ainda não possui pedidos.</p>
      )}

      {orders.map(order => (
        <div key={order.id} className={styles.orderCard}>
          <div className={styles.orderHeader}>
            <div>
              <Link to={`/pedido/${order.id}`} className={styles.orderId}>Pedido #{order.id}</Link>
              <span className={styles.orderDate}> — {order.date.split("-").reverse().join("/")} às {order.hour}</span>
            </div>
            <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus, styles)}`}>
              {translateStatus(order.orderStatus)}
            </span>
          </div>

          <div className={styles.orderItems}>
            {order.orderItems.map(item => (
              <p key={item.id} className={styles.orderItem}>
                {item.title} — Qtd: {item.quantity} — R${(item.unitPrice * item.quantity).toFixed(2)}
              </p>
            ))}
          </div>

          <p className={styles.deliveryInfo}>
            Entrega: {order.deliveryAddress.streetType} {order.deliveryAddress.street}, {order.deliveryAddress.number} - {order.deliveryAddress.city}
          </p>

          <p className={styles.deliveryInfo}>Frete: R$20,00</p>
          <p className={styles.orderTotal}>Total: R${(order.totalAmount + 20).toFixed(2)}</p>

          {order.exchangeReason && (
            <p className={styles.exchangeInfo}>Motivo da troca: {order.exchangeReason}</p>
          )}

          <div className={styles.actionRow}>
            {order.orderStatus === "OPEN" && (
              <button
                className={styles.cancelButton}
                onClick={() => openConfirmation(order.id, "CANCELED", "Cancelar pedido", "Tem certeza que deseja cancelar este pedido?", true)}
              >
                Cancelar pedido
              </button>
            )}

            {order.orderStatus === "IN_TRANSIT" && (
              <button
                className={styles.actionButton}
                onClick={() => openConfirmation(order.id, "DELIVERED", "Confirmar recebimento", "Confirma que você recebeu este pedido?")}
              >
                Confirmar recebimento
              </button>
            )}

            {order.orderStatus === "DELIVERED" && (
              <button
                className={styles.actionButton}
                onClick={() => openExchangeModal(order.id)}
              >
                Solicitar troca
              </button>
            )}

            {order.orderStatus === "EXCHANGE_ACCEPTED" && (
              <button
                className={styles.actionButton}
                onClick={() => openConfirmation(order.id, "ITEM_SHIPPED", "Informar despacho", "Confirma que você enviou o item para troca?")}
              >
                Informar despacho
              </button>
            )}
          </div>
        </div>
      ))}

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
      {showExchangeModal && exchangeOrderId && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Solicitar troca</h3>
            <p>Selecione os itens que deseja trocar:</p>
            {orders.find(o => o.id === exchangeOrderId)?.orderItems.map(item => (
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

export default MyOrders;