import { mockBooks } from "../mocks/books";
import { mockPricingGroups } from "../mocks/princingGroup";
import { mockStockEntries } from "../mocks/stockEntry";
import { useState } from "react";
import catalogStyles from "../styles/catalog.module.css";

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
  const categories = Array.from(new Set(mockBooks.map(book => book.category)));
  const [category, setCategory] = useState<string>("Todas");
  const [query, setQuery] = useState('');
  const filteredBooks = mockBooks.filter(book => {
    const matchesQuery =
      book.title.toLowerCase().includes(query.toLowerCase()) ||
      book.author.toLowerCase().includes(query.toLowerCase()) ||
      book.category.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = category === "Todas" || book.category === category;
    return matchesQuery && matchesCategory;
  });

  return (
    <body className={catalogStyles.catalogBody}>
      <h3 className={catalogStyles.catalogTitle}>Catálogo</h3>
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
        {filteredBooks.map(book => (
          <div className={catalogStyles.bookCard} key={book.id}>
            <h3 className={catalogStyles.bookTitle}>{book.title}</h3>
            <p className={catalogStyles.bookPrice}>Preço: ${calculatePrice(book.id).toFixed(2)}</p>
            <p className={catalogStyles.bookInfo}>Autor: {book.author}</p>
            <p className={catalogStyles.bookInfo}>Categoria: {book.category}</p>
          </div>
        ))}
      </div>
    </div>
    </body>
  );
}   

export default Catalog;