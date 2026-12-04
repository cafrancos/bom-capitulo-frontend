import api from "./api";
import { adminAuthHeader } from "./adminAuthService";
import type { OrderStatus } from "../types/order/OrderStatus";
import type { AdminOrder, CreateOrderPayload, PlacedOrder } from "../types/order/PlacedOrder";

// finaliza a compra
export const createOrder = async (customerId: number, payload: CreateOrderPayload): Promise<PlacedOrder> => {
  const response = await api.post(`/customers/${customerId}/orders`, payload);
  return response.data;
};

export const getOrders = async (customerId: number): Promise<PlacedOrder[]> => {
  const response = await api.get(`/customers/${customerId}/orders`);
  return response.data;
};

export const getOrder = async (customerId: number, orderId: number): Promise<PlacedOrder> => {
  const response = await api.get(`/customers/${customerId}/orders/${orderId}`);
  return response.data;
};

// Mensagem de erro vinda do backend
export function apiErrorMessage(err: unknown, fallback: string): string {
  const message = (err as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message;
  if (Array.isArray(message)) return message.join(" ");
  return message ?? fallback;
}

export function translateStatus(status: OrderStatus): string {
  const translations: Record<OrderStatus, string> = {
    PROCESSING: "Em Processamento",
    APPROVED: "Aprovada",
    REJECTED: "Reprovada",
    IN_TRANSIT: "Em Transporte",
    DELIVERED: "Entregue",
    IN_EXCHANGE: "Em Troca",
    EXCHANGE_AUTHORIZED: "Troca Autorizada",
    EXCHANGED: "Trocado",
  };
  return translations[status] || status;
}

export const allOrderStatuses: OrderStatus[] = [
  "PROCESSING", "APPROVED", "REJECTED", "IN_TRANSIT", "DELIVERED",
  "IN_EXCHANGE", "EXCHANGE_AUTHORIZED", "EXCHANGED",
];

export const exchangeStatuses: OrderStatus[] = ["IN_EXCHANGE", "EXCHANGE_AUTHORIZED", "EXCHANGED"];

// ---- Administrador ----

export type AdminOrderAction = "dispatch" | "deliver";

// Próxima ação do administrador conforme o status da compra.
// EM PROCESSAMENTO -> APROVADA/REPROVADA é feito pelo sistema (RN0037/RN0038).
export function getAdminOrderAction(status: OrderStatus): { action: AdminOrderAction; label: string } | null {
  switch (status) {
    case "APPROVED":
      return { action: "dispatch", label: "Despachar para entrega" };     // RF0039
    case "IN_TRANSIT":
      return { action: "deliver", label: "Confirmar entrega" };           // RF0040
    default:
      return null;
  }
}

export const getAdminOrders = async (status?: OrderStatus): Promise<AdminOrder[]> => {
  const response = await api.get("/admin/orders", { params: status ? { status } : {}, headers: adminAuthHeader() });
  return response.data;
};

export const runAdminOrderAction = async (orderId: number, action: AdminOrderAction): Promise<AdminOrder> => {
  const response = await api.patch(`/admin/orders/${orderId}/${action}`, {}, { headers: adminAuthHeader() });
  return response.data;
};