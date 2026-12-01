import { createContext } from "react";
import type { Book } from "../types/book/Book";

// Catálogo de livros carregado da API uma vez e compartilhado entre as páginas
export interface BooksContextType {
  books: Book[];
  loading: boolean;
  error: string | null;
  bookById: (id: number) => Book | undefined;
  refreshBooks: () => Promise<void>;
}

export const BooksContext = createContext<BooksContextType | undefined>(undefined);
