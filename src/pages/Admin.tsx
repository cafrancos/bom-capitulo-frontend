import { useState } from "react";
import { mockCustomers } from "../mocks/customer";
import { mockOrders } from "../mocks/order";
import { Chart } from "react-google-charts";
import type { OrderStatus } from "../types/order/OrderStatus";
import styles from "../styles/admin.module.css";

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

function getNextStatuses(status: OrderStatus): { label: string; status: OrderStatus; isDanger?: boolean }[] {
  switch (status) {
    case "OPEN":
      return [{ label: "Mover para Em Processamento", status: "PROCESSING" }];
    case "PROCESSING":
      return [{ label: "Confirmar Pagamento", status: "PAYMENT_COMPLETED" }];
    case "PAYMENT_COMPLETED":
      return [{ label: "Enviar para Transporte", status: "IN_TRANSIT" }];
    case "IN_TRANSIT":
      return [{ label: "Confirmar Entrega", status: "DELIVERED" }];
    case "EXCHANGE_REQUESTED":
      return [
        { label: "Aceitar Troca", status: "EXCHANGE_ACCEPTED" },
        { label: "Negar Troca", status: "EXCHANGE_DENIED", isDanger: true },
      ];
    case "ITEM_SHIPPED":
      return [{ label: "Confirmar Recebimento do Item", status: "ITEM_RECEIVED" }];
    case "ITEM_RECEIVED":
      return [{ label: "Processar Troca", status: "EXCHANGE_PROCESSED" }];
    default:
      return [];
  }
}

const exchangeStatuses: OrderStatus[] = [
  "EXCHANGE_REQUESTED", "EXCHANGE_ACCEPTED", "EXCHANGE_DENIED",
  "ITEM_SHIPPED", "ITEM_RECEIVED", "EXCHANGE_PROCESSED",
];

const chartData = [
  ["Mês", "Ficção", "Suspense", "Finanças", "Autoajuda", "Clássico"],
  ["Jan", 1200, 800, 400, 600, 300],
  ["Fev", 1500, 900, 350, 700, 250],
  ["Mar", 1100, 1200, 500, 550, 400],
  ["Abr", 1800, 1000, 600, 800, 350],
  ["Mai", 1400, 1100, 450, 650, 500],
  ["Jun", 1600, 950, 700, 900, 0],
  ["Jul", 2000, 1300, 550, 750, 600],
  ["Ago", 1700, 1150, 480, 850, 450],
];

function Admin() {
  const [expandedClientId, setExpandedClientId] = useState<number | null>(null);
const [inactivatedClients, setInactivatedClients] = useState<number[]>([]);
const [showInactivateModal, setShowInactivateModal] = useState(false);
const [inactivateClientId, setInactivateClientId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"clientes" | "pedidos" | "trocas" | "grafico">("clientes");
  const [orders, setOrders] = useState(mockOrders);
  const [searchQuery, setSearchQuery] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<{
    orderId: number;
    newStatus: OrderStatus;
    label: string;
    isDanger: boolean;
  } | null>(null);

  function openConfirmation(orderId: number, newStatus: OrderStatus, label: string, isDanger: boolean = false) {
    setModalAction({ orderId, newStatus, label, isDanger });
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

  const filteredCustomers = mockCustomers.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.cpf.includes(searchQuery) ||
    c.gender.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOrders = orders.filter(order => {
    const customer = mockCustomers.find(c => c.id === order.customerId);
    const term = searchQuery.toLowerCase();
    return (
      order.id.toString().includes(term) ||
      (customer && customer.name.toLowerCase().includes(term))
    );
  });

  const exchangeOrders = orders.filter(order =>
    exchangeStatuses.includes(order.orderStatus)
  );

  return (
    <div className={styles.adminPage}>
      <div className={styles.adminNavbar}>
        <button
          className={`${styles.adminNavLink} ${activeTab === "clientes" ? styles.adminNavLinkActive : ""}`}
          onClick={() => { setActiveTab("clientes"); setSearchQuery(""); }}
        >
          Clientes
        </button>
        <button
          className={`${styles.adminNavLink} ${activeTab === "pedidos" ? styles.adminNavLinkActive : ""}`}
          onClick={() => { setActiveTab("pedidos"); setSearchQuery(""); }}
        >
          Pedidos
        </button>
        <button
          className={`${styles.adminNavLink} ${activeTab === "trocas" ? styles.adminNavLinkActive : ""}`}
          onClick={() => setActiveTab("trocas")}
        >
          Trocas
        </button>
        <button
          className={`${styles.adminNavLink} ${activeTab === "grafico" ? styles.adminNavLinkActive : ""}`}
          onClick={() => setActiveTab("grafico")}
        >
          Gráfico de Análise
        </button>

        <button
          className={styles.adminNavLink}
          onClick={() => {
            window.location.href = "/";
          }}
        >
          Sair
        </button>
      </div>

      <h3 className={styles.adminTitle}>Painel Administrativo</h3>

      

      {/* ABA CLIENTES */}
      {activeTab === "clientes" && (
      <div>
        <input
          className={styles.searchInput}
          placeholder="Buscar por nome, e-mail, CPF ou gênero"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {filteredCustomers.length === 0 && (
          <p className={styles.noData}>Nenhum cliente encontrado.</p>
        )}
        {filteredCustomers.map(customer => {
          const customerOrders = orders.filter(o => o.customerId === customer.id);
          const totalPurchases = customerOrders.reduce((sum, o) => sum + o.totalAmount, 0);
          const orderCount = customerOrders.length;
          const isExpanded = expandedClientId === customer.id;
          const isInactivated = inactivatedClients.includes(customer.id);

          // RN0027 Ranking baseado em compras
          let ranking = "Bronze";
          if (totalPurchases > 500) ranking = "Ouro";
          else if (totalPurchases > 200) ranking = "Prata";

          return (
            <div key={customer.id} className={styles.customerCard} style={isInactivated ? { opacity: 0.5 } : {}}>
              <div className={styles.infoGrid}>
                <div>
                  <p className={styles.infoLabel}>Nome</p>
                  <p className={styles.infoValue}>{customer.name}</p>
                </div>
                <div>
                  <p className={styles.infoLabel}>E-mail</p>
                  <p className={styles.infoValue}>{customer.email}</p>
                </div>
                <div>
                  <p className={styles.infoLabel}>CPF</p>
                  <p className={styles.infoValue}>{customer.cpf}</p>
                </div>
                <div>
                  <p className={styles.infoLabel}>Gênero</p>
                  <p className={styles.infoValue}>{customer.gender}</p>
                </div>
                <div>
                  <p className={styles.infoLabel}>Total em compras</p>
                  <p className={styles.infoValue}>R${totalPurchases.toFixed(2)} ({orderCount} pedidos)</p>
                </div>
                <div>
                  <p className={styles.infoLabel}>Ranking</p>
                  <span className={styles.statusBadge} style={{
                    backgroundColor: ranking === "Ouro" ? "#d4a017" : ranking === "Prata" ? "#757575" : "#8d6e63"
                  }}>
                    {ranking}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <button
                  className={styles.actionButton}
                  onClick={() => setExpandedClientId(isExpanded ? null : customer.id)}
                >
                  {isExpanded ? "Ocultar pedidos" : `Ver pedidos (${orderCount})`}
                </button>

                {!isInactivated ? (
                  <button
                    className={styles.denyButton}
                    onClick={() => {
                      setInactivateClientId(customer.id);
                      setShowInactivateModal(true);
                    }}
                  >
                    Inativar cliente
                  </button>
                ) : (
                  <span style={{ fontSize: "13px", color: "#c0240f", fontWeight: "bold", alignSelf: "center" }}>
                    Cliente inativado
                  </span>
                )}
              </div>

              {isExpanded && (
                <div style={{ marginTop: "12px" }}>
                  <p className={styles.sectionTitle}>Pedidos deste cliente</p>
                  {customerOrders.length === 0 && (
                    <p className={styles.noData}>Nenhum pedido.</p>
                  )}
                  {customerOrders.map(order => (
                    <div key={order.id} className={styles.orderCard}>
                      <div className={styles.orderHeader}>
                        <span className={styles.orderId}>Pedido #{order.id}</span>
                        <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>
                          {translateStatus(order.orderStatus)}
                        </span>
                      </div>
                      <p className={styles.orderDate}>{order.date.split("-").reverse().join("/")} às {order.hour}</p>
                      <p className={styles.orderTotal}>Total: R${order.totalAmount.toFixed(2)}</p>
                      {order.exchangeReason && (
                        <div>
                          <p className={styles.customerInfo} style={{ color: "#e65100", fontStyle: "italic" }}>
                            Motivo da troca: {order.exchangeReason}
                          </p>
                          {order.exchangeItems && order.exchangeItems.length > 0 && (
                            <p className={styles.customerInfo}>
                              Itens para troca: {order.orderItems
                                .filter(item => order.exchangeItems?.includes(item.id))
                                .map(item => item.title)
                                .join(", ")}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Modal de inativação */}
        {showInactivateModal && inactivateClientId && (
          <div className={styles.modalOverlay}>
            <div className={styles.modal}>
              <h3>Inativar cliente</h3>
              <p>Tem certeza que deseja inativar este cliente?</p>
              <button className={styles.denyButton} style={{ margin: "6px" }} onClick={() => {
                setInactivatedClients([...inactivatedClients, inactivateClientId]);
                setShowInactivateModal(false);
                setInactivateClientId(null);
              }}>
                Sim, inativar
              </button>
              <button className={styles.modalButtonCancel} onClick={() => {
                setShowInactivateModal(false);
                setInactivateClientId(null);
              }}>
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    )}

      {/* ABA PEDIDOS */}
      {activeTab === "pedidos" && (
        <div>
          <input
            className={styles.searchInput}
            placeholder="Buscar por número do pedido ou nome do cliente"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {filteredOrders.length === 0 && (
            <p className={styles.noData}>Nenhum pedido encontrado.</p>
          )}
          {filteredOrders.map(order => {
            const customer = mockCustomers.find(c => c.id === order.customerId);
            const nextStatuses = getNextStatuses(order.orderStatus);

            return (
              <div key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <span className={styles.orderId}>Pedido #{order.id}</span>
                    <span className={styles.orderDate}> — {order.date.split("-").reverse().join("/")} às {order.hour}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>
                    {translateStatus(order.orderStatus)}
                  </span>
                </div>

                {customer && (
                  <p className={styles.customerInfo}>Cliente: {customer.name} — {customer.email}</p>
                )}

                <div className={styles.orderItems}>
                  {order.orderItems.map(item => (
                    <p key={item.id} className={styles.orderItem}>
                      {item.title} — Qtd: {item.quantity} — R${(item.unitPrice * item.quantity).toFixed(2)}
                    </p>
                  ))}
                </div>

                <p className={styles.orderTotal}>Total: R${order.totalAmount.toFixed(2)}</p>

                {order.exchangeReason && (
                  <div>
                    <p className={styles.customerInfo} style={{ color: "#e65100", fontStyle: "italic" }}>
                      Motivo da troca: {order.exchangeReason}
                    </p>
                    {order.exchangeItems && order.exchangeItems.length > 0 && (
                      <p className={styles.customerInfo}>
                        Itens para troca: {order.orderItems
                          .filter(item => order.exchangeItems?.includes(item.id))
                          .map(item => item.title)
                          .join(", ")}
                      </p>
                    )}
                  </div>
                )}

                {nextStatuses.length > 0 && (
                  <div className={styles.statusActions}>
                    <span className={styles.statusLabel}>Ações:</span>
                    {nextStatuses.map(next => (
                      <button
                        key={next.status}
                        className={next.isDanger ? styles.denyButton : styles.actionButton}
                        onClick={() => openConfirmation(order.id, next.status, next.label, next.isDanger || false)}
                      >
                        {next.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ABA TROCAS */}
      {activeTab === "trocas" && (
        <div>
          {exchangeOrders.length === 0 && (
            <p className={styles.noData}>Nenhuma troca em andamento.</p>
          )}
          {exchangeOrders.map(order => {
            const customer = mockCustomers.find(c => c.id === order.customerId);
            const nextStatuses = getNextStatuses(order.orderStatus);

            return (
              <div key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <span className={styles.orderId}>Pedido #{order.id}</span>
                    <span className={styles.orderDate}> — {order.date.split("-").reverse().join("/")} às {order.hour}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>
                    {translateStatus(order.orderStatus)}
                  </span>
                </div>

                {customer && (
                  <p className={styles.customerInfo}>Cliente: {customer.name} — {customer.email}</p>
                )}

                <div className={styles.orderItems}>
                  {order.orderItems.map(item => {
                    const isExchangeItem = order.exchangeItems?.includes(item.id);
                    return (
                      <p key={item.id} className={styles.orderItem} style={isExchangeItem ? { color: "#e65100", fontWeight: "bold" } : {}}>
                        {isExchangeItem && "⟲ "}{item.title} — Qtd: {item.quantity} — R${(item.unitPrice * item.quantity).toFixed(2)}
                      </p>
                    );
                  })}
                </div>

                {order.exchangeReason && (
                  <p className={styles.customerInfo} style={{ color: "#e65100", fontStyle: "italic" }}>
                    Motivo: {order.exchangeReason}
                  </p>
                )}

                <p className={styles.orderTotal}>Total do pedido: R${order.totalAmount.toFixed(2)}</p>

                {nextStatuses.length > 0 && (
                  <div className={styles.statusActions}>
                    <span className={styles.statusLabel}>Ações:</span>
                    {nextStatuses.map(next => (
                      <button
                        key={next.status}
                        className={next.isDanger ? styles.denyButton : styles.actionButton}
                        onClick={() => openConfirmation(order.id, next.status, next.label, next.isDanger || false)}
                      >
                        {next.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ABA GRÁFICO */}
      {activeTab === "grafico" && (
        <div>
          <h4 className={styles.sectionTitle}>Vendas por Categoria (últimos 8 meses)</h4>
          <div className={styles.chartContainer}>
            <Chart
              chartType="LineChart"
              width="100%"
              height="400px"
              data={chartData}
              options={{
                title: "Vendas Mensais por Categoria (R$)",
                curveType: "function",
                backgroundColor: "white",
                legend: { position: "bottom" },
                hAxis: { title: "Mês" },
                vAxis: { title: "Vendas (R$)", format: "R$ #,##0", minValue: 0 },
                colors: ["#1B4965", "#c0240f", "#2e7d32", "#d4a017", "#5A4436"],
                tooltip: { textStyle: { color: "#3E2A20" } },
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL */}
      {showModal && modalAction && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Confirmar ação</h3>
            <p>Deseja executar: "{modalAction.label}"?</p>
            <button className={styles.modalButton} onClick={handleConfirmAction}>
              Confirmar
            </button>
            <button className={styles.modalButtonCancel} onClick={() => setShowModal(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Admin;