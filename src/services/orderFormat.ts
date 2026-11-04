export function brl(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`;
}

// Data e hora de criação de uma compra ou de um pedido de troca
export function formatOrderDate(record: { createdAt: string }): string {
  const date = new Date(record.createdAt);
  const day = date.toLocaleDateString("pt-BR");
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${day} às ${time}`;
}
