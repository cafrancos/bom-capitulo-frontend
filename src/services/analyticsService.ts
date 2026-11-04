import api from "./api";
import { adminAuthHeader } from "./adminAuthService";

// RF0055 - histórico de vendas por categoria, agrupado por mês (somente compras ENTREGUE)
export interface SalesHistory {
  start: string;
  end: string;
  months: { key: string; label: string }[];
  series: { category: string; values: number[]; total: number }[];
}

export const getAnalyticsCategories = async (): Promise<string[]> => {
  const response = await api.get("/admin/analytics/categories", { headers: adminAuthHeader() });
  return response.data;
};

// Devolve o histórico e o tempo que a consulta levou (RNF0011: até 1 segundo)
export const getSalesHistory = async (
  start: string, end: string, categories: string[],
): Promise<{ history: SalesHistory; durationMs: number }> => {
  const startedAt = performance.now();
  const response = await api.get("/admin/analytics/sales-history", {
    params: { start, end, categories: categories.join(",") },
    headers: adminAuthHeader(),
  });
  return { history: response.data, durationMs: Math.round(performance.now() - startedAt) };
};

// Valor em reais com separador de milhar: R$ 1.234,50
export function formatMoney(value: number): string {
  return `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
