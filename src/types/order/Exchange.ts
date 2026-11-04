import type { OrderStatus } from "./OrderStatus";
import type { PlacedOrder, PlacedOrderItem } from "./PlacedOrder";

// Pedido de troca (ou devolução, quando wholeOrder) devolvido pelo backend
export interface ExchangeRequest {
  id: number;
  status: OrderStatus;
  wholeOrder: boolean;
  items: PlacedOrderItem[];
  value: number;
  reason: string | null;
  returnToStock: boolean | null;
  generatedCouponCode: string | null;
  orderId: number;
  customerId: number;
  createdAt: string;
  updatedAt: string;
  generatedCoupon?: { code: string; value: number };
}

export interface CustomerSummary {
  id: number;
  name: string;
  email: string;
}

// Visão do administrador: troca com o cliente e a compra original
export interface AdminExchange extends ExchangeRequest {
  customer: CustomerSummary;
  order: PlacedOrder;
}

export interface CreateExchangePayload {
  items?: { bookId: number; quantity: number }[];
  reason?: string;
}
