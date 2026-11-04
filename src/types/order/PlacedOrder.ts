import type { OrderStatus } from "./OrderStatus";

// Pedido como é salvo e devolvido pelo backend
export interface PlacedOrderItem {
  bookId: number;
  title: string;
  unitPrice: number;
  quantity: number;
}

export interface PlacedOrderAddress {
  identifierName?: string;
  residenceType: string;
  streetType: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  zipCode: string;
  city: string;
  state: string;
  country: string;
  notes?: string;
}

export interface PlacedOrderPayment {
  method: "CREDIT_CARD" | "COUPON";
  amount: number;
  creditCardId?: number;
  brand?: string;
  lastFourDigits?: string;
  couponCode?: string;
  couponType?: "PROMOTIONAL" | "EXCHANGE";
}

export interface PlacedOrder {
  id: number;
  status: OrderStatus;
  // Motivo da reprovação do pagamento (RN0038)
  statusReason?: string | null;
  subtotal: number;
  freight: number;
  total: number;
  items: PlacedOrderItem[];
  deliveryAddress: PlacedOrderAddress;
  payments: PlacedOrderPayment[];
  generatedCouponCode: string | null;
  createdAt: string;
  updatedAt?: string;
  generatedCoupon?: { code: string; value: number } | null;
}

// Visão do administrador: compra com a identificação do cliente
export interface AdminOrder extends PlacedOrder {
  customer: { id: number; name: string; email: string };
}

export interface CreateOrderPayload {
  items: PlacedOrderItem[];
  freight: number;
  deliveryAddress: PlacedOrderAddress;
  cardPayments: { creditCardId?: number; brand: string; lastFourDigits: string; amount: number }[];
  couponCodes: string[];
}
