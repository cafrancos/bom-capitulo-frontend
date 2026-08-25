import type { OrderStatus } from "../types/order/OrderStatus";

export function translateStatus(status: OrderStatus): string {
  const translations: Record<OrderStatus, string> = {
    OPEN: "Em Aberto",
    PROCESSING: "Em Processamento",
    PAYMENT_COMPLETED: "Pagamento Realizado",
    IN_TRANSIT: "Em Trânsito",
    DELIVERED: "Entregue",
    CANCELED: "Cancelado",
    EXCHANGE_REQUESTED: "Troca Solicitada",
    EXCHANGE_ACCEPTED: "Troca Aceita",
    EXCHANGE_DENIED: "Troca Negada",
    ITEM_SHIPPED: "Item Enviado",
    ITEM_RECEIVED: "Item Recebido",
    EXCHANGE_PROCESSED: "Troca Processada",
  };
  return translations[status] || status;
}

export function getNextStatuses(status: OrderStatus): { label: string; status: OrderStatus; isDanger?: boolean }[] {
  switch (status) {
    case "OPEN":
      return [{ label: "Mover para Em Processamento", status: "PROCESSING" }];
    case "PROCESSING":
      return [{ label: "Confirmar Pagamento", status: "PAYMENT_COMPLETED" }];
    case "PAYMENT_COMPLETED":
      return [{ label: "Enviar para Transporte", status: "IN_TRANSIT" }];
    case "IN_TRANSIT":
      return [{ label: "Confirmar Entrega", status: "DELIVERED" }];
    case "EXCHANGE_REQUESTED":
      return [
        { label: "Aceitar Troca", status: "EXCHANGE_ACCEPTED" },
        { label: "Negar Troca", status: "EXCHANGE_DENIED", isDanger: true },
      ];
    default:
      return [];
  }
}

export const exchangeStatuses: OrderStatus[] = [
  "EXCHANGE_REQUESTED", "EXCHANGE_ACCEPTED", "EXCHANGE_DENIED",
  "ITEM_SHIPPED", "ITEM_RECEIVED", "EXCHANGE_PROCESSED",
];