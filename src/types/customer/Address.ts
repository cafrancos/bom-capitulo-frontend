export interface Address {
    id: number;
    identifierName: string;
    residenceType: string;
    streetType: string;
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
    notes?: string;
}