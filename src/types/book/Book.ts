export interface BookDimensions {
  height: number;
  width: number;
  weight: number;
  depth: number;
}

// Livro do catálogo, como devolvido pela API (GET /books)
export interface Book {
  id: number;
  title: string;
  author: string;
  category: string;       // categoria principal
  categories: string[];   // RN0012 - todas as categorias do livro
  year: number;
  publisher: string;
  edition: string;
  isbn: string;
  pageCount: number;
  synopsis: string;
  dimensions: BookDimensions;
  pricingGroup: string;
  price: number;          // RF0052 - valor de venda calculado pelo grupo de precificação
  barcode: string;
}

// Livro como o administrador o vê (GET /admin/books)
export interface AdminBook extends Omit<Book, "category" | "price" | "pricingGroup"> {
  pricingGroupId: number | null;
  pricingGroup: string;
  marginPercent: number | null;
  active: boolean;
  price: number | null;
  calculatedPrice: number | null;
  manualPrice: number | null;
  priceAuthorizedBy: string | null;
  maxCost: number | null;
  stockQuantity: number;
}

export interface NamedItem {
  id: number;
  name: string;
}

// RNF0013 - registros das tabelas de domínio
export interface BookDomains {
  categories: NamedItem[];
  authors: NamedItem[];
  publishers: NamedItem[];
  pricingGroups: (NamedItem & { marginPercent: number })[];
  suppliers: (NamedItem & { email: string | null })[];
  inactivationCategories: NamedItem[];
  activationCategories: NamedItem[];
}

// RN0015/RN0016/RN0017 - histórico de inativações e ativações
export interface BookStatusChange {
  id: number;
  action: "INACTIVATED" | "ACTIVATED";
  category: NamedItem;
  justification: string;
  automatic: boolean;
  createdAt: string;
}

// RF0051/RN0050 - entrada em estoque
export interface StockEntry {
  id: number;
  bookId: number;
  quantity: number;
  costValue: number;
  supplier: NamedItem;
  entryDate: string;
}
