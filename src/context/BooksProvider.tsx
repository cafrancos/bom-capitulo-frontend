import { useCallback, useEffect, useMemo, useState } from "react";
import type { Book } from "../types/book/Book";
import { BooksContext } from "./BooksContext";
import { getCatalog } from "../services/bookService";

export function BooksProvider({ children }: { children: React.ReactNode }) {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshBooks = useCallback(async () => {
    try {
      setBooks(await getCatalog());
      setError(null);
    } catch {
      setError("Não foi possível carregar o catálogo. Verifique se a API está rodando.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getCatalog()
      .then(loaded => { if (active) { setBooks(loaded); setError(null); } })
      .catch(() => { if (active) setError("Não foi possível carregar o catálogo. Verifique se a API está rodando."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const value = useMemo(() => {
    const byId = new Map(books.map(book => [book.id, book]));
    return { books, loading, error, bookById: (id: number) => byId.get(id), refreshBooks };
  }, [books, loading, error, refreshBooks]);

  return <BooksContext.Provider value={value}>{children}</BooksContext.Provider>;
}
