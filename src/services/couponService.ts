import api from './api';

export interface ApiCoupon {
  id: number;
  code: string;
  type: "PROMOTIONAL" | "EXCHANGE";
  value: number;
  isUsed: boolean;
  expirationDate: string | null;
}

// Cupons de troca disponíveis do cliente
export const getExchangeCoupons = async (customerId: number): Promise<ApiCoupon[]> => {
  const response = await api.get(`/customers/${customerId}/coupons`);
  return response.data;
};

// Valida um cupom promocional pelo código
export const getPromotionalCoupon = async (code: string): Promise<ApiCoupon> => {
  const response = await api.get(`/coupons/promotional/${encodeURIComponent(code)}`);
  return response.data;
};
