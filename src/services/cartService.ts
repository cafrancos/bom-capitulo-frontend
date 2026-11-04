import api from "./api";
import type { CartView } from "../types/cart/CartItem";

// RF0031/RF0032 - carrinho do cliente no backend, com bloqueio temporário dos itens (RN0044)
export const getCart = async (customerId: number): Promise<CartView> => {
  const response = await api.get(`/customers/${customerId}/cart`);
  return response.data;
};

export const addCartItem = async (customerId: number, bookId: number, quantity: number): Promise<CartView> => {
  const response = await api.post(`/customers/${customerId}/cart/items`, { bookId, quantity });
  return response.data;
};

export const updateCartItem = async (customerId: number, bookId: number, quantity: number): Promise<CartView> => {
  const response = await api.patch(`/customers/${customerId}/cart/items/${bookId}`, { quantity });
  return response.data;
};

export const removeCartItem = async (customerId: number, bookId: number): Promise<CartView> => {
  const response = await api.delete(`/customers/${customerId}/cart/items/${bookId}`);
  return response.data;
};

// Disponibilidade dos livros para o cliente (as reservas do próprio cliente não contam contra ele)
export const getStockAvailability = async (customerId?: number): Promise<{ bookId: number; available: number }[]> => {
  const response = await api.get("/stock", { params: customerId ? { customerId } : {} });
  return response.data;
};
