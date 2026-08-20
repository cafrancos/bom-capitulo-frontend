import { useState } from "react";
import type { CartItem } from "../types/cart/CartItem";
import { CartContext } from "./CartContext";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function addToCart(bookId: number) {
    setItems(previousItems => {
      const alreadyInCart = previousItems.some(item => item.bookId === bookId);

      if (!alreadyInCart) {
        return [...previousItems, { bookId: bookId, quantity: 1 }];
      }

      return previousItems.map(item =>
        item.bookId === bookId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    });
  }

  return (
    <CartContext.Provider value={{ items, addToCart }}>
      {children}
    </CartContext.Provider>
  );
}
