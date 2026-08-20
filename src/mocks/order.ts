import type  { Order } from "../types/order/Order";

export const mockOrders: Order[] = [
  {
    id: 1,  
    customerId: 1,  
    date: "2023-06-01",
    hour: "10:00",
    orderItems: [
      {
        id: 1,
        bookId: 1,
        title: "The Great Gatsby",
        quantity: 2,
        unitPrice: 20.0,
      },
    ],
    orderStatus: "OPEN",
    paymentEntries: [{
        id: 1,
        amount: 40.0,
        method: "CREDIT_CARD",
        creditCardId: 1,
    }],
    totalAmount: 40.0,
    deliveryAddress: {
        id: 1,
        identifierName: "Casa",
        residenceType: "Casa",
        streetType: "Rua",
        number: "123",
        neighborhood: "Centro",
        city: "Anytown",
        state: "CA",
        street: "123 Main St",
        country: "Brasil",
        zipCode: "12345",
    },
  },
];
      

