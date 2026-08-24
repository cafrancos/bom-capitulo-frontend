import type { Customer } from "../types/customer/Customer";

export const mockCustomers: Customer[] = [
    {
        id: 1,
        name: "John Doe",
        gender: "Masculino",
        birthDate: "1990-01-01",
        cpf: "123.456.789-00",
        password: "123456",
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
        email: "cliente@email.com",
        phones: [
            {
                id: 1,
                areaCode: "123",
                number: "4567890",
                type: "Celular"
            }
        ],
    },


    {
        id: 2,
        name: "Maria Silva",
        gender: "Feminino",
        birthDate: "1985-05-15",
        cpf: "987.654.321-11",
        password: "senhaForte!123",
        creditCards: [
            {
                id: 2,
                token: "token987",
                lastFourDigits: "4321",
                brand: "Mastercard",
                holderName: "Maria Silva",
                expirationMonth: "08",
                expirationYear: "2027",
                isPreferred: true,
                billingAddressId: 3
            }
        ],
        residentialAddress: {
            id: 3,
            street: "Avenida Paulista",
            city: "São Paulo",
            state: "SP",
            zipCode: "01310-100",
            identifierName: "Apartamento",
            residenceType: "Apartamento",
            streetType: "Avenida",
            number: "1000",
            neighborhood: "Bela Vista",
            country: "Brasil"
        },
        deliveryAddresses: [
            {
                id: 4,
                street: "Rua Faria Lima",
                city: "São Paulo",
                state: "SP",
                zipCode: "01452-000",
                identifierName: "Trabalho",
                residenceType: "Prédio Comercial",
                streetType: "Avenida",
                number: "3000",
                neighborhood: "Itaim Bibi",
                country: "Brasil"
            }
        ],
        email: "maria.silva@email.com",
        phones: [
            {
                id: 2,
                areaCode: "11",
                number: "987654321",
                type: "Celular"
            }
        ],
    }

];
