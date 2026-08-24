import { useParams, Link } from "react-router-dom";
import { mockBooks } from "../mocks/books";
import { mockPricingGroups } from "../mocks/princingGroup";
import { mockStockEntries } from "../mocks/stockEntry";
import { useState } from "react";
import { mockStock } from "../mocks/stock";
import { useCart } from "../hooks/useCart";
import styles from "../styles/bookDetails.module.css";

function calculatePrice(bookId: number): number {
  const book = mockBooks.find(book => book.id === bookId);
  if (!book) return 0;

  const pricingGroup = mockPricingGroups.find(group => group.id === book.pricingGroup);
  if (!pricingGroup) return 0;

  const entriesForBook = mockStockEntries.filter(entry => entry.bookId === bookId);
  if (entriesForBook.length === 0) return 0;

  const costValues = entriesForBook.map(entry => entry.costValue);
  const highestCost = Math.max(...costValues);

  return highestCost + (highestCost * pricingGroup.percentage / 100);
}

function BookDetails() {
  const { id } = useParams();
  const bookId = Number(id);
  const book = mockBooks.find(b => b.id === bookId);
  const stock = mockStock.find(s => s.bookId === bookId);
  const maxQuantity = stock ? stock.quantityAvailable : 0;
  const { addToCart } = useCart();
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  if (!book) {
    return (
      <div className={styles.detailsPage}>
        <p className={styles.notFound}>Livro não encontrado</p>
        <Link to="/catalog" className={styles.backLink}>Voltar ao catálogo</Link>
      </div>
    );
  }

  return (
    <div className={styles.detailsPage}>
      <div className={styles.headerRow}>
  <Link to="/catalog" className={styles.backArrow}>←</Link>
  <h3 className={styles.detailsTitle}>{book.title}</h3>
</div>
      

      <div className={styles.detailsCard}>
        <h4 className={styles.sectionTitle}>Informações</h4>
        <div className={styles.infoGrid}>
          <div>
            <p className={styles.infoLabel}>Autor</p>
            <p className={styles.infoValue}>{book.author}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Categoria</p>
            <p className={styles.infoValue}>{book.category}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Editora</p>
            <p className={styles.infoValue}>{book.publisher}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Edição</p>
            <p className={styles.infoValue}>{book.edition}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Ano</p>
            <p className={styles.infoValue}>{book.year}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>ISBN</p>
            <p className={styles.infoValue}>{book.isbn}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Páginas</p>
            <p className={styles.infoValue}>{book.pageCount}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Dimensões</p>
            <p className={styles.infoValue}>{book.dimensions.height}cm x {book.dimensions.width}cm x {book.dimensions.depth}cm — {book.dimensions.weight}kg</p>
          </div>
        </div>

        <h4 className={styles.sectionTitle}>Sinopse</h4>
        <p className={styles.synopsis}>{book.synopsis}</p>

        <h4 className={styles.sectionTitle}>Comprar</h4>
        <p className={styles.price}>R${calculatePrice(book.id).toFixed(2)}</p>
        <p className={styles.stockInfo}>{maxQuantity} em estoque</p>

        <div className={styles.quantityRow}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "12px 0" }}>
            <button
              className={styles.addButton}
              style={{ padding: "6px 12px", fontSize: "18px" }}
              onClick={() => { if (selectedQuantity > 1) setSelectedQuantity(selectedQuantity - 1); }}
            >
              −
            </button>
            <span style={{ fontSize: "16px", fontWeight: "bold", color: "#3E2A20", minWidth: "24px", textAlign: "center" }}>{selectedQuantity}</span>
            <button
              className={styles.addButton}
              style={{ padding: "6px 12px", fontSize: "18px" }}
              onClick={() => { if (selectedQuantity < maxQuantity) setSelectedQuantity(selectedQuantity + 1); }}
            >
              +
            </button>
          </div>
          <button className={styles.addButton} onClick={() => {
            addToCart(book.id, selectedQuantity);
            setConfirmationMessage(`"${book.title}" adicionado ao carrinho!`);
            setTimeout(() => {
              setConfirmationMessage(null);
            }, 3000);
          }}>
            Adicionar ao carrinho
          </button>
        </div>

        {confirmationMessage && (
          <div className={styles.confirmation}>
            <div>{confirmationMessage}</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BookDetails;