import { useEffect, useState } from "react";
import { mockBooks } from "../mocks/books";
import { useCart } from "../hooks/useCart";
import cartStyles from "../styles/Cart.module.css";
import { Link } from 'react-router-dom';
import { calculatePrice } from "../services/priceService";

// mm:ss
function formatRemaining(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

function Cart() {
  const {
    items, removedItems, expiresAt, warningSeconds, alerts,
    addToCart, removeFromCart, updateQuantity, refreshCart,
  } = useCart();
  const [now, setNow] = useState(() => Date.now());
  const [message, setMessage] = useState<string | null>(null);

  // RN0032/RN0044 - ao abrir o carrinho, o backend expira bloqueios vencidos e revalida o estoque
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Contagem regressiva do bloqueio dos itens
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const total = items.reduce((sum, item) => sum + calculatePrice(item.bookId) * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const remainingSeconds = expiresAt ? (new Date(expiresAt).getTime() - now) / 1000 : 0;
  const expiringSoon = expiresAt !== null && remainingSeconds <= warningSeconds;
  // RNF0042 - com itens retirados por expiração, a compra fica desabilitada até readicioná-los
  const purchaseBlocked = removedItems.length > 0;

  async function handleChange(action: Promise<{ ok: boolean; message?: string }>) {
    const result = await action;
    setMessage(result.ok ? null : result.message ?? "Não foi possível atualizar o carrinho.");
  }

  const isEmpty = items.length === 0 && removedItems.length === 0;

  return (
    <div className={cartStyles.cartPage}>
      <h1 className={cartStyles.cartTitle}>Carrinho</h1>
      <p className={cartStyles.cartSubtitle}>
        {items.length === 0 ? "Nenhum item por aqui ainda" : `${itemCount} item(ns) no seu carrinho`}
      </p>

      {/* RN0032 - itens ajustados ou retirados porque o estoque mudou */}
      {alerts.map(alert => (
        <p key={alert} className={cartStyles.alertBox} role="alert">{alert}</p>
      ))}
      {message && <p className={cartStyles.alertBox} role="alert">{message}</p>}

      {isEmpty ? (
        <div className={cartStyles.emptyState}>
          <p className={cartStyles.emptyTitle}>Seu carrinho está vazio</p>
          <p className={cartStyles.emptyText}>Explore o catálogo e adicione os livros que quiser ler.</p>
          <Link to="/catalog" className={cartStyles.emptyButton}>Ver catálogo</Link>
        </div>
      ) : (
        <div className={cartStyles.cartLayout}>
          <div className={cartStyles.cartList}>
            {/* RN0044 - prazo do bloqueio dos itens, com aviso antes de expirar */}
            {expiresAt && items.length > 0 && (
              <p className={expiringSoon ? cartStyles.warningBox : cartStyles.reservationBox} role="status">
                {expiringSoon
                  ? `Atenção: a reserva dos seus itens expira em ${formatRemaining(remainingSeconds)}. Finalize a compra para garantir os livros.`
                  : `Seus itens estão reservados por ${formatRemaining(remainingSeconds)}.`}
              </p>
            )}

            {items.map(item => {
              const book = mockBooks.find(b => b.id === item.bookId);
              const maxQuantity = item.available ?? item.quantity;
              if (!book) return null;

              const unitPrice = calculatePrice(item.bookId);

              return (
                <div className={cartStyles.itemCard} key={item.bookId}>
                  <div className={cartStyles.itemCover}>{book.title.charAt(0)}</div>

                  <div className={cartStyles.itemInfo}>
                    <Link to={`/livro/${book.id}`} className={cartStyles.bookTitle}>{book.title}</Link>
                    <p className={cartStyles.bookInfo}>{book.author}</p>
                    <p className={cartStyles.bookInfo}>R${unitPrice.toFixed(2)} cada</p>

                    <div className={cartStyles.itemControls}>
                      <div className={cartStyles.quantityControl}>
                        <button
                          className={cartStyles.quantityButton}
                          disabled={item.quantity <= 1}
                          onClick={() => handleChange(updateQuantity(item.bookId, item.quantity - 1))}
                        >
                          −
                        </button>
                        <span className={cartStyles.quantityValue}>{item.quantity}</span>
                        <button
                          className={cartStyles.quantityButton}
                          disabled={item.quantity >= maxQuantity}
                          onClick={() => handleChange(updateQuantity(item.bookId, item.quantity + 1))}
                        >
                          +
                        </button>
                      </div>
                      <button className={cartStyles.removeButton} onClick={() => removeFromCart(book.id)}>
                        Remover
                      </button>
                    </div>
                  </div>

                  <p className={cartStyles.itemSubtotal}>R${(unitPrice * item.quantity).toFixed(2)}</p>
                </div>
              );
            })}

            {/* RNF0042 - itens retirados porque o prazo do bloqueio expirou */}
            {removedItems.length > 0 && (
              <div className={cartStyles.removedSection}>
                <p className={cartStyles.removedTitle}>Itens retirados do carrinho</p>
                <p className={cartStyles.bookInfo}>
                  O prazo de reserva terminou e estes itens foram liberados para outros clientes.
                  Adicione-os novamente para continuar a compra.
                </p>
                {removedItems.map(item => (
                  <div className={cartStyles.removedItem} key={item.bookId}>
                    <span>{item.title} — Qtd: {item.quantity}</span>
                    <span className={cartStyles.removedActions}>
                      <button className={cartStyles.restoreButton} onClick={() => handleChange(addToCart(item.bookId, item.quantity))}>
                        Adicionar novamente
                      </button>
                      <button className={cartStyles.removeButton} onClick={() => removeFromCart(item.bookId)}>
                        Descartar
                      </button>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className={cartStyles.summary}>
            <p className={cartStyles.summaryTitle}>Resumo do pedido</p>
            <p className={cartStyles.summaryRow}>
              <span>Subtotal ({itemCount} item(ns))</span>
              <span>R${total.toFixed(2)}</span>
            </p>
            <p className={cartStyles.summaryRow}>
              <span>Frete</span>
              <span>Calculado no checkout</span>
            </p>
            <p className={cartStyles.summaryTotal}>
              <span>Total</span>
              <span className={cartStyles.totalPrice}>R${total.toFixed(2)}</span>
            </p>
            {purchaseBlocked || items.length === 0 ? (
              <>
                <button className={cartStyles.checkoutButton} disabled>Finalizar compra</button>
                {purchaseBlocked && (
                  <p className={cartStyles.blockedHint}>Readicione ou descarte os itens retirados para finalizar a compra.</p>
                )}
              </>
            ) : (
              <Link to="/checkout" className={cartStyles.checkoutButton}>Finalizar compra</Link>
            )}
            <Link to="/catalog" className={cartStyles.continueLink}>Continuar comprando</Link>
          </aside>
        </div>
      )}
    </div>
  );
}

export default Cart;
