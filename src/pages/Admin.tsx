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
    default:
      return [];
  }
}

const exchangeStatuses: OrderStatus[] = [
  "EXCHANGE_REQUESTED", "EXCHANGE_ACCEPTED", "EXCHANGE_DENIED",
  "ITEM_SHIPPED", "ITEM_RECEIVED", "EXCHANGE_PROCESSED",
];

const allChartMonths = [
  { month: "Jan", date: "2026-01", "Ficção": 1200, "Suspense": 800, "Finanças": 400, "Autoajuda": 600, "Clássico": 300 },
  { month: "Fev", date: "2026-02", "Ficção": 1500, "Suspense": 900, "Finanças": 350, "Autoajuda": 700, "Clássico": 250 },
  { month: "Mar", date: "2026-03", "Ficção": 1100, "Suspense": 1200, "Finanças": 500, "Autoajuda": 550, "Clássico": 400 },
  { month: "Abr", date: "2026-04", "Ficção": 1800, "Suspense": 1000, "Finanças": 600, "Autoajuda": 800, "Clássico": 350 },
  { month: "Mai", date: "2026-05", "Ficção": 1400, "Suspense": 1100, "Finanças": 450, "Autoajuda": 650, "Clássico": 500 },
  { month: "Jun", date: "2026-06", "Ficção": 1600, "Suspense": 950, "Finanças": 700, "Autoajuda": 900, "Clássico": 0 },
  { month: "Jul", date: "2026-07", "Ficção": 2000, "Suspense": 1300, "Finanças": 550, "Autoajuda": 750, "Clássico": 600 },
  { month: "Ago", date: "2026-08", "Ficção": 1700, "Suspense": 1150, "Finanças": 480, "Autoajuda": 850, "Clássico": 450 },
];

const allCategories = ["Ficção", "Suspense", "Finanças", "Autoajuda", "Clássico"];
const categoryColors: Record<string, string> = {
  "Ficção": "#1B4965", "Suspense": "#c0240f", "Finanças": "#2e7d32", "Autoajuda": "#d4a017", "Clássico": "#5A4436",
};

function Admin() {
  const [activeTab, setActiveTab] = useState<"clientes" | "pedidos" | "trocas" | "grafico">("clientes");
  const [orders, setOrders] = useState(mockOrders);
  const [searchQuery, setSearchQuery] = useState("");

  // gráfico
  const [chartStartDate, setChartStartDate] = useState("2026-01-01");
  const [chartEndDate, setChartEndDate] = useState("2026-08-31");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["Ficção", "Suspense", "Finanças", "Autoajuda", "Clássico"]);
  const [showExportModal, setShowExportModal] = useState(false);

  // modal genérico
  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<{
    orderId: number;
    newStatus: OrderStatus;
    label: string;
    isDanger: boolean;
  } | null>(null);

  // clientes
  const [inactivatedClients, setInactivatedClients] = useState<number[]>([]);
  const [showInactivateModal, setShowInactivateModal] = useState(false);
  const [inactivateClientId, setInactivateClientId] = useState<number | null>(null);

  // pedidos
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  // trocas
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockModalOrderId, setStockModalOrderId] = useState<number | null>(null);
  const [returnToStock, setReturnToStock] = useState(false);
  const [generatedExchangeCoupons, setGeneratedExchangeCoupons] = useState<{ orderId: number; code: string; value: number }[]>([]);

  // dados derivados do gráfico (DENTRO do componente, depois dos estados)
  const startMonth = chartStartDate.slice(0, 7);
  const endMonth = chartEndDate.slice(0, 7);
  const filteredMonths = allChartMonths.filter(m => m.date >= startMonth && m.date <= endMonth);

  const filteredChartData: (string | number)[][] = [
    ["Mês", ...selectedCategories],
    ...filteredMonths.map(m => [
      m.month,
      ...selectedCategories.map(cat => (m as Record<string, number | string>)[cat] as number),
    ]),
  ];

  const filteredColors = selectedCategories.map(cat => categoryColors[cat]);

  function handleToggleCategory(category: string) {
    if (selectedCategories.includes(category)) {
      if (selectedCategories.length === 1) return;
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  }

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

  function handleOpenStockModal(orderId: number) {
    setStockModalOrderId(orderId);
    setReturnToStock(false);
    setShowStockModal(true);
  }

  function handleConfirmItemReceived() {
    if (!stockModalOrderId) return;
    setOrders(orders.map(order =>
      order.id === stockModalOrderId
        ? { ...order, orderStatus: "ITEM_RECEIVED" as OrderStatus }
        : order
    ));
    if (returnToStock) {
      alert("Itens devolvidos ao estoque com sucesso.");
    }
    setShowStockModal(false);
    setStockModalOrderId(null);
  }

  function handleProcessExchange(orderId: number) {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    const exchangeValue = order.orderItems
      .filter(item => order.exchangeItems?.includes(item.id))
      .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const couponCode = "TROCA-" + Date.now().toString().slice(-6);
    setGeneratedExchangeCoupons([...generatedExchangeCoupons, {
      orderId, code: couponCode, value: exchangeValue > 0 ? exchangeValue : order.totalAmount,
    }]);
    setOrders(orders.map(o =>
      o.id === orderId ? { ...o, orderStatus: "EXCHANGE_PROCESSED" as OrderStatus } : o
    ));
    alert(`Troca processada! Cupom gerado: ${couponCode} — R$${(exchangeValue > 0 ? exchangeValue : order.totalAmount).toFixed(2)}`);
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
    return order.id.toString().includes(term) || (customer && customer.name.toLowerCase().includes(term));
  });

  const exchangeOrders = orders.filter(order => exchangeStatuses.includes(order.orderStatus));

  return (
    <div className={styles.adminPage}>
      <div className={styles.adminNavbar}>
        <button className={`${styles.adminNavLink} ${activeTab === "clientes" ? styles.adminNavLinkActive : ""}`} onClick={() => { setActiveTab("clientes"); setSearchQuery(""); }}>Clientes</button>
        <button className={`${styles.adminNavLink} ${activeTab === "pedidos" ? styles.adminNavLinkActive : ""}`} onClick={() => { setActiveTab("pedidos"); setSearchQuery(""); }}>Pedidos</button>
        <button className={`${styles.adminNavLink} ${activeTab === "trocas" ? styles.adminNavLinkActive : ""}`} onClick={() => setActiveTab("trocas")}>Trocas</button>
        <button className={`${styles.adminNavLink} ${activeTab === "grafico" ? styles.adminNavLinkActive : ""}`} onClick={() => setActiveTab("grafico")}>Gráfico de Análise</button>
        <button className={styles.adminNavLink} onClick={() => { window.location.href = "/"; }}>Sair</button>
      </div>

      <h3 className={styles.adminTitle}>Painel Administrativo</h3>

      {/* ABA CLIENTES */}
      {activeTab === "clientes" && (
        <div>
          <input className={styles.searchInput} placeholder="Buscar por nome, e-mail, CPF ou gênero" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          {filteredCustomers.length === 0 && <p className={styles.noData}>Nenhum cliente encontrado.</p>}
          {filteredCustomers.map(customer => {
            const customerOrders = orders.filter(o => o.customerId === customer.id);
            const totalPurchases = customerOrders.reduce((sum, o) => sum + o.totalAmount, 0);
            const orderCount = customerOrders.length;
            const isInactivated = inactivatedClients.includes(customer.id);
            let ranking = "Bronze";
            if (totalPurchases > 500) ranking = "Ouro";
            else if (totalPurchases > 200) ranking = "Prata";

            return (
              <div key={customer.id} className={styles.customerCard} style={isInactivated ? { opacity: 0.5 } : {}}>
                <div className={styles.infoGrid}>
                  <div><p className={styles.infoLabel}>Nome</p><p className={styles.infoValue}>{customer.name}</p></div>
                  <div><p className={styles.infoLabel}>E-mail</p><p className={styles.infoValue}>{customer.email}</p></div>
                  <div><p className={styles.infoLabel}>CPF</p><p className={styles.infoValue}>{customer.cpf}</p></div>
                  <div><p className={styles.infoLabel}>Gênero</p><p className={styles.infoValue}>{customer.gender}</p></div>
                  <div><p className={styles.infoLabel}>Total em compras</p><p className={styles.infoValue}>R${totalPurchases.toFixed(2)} ({orderCount} pedidos)</p></div>
                  <div><p className={styles.infoLabel}>Ranking</p><span className={styles.statusBadge} style={{ backgroundColor: ranking === "Ouro" ? "#d4a017" : ranking === "Prata" ? "#757575" : "#8d6e63" }}>{ranking}</span></div>
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button className={styles.actionButton} onClick={() => { setActiveTab("pedidos"); setSearchQuery(customer.name); }}>Ver pedidos ({orderCount})</button>
                  {!isInactivated ? (
                    <button className={styles.denyButton} onClick={() => { setInactivateClientId(customer.id); setShowInactivateModal(true); }}>Inativar cliente</button>
                  ) : (
                    <button className={styles.actionButton} onClick={() => setInactivatedClients(inactivatedClients.filter(id => id !== customer.id))}>Reativar cliente</button>
                  )}
                </div>
              </div>
            );
          })}
          {showInactivateModal && inactivateClientId && (
            <div className={styles.modalOverlay}><div className={styles.modal}>
              <h3>Inativar cliente</h3><p>Tem certeza que deseja inativar este cliente?</p>
              <button className={styles.denyButton} style={{ margin: "6px" }} onClick={() => { setInactivatedClients([...inactivatedClients, inactivateClientId]); setShowInactivateModal(false); setInactivateClientId(null); }}>Sim, inativar</button>
              <button className={styles.modalButtonCancel} onClick={() => { setShowInactivateModal(false); setInactivateClientId(null); }}>Cancelar</button>
            </div></div>
          )}
        </div>
      )}

      {/* ABA PEDIDOS */}
      {activeTab === "pedidos" && (
        <div>
          <input className={styles.searchInput} placeholder="Buscar por número do pedido ou nome do cliente" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
          {filteredOrders.length === 0 && <p className={styles.noData}>Nenhum pedido encontrado.</p>}
          {filteredOrders.map(order => {
            const customer = mockCustomers.find(c => c.id === order.customerId);
            const nextStatuses = getNextStatuses(order.orderStatus);
            const isOrderExpanded = expandedOrderId === order.id;
            return (
              <div key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <span className={styles.orderId}>Pedido #{order.id}</span>
                    <span className={styles.orderDate}> — {order.date.split("-").reverse().join("/")} às {order.hour}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>{translateStatus(order.orderStatus)}</span>
                </div>
                {customer && <p className={styles.customerInfo}>Cliente: {customer.name} — {customer.email}</p>}
                <div className={styles.orderItems}>
                  {order.orderItems.map(item => (
                    <p key={item.id} className={styles.orderItem}>{item.title} — Qtd: {item.quantity} — R${(item.unitPrice * item.quantity).toFixed(2)}</p>
                  ))}
                </div>
                <p className={styles.orderTotal}>Total: R${order.totalAmount.toFixed(2)}</p>
                <button className={styles.actionButton} style={{ marginTop: "8px" }} onClick={() => setExpandedOrderId(isOrderExpanded ? null : order.id)}>
                  {isOrderExpanded ? "Ocultar detalhes" : "Ver detalhes"}
                </button>
                {isOrderExpanded && (
                  <div style={{ marginTop: "12px", padding: "12px", backgroundColor: "#F5EFE0", borderRadius: "6px" }}>
                    <p className={styles.sectionTitle}>Forma de pagamento</p>
                    {order.paymentEntries.map(entry => (
                      <p key={entry.id} className={styles.customerInfo}>
                        {entry.method === "CREDIT_CARD" ? "Cartão de crédito" : "Cupom"}
                        {entry.creditCardId && (() => { const card = customer?.creditCards.find(c => c.id === entry.creditCardId); return card ? ` — ${card.brand} **** ${card.lastFourDigits}` : ""; })()}
                        {" — R$" + entry.amount.toFixed(2)}
                      </p>
                    ))}
                    <p className={styles.sectionTitle}>Endereço de entrega</p>
                    <p className={styles.customerInfo}>{order.deliveryAddress.identifierName} — {order.deliveryAddress.streetType} {order.deliveryAddress.street}, {order.deliveryAddress.number}</p>
                    <p className={styles.customerInfo}>{order.deliveryAddress.neighborhood} — {order.deliveryAddress.city}, {order.deliveryAddress.state}</p>
                    <p className={styles.customerInfo}>CEP: {order.deliveryAddress.zipCode}</p>
                    <p className={styles.sectionTitle}>Datas</p>
                    <p className={styles.customerInfo}>Data do pedido: {order.date.split("-").reverse().join("/")} às {order.hour}</p>
                    <p className={styles.customerInfo}>Data de pagamento: {order.orderStatus !== "OPEN" && order.orderStatus !== "CANCELED" ? order.date.split("-").reverse().join("/") : "Pendente"}</p>
                    <p className={styles.customerInfo}>Data de entrega: {["DELIVERED", "EXCHANGE_REQUESTED", "EXCHANGE_ACCEPTED", "EXCHANGE_DENIED", "ITEM_SHIPPED", "ITEM_RECEIVED", "EXCHANGE_PROCESSED"].includes(order.orderStatus) ? "Entregue" : "Pendente"}</p>
                    {order.exchangeReason && (
                      <div>
                        <p className={styles.sectionTitle}>Informações da troca</p>
                        <p className={styles.customerInfo} style={{ color: "#e65100", fontStyle: "italic" }}>Motivo: {order.exchangeReason}</p>
                        {order.exchangeItems && order.exchangeItems.length > 0 && (
                          <p className={styles.customerInfo}>Itens para troca: {order.orderItems.filter(item => order.exchangeItems?.includes(item.id)).map(item => item.title).join(", ")}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {nextStatuses.length > 0 && (
                  <div className={styles.statusActions}>
                    <span className={styles.statusLabel}>Ações:</span>
                    {nextStatuses.map(next => (
                      <button key={next.status} className={next.isDanger ? styles.denyButton : styles.actionButton} onClick={() => openConfirmation(order.id, next.status, next.label, next.isDanger || false)}>{next.label}</button>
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
          {exchangeOrders.length === 0 && <p className={styles.noData}>Nenhuma troca em andamento.</p>}
          {exchangeOrders.map(order => {
            const customer = mockCustomers.find(c => c.id === order.customerId);
            const nextStatuses = getNextStatuses(order.orderStatus);
            const generatedCoupon = generatedExchangeCoupons.find(c => c.orderId === order.id);
            return (
              <div key={order.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <span className={styles.orderId}>Pedido #{order.id}</span>
                    <span className={styles.orderDate}> — {order.date.split("-").reverse().join("/")} às {order.hour}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClass(order.orderStatus)}`}>{translateStatus(order.orderStatus)}</span>
                </div>
                {customer && <p className={styles.customerInfo}>Cliente: {customer.name} — {customer.email}</p>}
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
                {order.exchangeReason && <p className={styles.customerInfo} style={{ color: "#e65100", fontStyle: "italic" }}>Motivo: {order.exchangeReason}</p>}
                <div style={{ marginTop: "12px", padding: "12px", backgroundColor: "#F5EFE0", borderRadius: "6px" }}>
                  <p className={styles.sectionTitle}>Pagamento original</p>
                  {order.paymentEntries.map(entry => (
                    <p key={entry.id} className={styles.customerInfo}>{entry.method === "CREDIT_CARD" ? "Cartão de crédito" : "Cupom"} — R${entry.amount.toFixed(2)}</p>
                  ))}
                  <p className={styles.sectionTitle}>Endereço de entrega</p>
                  <p className={styles.customerInfo}>{order.deliveryAddress.streetType} {order.deliveryAddress.street}, {order.deliveryAddress.number} — {order.deliveryAddress.city}, {order.deliveryAddress.state}</p>
                  <p className={styles.sectionTitle}>Datas</p>
                  <p className={styles.customerInfo}>Data do pedido: {order.date.split("-").reverse().join("/")}</p>
                </div>
                <p className={styles.orderTotal}>Total do pedido: R${order.totalAmount.toFixed(2)}</p>
                {generatedCoupon && (
                  <div style={{ padding: "12px", backgroundColor: "#388e3c", color: "#F5EFE0", borderRadius: "6px", marginTop: "12px", textAlign: "center" }}>
                    <p style={{ margin: "0", fontWeight: "bold" }}>Cupom de troca gerado!</p>
                    <p style={{ margin: "4px 0 0" }}>Código: {generatedCoupon.code} — Valor: R${generatedCoupon.value.toFixed(2)}</p>
                  </div>
                )}
                <div className={styles.statusActions}>
                  {nextStatuses.length > 0 && (
                    <>
                      <span className={styles.statusLabel}>Ações:</span>
                      {nextStatuses.map(next => (
                        <button key={next.status} className={next.isDanger ? styles.denyButton : styles.actionButton} onClick={() => openConfirmation(order.id, next.status, next.label, next.isDanger || false)}>{next.label}</button>
                      ))}
                    </>
                  )}
                  {order.orderStatus === "ITEM_SHIPPED" && (
                    <button className={styles.actionButton} onClick={() => handleOpenStockModal(order.id)}>Confirmar recebimento do item</button>
                  )}
                  {order.orderStatus === "ITEM_RECEIVED" && !generatedCoupon && (
                    <button className={styles.actionButton} onClick={() => handleProcessExchange(order.id)}>Processar troca e gerar cupom</button>
                  )}
                </div>
              </div>
            );
          })}
          {showStockModal && stockModalOrderId && (
            <div className={styles.modalOverlay}><div className={styles.modal}>
              <h3>Confirmar recebimento dos itens</h3><p>Os itens de troca foram recebidos?</p>
              <label style={{ display: "flex", alignItems: "center", gap: "8px", margin: "16px 0", fontSize: "14px", color: "#3E2A20" }}>
                <input type="checkbox" checked={returnToStock} onChange={() => setReturnToStock(!returnToStock)} />Retornar itens ao estoque
              </label>
              <button className={styles.modalButton} onClick={handleConfirmItemReceived}>Confirmar recebimento</button>
              <button className={styles.modalButtonCancel} onClick={() => { setShowStockModal(false); setStockModalOrderId(null); }}>Cancelar</button>
            </div></div>
          )}
        </div>
      )}

      {/* ABA GRÁFICO */}
      {activeTab === "grafico" && (
        <div>
          <h4 className={styles.sectionTitle}>Análise de Vendas por Categoria</h4>
          <div style={{ display: "flex", gap: "16px", alignItems: "center", marginBottom: "16px", flexWrap: "wrap" }}>
            <div>
              <p className={styles.infoLabel}>Data início</p>
              <input className={styles.searchInput} type="date" value={chartStartDate} onChange={(e) => { if (e.target.value > chartEndDate) { alert("A data de início não pode ser posterior à data de fim."); return; } setChartStartDate(e.target.value); }} style={{ marginBottom: 0, maxWidth: "200px" }} />
            </div>
            <div>
              <p className={styles.infoLabel}>Data fim</p>
              <input className={styles.searchInput} type="date" value={chartEndDate} onChange={(e) => { if (e.target.value < chartStartDate) { alert("A data de fim não pode ser anterior à data de início."); return; } setChartEndDate(e.target.value); }} style={{ marginBottom: 0, maxWidth: "200px" }} />
            </div>
          </div>
          <div style={{ marginBottom: "16px" }}>
            <p className={styles.infoLabel}>Categorias para comparação:</p>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "8px" }}>
              {allCategories.map(cat => (
                <label key={cat} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", color: "#3E2A20", cursor: "pointer" }}>
                  <input type="checkbox" checked={selectedCategories.includes(cat)} onChange={() => handleToggleCategory(cat)} />
                  <span style={{ width: "12px", height: "12px", backgroundColor: categoryColors[cat], borderRadius: "2px", display: "inline-block" }}></span>
                  {cat}
                </label>
              ))}
            </div>
          </div>
          <div className={styles.chartContainer}>
            {filteredChartData.length > 1 ? (
              <Chart chartType="LineChart" width="100%" height="400px" data={filteredChartData} options={{
                title: "Vendas Mensais por Categoria (R$)", curveType: "function", backgroundColor: "white",
                legend: { position: "bottom" }, hAxis: { title: "Mês" },
                vAxis: { title: "Vendas (R$)", format: "R$ #,##0", minValue: 0 },
                colors: filteredColors, tooltip: { textStyle: { color: "#3E2A20" } },
              }} />
            ) : (
              <p className={styles.noData}>Nenhum dado encontrado para o período selecionado.</p>
            )}
          </div>
          <button className={styles.actionButton} style={{ marginTop: "16px" }} onClick={() => setShowExportModal(true)}>Exportar dados</button>
          {showExportModal && (
            <div className={styles.modalOverlay}><div className={styles.modal}>
              <h3>Exportar dados do gráfico</h3>
              <p>Deseja exportar os dados do período {chartStartDate.split("-").reverse().join("/")} a {chartEndDate.split("-").reverse().join("/")} para as categorias: {selectedCategories.join(", ")}?</p>
              <p style={{ fontSize: "13px", color: "#5A4436" }}>O arquivo será gerado em formato de planilha (.xlsx)</p>
              <button className={styles.modalButton} onClick={() => { setShowExportModal(false); alert("Exportação realizada com sucesso! O arquivo foi salvo."); }}>Confirmar exportação</button>
              <button className={styles.modalButtonCancel} onClick={() => setShowExportModal(false)}>Cancelar</button>
            </div></div>
          )}
        </div>
      )}

      {/* MODAL GENÉRICO */}
      {showModal && modalAction && (
        <div className={styles.modalOverlay}><div className={styles.modal}>
          <h3>Confirmar ação</h3><p>Deseja executar: "{modalAction.label}"?</p>
          <button className={styles.modalButton} onClick={handleConfirmAction}>Confirmar</button>
          <button className={styles.modalButtonCancel} onClick={() => setShowModal(false)}>Cancelar</button>
        </div></div>
      )}
    </div>
  );
}

export default Admin;