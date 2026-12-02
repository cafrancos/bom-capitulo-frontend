import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Chart } from "react-google-charts";
import DateField from "../components/DateField";
import AdminChatbot from "../components/AdminChatbot";
import AdminBooks from "../components/AdminBooks";
import { getAdminSession, clearAdminSession } from "../services/adminAuthService";
import { getAnalyticsCategories, getSalesHistory, formatMoney, type SalesHistory } from "../services/analyticsService";
import type { Customer } from "../types/customer/Customer";
import { getCustomers, deactivateCustomer, getCustomersRanking } from "../services/customerService";
import type { CustomerRanking } from "../services/customerService";
import type { OrderStatus } from "../types/order/OrderStatus";
import type { AdminOrder, PlacedOrderPayment } from "../types/order/PlacedOrder";
import type { AdminExchange } from "../types/order/Exchange";
import styles from "../styles/Admin.module.css";
import {
  translateStatus, allOrderStatuses, exchangeStatuses, getAdminOrders, getAdminOrderAction,
  runAdminOrderAction, apiErrorMessage,
} from "../services/orderService";
import { getAdminExchanges, authorizeExchange, receiveExchange } from "../services/exchangeService";
import { getAdminStock, type StockPosition } from "../services/stockService";
import { getStatusClass } from "../services/statusStyleService";
import { brl, formatOrderDate } from "../services/orderFormat";

// Cor de cada categoria no gráfico (RNF0043: uma linha de cor distinta por categoria)
const categoryColors: Record<string, string> = {
  "Ficção": "#1B4965", "Suspense": "#c0240f", "Finanças": "#2e7d32", "Autoajuda": "#d4a017", "Clássico": "#5A4436",
};
const fallbackColors = ["#6a1b9a", "#00838f", "#ef6c00", "#455a64"];

// Período padrão da análise: os últimos 12 meses, do primeiro dia do mês até hoje
function defaultPeriod(): { start: string; end: string } {
  const today = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  const start = new Date(today.getFullYear(), today.getMonth() - 11, 1);
  return {
    start: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-01`,
    end: `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`,
  };
}

type Tab = "clientes" | "livros" | "pedidos" | "trocas" | "estoque" | "grafico" | "chatbot";

const tabs: { id: Tab; label: string; subtitle: string }[] = [
  { id: "clientes", label: "Clientes", subtitle: "Consulte, filtre e gerencie o cadastro de clientes" },
  { id: "livros", label: "Livros", subtitle: "Cadastre, consulte, altere, inative e ative livros, e registre entradas em estoque" },
  { id: "pedidos", label: "Pedidos", subtitle: "Acompanhe e atualize o status das vendas" },
  { id: "trocas", label: "Trocas", subtitle: "Autorize trocas e confirme o recebimento dos itens" },
  { id: "estoque", label: "Estoque", subtitle: "Estoque físico e itens bloqueados em carrinhos e em compras em processamento" },
  { id: "grafico", label: "Gráfico de Análise", subtitle: "Histórico de vendas por categoria no período selecionado" },
  { id: "chatbot", label: "Chatbot IA", subtitle: "Integração com o Google Gemma, feedback do chat e ajuste fino do modelo" },
];

function describePayment(payment: PlacedOrderPayment): string {
  const method = payment.method === "CREDIT_CARD"
    ? `Cartão ${payment.brand} **** ${payment.lastFourDigits}`
    : `Cupom ${payment.couponType === "PROMOTIONAL" ? "promocional" : "de troca"} ${payment.couponCode}`;
  return `${method} — ${brl(payment.amount)}`;
}

function Admin() {
  const [activeTab, setActiveTab] = useState<Tab>("clientes");
  const [searchQuery, setSearchQuery] = useState("");

  // pedidos e trocas (API)
  const [adminOrders, setAdminOrders] = useState<AdminOrder[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | "">("");
  const [adminExchanges, setAdminExchanges] = useState<AdminExchange[]>([]);
  const [stockPositions, setStockPositions] = useState<StockPosition[]>([]);
  const [exchangeStatusFilter, setExchangeStatusFilter] = useState<OrderStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // somente o perfil administrador acessa o painel (o login do admin devolve o token)
  const navigate = useNavigate();
  const [adminSession] = useState(getAdminSession);

  // gráfico de análise (RF0055 / RNF0043)
  const [chartStartDate, setChartStartDate] = useState(() => defaultPeriod().start);
  const [chartEndDate, setChartEndDate] = useState(() => defaultPeriod().end);
  const [chartCategories, setChartCategories] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [salesHistory, setSalesHistory] = useState<SalesHistory | null>(null);
  const [chartError, setChartError] = useState<string | null>(null);
  const [responseMs, setResponseMs] = useState<number | null>(null);

  // modal genérico de confirmação de ação
  const [confirmAction, setConfirmAction] = useState<{ label: string; run: () => Promise<void> } | null>(null);

  // modal de aviso (substitui alert())
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);

  // clientes
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [allOrders, setAllOrders] = useState<AdminOrder[]>([]);
  const [rankings, setRankings] = useState<Map<number, CustomerRanking>>(new Map());
  const [showInactivateModal, setShowInactivateModal] = useState(false);
  const [inactivateClientId, setInactivateClientId] = useState<number | null>(null);

  // pedidos
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  // trocas: confirmação de recebimento (RF0044)
  const [receiveExchangeId, setReceiveExchangeId] = useState<number | null>(null);
  const [returnToStock, setReturnToStock] = useState(false);

  // dados do gráfico: uma coluna por categoria, uma linha por mês (valores em reais)
  const chartData: (string | number)[][] = salesHistory
    ? [
      ["Mês", ...salesHistory.series.map(serie => serie.category)],
      ...salesHistory.months.map((month, index) => [month.label, ...salesHistory.series.map(serie => serie.values[index])]),
    ]
    : [];
  // sem nenhuma venda no período o Google Charts desenharia o eixo de -1 a 1; fixa de R$ 0 a R$ 100
  const noSales = salesHistory?.series.every(serie => serie.total === 0) ?? false;
  const chartColors = salesHistory?.series.map((serie, index) =>
    categoryColors[serie.category] ?? fallbackColors[index % fallbackColors.length]) ?? [];

  function changeTab(tab: Tab) {
    setActiveTab(tab);
    setSearchQuery("");
    if (tab !== activeTab && tab !== "grafico" && tab !== "chatbot" && tab !== "livros") setLoading(true);
  }

  function handleToggleCategory(category: string) {
    if (selectedCategories.includes(category)) {
      if (selectedCategories.length === 1) return;
      setSelectedCategories(selectedCategories.filter(c => c !== category));
    } else {
      setSelectedCategories([...selectedCategories, category]);
    }
  }

  // Carrega clientes, pedidos ou trocas da API ao abrir a aba, mudar o filtro ou após uma ação.
  // O indicador de carregamento é ligado por quem troca de aba ou de filtro.
  useEffect(() => {
    async function load() {
      try {
        if (activeTab === "clientes") {
          const [loadedCustomers, loadedOrders, loadedRanking] = await Promise.all([getCustomers(), getAdminOrders(), getCustomersRanking()]);
          setCustomers(loadedCustomers);
          setAllOrders(loadedOrders);
          setRankings(new Map(loadedRanking.map(item => [item.customerId, item])));
        }
        if (activeTab === "pedidos") setAdminOrders(await getAdminOrders(orderStatusFilter || undefined));
        if (activeTab === "trocas") setAdminExchanges(await getAdminExchanges(exchangeStatusFilter || undefined));
        if (activeTab === "estoque") setStockPositions(await getAdminStock());
      } catch (err) {
        setNotice({ title: "Erro", message: apiErrorMessage(err, "Não foi possível carregar os dados.") });
      } finally {
        setLoading(false);
      }
    }
    // gráfico e chatbot carregam os próprios dados
    if (activeTab !== "grafico" && activeTab !== "chatbot" && activeTab !== "livros") load();
  }, [activeTab, orderStatusFilter, exchangeStatusFilter, reloadKey]);

  // Sem login de administrador, volta para a tela de login
  useEffect(() => {
    if (!adminSession) navigate("/", { replace: true });
  }, [adminSession, navigate]);

  // RF0055 - categorias disponíveis para comparação (todas selecionadas no início)
  useEffect(() => {
    if (activeTab !== "grafico" || chartCategories.length > 0) return;
    async function loadCategories() {
      try {
        const categories = await getAnalyticsCategories();
        setChartCategories(categories);
        setSelectedCategories(categories);
      } catch (err) {
        setChartError(apiErrorMessage(err, "Não foi possível carregar as categorias."));
      }
    }
    loadCategories();
  }, [activeTab, chartCategories.length]);

  // RF0055 - nova consulta sempre que o período ou as categorias mudam
  useEffect(() => {
    if (activeTab !== "grafico" || selectedCategories.length === 0 || !chartStartDate || !chartEndDate) return;
    let current = true;
    async function loadHistory() {
      try {
        const { history, durationMs } = await getSalesHistory(chartStartDate, chartEndDate, selectedCategories);
        if (!current) return;
        setSalesHistory(history);
        setResponseMs(durationMs);
        setChartError(null);
      } catch (err) {
        if (!current) return;
        setSalesHistory(null);
        setResponseMs(null);
        setChartError(apiErrorMessage(err, "Não foi possível consultar o histórico de vendas."));
      }
    }
    loadHistory();
    // uma resposta antiga não sobrescreve a da consulta mais recente
    return () => { current = false; };
  }, [activeTab, chartStartDate, chartEndDate, selectedCategories]);

  // RF0023 - inativar cliente (deixa de aparecer na listagem de clientes ativos)
  async function handleInactivateCustomer() {
    if (!inactivateClientId) return;
    setBusy(true);
    try {
      await deactivateCustomer(inactivateClientId);
      setNotice({ title: "Cliente inativado", message: "O cliente foi inativado com sucesso." });
    } catch (err) {
      setNotice({ title: "Não foi possível inativar", message: apiErrorMessage(err, "Tente novamente.") });
    } finally {
      setBusy(false);
      setShowInactivateModal(false);
      setInactivateClientId(null);
      reload();
    }
  }

  function reload() {
    setReloadKey(key => key + 1);
  }

  // Executa a ação confirmada, mostra o resultado e recarrega a lista
  async function handleConfirmAction() {
    if (!confirmAction) return;
    setBusy(true);
    try {
      await confirmAction.run();
    } catch (err) {
      setNotice({ title: "Não foi possível concluir", message: apiErrorMessage(err, "Tente novamente.") });
    } finally {
      setBusy(false);
      setConfirmAction(null);
      reload();
    }
  }

  // RF0039 (despachar) e RF0040 (confirmar entrega)
  function askOrderAction(order: AdminOrder) {
    const next = getAdminOrderAction(order.status);
    if (!next) return;
    setConfirmAction({
      label: `${next.label} do pedido #${order.id}`,
      run: async () => {
        const updated = await runAdminOrderAction(order.id, next.action);
        setNotice({
          title: "Status atualizado",
          message: `O pedido #${order.id} agora está ${translateStatus(updated.status).toUpperCase()}.`,
        });
      },
    });
  }

  // RF0042 - autorizar troca (o cliente é notificado)
  function askAuthorizeExchange(exchange: AdminExchange) {
    setConfirmAction({
      label: `Autorizar a troca #${exchange.id}`,
      run: async () => {
        await authorizeExchange(exchange.id);
        setNotice({ title: "Troca autorizada", message: "O cliente foi notificado da autorização." });
      },
    });
  }

  // RF0044/RF0045 - confirmar recebimento e gerar cupom de troca
  async function handleConfirmItemReceived() {
    if (!receiveExchangeId) return;
    setBusy(true);
    try {
      const received = await receiveExchange(receiveExchangeId, returnToStock);
      setNotice({
        title: "Troca concluída",
        message: `Cupom de troca gerado: ${received.generatedCoupon?.code} — ${brl(received.generatedCoupon?.value ?? 0)}` +
          (returnToStock ? ". Retorno dos itens ao estoque registrado." : "."),
      });
    } catch (err) {
      setNotice({ title: "Não foi possível concluir", message: apiErrorMessage(err, "Tente novamente.") });
    } finally {
      setBusy(false);
      setReceiveExchangeId(null);
      reload();
    }
  }

  const filteredCustomers = customers.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.cpf.includes(searchQuery) ||
    c.gender.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredOrders = adminOrders.filter(order => {
    const term = searchQuery.toLowerCase();
    return order.id.toString().includes(term) || order.customer.name.toLowerCase().includes(term);
  });

  const currentTab = tabs.find(t => t.id === activeTab)!;

  // Sem login de administrador nada é exibido (o efeito acima redireciona para o login)
  if (!adminSession) return null;

  return (
    <div className={styles.adminPage}>
      <nav className={styles.adminNavbar}>
        <span className={styles.adminBrand}>Bom Capítulo · Admin</span>
        <div className={styles.adminTabs}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`${styles.adminNavLink} ${activeTab === tab.id ? styles.adminNavLinkActive : ""}`}
              onClick={() => changeTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <button className={styles.logoutButton} onClick={() => { clearAdminSession(); navigate("/"); }}>Sair</button>
      </nav>

      <main className={styles.adminContent}>
        <h1 className={styles.adminTitle}>{currentTab.label}</h1>
        <p className={styles.adminSubtitle}>{currentTab.subtitle}</p>

        {/* ABA CLIENTES */}
        {activeTab === "clientes" && (
          <div>
            <div className={styles.toolbar}>
              <input className={styles.searchInput} placeholder="Buscar por nome, e-mail, CPF ou gênero" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              <span className={styles.resultCount}>{filteredCustomers.length} cliente(s)</span>
            </div>
            {loading && <p className={styles.noData}>Carregando...</p>}
            {!loading && filteredCustomers.length === 0 && <p className={styles.noData}>Nenhum cliente encontrado.</p>}
            {!loading && filteredCustomers.map(customer => {
              // RF0025 - compras do cliente; RN0027 - ranking numérico calculado pela API (compras efetivadas)
              const orders = allOrders.filter(o => o.customer.id === customer.id);
              const orderCount = orders.length;
              const ranking = rankings.get(customer.id);

              return (
                <div key={customer.id} className={styles.customerCard}>
                  <div className={styles.infoGrid}>
                    <div><p className={styles.infoLabel}>Nome</p><p className={styles.infoValue}>{customer.name}</p></div>
                    <div><p className={styles.infoLabel}>E-mail</p><p className={styles.infoValue}>{customer.email}</p></div>
                    <div><p className={styles.infoLabel}>CPF</p><p className={styles.infoValue}>{customer.cpf}</p></div>
                    <div><p className={styles.infoLabel}>Gênero</p><p className={styles.infoValue}>{customer.gender}</p></div>
                    <div><p className={styles.infoLabel}>Compras efetivadas</p><p className={styles.infoValue}>{ranking ? `${brl(ranking.totalSpent)} (${ranking.purchases} de ${orderCount} pedidos)` : "—"}</p></div>
                    <div>
                      <p className={styles.infoLabel}>Ranking</p>
                      {ranking
                        ? <p className={styles.infoValue}><span className={`${styles.statusBadge} ${styles.rankingBadge}`}>{ranking.position}º</span> de {ranking.totalCustomers} · {ranking.score} pts</p>
                        : <p className={styles.infoValue}>—</p>}
                    </div>
                  </div>
                  <div className={`${styles.buttonRow} ${styles.buttonRowEnd}`}>
                    <button className={styles.ghostButton} onClick={() => { changeTab("pedidos"); setSearchQuery(customer.name); }}>Ver pedidos ({orderCount})</button>
                    <button className={styles.denyButton} onClick={() => { setInactivateClientId(customer.id); setShowInactivateModal(true); }}>Inativar cliente</button>
                  </div>
                </div>
              );
            })}
            {showInactivateModal && inactivateClientId && (
              <div className={styles.modalOverlay}><div className={styles.modal}>
                <h3>Inativar cliente</h3>
                <p>Tem certeza que deseja inativar este cliente?</p>
                <div className={styles.modalActions}>
                  <button className={styles.denyButton} disabled={busy} onClick={handleInactivateCustomer}>Sim, inativar</button>
                  <button className={styles.modalButtonCancel} onClick={() => { setShowInactivateModal(false); setInactivateClientId(null); }}>Cancelar</button>
                </div>
              </div></div>
            )}
          </div>
        )}

        {/* ABA PEDIDOS */}
        {activeTab === "pedidos" && (
          <div>
            <div className={styles.toolbar}>
              <input className={styles.searchInput} placeholder="Buscar por número do pedido ou nome do cliente" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
              <select className={styles.dateInput} aria-label="Filtrar pedidos por status" value={orderStatusFilter} onChange={(e) => { setLoading(true); setOrderStatusFilter(e.target.value as OrderStatus | ""); }}>
                <option value="">Todos os status</option>
                {allOrderStatuses.map(status => <option key={status} value={status}>{translateStatus(status)}</option>)}
              </select>
              <span className={styles.resultCount}>{filteredOrders.length} pedido(s)</span>
            </div>
            {loading && <p className={styles.noData}>Carregando...</p>}
            {!loading && filteredOrders.length === 0 && <p className={styles.noData}>Nenhum pedido encontrado.</p>}
            {!loading && filteredOrders.map(order => {
              const next = getAdminOrderAction(order.status);
              const isOrderExpanded = expandedOrderId === order.id;
              return (
                <div key={order.id} className={styles.orderCard}>
                  <div className={styles.orderHeader}>
                    <div>
                      <span className={styles.orderId}>Pedido #{order.id}</span>
                      <span className={styles.orderDate}> — {formatOrderDate(order)}</span>
                    </div>
                    <span className={`${styles.statusBadge} ${getStatusClass(order.status, styles)}`}>{translateStatus(order.status)}</span>
                  </div>
                  <p className={styles.customerInfo}>Cliente: {order.customer.name} — {order.customer.email}</p>
                  <div className={styles.orderItems}>
                    {order.items.map(item => (
                      <p key={item.bookId} className={styles.orderItem}>{item.title} — Qtd: {item.quantity} — {brl(item.unitPrice * item.quantity)}</p>
                    ))}
                  </div>
                  <p className={styles.orderTotal}>Total: {brl(order.total)}</p>
                  {order.status === "REJECTED" && order.statusReason && (
                    <p className={styles.exchangeReason}>Motivo da reprovação: {order.statusReason}</p>
                  )}
                  {/* RN0037/RN0038 - a validação do pagamento é feita pelo sistema */}
                  {order.status === "PROCESSING" && (
                    <p className={styles.customerInfo}>Aguardando a validação automática do pagamento pelo sistema.</p>
                  )}

                  {isOrderExpanded && (
                    <div className={styles.detailsPanel}>
                      <p className={styles.sectionTitle}>Forma de pagamento</p>
                      {order.payments.map((payment, index) => (
                        <p key={index} className={styles.customerInfo}>{describePayment(payment)}</p>
                      ))}
                      {order.generatedCouponCode && (
                        <p className={styles.customerInfo}>Cupom de troca gerado com a diferença dos cupons: {order.generatedCouponCode}</p>
                      )}
                      <p className={styles.sectionTitle}>Endereço de entrega</p>
                      <p className={styles.customerInfo}>{order.deliveryAddress.streetType} {order.deliveryAddress.street}, {order.deliveryAddress.number}{order.deliveryAddress.complement ? ` — ${order.deliveryAddress.complement}` : ""}</p>
                      <p className={styles.customerInfo}>{order.deliveryAddress.neighborhood} — {order.deliveryAddress.city}, {order.deliveryAddress.state}</p>
                      <p className={styles.customerInfo}>CEP: {order.deliveryAddress.zipCode}</p>
                      <p className={styles.sectionTitle}>Valores</p>
                      <p className={styles.customerInfo}>Subtotal: {brl(order.subtotal)} — Frete: {brl(order.freight)}</p>
                    </div>
                  )}

                  <div className={styles.statusActions}>
                    <button className={styles.ghostButton} onClick={() => setExpandedOrderId(isOrderExpanded ? null : order.id)}>
                      {isOrderExpanded ? "Ocultar detalhes" : "Ver detalhes"}
                    </button>
                    {next && (
                      <button className={styles.actionButton} disabled={busy} onClick={() => askOrderAction(order)}>{next.label}</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ABA TROCAS */}
        {activeTab === "trocas" && (
          <div>
            <div className={styles.toolbar}>
              <select className={styles.dateInput} aria-label="Filtrar trocas por status" value={exchangeStatusFilter} onChange={(e) => { setLoading(true); setExchangeStatusFilter(e.target.value as OrderStatus | ""); }}>
                <option value="">Todas as trocas</option>
                {exchangeStatuses.map(status => <option key={status} value={status}>{translateStatus(status)}</option>)}
              </select>
              <span className={styles.resultCount}>{adminExchanges.length} troca(s)</span>
            </div>
            {loading && <p className={styles.noData}>Carregando...</p>}
            {!loading && adminExchanges.length === 0 && <p className={styles.noData}>Nenhuma troca encontrada.</p>}
            {!loading && adminExchanges.map(exchange => (
              <div key={exchange.id} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <span className={styles.orderId}>Troca #{exchange.id} — Pedido #{exchange.orderId}</span>
                    <span className={styles.orderDate}> — {formatOrderDate(exchange)}</span>
                  </div>
                  <span className={`${styles.statusBadge} ${getStatusClass(exchange.status, styles)}`}>{translateStatus(exchange.status)}</span>
                </div>
                <p className={styles.customerInfo}>Cliente: {exchange.customer.name} — {exchange.customer.email}</p>
                {exchange.wholeOrder && <p className={styles.exchangeReason}>Devolução da compra inteira</p>}
                <div className={styles.orderItems}>
                  {exchange.items.map(item => (
                    <p key={item.bookId} className={`${styles.orderItem} ${styles.exchangeItem}`}>
                      ⟲ {item.title} — Qtd: {item.quantity} — {brl(item.unitPrice * item.quantity)}
                    </p>
                  ))}
                </div>
                {exchange.reason && <p className={styles.exchangeReason}>Motivo: {exchange.reason}</p>}
                <div className={styles.detailsPanel}>
                  <p className={styles.sectionTitle}>Pagamento original</p>
                  {exchange.order.payments.map((payment, index) => (
                    <p key={index} className={styles.customerInfo}>{describePayment(payment)}</p>
                  ))}
                  <p className={styles.sectionTitle}>Endereço de entrega</p>
                  <p className={styles.customerInfo}>{exchange.order.deliveryAddress.streetType} {exchange.order.deliveryAddress.street}, {exchange.order.deliveryAddress.number} — {exchange.order.deliveryAddress.city}, {exchange.order.deliveryAddress.state}</p>
                  {exchange.returnToStock !== null && (
                    <>
                      <p className={styles.sectionTitle}>Estoque</p>
                      <p className={styles.customerInfo}>{exchange.returnToStock ? "Itens retornaram ao estoque" : "Itens não retornaram ao estoque"}</p>
                    </>
                  )}
                </div>
                <p className={styles.orderTotal}>Valor do cupom de troca: {brl(exchange.value)}</p>
                {exchange.generatedCouponCode && (
                  <div className={styles.couponBox}>
                    <p className={styles.couponTitle}>Cupom de troca gerado!</p>
                    <p className={styles.couponCode}>Código: {exchange.generatedCouponCode} — Valor: {brl(exchange.value)}</p>
                  </div>
                )}
                {(exchange.status === "IN_EXCHANGE" || exchange.status === "EXCHANGE_AUTHORIZED") && (
                  <div className={styles.statusActions}>
                    <span className={styles.statusLabel}>Ações</span>
                    {exchange.status === "IN_EXCHANGE" && (
                      <button className={styles.actionButton} disabled={busy} onClick={() => askAuthorizeExchange(exchange)}>Autorizar troca</button>
                    )}
                    {exchange.status === "EXCHANGE_AUTHORIZED" && (
                      <button className={styles.actionButton} disabled={busy} onClick={() => { setReceiveExchangeId(exchange.id); setReturnToStock(false); }}>Confirmar recebimento dos itens</button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {receiveExchangeId && (
              <div className={styles.modalOverlay}><div className={styles.modal}>
                <h3>Confirmar recebimento dos itens</h3>
                <p>Os itens da troca #{receiveExchangeId} foram recebidos? Um cupom de troca será gerado para o cliente.</p>
                <label className={styles.modalCheckbox}>
                  <input type="checkbox" checked={returnToStock} onChange={() => setReturnToStock(!returnToStock)} />
                  Retornar itens ao estoque
                </label>
                <div className={styles.modalActions}>
                  <button className={styles.modalButton} disabled={busy} onClick={handleConfirmItemReceived}>Confirmar recebimento</button>
                  <button className={styles.modalButtonCancel} onClick={() => setReceiveExchangeId(null)}>Cancelar</button>
                </div>
              </div></div>
            )}
          </div>
        )}

        {/* ABA ESTOQUE - RF0053/RF0054, RN0028, RN0044 */}
        {activeTab === "estoque" && (
          <div>
            <div className={styles.toolbar}>
              <span className={styles.resultCount}>{stockPositions.length} livro(s)</span>
              <button className={styles.ghostButton} onClick={() => { setLoading(true); reload(); }}>Atualizar</button>
            </div>
            {loading && <p className={styles.noData}>Carregando...</p>}
            {!loading && (
              <table className={styles.stockTable}>
                <thead>
                  <tr>
                    <th>Livro</th>
                    <th>Estoque físico</th>
                    <th>Reservado em carrinhos</th>
                    <th>Bloqueado em compras em processamento</th>
                    <th>Disponível para venda</th>
                  </tr>
                </thead>
                <tbody>
                  {stockPositions.map(position => (
                    <tr key={position.bookId} data-book-id={position.bookId}>
                      <td>{position.title}</td>
                      <td>{position.quantity}</td>
                      <td>{position.reserved}</td>
                      <td className={position.blocked > 0 ? styles.stockHighlight : ""}>{position.blocked}</td>
                      <td>{position.available}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ABA GRÁFICO - RF0055 / RNF0043 / RNF0011 */}
        {activeTab === "grafico" && (
          <div>
            <div className={styles.filterPanel}>
              <div className={styles.filterGroup}>
                <label className={styles.infoLabel} htmlFor="chart-start">Data início</label>
                <DateField id="chart-start" className={styles.dateInput} value={chartStartDate} onChange={setChartStartDate} />
              </div>
              <div className={styles.filterGroup}>
                <label className={styles.infoLabel} htmlFor="chart-end">Data fim</label>
                <DateField id="chart-end" className={styles.dateInput} value={chartEndDate} onChange={setChartEndDate} />
              </div>
              <div className={styles.filterGroup}>
                <p className={styles.infoLabel}>Categorias para comparação</p>
                <div className={styles.categoryList}>
                  {chartCategories.map((cat, index) => {
                    const isSelected = selectedCategories.includes(cat);
                    return (
                      <label key={cat} className={`${styles.categoryChip} ${isSelected ? styles.categoryChipActive : ""}`}>
                        <input type="checkbox" checked={isSelected} onChange={() => handleToggleCategory(cat)} />
                        <span className={styles.colorSwatch} style={{ backgroundColor: categoryColors[cat] ?? fallbackColors[index % fallbackColors.length] }}></span>
                        {cat}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <p className={styles.chartHint}>
              Valor total das vendas em reais, por mês, considerando somente compras ENTREGUE.
            </p>

            {chartError && <p className={styles.chartError} role="alert">{chartError}</p>}

            <div className={styles.chartContainer} data-testid="sales-chart">
              {salesHistory && chartData.length > 1 ? (
                <Chart
                  chartType="LineChart"
                  width="100%"
                  height="400px"
                  data={chartData}
                  chartLanguage="pt-BR"
                  formatters={salesHistory.series.map((_, index) => ({
                    type: "NumberFormat" as const,
                    column: index + 1,
                    options: { prefix: "R$ ", decimalSymbol: ",", groupingSymbol: ".", fractionDigits: 2 },
                  }))}
                  options={{
                    title: "Vendas mensais por categoria (R$)",
                    backgroundColor: "white",
                    legend: { position: "bottom" },
                    hAxis: { title: "Mês/ano" },
                    vAxis: { title: "Vendas (R$)", format: "R$ #,##0.00", minValue: 0, viewWindow: noSales ? { min: 0, max: 100 } : { min: 0 } },
                    colors: chartColors,
                    pointSize: 5,
                    tooltip: { textStyle: { color: "#3E2A20" } },
                  }}
                />
              ) : (
                !chartError && <p className={styles.noData}>Carregando o histórico de vendas...</p>
              )}
            </div>

            {salesHistory && (
              <>
                {/* Mesmos valores do gráfico, para conferência */}
                <div className={styles.tableScroll}>
                  <table className={styles.stockTable} data-testid="sales-table">
                    <thead>
                      <tr>
                        <th>Mês</th>
                        {salesHistory.series.map(serie => <th key={serie.category}>{serie.category}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {salesHistory.months.map((month, index) => (
                        <tr key={month.key} data-month={month.key}>
                          <td>{month.label}</td>
                          {salesHistory.series.map(serie => (
                            <td key={serie.category} data-category={serie.category}>{formatMoney(serie.values[index])}</td>
                          ))}
                        </tr>
                      ))}
                      <tr data-month="total">
                        <td><strong>Total</strong></td>
                        {salesHistory.series.map(serie => (
                          <td key={serie.category} data-category={serie.category}><strong>{formatMoney(serie.total)}</strong></td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
                {responseMs !== null && (
                  <p className={styles.chartHint} data-testid="response-time">Consulta respondida em {responseMs} ms</p>
                )}
              </>
            )}
          </div>
        )}

        {/* ABA LIVROS - RF0011 a RF0016 */}
        {activeTab === "livros" && <AdminBooks />}

        {/* ABA CHATBOT IA - RNF0044 */}
        {activeTab === "chatbot" && <AdminChatbot />}
      </main>

      {/* MODAL DE CONFIRMAÇÃO DE AÇÃO */}
      {confirmAction && (
        <div className={styles.modalOverlay}><div className={styles.modal}>
          <h3>Confirmar ação</h3>
          <p>Deseja executar: "{confirmAction.label}"?</p>
          <div className={styles.modalActions}>
            <button className={styles.modalButton} disabled={busy} onClick={handleConfirmAction}>Confirmar</button>
            <button className={styles.modalButtonCancel} onClick={() => setConfirmAction(null)}>Cancelar</button>
          </div>
        </div></div>
      )}

      {/* MODAL DE AVISO (substitui alert()) */}
      {notice && (
        <div className={styles.modalOverlay}><div className={styles.modal}>
          <h3>{notice.title}</h3>
          <p>{notice.message}</p>
          <div className={styles.modalActions}>
            <button className={styles.modalButton} onClick={() => setNotice(null)}>ok</button>
          </div>
        </div></div>
      )}
    </div>
  );
}

export default Admin;
