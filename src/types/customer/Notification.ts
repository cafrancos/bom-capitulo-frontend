// Notificação enviada ao cliente (ex.: troca autorizada)
export interface CustomerNotification {
  id: number;
  message: string;
  isRead: boolean;
  createdAt: string;
}
