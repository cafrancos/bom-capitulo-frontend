import { mockBooks } from "../mocks/books";
import { mockPricingGroups } from "../mocks/princingGroup";
import { mockStockEntries } from "../mocks/stockEntry";
import { useCart } from "../hooks/useCart";
import { mockStock } from "../mocks/stock";
import cartStyles from "../styles/cart.module.css";
import { Link } from 'react-router-dom';



function calculatePrice(bookId: number): number {
  const book = mockBooks.find(book => book.id === bookId);
  if (!book) {
    return 0;
  }

  const pricingGroup = mockPricingGroups.find(group => group.id === book.pricingGroup);
  if (!pricingGroup) {
    return 0;
  }

  const entriesForBook = mockStockEntries.filter(entry => entry.bookId === bookId);
  if (entriesForBook.length === 0) {
    return 0;
  }

  const costValues = entriesForBook.map(entry => entry.costValue);
  const highestCost = Math.max(...costValues);

  const finalPrice = highestCost + (highestCost * pricingGroup.percentage / 100);
  return finalPrice;
}

function Cart() {
  const { items, removeFromCart, updateQuantity } = useCart();
  const total = items.reduce((sum, item) => sum + calculatePrice(item.bookId) * item.quantity, 0);

  return (
    <div className={cartStyles.cart}>
      <h3 className={cartStyles.cartTitle}>Carrinho</h3>
      {items.length === 0 && <p>Seu carrinho está vazio</p>}
      <div className={cartStyles.cartGrid}>
        {items.map(item => {
          const book = mockBooks.find(b => b.id === item.bookId);
          const stock = mockStock.find(s => s.bookId === item.bookId);
          const maxQuantity = stock ? stock.quantityAvailable : 0;
          if (!book) return null;

          return (
            <div className={cartStyles.itemCard} key={item.bookId}>
              <h4 className={cartStyles.bookTitle}>{book.title}</h4>
              <p className={cartStyles.bookPrice}>Valor unitário: R${calculatePrice(item.bookId).toFixed(2)}</p>
              <p className= {cartStyles.quantity}>Quantidade: {item.quantity}</p>
              <p className={cartStyles.bookPrice}>Subtotal: R${(calculatePrice(item.bookId) * item.quantity).toFixed(2)}</p>
              <div className={cartStyles.quantityControl}>
                <button
                  className={cartStyles.quantityButton}
                  onClick={() => {
                    if (item.quantity > 1) updateQuantity(item.bookId, item.quantity - 1);
                  }}
                >
                  −
                </button>
                <span className={cartStyles.quantityValue}>{item.quantity}</span>
                <button
                  className={cartStyles.quantityButton}
                  onClick={() => {
                    if (item.quantity < maxQuantity) updateQuantity(item.bookId, item.quantity + 1);
                  }}
                >
                  +
                </button>
              </div>
              <button className={cartStyles.buyButton} onClick={() => removeFromCart(book.id)}>
                Remover do carrinho
              </button>
            </div>
          );
        })}
      </div>
      {items.length > 0 && (
        <p className={cartStyles.totalPrice}>Total: R${total.toFixed(2)}</p>
      )}

      {items.length > 0 && (
  <Link to="/checkout" className={cartStyles.checkoutButton}>
    Finalizar compra
  </Link>
)}
    </div>
  );
}

export default Cart;