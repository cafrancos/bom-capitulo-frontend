import type { Coupon } from "../types/order/Coupon";

export const mockCoupons: Coupon[]=[
    {
        id:1,
        couponCode: "cupom valido",
        type: "PROMOTIONAL",
        expirationDate: "30/08/2026",
        isUsed: false,
        couponValue: 15
    },

    {
        id:2,
        couponCode: "cupom valido 2",
        type: "PROMOTIONAL",
        expirationDate: "30/08/2026",
        isUsed: false,
        couponValue: 30
    },

    {
        id:3,
        couponCode: "cupom invalido ",
        type: "PROMOTIONAL",
        expirationDate: "30/08/2026",
        isUsed: true,
        couponValue: 10
    }

]