import { mockBooks } from "../mocks/books";
import { mockPricingGroups } from "../mocks/princingGroup";
import { mockStockEntries } from "../mocks/stockEntry";
import { useCart } from "../hooks/useCart";
import { mockStock } from "../mocks/stock";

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
    <div>
        <h3>Carrinho</h3>
        {items.length === 0 && <p>Seu carrinho está vazio</p>}
        {items.map(item => {
            const book = mockBooks.find(b => b.id === item.bookId);
            const stock = mockStock.find(s => s.bookId === item.bookId);
            const maxQuantity = stock ? stock.quantityAvailable : 0;
            
            if (!book) return null;

            return(
                <div key={item.bookId}>
                    <h4>{book.title}</h4>
                    <p>Valor unitário: ${calculatePrice(item.bookId).toFixed(2)}</p>
                    <p>Quantidade: {item.quantity}</p>
                    <select
                        value={item.quantity}
                        onChange={(e) => updateQuantity(item.bookId, Number(e.target.value))}
                        >
                        {Array.from({ length: maxQuantity }, (_, i) => i + 1).map(num => (
                            <option key={num} value={num}>{num}</option>
                        ))}
                    </select>
                    <p>Subtotal: ${(calculatePrice(item.bookId) * item.quantity).toFixed(2)}</p>
                    <button onClick={() => removeFromCart(book.id)}>
                            Remover do carrinho
                    </button>

    </div>
            );
        })}
        {items.length > 0 && (
        <p>Total: ${total.toFixed(2)}</p>
      )}
    </div>

);

}
export default Cart;
