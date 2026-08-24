import { useParams, Link } from "react-router-dom";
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
  const order = mockOrders.find(o => o.id === orderId);
  const customer = mockCustomers.find(c => c.id === order?.customerId);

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

        <p className={styles.orderTotal}>Total: R${order.totalAmount.toFixed(2)}</p>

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
      </div>
    </div>
  );
}

export default Order;