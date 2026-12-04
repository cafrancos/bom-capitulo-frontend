import api from "./api";
import { adminAuthHeader } from "./adminAuthService";
import type { OrderStatus } from "../types/order/OrderStatus";
import type { AdminExchange, CreateExchangePayload, ExchangeRequest } from "../types/order/Exchange";

// RF0041 - cliente solicita troca de itens; sem itens, devolve a compra inteira
export const requestExchange = async (
  customerId: number, orderId: number, payload: CreateExchangePayload,
): Promise<ExchangeRequest> => {
  const response = await api.post(`/customers/${customerId}/orders/${orderId}/exchanges`, payload);
  return response.data;
};

// Trocas solicitadas pelo cliente
export const getMyExchanges = async (customerId: number): Promise<ExchangeRequest[]> => {
  const response = await api.get(`/customers/${customerId}/exchanges`);
  return response.data;
};

// RF0043 - administrador visualiza os pedidos de troca
export const getAdminExchanges = async (status?: OrderStatus): Promise<AdminExchange[]> => {
  const response = await api.get("/admin/exchanges", { params: status ? { status } : {}, headers: adminAuthHeader() });
  return response.data;
};

// RF0042 - autorizar troca (o cliente é notificado)
export const authorizeExchange = async (id: number): Promise<AdminExchange> => {
  const response = await api.patch(`/admin/exchanges/${id}/authorize`, {}, { headers: adminAuthHeader() });
  return response.data;
};

// RF0044/RF0045 - confirmar recebimento dos itens e gerar o cupom de troca
export const receiveExchange = async (id: number, returnToStock: boolean): Promise<AdminExchange> => {
  const response = await api.patch(`/admin/exchanges/${id}/receive`, { returnToStock }, { headers: adminAuthHeader() });
  return response.data;
};
