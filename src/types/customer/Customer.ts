import type {Address} from './Address';
import type {CreditCard} from './CreditCard';
import type {Phone} from './Phone';

export interface Customer {
    id: number;
    gender: string;
    birthDate: string;
    cpf: string;
    name: string;
    email: string;
    password: string;
    creditCards: CreditCard[];   
    phones: Phone[];
    residentialAddress: Address;
    deliveryAddresses: Address[];
}