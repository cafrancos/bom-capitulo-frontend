export function getStatusClass(status: string, styles: Record<string, string>): string {
  const classes: Record<string, string> = {
    PROCESSING: styles.statusProcessing,
    APPROVED: styles.statusPayment,
    REJECTED: styles.statusCancelled,
    IN_TRANSIT: styles.statusTransit,
    DELIVERED: styles.statusDelivered,
    IN_EXCHANGE: styles.statusExchangeRequested,
    EXCHANGE_AUTHORIZED: styles.statusExchangeAccepted,
    EXCHANGED: styles.statusExchangeProcessed,
  };
  return classes[status] || "";
}
