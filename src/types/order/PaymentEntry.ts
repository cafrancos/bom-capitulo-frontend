export type PaymentMethod = 
                  "CREDIT_CARD" 
    | "COUPON";

export interface PaymentEntry{
    id: number;
    amount: number;
    method: PaymentMethod;
    creditCardId?: number;
    couponId?: number;
}