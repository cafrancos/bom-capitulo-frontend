import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "../styles/MyOrders.module.css";
import { getStatusClass } from "../services/statusStyleService";
import { translateStatus, getOrders } from "../services/orderService";
import { brl, formatOrderDate } from "../services/orderFormat";
import { getNotifications, markNotificationAsRead } from "../services/notificationService";
import type { PlacedOrder } from "../types/order/PlacedOrder";
import type { CustomerNotification } from "../types/customer/Notification";

function MyOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [notifications, setNotifications] = useState<CustomerNotification[]>([]);
  const [customerId] = useState<number | null>(() => {
    const stored = sessionStorage.getItem("customer");
    return stored ? JSON.parse(stored).id : null;
  });
  const [loading, setLoading] = useState(true);

  //transações e notificações do cliente logado
  useEffect(() => {
    if (!customerId) {
      navigate("/");
      return;
    }

    async function loadOrders(loggedId: number) {
      try {
        const [loadedOrders, loadedNotifications] = await Promise.all([
          getOrders(loggedId),
          getNotifications(loggedId),
        ]);
        setOrders(loadedOrders);
        setNotifications(loadedNotifications);
      } finally {
        setLoading(false);
      }
    }
    loadOrders(customerId);
  }, [customerId, navigate]);

  async function handleMarkAsRead(notificationId: number) {
    if (!customerId) return;
    await markNotificationAsRead(customerId, notificationId);
    setNotifications(notifications.map(n => n.id === notificationId ? { ...n, isRead: true } : n));
  }

  const unreadNotifications = notifications.filter(notification => !notification.isRead);

  return (
    <div className={styles.ordersPage}>
      <h1 className={styles.ordersTitle}>Meus pedidos</h1>
      <p className={styles.ordersSubtitle}>Acompanhe o andamento das suas compras</p>

      {/* RN0046 - avisos sobre as trocas */}
      {unreadNotifications.length > 0 && (
        <div className={styles.notificationBox}>
          <p className={styles.sectionTitle}>Avisos</p>
          {unreadNotifications.map(notification => (
            <div key={notification.id} className={styles.notificationItem}>
              <span>{notification.message}</span>
              <button className={styles.linkButton} onClick={() => handleMarkAsRead(notification.id)}>Marcar como lida</button>
            </div>
          ))}
        </div>
      )}

      {loading && <p className={styles.orderDate}>Carregando...</p>}

      {!loading && orders.length === 0 && (
        <div className={styles.noOrders}>
          <p className={styles.noOrdersTitle}>Você ainda não possui pedidos</p>
          <p className={styles.noOrdersText}>Quando você finalizar uma compra, ela aparecerá aqui.</p>
          <Link to="/catalog" className={styles.primaryLink}>Ver catálogo</Link>
        </div>
      )}

      {orders.map(order => {
        const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const titles = order.items.map(item => item.title).join(", ");
        return (
          <Link key={order.id} to={`/pedido/${order.id}`} className={styles.orderCard}>
            <div className={styles.orderHeader}>
              <span className={styles.orderId}>Pedido #{order.id}</span>
              <span className={`${styles.statusBadge} ${getStatusClass(order.status, styles)}`}>
                {translateStatus(order.status)}
              </span>
            </div>
            <p className={styles.orderDate}>{formatOrderDate(order)}</p>
            <div className={styles.orderSummary}>
              <p className={styles.orderItemsPreview}>{itemCount} item(ns): {titles}</p>
              <div>
                <p className={styles.orderTotal}>{brl(order.total)}</p>
                <span className={styles.viewDetails}>Ver detalhes →</span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

export default MyOrders;
