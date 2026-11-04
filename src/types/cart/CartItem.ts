export interface CartItem {
    bookId: number;
    quantity: number;
    title?: string;
    // quantidade máxima que o cliente pode ter deste livro (RN0031)
    available?: number;
}

// RNF0042 - item retirado do carrinho porque o prazo de bloqueio expirou
export interface RemovedCartItem {
    bookId: number;
    title: string;
    quantity: number;
    expiredAt: string;
}

// Carrinho como devolvido pelo backend
export interface CartView {
    items: CartItem[];
    removedItems: RemovedCartItem[];
    // RN0044 - fim do bloqueio dos itens (relativo ao último item incluído)
    expiresAt: string | null;
    reservationSeconds: number;
    // RN0044 - antecedência do aviso de expiração
    warningSeconds: number;
    // RN0032 - itens ajustados ou retirados porque o estoque mudou
    alerts: string[];
}
