import type { Customer } from "../types/customer/Customer";

export const mockCustomers: Customer[] = [
    {
        id: 1,
        name: "John Doe",
        gender: "Male",
        birthDate: "1990-01-01",
        cpf: "123.456.789-00",
        password: "password123",
        creditCards: [
            {
                id: 1,
                token: "token123",
                lastFourDigits: "1234",
                brand: "Visa",
                holderName: "John Doe",
                expirationMonth: "12",
                expirationYear: "2025",
                isPreferred: true,
                billingAddressId: 1
            }
        ],
        residentialAddress: {
            id: 1,
            street: "123 Main St",
            city: "Anytown",
            state: "CA",
            zipCode: "12345",
           identifierName: "Casa",
            residenceType: "Casa",
            streetType: "Rua",
            number: "123",
            neighborhood: "Centro",
            country: "Brasil"
        },
        deliveryAddresses: [
            {
                id: 2,
                street: "456 Elm St",
                city: "Othertown",
                state: "CA",
                zipCode: "67890",
                identifierName: "Casa",
                residenceType: "Casa",
                streetType: "Rua",
                number: "123",
                neighborhood: "Centro",
                country: "Brasil"
            }
        ],
        email: "john.doe@example.com",
        phones: [
            {
                id: 1,
                areaCode: "123",
                number: "4567890",
                type: "mobile"
            }
        ],
    }
];
