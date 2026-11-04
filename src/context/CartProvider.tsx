import { useCallback, useEffect, useRef, useState } from "react";
import type { CartView } from "../types/cart/CartItem";
import { CartContext, type AddToCartResult } from "./CartContext";
import { addCartItem, getCart, getStockAvailability, removeCartItem, updateCartItem } from "../services/cartService";
import { apiErrorMessage } from "../services/orderService";

const EMPTY_CART: CartView = {
  items: [], removedItems: [], expiresAt: null, reservationSeconds: 0, warningSeconds: 0, alerts: [],
};

// Cliente logado 
function loggedCustomerId(): number | null {
  try {
    const stored = sessionStorage.getItem("customer");
    return stored ? JSON.parse(stored).id : null;
  } catch {
    return null;
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartView>(EMPTY_CART);
  const [availability, setAvailability] = useState<Record<number, number>>({});

  // Recarregamento em andamento: chamadas simultâneas reaproveitam a mesma consulta
  const pendingRefresh = useRef<Promise<void> | null>(null);

  // Recarrega carrinho e disponibilidade do backend (que expira bloqueios e revalida o estoque - RN0032/RN0044)
  const refreshCart = useCallback(() => {
    if (pendingRefresh.current) return pendingRefresh.current;
    const refresh = (async () => {
      const customerId = loggedCustomerId();
      const [loadedCart, stock] = await Promise.all([
        customerId ? getCart(customerId) : Promise.resolve(EMPTY_CART),
        getStockAvailability(customerId ?? undefined),
      ]);
      setCart(loadedCart);
      setAvailability(Object.fromEntries(stock.map(position => [position.bookId, position.available])));
    })().finally(() => {
      pendingRefresh.current = null;
    });
    pendingRefresh.current = refresh;
    return refresh;
  }, []);

  // o prazo do bloqueio termina, recarrega para os itens saírem do carrinho
  useEffect(() => {
    if (!cart.expiresAt) return;
    const delay = new Date(cart.expiresAt).getTime() - Date.now() + 500;
    const timer = setTimeout(() => void refreshCart(), Math.max(delay, 0));
    return () => clearTimeout(timer);
  }, [cart.expiresAt, refreshCart]);

  // Executa uma alteração no carrinho e atualiza a disponibilidade
  async function change(action: (customerId: number) => Promise<CartView>): Promise<AddToCartResult> {
    const customerId = loggedCustomerId();
    if (!customerId) {
      return { ok: false, message: "Faça login para usar o carrinho." };
    }
    try {
      setCart(await action(customerId));
      const stock = await getStockAvailability(customerId);
      setAvailability(Object.fromEntries(stock.map(position => [position.bookId, position.available])));
      return { ok: true };
    } catch (err) {
      return { ok: false, message: apiErrorMessage(err, "Não foi possível atualizar o carrinho.") };
    }
  }

  // adiciona itens ao carrinho 
  function addToCart(bookId: number, quantity: number = 1) {
    return change(customerId => addCartItem(customerId, bookId, quantity));
  }

  //altera a quantidade de um item
  function updateQuantity(bookId: number, quantity: number) {
    return change(customerId => updateCartItem(customerId, bookId, quantity));
  }

  // exclui um item (ou descarta um item retirado por expiração)
  async function removeFromCart(bookId: number) {
    await change(customerId => removeCartItem(customerId, bookId));
  }

  
  async function clearCart() {
    await refreshCart();
  }

  return (
    <CartContext.Provider value={{
      items: cart.items,
      removedItems: cart.removedItems,
      expiresAt: cart.expiresAt,
      warningSeconds: cart.warningSeconds,
      alerts: cart.alerts,
      availability,
      addToCart,
      removeFromCart,
      updateQuantity,
      refreshCart,
      clearCart,
    }}>
      {children}
    </CartContext.Provider>
  );
}
