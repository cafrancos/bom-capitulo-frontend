// Status da compra e dos pedidos de troca, como devolvidos pelo backend
export type OrderStatus =
  | "PROCESSING"          // EM PROCESSAMENTO
  | "APPROVED"            // APROVADA
  | "REJECTED"            // REPROVADA
  | "IN_TRANSIT"          // EM TRANSPORTE
  | "DELIVERED"           // ENTREGUE
  | "IN_EXCHANGE"         // EM TROCA
  | "EXCHANGE_AUTHORIZED" // TROCA AUTORIZADA
  | "EXCHANGED";          // TROCADO
