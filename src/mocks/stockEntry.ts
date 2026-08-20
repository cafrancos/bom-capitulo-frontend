import type { StockEntry } from "../types/book/StockEntry";

export const mockStockEntries: StockEntry[] = [
  {
    id: 1,
    bookId: 1,
    quantity: 10,
    costValue: 25,
    supplier: {
      id: 1,
      name: "Distribuidora ABC",
      email: "contato@abc.com",
    },
    date: "2024-01-15",
  },
  {
    id: 2,
    bookId: 2,
    quantity: 5,
    costValue: 18,
    supplier: {
      id: 2,
      name: "Editora Fornecedora XYZ",
      email: "vendas@xyz.com",
    },
    date: "2024-02-01",
  },
  { id: 3, bookId: 3, quantity: 15, costValue: 28, supplier: { id: 1, name: "Distribuidora ABC", email: "contato@abc.com" }, date: "2026-02-10" },
{ id: 4, bookId: 4, quantity: 22, costValue: 22, supplier: { id: 2, name: "Editora Fornecedora XYZ", email: "vendas@xyz.com" }, date: "2026-01-20" },
{ id: 5, bookId: 5, quantity: 18, costValue: 26, supplier: { id: 1, name: "Distribuidora ABC", email: "contato@abc.com" }, date: "2026-03-05" },
{ id: 6, bookId: 6, quantity: 12, costValue: 27, supplier: { id: 1, name: "Distribuidora ABC", email: "contato@abc.com" }, date: "2026-02-18" },
{ id: 7, bookId: 7, quantity: 9, costValue: 32, supplier: { id: 2, name: "Editora Fornecedora XYZ", email: "vendas@xyz.com" }, date: "2026-01-15" },
{ id: 8, bookId: 8, quantity: 14, costValue: 24, supplier: { id: 1, name: "Distribuidora ABC", email: "contato@abc.com" }, date: "2026-03-01" },
{ id: 9, bookId: 9, quantity: 7, costValue: 38, supplier: { id: 2, name: "Editora Fornecedora XYZ", email: "vendas@xyz.com" }, date: "2026-01-10" },
{ id: 10, bookId: 10, quantity: 11, costValue: 34, supplier: { id: 2, name: "Editora Fornecedora XYZ", email: "vendas@xyz.com" }, date: "2026-02-25" },
{ id: 11, bookId: 11, quantity: 30, costValue: 15, supplier: { id: 1, name: "Distribuidora ABC", email: "contato@abc.com" }, date: "2026-01-05" },
{ id: 12, bookId: 12, quantity: 25, costValue: 30, supplier: { id: 2, name: "Editora Fornecedora XYZ", email: "vendas@xyz.com" }, date: "2026-03-10" },
];