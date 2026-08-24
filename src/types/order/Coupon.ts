export type CouponType = "PROMOTIONAL" | "EXCHANGE" ;

export interface Coupon {
    id: number;
    couponCode: string;
    type: CouponType;
    expirationDate: string;
    isUsed: boolean;
    couponValue: number;
    customerId: number;
}
