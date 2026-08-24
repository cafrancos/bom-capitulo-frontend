import type { Coupon } from "../types/order/Coupon";

export const mockCoupons: Coupon[]=[
    {
        id:1,
        couponCode: "promo001",
        type: "PROMOTIONAL",
        expirationDate: "30/08/2026",
        isUsed: false,
        couponValue: 15,
        customerId: 1
    },

    {
        id:2,
        couponCode: "promo002",
        type: "PROMOTIONAL",
        expirationDate: "30/08/2026",
        isUsed: false,
        couponValue: 30,
        customerId:1
    },

    {
        id:3,
        couponCode: "invalido",
        type: "EXCHANGE",
        expirationDate: "30/08/2026",
        isUsed: true,
        couponValue: 10,
        customerId:1
    },
    
    {
      id: 4,
      couponCode: "troca001",
      type: "EXCHANGE",
      expirationDate: "30/12/2026",
      isUsed: false,
      couponValue: 25,
      customerId: 1,
    },
    {
      id: 5,
      couponCode: "troca002",
      type: "EXCHANGE",
      expirationDate: "30/12/2026",
      isUsed: false,
      couponValue: 20,
      customerId: 1,
    },

    {
      id: 6,
      couponCode: "troca003",
      type: "EXCHANGE",
      expirationDate: "30/12/2026",
      isUsed: false,
      couponValue: 20,
      customerId: 1,
    },

]