export function getStatusClass(status: string, styles: Record<string, string>): string {
  const classes: Record<string, string> = {
    OPEN: styles.statusOpen,
    PROCESSING: styles.statusProcessing,
    PAYMENT_COMPLETED: styles.statusPayment,
    IN_TRANSIT: styles.statusTransit,
    DELIVERED: styles.statusDelivered,
    CANCELED: styles.statusCancelled,
    EXCHANGE_REQUESTED: styles.statusExchangeRequested,
    EXCHANGE_ACCEPTED: styles.statusExchangeAccepted,
    EXCHANGE_DENIED: styles.statusExchangeDenied,
    ITEM_SHIPPED: styles.statusItemShipped,
    ITEM_RECEIVED: styles.statusItemReceived,
    EXCHANGE_PROCESSED: styles.statusExchangeProcessed,
  };
  return classes[status] || "";
}