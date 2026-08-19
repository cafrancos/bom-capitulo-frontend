export interface CreditCard {
    id: number;
    token: string;
    lastFourDigits: string;
    brand: string;
    holderName: string;
    expirationMonth: string;
    expirationYear: string;
    isPreferred: boolean;
    billingAddressId: number;
}