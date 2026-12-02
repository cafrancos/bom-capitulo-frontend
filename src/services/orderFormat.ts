// Valor em Real no formato brasileiro: R$ 1.234,50 (vírgula nos centavos e ponto nos milhares)
export function brl(value: number): string {
  return `R$ ${toMoneyInput(value)}`;
}

// 1234.5 -> "1.234,50", no formato dos campos de valor (MoneyInput)
export function toMoneyInput(value: number): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// "1.234,50" (ou "R$ 1.234,50") -> 1234.5; texto vazio ou inválido -> 0
export function parseMoney(text: string): number {
  const value = Number(text.replace(/[^\d,]/g, "").replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

// Data e hora de criação de uma compra ou de um pedido de troca
export function formatOrderDate(record: { createdAt: string }): string {
  const date = new Date(record.createdAt);
  const day = date.toLocaleDateString("pt-BR");
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${day} às ${time}`;
}
