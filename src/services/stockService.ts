import api from "./api";
import { adminAuthHeader } from "./adminAuthService";

// Posição de estoque de um livro, como registrada no banco
export interface StockPosition {
  bookId: number;
  title: string;
  quantity: number;   // estoque físico
  reserved: number;   // bloqueado em carrinhos (RN0044)
  blocked: number;    // bloqueado em compras EM PROCESSAMENTO (RN0028)
  available: number;  // disponível para venda
}

export const getAdminStock = async (): Promise<StockPosition[]> => {
  const response = await api.get("/admin/stock", { headers: adminAuthHeader() });
  return response.data;
};
