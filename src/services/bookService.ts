import api from "./api";
import { adminAuthHeader } from "./adminAuthService";
import type { AdminBook, Book, BookDomains, BookStatusChange, StockEntry } from "../types/book/Book";

// Catálogo do site: livros ativos com valor de venda
export const getCatalog = async (): Promise<Book[]> => {
  const response = await api.get("/books");
  return response.data;
};

// ── Administrador: cadastro de livros (RF0011 a RF0016) ──

export interface BookForm {
  title: string;
  author: string;
  categories: string[];
  year: number;
  publisher: string;
  edition: string;
  isbn: string;
  pageCount: number;
  synopsis: string;
  dimensions: { height: number; width: number; weight: number; depth: number };
  pricingGroupId: number;
  barcode: string;
}

export interface PriceChange {
  price?: number;
  useCalculatedPrice?: boolean;
  managerName?: string;
  managerCode?: string;
}

// RF0015 - filtros por qualquer campo de identificação
export type BookFilters = Partial<Record<
  "id" | "title" | "author" | "category" | "publisher" | "year" | "edition" | "isbn" | "barcode" | "pricingGroup", string
>> & { status?: "ACTIVE" | "INACTIVE" | "ALL" };

const auth = () => ({ headers: adminAuthHeader() });

export const searchBooks = async (filters: BookFilters): Promise<AdminBook[]> => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== undefined && value !== ""));
  const response = await api.get("/admin/books", { ...auth(), params });
  return response.data;
};

export const getBookDomains = async (): Promise<BookDomains> => {
  const response = await api.get("/admin/books/domains", auth());
  return response.data;
};

export const createBook = async (form: BookForm): Promise<AdminBook> => {
  const response = await api.post("/admin/books", form, auth());
  return response.data;
};

export const updateBook = async (id: number, changes: Partial<BookForm> & PriceChange): Promise<AdminBook> => {
  const response = await api.put(`/admin/books/${id}`, changes, auth());
  return response.data;
};

export const inactivateBook = async (id: number, categoryId: number, justification: string): Promise<AdminBook> => {
  const response = await api.patch(`/admin/books/${id}/inactivate`, { categoryId, justification }, auth());
  return response.data;
};

export const activateBook = async (id: number, categoryId: number, justification: string): Promise<AdminBook> => {
  const response = await api.patch(`/admin/books/${id}/activate`, { categoryId, justification }, auth());
  return response.data;
};

export const getBookHistory = async (id: number): Promise<BookStatusChange[]> => {
  const response = await api.get(`/admin/books/${id}/history`, auth());
  return response.data;
};

// RF0013 - executa a inativação automática agora
export const runAutoInactivation = async (): Promise<{
  inactivated: { id: number; title: string; salesValue: number }[]; minSalesValue: number; days: number;
}> => {
  const response = await api.post("/admin/books/auto-inactivation", {}, auth());
  return response.data;
};

// RF0051/RN0050 - entrada em estoque com custo, fornecedor e data
export const addStockEntry = async (
  bookId: number, entry: { quantity: number; costValue: number; supplierId: number; entryDate: string },
): Promise<void> => {
  await api.post(`/admin/stock/${bookId}/entries`, entry, auth());
};

export const getStockEntries = async (bookId: number): Promise<StockEntry[]> => {
  const response = await api.get(`/admin/stock/${bookId}/entries`, auth());
  return response.data;
};
