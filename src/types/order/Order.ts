import type { OrderItem } from "./OrderItem";
import type { PaymentEntry } from "./PaymentEntry";
import type { OrderStatus } from "./OrderStatus";
import type {Address} from "../customer/Address";

export interface Order {
  id: number;
  date: string;
  hour: string;
  customerId: number;
  orderItems: OrderItem[];
  orderStatus: OrderStatus;
  paymentEntries: PaymentEntry[];
  totalAmount: number;
  deliveryAddress: Address;
  exchangeItems?: number[];   
  exchangeReason?: string;     

}
