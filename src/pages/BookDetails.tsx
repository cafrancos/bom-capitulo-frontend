import { useParams, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useCart } from "../hooks/useCart";
import styles from "../styles/BookDetails.module.css";
import { useBooks } from "../hooks/useBooks";
import { brl } from "../services/orderFormat";

function BookDetails() {
  const { id } = useParams();
  const bookId = Number(id);
  const { bookById, loading } = useBooks();
  const book = bookById(bookId);
  const { addToCart, availability, refreshCart } = useCart();
  // RN0031 - disponibilidade atual do estoque para o cliente
  const maxQuantity = availability[bookId] ?? 0;
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  if (!book && loading) {
    return <div className={styles.detailsPage}><p>Carregando...</p></div>;
  }

  if (!book) {
    return (
      <div className={styles.detailsPage}>
        <div className={styles.notFound}>
          <p className={styles.notFoundTitle}>Livro não encontrado</p>
          <Link to="/catalog" className={styles.backLink}>← Voltar ao catálogo</Link>
        </div>
      </div>
    );
  }

  const isOutOfStock = maxQuantity === 0;

  return (
    <div className={styles.detailsPage}>
      <Link to="/catalog" className={styles.backLink}>← Voltar ao catálogo</Link>

      <div className={styles.hero}>
        <div className={styles.cover}>
          <span className={styles.coverCategory}>{book.category}</span>
          <span className={styles.coverInitial}>{book.title.charAt(0)}</span>
        </div>

        <div className={styles.purchase}>
          <h1 className={styles.detailsTitle}>{book.title}</h1>
          <p className={styles.author}>por {book.author}</p>

          <p className={styles.price}>{brl(book.price)}</p>
          <p className={`${styles.stockInfo} ${isOutOfStock ? styles.outOfStock : ""}`}>
            {isOutOfStock ? "Esgotado" : `${maxQuantity} em estoque`}
          </p>

          <div className={styles.buyRow}>
            <div className={styles.quantityControl}>
              <button
                className={styles.quantityButton}
                disabled={selectedQuantity <= 1}
                onClick={() => setSelectedQuantity(selectedQuantity - 1)}
              >
                −
              </button>
              <span className={styles.quantityValue}>{selectedQuantity}</span>
              <button
                className={styles.quantityButton}
                disabled={selectedQuantity >= maxQuantity}
                onClick={() => setSelectedQuantity(selectedQuantity + 1)}
              >
                +
              </button>
            </div>
            <button
              className={styles.addButton}
              disabled={isOutOfStock}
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

          <div className={styles.highlights}>
            <span className={styles.highlight}>{book.pageCount} páginas</span>
            <span className={styles.highlight}>Edição {book.edition}</span>
            <span className={styles.highlight}>{book.publisher}</span>
          </div>
        </div>
      </div>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Sinopse</h2>
        <p className={styles.synopsis}>{book.synopsis}</p>
      </section>

      <section className={styles.card}>
        <h2 className={styles.sectionTitle}>Ficha técnica</h2>
        <div className={styles.infoGrid}>
          <div>
            <p className={styles.infoLabel}>Autor</p>
            <p className={styles.infoValue}>{book.author}</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Categoria</p>
            <p className={styles.infoValue}>{book.categories.join(", ")}</p>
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
            <p className={styles.infoValue}>{book.dimensions.height} × {book.dimensions.width} × {book.dimensions.depth} cm</p>
          </div>
          <div>
            <p className={styles.infoLabel}>Peso</p>
            <p className={styles.infoValue}>{book.dimensions.weight} kg</p>
          </div>
        </div>
      </section>

      {toast && (
        <div className={`${styles.toast} ${toast.isError ? styles.toastError : ""}`} role="status">
          <span>{toast.text}</span>
          <Link to="/carrinho" className={styles.toastLink}>Ver carrinho</Link>
        </div>
      )}
    </div>
  );
}

export default BookDetails;
