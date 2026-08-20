import type {Supplier} from './Supplier';

export interface StockEntry {
    id: number;
    bookId: number;
    quantity: number;
    costValue: number;
    supplier: Supplier;
    date: string;

}