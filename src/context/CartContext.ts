import { createContext } from "react";
import type { CartItem } from "../types/cart/CartItem";

export interface CartContextType {
  items: CartItem[];
  addToCart: (bookId: number) => void;
}

export const CartContext = createContext<CartContextType | undefined>(undefined);
