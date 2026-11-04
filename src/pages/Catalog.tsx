import { mockBooks } from "../mocks/books";
import { useEffect, useState } from "react";
import catalogStyles from "../styles/Catalog.module.css";
import { useCart } from "../hooks/useCart";
import { Link } from "react-router-dom";
import { calculatePrice } from "../services/priceService";

function Catalog() {
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const { addToCart, availability, refreshCart } = useCart();

  // disponibilidade atual do estoque 
  useEffect(() => {
    refreshCart();
  }, [refreshCart]);
  const categories = Array.from(new Set(mockBooks.map(book => book.category)));
  const [category, setCategory] = useState<string>("Todas");
  const [query, setQuery] = useState('');

  const filteredBooks = mockBooks.filter(book => {
    const matchesQuery =
      book.title.toLowerCase().includes(query.toLowerCase()) ||
      book.author.toLowerCase().includes(query.toLowerCase()) ||
      book.category.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "Todas" || book.category === category;
    const hasStock = (availability[book.id] ?? 0) > 0;
    return matchesQuery && matchesCategory && hasStock;
  });

  return (
    <div className={catalogStyles.catalogPage}>
      <h1 className={catalogStyles.catalogTitle}>Catálogo</h1>
      <p className={catalogStyles.catalogSubtitle}>Encontre seu próximo bom capítulo</p>

      <div className={catalogStyles.toolbar}>
        <div className={catalogStyles.searchRow}>
          <input
            className={catalogStyles.searchInput}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar por título, autor ou categoria"
          />
          <span className={catalogStyles.resultCount}>{filteredBooks.length} livro(s)</span>
        </div>

        <div className={catalogStyles.categoryFilters}>
          {["Todas", ...categories].map(cat => (
            <button
              key={cat}
              className={`${catalogStyles.categoryButton} ${category === cat ? catalogStyles.categoryButtonActive : ""}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filteredBooks.length === 0 && (
        <p className={catalogStyles.noData}>Nenhum livro encontrado para essa busca.</p>
      )}

      <div className={catalogStyles.bookGrid}>
        {filteredBooks.map(book => {
          const maxQuantity = availability[book.id] ?? 0;
          const selectedQuantity = quantities[book.id] || 1;

          return (
            <div className={catalogStyles.bookCard} key={book.id}>
              <Link to={`/livro/${book.id}`} className={catalogStyles.bookLink}>
                <div className={catalogStyles.bookCover}>
                  <span className={catalogStyles.coverCategory}>{book.category}</span>
                  <span className={catalogStyles.coverInitial}>{book.title.charAt(0)}</span>
                </div>
                <div className={catalogStyles.bookBody}>
                  <h2 className={catalogStyles.bookTitle}>{book.title}</h2>
                  <p className={catalogStyles.bookInfo}>{book.author}</p>
                  <p className={catalogStyles.bookPrice}>R${calculatePrice(book.id).toFixed(2)}</p>
                </div>
              </Link>

              <div className={catalogStyles.bookActions}>
                <div className={catalogStyles.quantityRow}>
                  <div className={catalogStyles.quantityControl}>
                    <button
                      className={catalogStyles.quantityButton}
                      disabled={selectedQuantity <= 1}
                      onClick={() => setQuantities({ ...quantities, [book.id]: selectedQuantity - 1 })}
                    >
                      −
                    </button>
                    <span className={catalogStyles.quantityValue}>{selectedQuantity}</span>
                    <button
                      className={catalogStyles.quantityButton}
                      disabled={selectedQuantity >= maxQuantity}
                      onClick={() => setQuantities({ ...quantities, [book.id]: selectedQuantity + 1 })}
                    >
                      +
                    </button>
                  </div>
                  <span className={catalogStyles.stockInfo}>{maxQuantity} em estoque</span>
                </div>
                <button
                  className={catalogStyles.addButton}
                  onClick={async () => {
                    const result = await addToCart(book.id, selectedQuantity);
                    setToast(result.ok
                      ? { text: `"${book.title}" adicionado ao carrinho!`, isError: false }
                      : { text: result.message ?? "Não foi possível adicionar.", isError: true });
                    setTimeout(() => setToast(null), 3000);
                  }}
                >
                  Adicionar ao carrinho
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {toast && (
        <div className={`${catalogStyles.toast} ${toast.isError ? catalogStyles.toastError : ""}`} role="status">
          <span>{toast.text}</span>
          <Link to="/carrinho" className={catalogStyles.toastLink}>Ver carrinho</Link>
        </div>
      )}
    </div>
  );
}

export default Catalog;
