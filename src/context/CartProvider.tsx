import { useState } from "react";
import type { CartItem } from "../types/cart/CartItem";
import { CartContext } from "./CartContext";

//adiciona items ao carrinho
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  function addToCart(bookId: number, quantity: number = 1) {
    setItems(previousItems => {
      const alreadyInCart = previousItems.some(item => item.bookId === bookId);

      if (!alreadyInCart) {
        return [...previousItems, { bookId: bookId, quantity: quantity }];
      }

      return previousItems.map(item =>
        item.bookId === bookId
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    });
  }
   //remover do carrinho 
  function removeFromCart(bookId: number){
  setItems(previousItems => previousItems.filter(item => item.bookId !== bookId));
}

  //atualizar quantidade do carrinho
  function updateQuantity(bookId:number, quantity: number = 1){
  setItems (previousItems => previousItems.map(item => item.bookId === bookId ? { ...item, quantity: quantity } : item)
    )
  ;

}

  return (
    <CartContext.Provider value={{ items, addToCart, removeFromCart, updateQuantity }}>
      {children}
    </CartContext.Provider>
  );
}

 
