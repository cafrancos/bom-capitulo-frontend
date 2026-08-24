import { mockBooks } from "../mocks/books";
import { mockPricingGroups } from "../mocks/princingGroup";
import { mockStockEntries } from "../mocks/stockEntry";
import { useState } from "react";
import catalogStyles from "../styles/catalog.module.css";
import { useCart } from "../hooks/useCart";
import { mockStock } from "../mocks/stock";
import { Link } from "react-router-dom";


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

function Catalog() {
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const { addToCart } = useCart();
  const categories = Array.from(new Set(mockBooks.map(book => book.category)));
  const [category, setCategory] = useState<string>("Todas");
  const [query, setQuery] = useState('');
  const filteredBooks = mockBooks.filter(book => {
  const matchesQuery =
    book.title.toLowerCase().includes(query.toLowerCase()) ||
    book.author.toLowerCase().includes(query.toLowerCase()) ||
    book.category.toLowerCase().includes(query.toLowerCase());
  const matchesCategory = category === "Todas" || book.category === category;
  const stock = mockStock.find(s => s.bookId === book.id);
  const hasStock = stock ? stock.quantityAvailable > 0 : false;
  return matchesQuery && matchesCategory && hasStock;
});

  return (
    
    <div className={catalogStyles.catalogBody}>
      <h3 className={catalogStyles.catalogTitle}>Catálogo</h3>
      {confirmationMessage && (
        <div className={catalogStyles.modalGrid}>
          <div>{confirmationMessage}</div>
        </div>
      )}

        

      <div className={catalogStyles.catalog}>
        <input
          className={catalogStyles.searchInput}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Pesquisar por título, autor ou categoria"
        />

        <div className={catalogStyles.categoryFilters}>
          <button
            className={`${catalogStyles.categoryButton} ${category === "Todas" ? catalogStyles.categoryButtonActive : ""}`}
            onClick={() => setCategory("Todas")}
          >
            Todas
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              className={`${catalogStyles.categoryButton} ${category === cat ? catalogStyles.categoryButtonActive : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className={catalogStyles.bookGrid}>
          {filteredBooks.map(book => {
            const stock = mockStock.find(s => s.bookId === book.id);
            const maxQuantity = stock ? stock.quantityAvailable : 0;
            const selectedQuantity = quantities[book.id] || 1;

            return (
              
              <div className={catalogStyles.bookCard} key={book.id}>
                <Link
                 to={`/livro/${book.id}`} className={catalogStyles.bookTitle}>
                  {book.title}
                
                <p className={catalogStyles.bookPrice}>Preço: R${calculatePrice(book.id).toFixed(2)}</p>
                <p className={catalogStyles.bookInfo}>Autor: {book.author}</p>
                <p className={catalogStyles.bookInfo}>Categoria: {book.category}</p>
                
                </Link>
                <div className={catalogStyles.quantityControl}>
                  <button
                    className={catalogStyles.quantityButton}
                    onClick={() => {
                      const current = quantities[book.id] || 1;
                      if (current > 1) setQuantities({ ...quantities, [book.id]: current - 1 });
                    }}
                  >
                    −
                  </button>
                  <span className={catalogStyles.quantityValue}>{quantities[book.id] || 1}</span>
                  <button
                    className={catalogStyles.quantityButton}
                    onClick={() => {
                      const current = quantities[book.id] || 1;
                      if (current < maxQuantity) setQuantities({ ...quantities, [book.id]: current + 1 });
                    }}
                  >
                    +
                  </button>
                </div>
                <button onClick={() => {
                  addToCart(book.id, selectedQuantity);
                  setConfirmationMessage(`"${book.title}" adicionado ao carrinho!`);
                  setTimeout(() => {
                    setConfirmationMessage(null);
                  }, 3000);
                }}>
                  Adicionar ao carrinho
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Catalog;