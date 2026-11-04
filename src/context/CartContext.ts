import { createContext } from "react";
import type { CartItem, RemovedCartItem } from "../types/cart/CartItem";

export interface AddToCartResult {
  ok: boolean;
  message?: string;
}

export interface CartContextType {
  items: CartItem[];
  // RNF0042 - itens retirados por expiração do bloqueio
  removedItems: RemovedCartItem[];
  // RN0044 - fim do bloqueio dos itens e antecedência do aviso de expiração
  expiresAt: string | null;
  warningSeconds: number;
  // RN0032 - avisos de itens ajustados ou retirados porque o estoque mudou
  alerts: string[];
  // Quantidade disponível de cada livro para o cliente (RN0031)
  availability: Record<number, number>;
  addToCart: (bookId: number, quantity?: number) => Promise<AddToCartResult>;
  removeFromCart: (bookId: number) => Promise<void>;
  updateQuantity: (bookId: number, quantity: number) => Promise<AddToCartResult>;
  refreshCart: () => Promise<void>;
  clearCart: () => Promise<void>;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);
