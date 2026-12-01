import type { Book } from "../types/book/Book";
import type { CartItem } from "../types/cart/CartItem";

// RF0034 - Cálculo do frete
//   frete = taxa base da região do estado de entrega + R$ 4,00 por kg do peso total dos livros

export const PRICE_PER_KG = 4;

const REGIONS: { name: string; baseRate: number; states: string[] }[] = [
  { name: "São Paulo", baseRate: 10, states: ["SP"] },
  { name: "Sudeste", baseRate: 15, states: ["RJ", "MG", "ES"] },
  { name: "Sul", baseRate: 18, states: ["PR", "SC", "RS"] },
  { name: "Centro-Oeste", baseRate: 22, states: ["DF", "GO", "MT", "MS"] },
  { name: "Nordeste", baseRate: 28, states: ["BA", "SE", "AL", "PE", "PB", "RN", "CE", "PI", "MA"] },
  { name: "Norte", baseRate: 35, states: ["TO", "PA", "AP", "RR", "AM", "AC", "RO"] },
];

export interface FreightQuote {
  region: string;
  baseRate: number;
  totalWeight: number;
  weightCost: number;
  value: number;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function isValidState(state: string): boolean {
  const uf = state.trim().toUpperCase();
  return REGIONS.some(region => region.states.includes(uf));
}

export function calculateFreight(items: CartItem[], state: string, books: Book[]): FreightQuote | null {
  const uf = state.trim().toUpperCase();
  const region = REGIONS.find(r => r.states.includes(uf));
  if (!region) return null;

  const totalWeight = round(items.reduce((sum, item) => {
    const book = books.find(b => b.id === item.bookId);
    return sum + (book ? book.dimensions.weight * item.quantity : 0);
  }, 0));

  const weightCost = round(totalWeight * PRICE_PER_KG);

  return {
    region: region.name,
    baseRate: region.baseRate,
    totalWeight,
    weightCost,
    value: round(region.baseRate + weightCost),
  };
}
